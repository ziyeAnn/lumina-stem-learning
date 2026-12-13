from __future__ import annotations

import hashlib
import json
from typing import Any


class QuestionDeduplicator:
    """
    Simple deterministic deduplication.

    Duplicate priority:
    1. same source + source_external_id
    2. same normalized title + description + function_name
    """

    @staticmethod
    def build_key(
        item: dict[str, Any]
    ) -> str:

        source = (
            item.get("source")
            or
            ""
        ).strip().lower()

        external_id = (
            item.get(
                "source_external_id"
            )
            or
            ""
        )

        if external_id:
            return (
                f"external::{source}::{external_id}"
            )

        payload = {
            "title":
                (
                    item.get("title")
                    or
                    ""
                )
                .strip()
                .lower(),

            "description":
                (
                    item.get("description")
                    or
                    ""
                )
                .strip()
                .lower(),

            "function_name":
                (
                    item.get("function_name")
                    or
                    ""
                )
                .strip()
                .lower()
        }

        raw = json.dumps(
            payload,
            sort_keys=True,
            ensure_ascii=False
        )

        digest = hashlib.sha256(
            raw.encode("utf-8")
        ).hexdigest()

        return (
            f"content::{digest}"
        )


question_deduplicator = QuestionDeduplicator()
