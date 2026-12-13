from datetime import datetime, timedelta

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy.orm import Session

from database.db import get_db
from database import models
from api.auth import require_session
from api.classrooms import student_ids, own
from database.classroom_models import ClassroomCourse, Classroom

from agents.teacher_agent import TeacherAgent


router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"]
)


teacher_agent = TeacherAgent()


# ==========================================================
# Helpers
# ==========================================================

def _number(value, default=0.0):
    """
    Convert database numeric values safely.

    Old rows can contain NULL even when a model currently has a
    default value, so analytics should never assume a value exists.
    """
    if value is None:
        return float(default)

    try:
        return float(value)
    except (TypeError, ValueError):
        return float(default)


def _integer(value, default=0):
    if value is None:
        return int(default)

    try:
        return int(value)
    except (TypeError, ValueError):
        return int(default)


def _profile_payload(profile):
    if not profile:
        return {
            "personality": None,
            "learning_preference": None,
            "challenge_tolerance": 0.5,
            "confusion_level": 0.0,
            "engagement": 0.0
        }

    return {
        "personality":
            getattr(
                profile,
                "personality",
                None
            ),

        "learning_preference":
            getattr(
                profile,
                "learning_preference",
                None
            ),

        "challenge_tolerance":
            _number(
                getattr(
                    profile,
                    "challenge_tolerance",
                    0.5
                ),
                0.5
            ),

        "confusion_level":
            _number(
                getattr(
                    profile,
                    "current_confusion",
                    0.0
                ),
                0.0
            ),

        "engagement":
            _number(
                getattr(
                    profile,
                    "current_engagement",
                    0.0
                ),
                0.0
            )
    }


def _fallback_teacher_recommendation(
    misconception_stats,
    total_students
):
    """
    Class analytics should still render even if TeacherAgent fails.
    """

    if total_students <= 0:
        return {
            "priority": "low",
            "summary":
                "No learner data are currently available.",
            "recommendation":
                "Collect learner interactions before generating a class-level intervention."
        }

    if not misconception_stats:
        return {
            "priority": "low",
            "summary":
                "No recurring misconceptions are currently recorded.",
            "recommendation":
                "Continue monitoring class mastery, confusion, and engagement."
        }

    top = misconception_stats[0]

    affected_students = _integer(
        top.get(
            "affected_students"
        ),
        0
    )

    ratio = (
        affected_students
        /
        total_students
        if total_students
        else 0
    )

    if ratio >= 0.5:
        priority = "high"
    elif ratio >= 0.25:
        priority = "medium"
    else:
        priority = "low"

    misconception = (
        top.get(
            "misconception"
        )
        or
        "the most frequent misconception"
    )

    return {
        "priority":
            priority,

        "summary":
            (
                f"{affected_students} of {total_students} tracked learners "
                f"show evidence related to '{misconception}'."
            ),

        "recommendation":
            (
                "Consider a targeted review activity and then reassess "
                "mastery and confusion for the affected concept."
            )
    }


# ==========================================================
# All Students
# ==========================================================

@router.get("/students")
def get_all_students(
    db: Session = Depends(get_db), session=Depends(require_session)
):
    students = (
        db.query(
            models.Student
        )
        .filter(models.Student.id.in_(student_ids(db, session.teacher_id)))
        .order_by(
            models.Student.id.asc()
        )
        .all()
    )

    result = []

    for student in students:

        profile = (
            db.query(
                models.StudentProfile
            )
            .filter(
                models.StudentProfile.student_id
                ==
                student.id
            )
            .first()
        )

        result.append({
            "id":
                student.id,

            "name":
                student.name,

            "email":
                student.email,

            "profile":
                _profile_payload(
                    profile
                )
        })

    return result


# ==========================================================
# Individual Student Analytics
# ==========================================================

