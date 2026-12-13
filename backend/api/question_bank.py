from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from assignment.normalizer import assignment_normalizer
from database import models, schemas
from database.db import get_db


router = APIRouter(
    prefix="/question-bank",
    tags=["Question Bank"]
)


# ==========================================================
# Helpers
# ==========================================================

def get_question_or_404(
    db: Session,
    question_id: int
):
    item = db.query(
        models.QuestionBankItem
    ).filter(
        models.QuestionBankItem.id == question_id
    ).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Question bank item not found"
        )

    return item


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


# ==========================================================
# Create Question Bank Item
# ==========================================================

@router.post(
    "",
    response_model=schemas.QuestionBankItemResponse
)
def create_question_bank_item(
    payload: schemas.QuestionBankItemCreate,
    db: Session = Depends(get_db)
):
    raw_data = payload.model_dump()

    normalized = assignment_normalizer.normalize(
        raw_data,
        source=payload.source
    )

    validation = assignment_normalizer.validate(
        normalized
    )

    # Only hard validation errors block creation.
    if not validation["valid"]:
        raise HTTPException(
            status_code=422,
            detail={
                "message":
                    "Question bank item is invalid.",

                "errors":
                    validation["errors"],

                "warnings":
                    validation["warnings"]
            }
        )

    item = models.QuestionBankItem(
        title=normalized["title"],
        description=normalized["description"],
        starter_code=normalized["starter_code"],
        learning_objective=normalized[
            "learning_objective"
        ],

        function_name=normalized[
            "function_name"
        ],

        language=normalized[
            "language"
        ],

        difficulty=normalized[
            "difficulty"
        ],

        question_type=payload.question_type,

        learning_objectives=normalized[
            "learning_objectives"
        ],

        concepts=normalized[
            "concepts"
        ],

        constraints=normalized[
            "constraints"
        ],

        visible_examples=normalized[
            "visible_examples"
        ],

        hidden_tests=normalized[
            "hidden_tests"
        ],

        reference_solution=normalized[
            "reference_solution"
        ],

        source=normalized[
            "source"
        ],

        source_url=normalized[
            "source_url"
        ],

        source_external_id=payload.source_external_id,

        quality_score=normalized[
            "quality_score"
        ],

        is_validated=normalized[
            "is_validated"
        ],

        max_hint_level=normalized[
            "max_hint_level"
        ]
    )

    db.add(
        item
    )

    db.commit()

    db.refresh(
        item
    )

    return item


# ==========================================================
# List Question Bank Items
# ==========================================================

@router.get(
    "",
    response_model=list[
        schemas.QuestionBankItemResponse
    ]
)
def list_question_bank_items(
    source: str | None = Query(
        default=None
    ),
    difficulty: str | None = Query(
        default=None
    ),
    question_type: str | None = Query(
        default=None
    ),
    is_validated: bool | None = Query(
        default=None
    ),
    limit: int = Query(
        default=100,
        ge=1,
        le=500
    ),
    offset: int = Query(
        default=0,
        ge=0
    ),
    db: Session = Depends(get_db)
):
    query = db.query(
        models.QuestionBankItem
    )

    if source is not None:
        query = query.filter(
            models.QuestionBankItem.source
            ==
            source
        )

    if difficulty is not None:
        query = query.filter(
            models.QuestionBankItem.difficulty
            ==
            difficulty
        )

    if question_type is not None:
        query = query.filter(
            models.QuestionBankItem.question_type
            ==
            question_type
        )

    if is_validated is not None:
        query = query.filter(
            models.QuestionBankItem.is_validated
            ==
            is_validated
        )

    return (
        query
        .order_by(
            models.QuestionBankItem.id.desc()
        )
        .offset(
            offset
        )
        .limit(
            limit
        )
        .all()
    )


# ==========================================================
# Get One Question Bank Item
# ==========================================================

@router.get(
    "/{question_id}",
    response_model=schemas.QuestionBankItemResponse
)
def get_question_bank_item(
    question_id: int,
    db: Session = Depends(get_db)
):
    return get_question_or_404(
        db=db,
        question_id=question_id
    )


# ==========================================================
# Update Question Bank Item
# ==========================================================

@router.patch(
    "/{question_id}",
    response_model=schemas.QuestionBankItemResponse
)
def update_question_bank_item(
    question_id: int,
    payload: schemas.QuestionBankItemUpdate,
    db: Session = Depends(get_db)
):
    item = get_question_or_404(
        db=db,
        question_id=question_id
    )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    if not update_data:
        return item

    non_nullable_fields = {
        "title",
        "description",
        "language",
        "question_type",
        "source",
        "is_validated",
        "max_hint_level"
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

    # Normalize only the fields that benefit from canonicalization.
    if "concepts" in update_data:
        update_data["concepts"] = (
            assignment_normalizer
            ._normalize_concepts(
                update_data["concepts"]
            )
        )

    if "difficulty" in update_data:
        update_data["difficulty"] = (
            assignment_normalizer
            ._normalize_difficulty(
                update_data["difficulty"]
            )
        )

    if "visible_examples" in update_data:
        update_data["visible_examples"] = (
            assignment_normalizer
            ._normalize_tests(
                update_data["visible_examples"]
            )
        )

    if "hidden_tests" in update_data:
        update_data["hidden_tests"] = (
            assignment_normalizer
            ._normalize_tests(
                update_data["hidden_tests"]
            )
        )

    for field_name, value in update_data.items():
        setattr(
            item,
            field_name,
            value
        )

    db.commit()

    db.refresh(
        item
    )

    return item


# ==========================================================
# Publish Question Bank Item to Course Assignment
# ==========================================================

@router.post(
    "/{question_id}/publish",
    response_model=schemas.AssignmentTeacherResponse
)
def publish_question_bank_item(
    question_id: int,
    payload: schemas.QuestionBankPublishRequest,
    db: Session = Depends(get_db)
):
    item = get_question_or_404(
        db=db,
        question_id=question_id
    )

    get_course_or_404(
        db=db,
        course_id=payload.course_id
    )

    published_title = (
        payload.title
        if payload.title
        else item.title
    )

    published_hint_level = (
        payload.max_hint_level
        if payload.max_hint_level is not None
        else item.max_hint_level
    )

    assignment = models.Assignment(
        title=published_title,
        description=item.description,
        starter_code=item.starter_code,

        learning_objective=
            item.learning_objective,

        function_name=
            item.function_name,

        language=
            item.language,

        difficulty=
            item.difficulty,

        question_type=
            item.question_type,

        learning_objectives=
            item.learning_objectives,

        concepts=
            item.concepts,

        constraints=
            item.constraints,

        visible_examples=
            item.visible_examples,

        hidden_tests=
            item.hidden_tests,

        reference_solution=
            item.reference_solution,

        source=
            item.source,

        source_url=
            item.source_url,

        quality_score=
            item.quality_score,

        is_validated=
            item.is_validated,

        max_hint_level=
            published_hint_level,

        course_id=
            payload.course_id
    )

    db.add(
        assignment
    )

    db.commit()

    db.refresh(
        assignment
    )

    return assignment
