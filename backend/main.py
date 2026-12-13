from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from database.db import (
    Base,
    SessionLocal,
    engine
)

import database.models
import database.auth_models

from api import analytics
from api import auth
from api import profile
from api import question_bank
from api import student
from api import teacher
from api import tutor


Base.metadata.create_all(
    bind=engine
)


app = FastAPI(
    title="Agentic STEM Tutoring API",
    version="0.2.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


PUBLIC_PATHS = {
    "/",
    "/health",
    "/docs",
    "/openapi.json",
    "/redoc"
}


def required_role_for_path(
    path: str
) -> str | None:
    if (
        path.startswith(
            "/teacher"
        )
        or
        path.startswith(
            "/question-bank"
        )
        or
        path.startswith(
            "/analytics"
        )
        or
        path.startswith(
            "/profile"
        )
    ):
        return "teacher"

    if (
        path.startswith(
            "/student"
        )
        or
        path.startswith(
            "/tutor"
        )
    ):
        return "student"

    return None


@app.middleware("http")
async def role_auth_middleware(
    request: Request,
    call_next
):
    path = request.url.path

    if request.method == "OPTIONS":
        return await call_next(
            request
        )

    if (
        path in PUBLIC_PATHS
        or
        path.startswith(
            "/auth/"
        )
    ):
        return await call_next(
            request
        )

    required_role = (
        required_role_for_path(
            path
        )
    )

    if not required_role:
        return await call_next(
            request
        )

    raw_token = (
        auth.extract_bearer_token(
            request.headers.get(
                "Authorization"
            )
        )
    )

    db = SessionLocal()

    try:
        session = (
            auth.resolve_session(
                db,
                raw_token
            )
        )

        if not session:
            return JSONResponse(
                status_code=401,
                content={
                    "detail":
                        "Authentication required."
                }
            )

        if session.role != required_role:
            return JSONResponse(
                status_code=403,
                content={
                    "detail":
                        (
                            f"{required_role.title()} "
                            "access required."
                        )
                }
            )

        request.state.auth_session = (
            session
        )

    finally:
        db.close()

    return await call_next(
        request
    )


app.include_router(
    auth.router
)

app.include_router(
    teacher.router
)

app.include_router(
    student.router
)

app.include_router(
    tutor.router
)

app.include_router(
    profile.router
)

app.include_router(
    analytics.router
)

app.include_router(
    question_bank.router
)


@app.get("/")
def root():
    return {
        "message":
            "Agentic STEM Tutoring Backend is running!"
    }


@app.get("/health")
def health_check():
    return {
        "status":
            "ok"
    }
