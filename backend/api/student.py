from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.db import get_db
from database import models, schemas


router = APIRouter(
    prefix="/student",
    tags=["Student"]
)


@router.get(
    "/courses",
    response_model=list[schemas.CourseResponse]
)
def get_courses(
    db: Session = Depends(get_db)
):
    return db.query(models.Course).all()


@router.get(
    "/courses/{course_id}/assignments",
    response_model=list[
        schemas.AssignmentStudentResponse
    ]
)
def get_course_assignments(
    course_id: int,
    db: Session = Depends(get_db)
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

    return (
        db.query(models.Assignment)
        .filter(
            models.Assignment.course_id
            ==
            course_id
        )
        .order_by(
            models.Assignment.id.asc()
        )
        .all()
    )


@router.get(
    "/assignments/{assignment_id}",
    response_model=schemas.AssignmentStudentResponse
)
def get_assignment(
    assignment_id: int,
    db: Session = Depends(get_db)
):
    assignment = db.query(
        models.Assignment
    ).filter(
        models.Assignment.id
        ==
        assignment_id
    ).first()

    if not assignment:
        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    return assignment


@router.post(
    "/register",
    response_model=schemas.StudentResponse
)
def create_student(
    student: schemas.StudentCreate,
    db: Session = Depends(get_db)
):
    existing = db.query(
        models.Student
    ).filter(
        models.Student.email
        ==
        student.email
    ).first()

    if existing:
        profile = db.query(
            models.StudentProfile
        ).filter(
            models.StudentProfile.student_id
            ==
            existing.id
        ).first()

        if not profile:
            profile = models.StudentProfile(
                student_id=existing.id,
                personality="balanced",
                learning_preference=(
                    existing.learning_preference
                    or
                    "guided"
                ),
                challenge_tolerance=0.5,
                current_confusion=0.0,
                current_engagement=0.5
            )

            db.add(profile)
            db.commit()

        return existing

    new_student = models.Student(
        name=student.name,
        email=student.email,
        learning_preference=(
            student.learning_preference
            or
            "guided"
        )
    )

    db.add(new_student)
    db.flush()

    stable_profile = models.StudentProfile(
        student_id=new_student.id,
        personality="balanced",
        learning_preference=(
            student.learning_preference
            or
            "guided"
        ),
        challenge_tolerance=0.5,
        current_confusion=0.0,
        current_engagement=0.5
    )

    db.add(stable_profile)
    db.commit()
    db.refresh(new_student)

    return new_student


@router.post(
    "/submissions",
    response_model=schemas.SubmissionResponse
)
def submit_assignment(
    submission: schemas.SubmissionCreate,
    db: Session = Depends(get_db)
):
    student = db.query(
        models.Student
    ).filter(
        models.Student.id
        ==
        submission.student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    assignment = db.query(
        models.Assignment
    ).filter(
        models.Assignment.id
        ==
        submission.assignment_id
    ).first()

    if not assignment:
        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    new_submission = models.Submission(
        student_id=submission.student_id,
        assignment_id=submission.assignment_id,
        code=submission.code,
        status="submitted"
    )

    db.add(new_submission)
    db.commit()
    db.refresh(new_submission)

    return new_submission


@router.get(
    "/{student_id}/submissions",
    response_model=list[
        schemas.SubmissionResponse
    ]
)
def get_student_submissions(
    student_id: int,
    db: Session = Depends(get_db)
):
    student = db.query(
        models.Student
    ).filter(
        models.Student.id
        ==
        student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return (
        db.query(models.Submission)
        .filter(
            models.Submission.student_id
            ==
            student_id
        )
        .order_by(
            models.Submission.created_at.asc()
        )
        .all()
    )
