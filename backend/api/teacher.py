from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.db import get_db
from database import models, schemas
from api import auth
from api.classrooms import student_ids


router = APIRouter(
    prefix="/teacher",
    tags=["Teacher"]
)


# =========================
# Helper
# =========================

def get_course_or_404(
    db: Session,
    course_id: int
):
    course = db.query(
        models.Course
    ).filter(
        models.Course.id == course_id
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    return course


def get_assignment_or_404(
    db: Session,
    assignment_id: int
):
    assignment = db.query(
        models.Assignment
    ).filter(
        models.Assignment.id == assignment_id
    ).first()

    if not assignment:
        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    return assignment


# =========================
# 创建课程
# =========================

@router.post(
    "/courses",
    response_model=schemas.CourseResponse
)
def create_course(
    course: schemas.CourseCreate,
    db: Session = Depends(get_db),
    session=Depends(auth.require_session)
):
    new_course = models.Course(
        title=course.title,
        description=course.description,
        programming_language=course.programming_language,
        teacher_id=session.teacher_id
    )

    db.add(
        new_course
    )

    db.commit()

    db.refresh(
        new_course
    )

    return new_course


# =========================
# 获取所有课程
# =========================

@router.get(
    "/courses",
    response_model=list[schemas.CourseResponse]
)
def get_courses(
    db: Session = Depends(get_db),
    session=Depends(auth.require_session)
):
    return db.query(
        models.Course
    ).filter(
        (models.Course.teacher_id == session.teacher_id)
        |
        (models.Course.teacher_id.is_(None))
    ).all()


# =========================
# 获取单个课程
# =========================

@router.get(
    "/courses/{course_id}",
    response_model=schemas.CourseResponse
)
def get_course(
    course_id: int,
    db: Session = Depends(get_db)
):
    return get_course_or_404(
        db=db,
        course_id=course_id
    )


# =========================
# 创建结构化作业
# =========================

@router.post(
    "/assignments",
    response_model=schemas.AssignmentTeacherResponse
)
def create_assignment(
    assignment: schemas.AssignmentCreate,
    db: Session = Depends(get_db)
):
    course = get_course_or_404(
        db=db,
        course_id=assignment.course_id
    )

    assignment_language = (
        assignment.language
        or course.programming_language
        or "Python"
    )

    new_assignment = models.Assignment(
        title=assignment.title,
        description=assignment.description,
        starter_code=assignment.starter_code,

        learning_objective=
            assignment.learning_objective,

        function_name=
            assignment.function_name,

        language=
            assignment_language,

        difficulty=
            assignment.difficulty,

        learning_objectives=
            assignment.learning_objectives,

        concepts=
            assignment.concepts,

        constraints=
            assignment.constraints,

        visible_examples=
            assignment.visible_examples,

        hidden_tests=
            assignment.hidden_tests,

        reference_solution=
            assignment.reference_solution,

        source=
            assignment.source,

        source_url=
            assignment.source_url,

        quality_score=
            assignment.quality_score,

        is_validated=
            assignment.is_validated,

        max_hint_level=
            assignment.max_hint_level,

        course_id=
            assignment.course_id
    )

    db.add(
        new_assignment
    )

    db.commit()

    db.refresh(
        new_assignment
    )

    return new_assignment


# =========================
# 更新已有作业
# =========================

@router.patch(
    "/assignments/{assignment_id}",
    response_model=schemas.AssignmentTeacherResponse
)
def update_assignment(
    assignment_id: int,
    update: schemas.AssignmentUpdate,
    db: Session = Depends(get_db)
):
    """
    Partially update an existing assignment.

    Example:
    PATCH /teacher/assignments/2

    Only supplied fields are changed.
    Existing assignment_id remains unchanged, so submissions,
    learning episodes, and experiment logs keep their links.
    """

    assignment = get_assignment_or_404(
        db=db,
        assignment_id=assignment_id
    )

    update_data = update.model_dump(
        exclude_unset=True
    )

    if not update_data:
        return assignment

    # These database fields must not be explicitly replaced by null.
    non_nullable_fields = {
        "title",
        "language",
        "source",
        "is_validated",
        "course_id"
    }

    for field_name in non_nullable_fields:
        if (
            field_name in update_data
            and update_data[field_name] is None
        ):
            raise HTTPException(
                status_code=422,
                detail=(
                    f"Field '{field_name}' "
                    "cannot be null."
                )
            )

    # If the teacher moves an assignment to another course,
    # verify that the target course exists.
    if "course_id" in update_data:
        get_course_or_404(
            db=db,
            course_id=update_data["course_id"]
        )

    # Keep the JSON-list fields as lists rather than null.
    list_fields = {
        "learning_objectives",
        "concepts",
        "constraints",
        "visible_examples",
        "hidden_tests"
    }

    for field_name in list_fields:
        if (
            field_name in update_data
            and update_data[field_name] is None
        ):
            update_data[field_name] = []

    for field_name, value in update_data.items():
        setattr(
            assignment,
            field_name,
            value
        )

    db.commit()

    db.refresh(
        assignment
    )

    return assignment


# =========================
# 获取某门课程的所有作业
# 教师视图：包含 hidden_tests / reference_solution
# =========================

@router.get(
    "/courses/{course_id}/assignments",
    response_model=list[
        schemas.AssignmentTeacherResponse
    ]
)
def get_course_assignments(
    course_id: int,
    db: Session = Depends(get_db)
):
    get_course_or_404(
        db=db,
        course_id=course_id
    )

    return db.query(
        models.Assignment
    ).filter(
        models.Assignment.course_id
        ==
        course_id
    ).all()


# =========================
# 获取单个作业（教师视图）
# =========================

@router.get(
    "/assignments/{assignment_id}",
    response_model=
        schemas.AssignmentTeacherResponse
)
def get_assignment(
    assignment_id: int,
    db: Session = Depends(get_db)
):
    return get_assignment_or_404(
        db=db,
        assignment_id=assignment_id
    )


# =========================
# Permanently delete assignment
# =========================
@router.delete("/assignments/{assignment_id}")
def delete_assignment(
    assignment_id: int,
    db: Session = Depends(get_db)
):
    assignment = get_assignment_or_404(db, assignment_id)

    # ExperimentLog can reference LearningEpisode, so remove logs first.
    deleted_logs = (
        db.query(models.ExperimentLog)
        .filter(models.ExperimentLog.assignment_id == assignment_id)
        .delete(synchronize_session=False)
    )
    deleted_episodes = (
        db.query(models.LearningEpisode)
        .filter(models.LearningEpisode.assignment_id == assignment_id)
        .delete(synchronize_session=False)
    )
    deleted_submissions = (
        db.query(models.Submission)
        .filter(models.Submission.assignment_id == assignment_id)
        .delete(synchronize_session=False)
    )

    title = assignment.title
    db.delete(assignment)
    db.commit()

    return {
        "deleted": True,
        "assignment_id": assignment_id,
        "title": title,
        "deleted_submissions": deleted_submissions,
        "deleted_learning_episodes": deleted_episodes,
        "deleted_experiment_logs": deleted_logs,
    }


# =========================
# Teacher view of one student's submissions
# =========================
@router.get("/students/{student_id}/submissions")
def get_teacher_student_submissions(
    student_id: int,
    db: Session = Depends(get_db), session=Depends(auth.require_session)
):
    student = db.query(models.Student).filter(
        models.Student.id == student_id
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    rows = (
        db.query(models.Submission, models.Assignment.title)
        .join(
            models.Assignment,
            models.Assignment.id == models.Submission.assignment_id
        )
        .filter(models.Submission.student_id == student_id, models.Assignment.course_id.in_(db.query(models.Course.id).filter(models.Course.teacher_id==session.teacher_id)))
        .order_by(models.Submission.created_at.desc())
        .all()
    )

    return [
        {
            "id": submission.id,
            "student_id": submission.student_id,
            "assignment_id": submission.assignment_id,
            "assignment_title": assignment_title,
            "code": submission.code,
            "status": submission.status,
            "score": submission.score,
            "teacher_feedback": submission.teacher_feedback,
            "graded_at": submission.graded_at,
            "created_at": submission.created_at,
        }
        for submission, assignment_title in rows
    ]


# =========================
# Grade submission
# =========================
@router.patch(
    "/submissions/{submission_id}/grade",
    response_model=schemas.SubmissionResponse
)
def grade_submission(
    submission_id: int,
    grade: schemas.SubmissionGradeUpdate,
    db: Session = Depends(get_db)
):
    from datetime import datetime

    submission = db.query(models.Submission).filter(
        models.Submission.id == submission_id
    ).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")

    submission.score = float(grade.score)
    feedback = (grade.teacher_feedback or "").strip()
    submission.teacher_feedback = feedback or None
    submission.status = "graded"
    submission.graded_at = datetime.utcnow()

    db.commit()
    db.refresh(submission)
    return submission
