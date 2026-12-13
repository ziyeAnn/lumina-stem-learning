from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from assignment.normalizer import assignment_normalizer
from crawler.cleaner import question_cleaner
from crawler.deduplicator import question_deduplicator
from database import models


class QuestionBankImporter:
    """
    Unified JSON -> Question Bank importer.

    Pipeline:
        raw JSON
        -> clean
        -> classify question_type
        -> normalize
        -> validate
        -> deduplicate
        -> save

    Supported JSON roots:
        1. [...]
        2. {"items": [...]}

    question_type values:
        - coding_task
        - debugging
        - conceptual
        - api_usage
        - code_review

    Classification is intentionally conservative:
    clear rules first; ambiguous Stack Overflow questions default to
    conceptual rather than pretending they are executable coding tasks.
    """

    QUESTION_TYPES = {
        "coding_task",
        "debugging",
        "conceptual",
        "api_usage",
        "code_review",
    }

    def import_json_file(
        self,
        *,
        db: Session,
        file_path: str | Path,
        default_source: str = "imported_json",
    ) -> dict[str, Any]:

        path = Path(file_path)

        if not path.exists():
            raise FileNotFoundError(
                f"JSON file not found: {path}"
            )

        with path.open(
            "r",
            encoding="utf-8",
        ) as file:
            raw_data = json.load(file)

        items = self._extract_items(raw_data)

        result: dict[str, Any] = {
            "total": len(items),
            "imported": 0,
            "skipped_duplicates": 0,
            "invalid": 0,
            "classification_counts": {},
            "warnings": [],
            "errors": [],
        }

        seen_keys: set[str] = set()
        classification_counts: Counter[str] = Counter()

        for index, raw_item in enumerate(
            items,
            start=1,
        ):
            if not isinstance(
                raw_item,
                dict,
            ):
                result["invalid"] += 1
                result["errors"].append(
                    {
                        "index": index,
                        "message": (
                            "Item must be a JSON object."
                        ),
                    }
                )
                continue

            try:
                cleaned = question_cleaner.clean(
                    raw_item
                )

                question_type = (
                    self.classify_question_type(
                        cleaned
                    )
                )

                cleaned["question_type"] = (
                    question_type
                )

                normalized = (
                    assignment_normalizer.normalize(
                        cleaned,
                        source=(
                            cleaned.get("source")
                            or default_source
                        ),
                    )
                )

                # Fields that the older AssignmentNormalizer does not
                # currently return are preserved here.
                normalized[
                    "source_external_id"
                ] = cleaned.get(
                    "source_external_id"
                )

                normalized[
                    "question_type"
                ] = question_type

                validation = (
                    assignment_normalizer.validate(
                        normalized
                    )
                )

                if not validation["valid"]:
                    result["invalid"] += 1
                    result["errors"].append(
                        {
                            "index": index,
                            "title": normalized.get(
                                "title"
                            ),
                            "message": (
                                "Validation failed."
                            ),
                            "errors": validation[
                                "errors"
                            ],
                        }
                    )
                    continue

                if validation["warnings"]:
                    result["warnings"].append(
                        {
                            "index": index,
                            "title": normalized.get(
                                "title"
                            ),
                            "warnings": validation[
                                "warnings"
                            ],
                        }
                    )

                dedup_key = (
                    question_deduplicator
                    .build_key(normalized)
                )

                if dedup_key in seen_keys:
                    result[
                        "skipped_duplicates"
                    ] += 1
                    continue

                if self._already_exists(
                    db=db,
                    normalized=normalized,
                ):
                    result[
                        "skipped_duplicates"
                    ] += 1
                    continue

                seen_keys.add(dedup_key)

                item = models.QuestionBankItem(
                    title=normalized["title"],
                    description=normalized[
                        "description"
                    ],
                    starter_code=normalized[
                        "starter_code"
                    ],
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
                    question_type=question_type,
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
                    source=normalized["source"],
                    source_url=normalized[
                        "source_url"
                    ],
                    source_external_id=(
                        normalized.get(
                            "source_external_id"
                        )
                    ),
                    quality_score=normalized[
                        "quality_score"
                    ],
                    is_validated=normalized[
                        "is_validated"
                    ],
                    max_hint_level=normalized[
                        "max_hint_level"
                    ],
                )

                db.add(item)

                result["imported"] += 1
                classification_counts[
                    question_type
                ] += 1

            except Exception as exc:
                # Keep one malformed record from killing a large import.
                db.rollback()

                result["invalid"] += 1
                result["errors"].append(
                    {
                        "index": index,
                        "title": (
                            raw_item.get("title")
                            or raw_item.get("name")
                        ),
                        "message": str(exc),
                    }
                )

        db.commit()

        result[
            "classification_counts"
        ] = dict(
            sorted(
                classification_counts.items()
            )
        )

        return result

    def classify_question_type(
        self,
        item: dict[str, Any],
    ) -> str:
        """
        Lightweight deterministic classifier.

        If an item already contains a valid question_type,
        preserve it. Otherwise classify using title,
        description, accepted answer, and tags.
        """

        existing = item.get(
            "question_type"
        )

        if isinstance(
            existing,
            str,
        ):
            existing = (
                existing
                .strip()
                .lower()
            )

            if existing in self.QUESTION_TYPES:
                return existing

        title = self._lower_text(
            item.get("title")
            or item.get("name")
        )

        description = self._lower_text(
            item.get("description")
            or item.get("prompt")
            or item.get("question")
        )

        answer = self._lower_text(
            item.get("accepted_answer")
        )

        tags = {
            str(tag).strip().lower()
            for tag in (
                item.get("tags")
                or []
            )
            if tag
        }

        text = " ".join(
            [
                title,
                description,
                answer[:2000],
            ]
        )

        # 1. Code-review / refactoring questions.
        code_review_patterns = (
            r"\bcode review\b",
            r"\breview my code\b",
            r"\brefactor\b",
            r"\bimprove (?:this|my) code\b",
            r"\bmore pythonic\b",
            r"\boptimi[sz]e (?:this|my) code\b",
        )

        if self._matches(
            text,
            code_review_patterns,
        ):
            return "code_review"

        # 2. Debugging/error questions.
        debugging_patterns = (
            r"\btraceback\b",
            r"\bsyntaxerror\b",
            r"\btypeerror\b",
            r"\bvalueerror\b",
            r"\bkeyerror\b",
            r"\bindexerror\b",
            r"\bnameerror\b",
            r"\battributeerror\b",
            r"\bunboundlocalerror\b",
            r"\bexception\b",
            r"\berror\b",
            r"\bbug\b",
            r"\bnot working\b",
            r"\bdoesn'?t work\b",
            r"\bdoes not work\b",
            r"\bwhy (?:does|is|am|are).*(?:fail|failing|wrong)\b",
            r"\bunexpected (?:output|result|behavior|behaviour)\b",
        )

        if self._matches(
            text,
            debugging_patterns,
        ):
            return "debugging"

        # 3. Explicit implementation exercises/tasks.
        # Keep this strict so real-world Q&A is not falsely labeled
        # as an executable assignment.
        coding_patterns = (
            r"\bimplement\s+[a-z_][a-z0-9_]*\s*\(",
            r"\bimplement (?:a|an|the) function\b",
            r"\bwrite (?:a|the) function\b",
            r"\bcomplete (?:a|the) function\b",
            r"\breturn (?:true|false|the|a|an)\b",
            r"\bgiven (?:a|an) (?:list|string|array|number|integer)\b.*\breturn\b",
        )

        if self._matches(
            text,
            coding_patterns,
        ):
            return "coding_task"

        # 4. Conceptual/explanatory questions.
        conceptual_patterns = (
            r"^\s*what (?:is|are|does|do)\b",
            r"^\s*why (?:is|are|does|do)\b",
            r"^\s*what'?s the difference\b",
            r"\bdifference between\b",
            r"\bhow .* works?\b",
            r"\bhow does .* work\b",
            r"\bunderstand\b",
            r"\bmeaning of\b",
            r"\bwhat happens when\b",
        )

        if self._matches(
            title,
            conceptual_patterns,
        ):
            return "conceptual"

        # 5. API/library usage.
        api_tags = {
            "pandas",
            "numpy",
            "django",
            "flask",
            "requests",
            "matplotlib",
            "datetime",
            "subprocess",
            "pathlib",
            "os",
            "json",
            "regex",
            "sqlite",
            "sqlalchemy",
            "beautifulsoup",
            "selenium",
            "pytest",
        }

        api_patterns = (
            r"^\s*how (?:do|can|to)\b",
            r"\bhow to use\b",
            r"\bwhich (?:function|method|api)\b",
            r"\b(?:function|method|module|library|api)\b",
        )

        if (
            tags.intersection(api_tags)
            or self._matches(
                title,
                api_patterns,
            )
        ):
            return "api_usage"

        # Conservative fallback for Stack Overflow-style Q&A.
        return "conceptual"

    def _extract_items(
        self,
        raw_data: Any,
    ) -> list[Any]:

        if isinstance(
            raw_data,
            list,
        ):
            return raw_data

        if isinstance(
            raw_data,
            dict,
        ):
            items = raw_data.get(
                "items"
            )

            if isinstance(
                items,
                list,
            ):
                return items

            raise ValueError(
                "JSON object must contain an "
                "'items' list."
            )

        raise ValueError(
            "JSON root must be a list or an "
            "object with 'items'."
        )

    def _already_exists(
        self,
        *,
        db: Session,
        normalized: dict[str, Any],
    ) -> bool:

        source = normalized.get(
            "source"
        )

        external_id = normalized.get(
            "source_external_id"
        )

        if external_id:
            existing = (
                db.query(
                    models.QuestionBankItem
                )
                .filter(
                    models.QuestionBankItem.source
                    == source,
                    models.QuestionBankItem.source_external_id
                    == external_id,
                )
                .first()
            )

            if existing:
                return True

        existing = (
            db.query(
                models.QuestionBankItem
            )
            .filter(
                models.QuestionBankItem.title
                == normalized.get("title"),
                models.QuestionBankItem.description
                == normalized.get(
                    "description"
                ),
                models.QuestionBankItem.function_name
                == normalized.get(
                    "function_name"
                ),
            )
            .first()
        )

        return existing is not None

    @staticmethod
    def _lower_text(
        value: Any,
    ) -> str:

        if value is None:
            return ""

        return str(value).strip().lower()

    @staticmethod
    def _matches(
        text: str,
        patterns: tuple[str, ...],
    ) -> bool:

        return any(
            re.search(
                pattern,
                text,
                flags=re.IGNORECASE
                | re.DOTALL,
            )
            is not None
            for pattern in patterns
        )


question_bank_importer = (
    QuestionBankImporter()
)


def _main() -> None:
    """
    Convenience CLI.

    From backend/:
        python -m crawler.importer stackoverflow_python_questions.json
    """

    if len(sys.argv) < 2:
        print(
            "Usage: python -m crawler.importer "
            "<json_file>"
        )
        raise SystemExit(2)

    from database.db import SessionLocal

    db = SessionLocal()

    try:
        result = (
            question_bank_importer
            .import_json_file(
                db=db,
                file_path=sys.argv[1],
            )
        )

        print(
            json.dumps(
                result,
                ensure_ascii=False,
                indent=2,
            )
        )

    finally:
        db.close()


if __name__ == "__main__":
    _main()
