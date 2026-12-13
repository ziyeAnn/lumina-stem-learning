from __future__ import annotations

from typing import Any


class QuestionCleaner:
    """
    Lightweight cleaning for imported programming questions.

    This module does not touch the database. It only prepares raw
    records before normalization/import.
    """

    def clean(
        self,
        raw: dict[str, Any]
    ) -> dict[str, Any]:

        cleaned = dict(
            raw
        )

        # Normalize common text fields.
        for field in (
            "title",
            "name",
            "problem_title",
            "description",
            "problem",
            "prompt",
            "question",
            "statement",
            "starter_code",
            "template",
            "code_template",
            "reference_solution",
            "solution",
            "accepted_answer",
            "source_url",
            "url",
            "source_external_id"
        ):
            if field in cleaned:
                value = cleaned[field]

                if isinstance(
                    value,
                    str
                ):
                    cleaned[field] = (
                        value.strip()
                    )

        # Remove clearly empty optional values.
        for field in list(
            cleaned.keys()
        ):
            if cleaned[field] == "":
                cleaned[field] = None

        return cleaned


question_cleaner = QuestionCleaner()
