"""Student web API with identity checks, chat history and a safe code runner."""
from __future__ import annotations

import json
import subprocess
import sys

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from api import auth
from api.classrooms import allowed_courses
from api import student as legacy_student
from api import tutor as legacy_tutor
from database import models
from database.schemas import SubmissionCreate, AssignmentStudentResponse, CourseResponse, SubmissionResponse
from database.db import get_db
from services.code_execution_service import RUNNER_CODE
from web_models import TutorMessage

router = APIRouter(tags=["Web Student"])


def current_student(
    session=Depends(auth.require_session),
    db: Session = Depends(get_db),
):
    if session.role != "student":
        raise HTTPException(403, "Student access required.")
    student = db.query(models.Student).filter(models.Student.id == session.student_id).first()
    if not student:
        raise HTTPException(403, "This student account is no longer available.")
    return student


def owned_assignment(db: Session, assignment_id: int, student):
    assignment = db.query(models.Assignment).filter(models.Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, "Assignment not found")
    if assignment.course_id not in allowed_courses(db, student.id):
        raise HTTPException(403, "Join the classroom to access this assignment.")
    return assignment


class TutorWebRequest(legacy_tutor.TutorPlanRequest):
    message: str = Field(default="", max_length=4000)


class RunRequest(BaseModel):
    code: str = Field(default="", max_length=100_000)


@router.get("/student/courses", response_model=list[CourseResponse])
def web_courses(student=Depends(current_student), db: Session = Depends(get_db)):
    return db.query(models.Course).filter(models.Course.id.in_(allowed_courses(db, student.id))).all()


@router.get("/student/courses/{course_id}/assignments", response_model=list[AssignmentStudentResponse])
def web_assignments(course_id: int, student=Depends(current_student), db: Session = Depends(get_db)):
    if course_id not in allowed_courses(db, student.id): raise HTTPException(403, "Course access required")
    return legacy_student.get_course_assignments(course_id, db)


@router.get("/student/assignments/{assignment_id}", response_model=AssignmentStudentResponse)
def web_assignment(assignment_id: int, student=Depends(current_student), db: Session = Depends(get_db)):
    owned_assignment(db, assignment_id, student)
    return legacy_student.get_assignment(assignment_id, db)


@router.get("/student/{student_id}/submissions", response_model=list[SubmissionResponse])
def web_submissions(student_id: int, student=Depends(current_student), db: Session = Depends(get_db)):
    if student_id != student.id:
        raise HTTPException(403, "You can only access your own submissions.")
    return legacy_student.get_student_submissions(student_id, db)


@router.post("/student/submissions", response_model=SubmissionResponse)
def web_submit(payload: SubmissionCreate,
               student=Depends(current_student), db: Session = Depends(get_db)):
    if payload.student_id != student.id:
        raise HTTPException(403, "You can only submit your own work.")
    owned_assignment(db, payload.assignment_id, student)
    return legacy_student.submit_assignment(payload, db)


