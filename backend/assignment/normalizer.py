from __future__ import annotations

from typing import Any


class AssignmentNormalizer:
    """
    Convert teacher-created or scraped programming problems into the
    normalized Assignment structure used by the tutoring system.

    This module does NOT write to the database.
    It only cleans and standardizes incoming assignment data.
    """

    DEFAULT_LANGUAGE = "Python"
    DEFAULT_SOURCE = "teacher"
    DEFAULT_MAX_HINT_LEVEL = 2

    # Small concept vocabulary to reduce label drift.
    CONCEPT_ALIASES = {
        "loop": "loops",
        "for_loop": "loops",
        "while_loop": "loops",
        "iteration": "loops",

        "conditional": "conditionals",
        "if_statement": "conditionals",
        "if_else": "conditionals",

        "modulo": "modulo_operator",
        "modulus": "modulo_operator",
        "%": "modulo_operator",

        "return": "return_statement",
        "return_value": "return_statement",

        "list": "lists",
        "array": "lists",

        "string": "strings",
        "str": "strings",

        "function": "functions",
        "function_definition": "functions",

        "accumulation": "accumulator",
        "running_total": "accumulator"
    }

    def normalize(
        self,
        raw: dict[str, Any],
        *,
        source: str | None = None
    ) -> dict[str, Any]:
        """
        Normalize one raw assignment dictionary.

        The output keys match the normalized Assignment schema.
        """

        title = self._clean_text(
            raw.get("title")
            or raw.get("name")
            or raw.get("problem_title")
        )

        description = self._clean_text(
            raw.get("description")
            or raw.get("problem")
            or raw.get("prompt")
            or raw.get("question")
            or raw.get("statement")
        )

        starter_code = self._clean_optional_text(
            raw.get("starter_code")
            or raw.get("template")
            or raw.get("code_template")
        )

        learning_objective = self._clean_optional_text(
            raw.get("learning_objective")
        )

        function_name = self._clean_optional_text(
            raw.get("function_name")
            or raw.get("entry_point")
            or raw.get("target_function")
        )

        language = self._clean_text(
            raw.get("language")
            or raw.get("programming_language")
            or self.DEFAULT_LANGUAGE
        )

        difficulty = self._normalize_difficulty(
            raw.get("difficulty")
            or raw.get("level")
        )

        learning_objectives = self._normalize_string_list(
            raw.get("learning_objectives")
            or raw.get("objectives")
            or []
        )

        concepts = self._normalize_concepts(
            raw.get("concepts")
            or raw.get("skills")
            or raw.get("topics")
            or raw.get("tags")
            or []
        )

        constraints = self._normalize_string_list(
            raw.get("constraints")
            or raw.get("rules")
            or []
        )

        visible_examples = self._normalize_tests(
            raw.get("visible_examples")
            or raw.get("examples")
            or raw.get("sample_tests")
            or []
        )

        hidden_tests = self._normalize_tests(
            raw.get("hidden_tests")
            or raw.get("tests")
            or raw.get("test_cases")
            or []
        )

        reference_solution = self._clean_optional_text(
            raw.get("reference_solution")
            or raw.get("solution")
            or raw.get("accepted_answer")
        )

        normalized_source = self._clean_text(
            source
            or raw.get("source")
            or self.DEFAULT_SOURCE
        )

        source_url = self._clean_optional_text(
            raw.get("source_url")
            or raw.get("url")
        )

        quality_score = self._normalize_quality_score(
            raw.get("quality_score")
        )

        is_validated = bool(
            raw.get(
                "is_validated",
                False
            )
        )

        max_hint_level = self._normalize_hint_level(
            raw.get(
                "max_hint_level",
                self.DEFAULT_MAX_HINT_LEVEL
            )
        )

        course_id = raw.get("course_id")

        return {
            "title": title,
            "description": description,
            "starter_code": starter_code,

            "learning_objective":
                learning_objective,

            "function_name":
                function_name,

            "language":
                language,

            "difficulty":
                difficulty,

            "learning_objectives":
                learning_objectives,

            "concepts":
                concepts,

            "constraints":
                constraints,

            "visible_examples":
                visible_examples,

            "hidden_tests":
                hidden_tests,

            "reference_solution":
                reference_solution,

            "source":
                normalized_source,

            "source_url":
                source_url,

            "quality_score":
                quality_score,

            "is_validated":
                is_validated,

            "max_hint_level":
                max_hint_level,

            "course_id":
                course_id
        }

    def validate(
        self,
        assignment: dict[str, Any]
    ) -> dict[str, Any]:
        """
        Lightweight validation for normalized assignments.

        Returns:
        {
            "valid": bool,
            "errors": [...],
            "warnings": [...]
        }
        """

        errors: list[str] = []
        warnings: list[str] = []

        if not assignment.get("title"):
            errors.append(
                "title is required"
            )

        if not assignment.get("description"):
            errors.append(
                "description is required"
            )

        if not assignment.get("language"):
            errors.append(
                "language is required"
            )

        function_name = assignment.get(
            "function_name"
        )

        hidden_tests = (
            assignment.get(
                "hidden_tests"
            )
            or
            []
        )

        if not function_name:
            warnings.append(
                "function_name is missing; "
                "automatic code execution cannot run."
            )

        if not hidden_tests:
            warnings.append(
                "hidden_tests are missing; "
                "automatic correctness checking is limited."
            )

        for index, test_case in enumerate(
            hidden_tests,
            start=1
        ):
            if not isinstance(
                test_case,
                dict
            ):
                errors.append(
                    f"hidden test {index} must be an object"
                )
                continue

            if "input" not in test_case:
                errors.append(
                    f"hidden test {index} is missing input"
                )

            if "expected" not in test_case:
                errors.append(
                    f"hidden test {index} is missing expected"
                )

            if (
                "input" in test_case
                and
                not isinstance(
                    test_case["input"],
                    list
                )
            ):
                errors.append(
                    f"hidden test {index} input must be a list "
                    "of function arguments"
                )

        if not assignment.get("concepts"):
            warnings.append(
                "concepts are missing; "
                "concept-level mastery will be less precise."
            )

        if not assignment.get(
            "reference_solution"
        ):
            warnings.append(
                "reference_solution is missing."
            )

        return {
            "valid":
                len(errors) == 0,

            "errors":
                errors,

            "warnings":
                warnings
        }

    # ======================================================
    # Helpers
    # ======================================================

    @staticmethod
    def _clean_text(
        value: Any
    ) -> str:
        if value is None:
            return ""

        return str(
            value
        ).strip()

    @staticmethod
    def _clean_optional_text(
        value: Any
    ) -> str | None:
        if value is None:
            return None

        text = str(
            value
        ).strip()

        return (
            text
            if text
            else None
        )

    @staticmethod
    def _normalize_string_list(
        value: Any
    ) -> list[str]:

        if value is None:
            return []

        if isinstance(
            value,
            str
        ):
            value = [
                value
            ]

        if not isinstance(
            value,
            list
        ):
            return [
                str(
                    value
                ).strip()
            ]

        result: list[str] = []

        for item in value:
            text = str(
                item
            ).strip()

            if (
                text
                and
                text not in result
            ):
                result.append(
                    text
                )

        return result

    def _normalize_concepts(
        self,
        value: Any
    ) -> list[str]:

        concepts = self._normalize_string_list(
            value
        )

        normalized: list[str] = []

        for concept in concepts:
            key = (
                concept
                .strip()
                .lower()
                .replace(
                    " ",
                    "_"
                )
                .replace(
                    "-",
                    "_"
                )
            )

            canonical = (
                self.CONCEPT_ALIASES.get(
                    key,
                    key
                )
            )

            if (
                canonical
                and
                canonical not in normalized
            ):
                normalized.append(
                    canonical
                )

        return normalized

    @staticmethod
    def _normalize_difficulty(
        value: Any
    ) -> str | None:

        if value is None:
            return None

        text = str(
            value
        ).strip().lower()

        aliases = {
            "beginner": "easy",
            "basic": "easy",
            "easy": "easy",

            "intermediate": "medium",
            "moderate": "medium",
            "medium": "medium",

            "advanced": "hard",
            "difficult": "hard",
            "hard": "hard"
        }

        return aliases.get(
            text,
            text
        )

    @staticmethod
    def _normalize_tests(
        value: Any
    ) -> list[dict[str, Any]]:

        if not isinstance(
            value,
            list
        ):
            return []

        result: list[dict[str, Any]] = []

        for item in value:
            if not isinstance(
                item,
                dict
            ):
                continue

            input_value = (
                item.get("input")
                if "input" in item
                else
                item.get("args")
            )

            expected_value = (
                item.get("expected")
                if "expected" in item
                else
                item.get("output")
            )

            if input_value is None:
                continue

            # Canonical format:
            # input = list of function arguments.
            if not isinstance(
                input_value,
                list
            ):
                input_value = [
                    input_value
                ]

            result.append({
                "input":
                    input_value,

                "expected":
                    expected_value
            })

        return result

    @staticmethod
    def _normalize_quality_score(
        value: Any
    ) -> float | None:

        if value is None:
            return None

        try:
            score = float(
                value
            )

        except (
            TypeError,
            ValueError
        ):
            return None

        return max(
            0.0,
            min(
                1.0,
                score
            )
        )

    @classmethod
    def _normalize_hint_level(
        cls,
        value: Any
    ) -> int:

        try:
            hint_level = int(
                value
            )

        except (
            TypeError,
            ValueError
        ):
            return (
                cls.DEFAULT_MAX_HINT_LEVEL
            )

        return max(
            0,
            hint_level
        )


assignment_normalizer = AssignmentNormalizer()