@router.get("/students/{student_id}")
def get_student_analytics(
    student_id: int,
    db: Session = Depends(get_db), session=Depends(require_session)
):
    if student_id not in student_ids(db,session.teacher_id): raise HTTPException(403,"Student access denied")

    student = (
        db.query(
            models.Student
        )
        .filter(
            models.Student.id
            ==
            student_id
        )
        .first()
    )

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    profile = (
        db.query(
            models.StudentProfile
        )
        .filter(
            models.StudentProfile.student_id
            ==
            student_id
        )
        .first()
    )

    mastery_records = (
        db.query(
            models.StudentMastery
        )
        .filter(
            models.StudentMastery.student_id
            ==
            student_id
        )
        .all()
    )

    misconception_records = (
        db.query(
            models.MisconceptionRecord
        )
        .filter(
            models.MisconceptionRecord.student_id
            ==
            student_id
        )
        .all()
    )

    # Use a left join so a historical/orphaned submission cannot
    # crash the analytics page simply because its assignment was
    # removed or migrated.
    submission_rows = (
        db.query(
            models.Submission,
            models.Assignment.title
        )
        .outerjoin(
            models.Assignment,
            models.Assignment.id
            ==
            models.Submission.assignment_id
        )
        .filter(
            models.Submission.student_id
            ==
            student_id, models.Assignment.course_id.in_(db.query(models.Course.id).filter(models.Course.teacher_id==session.teacher_id))
        )
        .order_by(
            models.Submission.created_at.desc()
        )
        .all()
    )

    submission_results = []

    for submission, assignment_title in submission_rows:

        submission_results.append({
            "id":
                submission.id,

            "student_id":
                submission.student_id,

            "assignment_id":
                submission.assignment_id,

            "assignment_title":
                assignment_title
                or
                "Unknown Assignment",

            "code":
                submission.code,

            "status":
                getattr(
                    submission,
                    "status",
                    "submitted"
                )
                or
                "submitted",

            "score":
                getattr(
                    submission,
                    "score",
                    None
                ),

            "teacher_feedback":
                getattr(
                    submission,
                    "teacher_feedback",
                    None
                ),

            "graded_at":
                getattr(
                    submission,
                    "graded_at",
                    None
                ),

            "created_at":
                getattr(
                    submission,
                    "created_at",
                    None
                )
        })

    mastery = [
        {
            "concept":
                record.concept,

            "score":
                _number(
                    record.mastery_score,
                    0.0
                )
        }
        for record
        in mastery_records
    ]

    misconceptions = [
        {
            "misconception":
                record.misconception,

            "occurrence_count":
                _integer(
                    record.occurrence_count,
                    0
                ),

            "resolved":
                bool(
                    record.resolved
                )
        }
        for record
        in misconception_records
    ]

    return {
        "student": {
            "id":
                student.id,

            "name":
                student.name,

            "email":
                student.email
        },

        "profile":
            _profile_payload(
                profile
            ),

        "mastery":
            mastery,

        "misconceptions":
            misconceptions,

        "submissions":
            submission_results
    }


# ==========================================================
# Class-level Analytics
# ==========================================================

