"""Production-oriented entry point; original research pipeline remains unchanged."""
import os
import sqlite3
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from database.db import Base, SessionLocal, engine, DATABASE_URL
from database import models, auth_models, schemas  # noqa: F401
from api import auth, analytics, profile, question_bank, teacher, classrooms
from api import tutor as legacy_tutor
import services.code_execution_service as execution_module
from web_models import TutorMessage

# Allow the public Run button to execute code without configured test cases.
execution_module.RUNNER_CODE = execution_module.RUNNER_CODE.replace(
    "if not tests:",
    'if not tests and not payload.get("allow_empty_tests"):',
)

from web_api import router as web_router

Base.metadata.create_all(bind=engine)

# Additive migration for an existing research database.
db_path = DATABASE_URL.removeprefix("sqlite:///")
with sqlite3.connect(db_path) as connection:
    columns = {row[1] for row in connection.execute("PRAGMA table_info(assignments)")}
    if "question_type" not in columns:
        connection.execute("ALTER TABLE assignments ADD COLUMN question_type VARCHAR DEFAULT 'coding_task' NOT NULL")
    course_columns = {row[1] for row in connection.execute("PRAGMA table_info(courses)")}
    if "teacher_id" not in course_columns:
        connection.execute("ALTER TABLE courses ADD COLUMN teacher_id INTEGER")
    classroom_columns = {row[1] for row in connection.execute("PRAGMA table_info(classrooms)")}
    if "description" not in classroom_columns:
        connection.execute("ALTER TABLE classrooms ADD COLUMN description TEXT NOT NULL DEFAULT ''")
    if "archived_at" not in classroom_columns:
        connection.execute("ALTER TABLE classrooms ADD COLUMN archived_at DATETIME")
    if "deleted_at" not in classroom_columns:
        connection.execute("ALTER TABLE classrooms ADD COLUMN deleted_at DATETIME")

app = FastAPI(title="Lumina STEM Learning API", version="1.0.0")

allowed_origins = [origin.strip() for origin in os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins,
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

PUBLIC_PATHS = {"/", "/health", "/docs", "/openapi.json", "/redoc"}


def required_role(path: str):
    if path.startswith(("/teacher", "/question-bank", "/analytics", "/profile")):
        return "teacher"
    if path.startswith(("/student", "/tutor")):
        return "student"
    return None


@app.middleware("http")
async def access_control(request: Request, call_next):
    path = request.url.path
    if request.method == "OPTIONS" or path in PUBLIC_PATHS or path.startswith("/auth/"):
        return await call_next(request)
    role = required_role(path)
    if not role:
        return await call_next(request)
    db = SessionLocal()
    try:
        session = auth.resolve_session(db, auth.extract_bearer_token(request.headers.get("Authorization")))
        if not session:
            return JSONResponse(status_code=401, content={"detail": "Authentication required."})
        if session.role != role:
            return JSONResponse(status_code=403, content={"detail": f"{role.title()} access required."})
        if path.startswith("/teacher/courses/"):
            parts = path.split("/")
            if len(parts) > 3 and parts[3].isdigit():
                course = db.query(models.Course).filter(models.Course.id == int(parts[3])).first()
                if course and course.teacher_id != session.teacher_id and (course.teacher_id is not None or request.method != "GET"):
                    return JSONResponse(status_code=403, content={"detail": "You do not own this course."})
        if role == "teacher":
            from api.classrooms import student_ids
            parts=path.strip('/').split('/')
            sid=None
            if len(parts)>2 and parts[:2] == ['teacher','students'] and parts[2].isdigit(): sid=int(parts[2])
            if len(parts)>1 and parts[0]=='profile' and parts[1].isdigit(): sid=int(parts[1])
            if path == '/profile' and request.method != 'GET':
                return JSONResponse(status_code=403,content={'detail':'Profile creation is managed by registration.'})
            if sid is not None and sid not in student_ids(db,session.teacher_id):
                return JSONResponse(status_code=403,content={'detail':'Student access denied.'})
            if len(parts)>2 and parts[:2]==['teacher','assignments'] and parts[2].isdigit():
                assignment=db.get(models.Assignment,int(parts[2])); course=db.get(models.Course,assignment.course_id) if assignment else None
                if not course or course.teacher_id!=session.teacher_id: return JSONResponse(status_code=403,content={'detail':'Course access denied.'})
            if len(parts)>2 and parts[:2]==['teacher','submissions'] and parts[2].isdigit():
                sub=db.get(models.Submission,int(parts[2])); assignment=db.get(models.Assignment,sub.assignment_id) if sub else None; course=db.get(models.Course,assignment.course_id) if assignment else None
                if not course or course.teacher_id!=session.teacher_id or sub.student_id not in student_ids(db,session.teacher_id): return JSONResponse(status_code=403,content={'detail':'Submission access denied.'})
        request.state.auth_session = session
    finally:
        db.close()
    return await call_next(request)


@app.middleware("http")
async def limit_request_size(request: Request, call_next):
    length = int(request.headers.get("content-length", "0") or "0")
    if length > 1_000_000:
        return JSONResponse(status_code=413, content={"detail": "Request is too large (maximum 1 MB)."})
    return await call_next(request)


for module in (auth, teacher, analytics, profile, question_bank, classrooms):
    app.include_router(module.router)
app.include_router(web_router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "Lumina STEM", "version": "1.0.0"}


@app.get("/")
def root():
    index = Path(__file__).resolve().parents[1] / "web" / "dist" / "index.html"
    if index.exists():
        return FileResponse(index)
    return {"message": "Lumina STEM Learning API", "docs": "/docs"}


_web_dist = Path(__file__).resolve().parents[1] / "web" / "dist"
if _web_dist.exists():
    app.mount("/assets", StaticFiles(directory=_web_dist / "assets"), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def spa_fallback(full_path: str):
    # Unknown API routes must remain 404 rather than returning HTML.
    if full_path.startswith(("auth", "student", "tutor", "teacher", "analytics", "profile", "question-bank")):
        return JSONResponse(status_code=404, content={"detail": "Not found"})
    index = Path(__file__).resolve().parents[1] / "web" / "dist" / "index.html"
    if index.exists():
        return FileResponse(index)
    return JSONResponse(status_code=404, content={"detail": "Web build not found. Run npm run build in web/."})