@router.post("/student/assignments/{assignment_id}/run")
def run_assignment(assignment_id: int, payload: RunRequest,
                   student=Depends(current_student), db: Session = Depends(get_db)):
    assignment = owned_assignment(db, assignment_id, student)
    if assignment.question_type not in {"coding_task", "debugging", "code_review"}:
        raise HTTPException(422, "This assignment accepts a written response, not executable code.")
    if not payload.code.strip():
        raise HTTPException(422, "Write some code before running it.")
    examples = list(assignment.visible_examples or [])[:20]
    tests = [{"input": item["input"], "expected": item["expected"]} for item in examples
             if isinstance(item, dict) and "input" in item and "expected" in item]
    if not assignment.function_name:
        return _run_snippet(payload.code)
    request_payload = {"code": payload.code, "function_name": assignment.function_name,
                       "hidden_tests": tests, "allow_empty_tests": True}
    try:
        completed = subprocess.run(
            [sys.executable, "-I", "-c", RUNNER_CODE],
            input=json.dumps(request_payload, ensure_ascii=False),
            capture_output=True, text=True, timeout=5,
        )
        if completed.returncode != 0 or not completed.stdout.strip():
            raise ValueError(completed.stderr.strip() or "Code runner returned no result.")
        result = json.loads(completed.stdout)
    except subprocess.TimeoutExpired:
        return {"status": "timeout", "message": "Execution exceeded the 5-second limit.",
                "test_results": [], "captured_output": ""}
    except (ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(500, f"Code runner failed: {exc}") from exc
    passed = bool(result.get("execution_success")) and bool(result.get("all_tests_passed"))
    result["status"] = "passed" if passed else "failed"
    if not result.get("execution_success"):
        result["message"] = result.get("error_message") or "Code could not be executed."
    elif tests:
        result["message"] = (
            f"{result.get('tests_passed', 0)} / {result.get('tests_run', 0)} visible examples passed."
        )
    else:
        result["message"] = "Code executed successfully. No visible test cases are configured."
    # Only public examples are returned. Hidden tests and reference solutions never leave the server.
    return result


def _run_snippet(code: str):
    runner = """
import ast, contextlib, io, json, sys
payload = json.loads(sys.stdin.read())
try:
    tree = ast.parse(payload['code'])
except SyntaxError as exc:
    print(json.dumps({'status':'failed','message':f'{exc.msg} (line {exc.lineno})','captured_output':'','test_results':[]}))
    raise SystemExit(0)
output = io.StringIO()
try:
    with contextlib.redirect_stdout(output):
        exec(compile(tree, '<student>', 'exec'), {'__name__':'__main__'})
    print(json.dumps({'status':'passed','message':'Code executed successfully.','captured_output':output.getvalue()[-10000:],'test_results':[]}))
except BaseException as exc:
    print(json.dumps({'status':'failed','message':f'{type(exc).__name__}: {exc}','captured_output':output.getvalue()[-10000:],'test_results':[]}))
"""
    try:
        completed = subprocess.run([sys.executable, "-I", "-c", runner],
                                   input=json.dumps({"code": code}), capture_output=True,
                                   text=True, timeout=5)
        return json.loads(completed.stdout)
    except Exception as exc:
        return {"status": "failed", "message": f"Execution failed: {exc}",
                "captured_output": "", "test_results": []}


@router.get("/tutor/history/{assignment_id}")
def tutor_history(assignment_id: int, student=Depends(current_student), db: Session = Depends(get_db)):
    owned_assignment(db, assignment_id, student)
    rows = db.query(TutorMessage).filter(
        TutorMessage.student_id == student.id,
        TutorMessage.assignment_id == assignment_id,
    ).order_by(TutorMessage.created_at.asc(), TutorMessage.id.asc()).limit(100).all()
    return [{"id": row.id, "role": row.role, "content": row.content,
             "decision": row.decision, "created_at": row.created_at} for row in rows]


@router.post("/tutor/plan")
def tutor_plan(payload: TutorWebRequest, student=Depends(current_student), db: Session = Depends(get_db)):
    if payload.student_id != student.id:
        raise HTTPException(403, "You can only request tutoring for your own account.")
    owned_assignment(db, payload.assignment_id, student)
    message = payload.message.strip()
    if not message:
        raise HTTPException(422, "Please enter a question for the tutor.")
    db.add(TutorMessage(student_id=student.id, assignment_id=payload.assignment_id,
                        role="user", content=message))
    db.commit()
    try:
        result = legacy_tutor.create_tutoring_plan(payload, db)
    except HTTPException:
        raise
    except Exception as exc:
        content = "The tutoring pipeline could not complete this request. Your question is saved; please retry."
        db.add(TutorMessage(student_id=student.id, assignment_id=payload.assignment_id,
                            role="assistant", content=content))
        db.commit()
        raise HTTPException(502, content) from exc
    decision = {
        "strategy": result.get("pedagogy_agent"),
        "mastery": result.get("mastery"),
        "experiment": result.get("experiment"),
        "diagnosis": result.get("diagnostic_agent"),
        "student_profile": result.get("student_profile"),
        "learner_affect": result.get("learner_affect"),
        "pomdp": result.get("pomdp"),
        "llm_used": result.get("llm_used"),
        "total_latency_ms": result.get("total_latency_ms"),
    }
    db.add(TutorMessage(student_id=student.id, assignment_id=payload.assignment_id,
                        role="assistant", content=result.get("tutor_response", ""), decision=decision))
    db.commit()
    return result