@router.get("/class")
def get_class_analytics(
    classroom_id: int, db: Session = Depends(get_db), session=Depends(require_session)
):
    own(db,session,classroom_id)
    ids=student_ids(db,session.teacher_id,classroom_id)
    course_ids=[x[0] for x in db.query(ClassroomCourse.course_id).filter_by(classroom_id=classroom_id).all()]

    students = (
        db.query(
            models.Student
        )
        .filter(models.Student.id.in_(ids))
        .all()
    )

    total_students = len(
        students
    )

    profiles = (
        db.query(
            models.StudentProfile
        )
        .filter(models.StudentProfile.student_id.in_(ids))
        .all()
    )

    # Historical rows can contain NULL.  Convert every value before
    # calculating an average so one incomplete profile cannot break
    # the whole class dashboard.
    confusion_values = [
        _number(
            getattr(
                profile,
                "current_confusion",
                0.0
            ),
            0.0
        )
        for profile
        in profiles
    ]

    engagement_values = [
        _number(
            getattr(
                profile,
                "current_engagement",
                0.0
            ),
            0.0
        )
        for profile
        in profiles
    ]

    average_confusion = (
        sum(
            confusion_values
        )
        /
        len(
            confusion_values
        )
        if confusion_values
        else 0.0
    )

    average_engagement = (
        sum(
            engagement_values
        )
        /
        len(
            engagement_values
        )
        if engagement_values
        else 0.0
    )

    # ------------------------------------------------------
    # Misconceptions
    # ------------------------------------------------------

    misconception_records = (
        db.query(
            models.MisconceptionRecord
        )
        .filter(models.MisconceptionRecord.student_id.in_(ids))
        .all()
    )

    misconception_map = {}

    for record in misconception_records:

        name = (
            record.misconception
            or
            "unspecified"
        )

        if name not in misconception_map:
            misconception_map[name] = {
                "students":
                    set(),

                "total_occurrences":
                    0
            }

        misconception_map[
            name
        ]["students"].add(
            record.student_id
        )

        misconception_map[
            name
        ]["total_occurrences"] += (
            _integer(
                record.occurrence_count,
                0
            )
        )

    misconception_stats = []

    for name, data in misconception_map.items():

        affected_students = len(
            data["students"]
        )

        affected_ratio = (
            affected_students
            /
            total_students
            if total_students > 0
            else 0.0
        )

        misconception_stats.append({
            "misconception":
                name,

            "affected_students":
                affected_students,

            "total_occurrences":
                data[
                    "total_occurrences"
                ],

            "affected_ratio":
                round(
                    affected_ratio,
                    3
                )
        })

    misconception_stats.sort(
        key=lambda item:
            item[
                "affected_students"
            ],
        reverse=True
    )

    # ------------------------------------------------------
    # Mastery
    # ------------------------------------------------------

    mastery_records = (
        db.query(
            models.StudentMastery
        )
        .filter(models.StudentMastery.student_id.in_(ids))
        .all()
    )

    mastery_map = {}
    student_mastery_map = {}

    for record in mastery_records:

        concept = (
            record.concept
            or
            "unspecified"
        )
        score = _number(record.mastery_score, 0.0)

        mastery_map.setdefault(
            concept,
            []
        ).append(score)

        student_mastery_map.setdefault(
            record.student_id,
            []
        ).append(score)

    mastery_stats = []

    for concept, scores in mastery_map.items():

        average_score = (
            sum(scores)
            /
            len(scores)
            if scores
            else 0.0
        )

        mastery_stats.append({
            "concept":
                concept,

            "average_mastery":
                round(
                    average_score,
                    3
                ),

            "student_count":
                len(scores)
        })

    mastery_stats.sort(
        key=lambda item:
            item[
                "average_mastery"
            ]
    )

    # ------------------------------------------------------
    # Learner-level mastery distribution and class profile
    # ------------------------------------------------------

    student_average_mastery = {
        student_id: (sum(scores) / len(scores))
        for student_id, scores in student_mastery_map.items()
        if scores
    }

    mastery_distribution_counts = {
        "advanced": 0,
        "proficient": 0,
        "developing": 0,
        "beginning": 0,
        "untracked": max(0, total_students - len(student_average_mastery)),
    }

    for score in student_average_mastery.values():
        if score >= 0.8:
            mastery_distribution_counts["advanced"] += 1
        elif score >= 0.6:
            mastery_distribution_counts["proficient"] += 1
        elif score >= 0.4:
            mastery_distribution_counts["developing"] += 1
        else:
            mastery_distribution_counts["beginning"] += 1

    mastery_distribution = [
        {"key": "advanced", "label_zh": "熟练掌握", "label_en": "Advanced", "count": mastery_distribution_counts["advanced"]},
        {"key": "proficient", "label_zh": "基本掌握", "label_en": "Proficient", "count": mastery_distribution_counts["proficient"]},
        {"key": "developing", "label_zh": "初步掌握", "label_en": "Developing", "count": mastery_distribution_counts["developing"]},
        {"key": "beginning", "label_zh": "尚未掌握", "label_en": "Beginning", "count": mastery_distribution_counts["beginning"]},
        {"key": "untracked", "label_zh": "暂无记录", "label_en": "Not tracked", "count": mastery_distribution_counts["untracked"]},
    ]

    average_mastery = (
        sum(student_average_mastery.values()) / len(student_average_mastery)
        if student_average_mastery else 0.0
    )
    average_challenge_tolerance = (
        sum(_number(getattr(profile, "challenge_tolerance", 0.5), 0.5) for profile in profiles) / len(profiles)
        if profiles else 0.5
    )

    learning_profile = {
        "mastery": round(average_mastery, 3),
        "engagement": round(average_engagement, 3),
        "low_confusion": round(max(0.0, min(1.0, 1.0 - average_confusion)), 3),
        "challenge_tolerance": round(average_challenge_tolerance, 3),
    }

    # ------------------------------------------------------
    # Recent daily activity (last 14 calendar days, UTC)
    # ------------------------------------------------------

    today = datetime.utcnow().date()
    first_day = today - timedelta(days=13)
    trend_start = datetime.combine(first_day, datetime.min.time())
    daily_activity_map = {
        (first_day + timedelta(days=offset)).isoformat(): {
            "active_student_ids": set(),
            "submissions": 0,
        }
        for offset in range(14)
    }

    if ids and course_ids:
        recent_submissions = (
            db.query(models.Submission)
            .filter(
                models.Submission.student_id.in_(ids),
                models.Submission.assignment_id.in_(
                    db.query(models.Assignment.id).filter(
                        models.Assignment.course_id.in_(course_ids)
                    )
                ),
                models.Submission.created_at >= trend_start,
            )
            .all()
        )

        for submission in recent_submissions:
            created_at = getattr(submission, "created_at", None)
            if not created_at:
                continue
            day_key = created_at.date().isoformat() if hasattr(created_at, "date") else str(created_at)[:10]
            if day_key in daily_activity_map:
                daily_activity_map[day_key]["active_student_ids"].add(submission.student_id)
                daily_activity_map[day_key]["submissions"] += 1

    activity_trend = [
        {
            "date": day_key,
            "active_students": len(values["active_student_ids"]),
            "submissions": values["submissions"],
        }
        for day_key, values in daily_activity_map.items()
    ]

    # ------------------------------------------------------
    # Submissions
    # ------------------------------------------------------

    total_submissions = (
        db.query(
            models.Submission
        )
        .filter(models.Submission.student_id.in_(ids), models.Submission.assignment_id.in_(db.query(models.Assignment.id).filter(models.Assignment.course_id.in_(course_ids))))
        .count()
    )

    # ------------------------------------------------------
    # Teacher Agent
    # ------------------------------------------------------

    try:

        teacher_recommendation = (
            teacher_agent
            .generate_recommendation(
                misconception_stats=
                    misconception_stats,

                total_students=
                    total_students
            )
        )

        # Defend the UI against a malformed/empty agent response.
        if not isinstance(
            teacher_recommendation,
            dict
        ):
            raise ValueError(
                "TeacherAgent returned a non-dict recommendation."
            )

        teacher_recommendation = {
            "priority":
                teacher_recommendation.get(
                    "priority",
                    "low"
                ),

            "summary":
                teacher_recommendation.get(
                    "summary",
                    "Class analytics are available."
                ),

            "recommendation":
                teacher_recommendation.get(
                    "recommendation",
                    "Continue monitoring learner progress."
                )
        }

    except Exception as error:

        print(
            "[analytics/class] "
            f"TeacherAgent fallback: {error}"
        )

        teacher_recommendation = (
            _fallback_teacher_recommendation(
                misconception_stats=
                    misconception_stats,

                total_students=
                    total_students
            )
        )

    return {
        "class_summary": {
            "total_students":
                total_students,

            "average_confusion":
                round(
                    average_confusion,
                    3
                ),

            "average_engagement":
                round(
                    average_engagement,
                    3
                ),

            "average_mastery":
                round(average_mastery, 3),

            "total_submissions":
                total_submissions
        },

        "misconceptions":
            misconception_stats,

        "mastery":
            mastery_stats,

        "mastery_distribution":
            mastery_distribution,

        "learning_profile":
            learning_profile,

        "activity_trend":
            activity_trend,

        "teacher_recommendation":
            teacher_recommendation
    }
