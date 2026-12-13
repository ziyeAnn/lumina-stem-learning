from __future__ import annotations

import html
import json
import os
import re
import time
from pathlib import Path
from typing import Any

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


class StackOverflowCrawler:
    """
    Efficient Stack Exchange API crawler for Python questions.

    Design goals:
    - fetch questions in pages of up to 100;
    - batch accepted-answer lookup (up to 100 answer IDs per request);
    - respect Stack Exchange `backoff`;
    - retry transient 429/5xx failures;
    - tolerate individual missing/deleted answers;
    - checkpoint the JSON file after every page;
    - expose quota information;
    - never issue one answer request per question.

    The output remains compatible with the existing importer pipeline.
    """

    BASE_URL = "https://api.stackexchange.com/2.3"
    MAX_PAGE_SIZE = 100
    MAX_IDS_PER_REQUEST = 100

    def __init__(
        self,
        site: str = "stackoverflow",
        timeout_seconds: float = 30.0,
        api_key: str | None = None,
    ) -> None:
        self.site = site
        self.timeout_seconds = timeout_seconds

        # Optional. You can set:
        # export STACKEXCHANGE_KEY="..."
        self.api_key = (
            api_key
            or os.getenv("STACKEXCHANGE_KEY")
            or None
        )

        self.session = requests.Session()

        retry = Retry(
            total=4,
            connect=4,
            read=4,
            status=4,
            backoff_factor=1.0,
            status_forcelist=(
                429,
                500,
                502,
                503,
                504,
            ),
            allowed_methods=frozenset(
                {"GET"}
            ),
            raise_on_status=False,
            respect_retry_after_header=True,
        )

        adapter = HTTPAdapter(
            max_retries=retry,
            pool_connections=4,
            pool_maxsize=4,
        )

        self.session.mount(
            "https://",
            adapter,
        )

        self.last_quota_remaining: int | None = None
        self.last_quota_max: int | None = None

        # Populated when the API returns a throttle/backoff-style error.
        self.last_error_name: str | None = None
        self.last_error_message: str | None = None
        self.throttle_wait_seconds: int | None = None

    def fetch_python_questions(
        self,
        *,
        max_questions: int = 500,
        min_score: int = 3,
        require_accepted: bool = True,
        output_path: str | Path = "stackoverflow_python_questions.json",
        tag: str = "python",
    ) -> dict[str, Any]:
        """
        Fetch up to `max_questions` Stack Overflow questions.

        For 500 questions this normally needs roughly:
            5 question requests
          + 5 accepted-answer batch requests

        instead of ~500 answer requests.
        """

        if max_questions <= 0:
            raise ValueError(
                "max_questions must be greater than 0."
            )

        output_path = Path(
            output_path
        )

        collected: list[dict[str, Any]] = []
        seen_question_ids: set[str] = set()
        failed_answer_ids: list[int] = []

        page = 1
        page_size = min(
            self.MAX_PAGE_SIZE,
            max_questions,
        )

        while (
            len(collected)
            < max_questions
        ):
            print(
                f"[questions] page={page} "
                f"collected={len(collected)}/{max_questions}"
            )

            params: dict[str, Any] = {
                "site": self.site,
                "tagged": tag,
                "sort": "votes",
                "order": "desc",
                "pagesize": page_size,
                "page": page,
                "filter": "withbody",
                "answers": 1,
                "min": min_score,
            }

            if require_accepted:
                params["accepted"] = "true"

            data = self._get_json(
                "/search/advanced",
                params=params,
            )

            if data is None:
                if self.throttle_wait_seconds is not None:
                    hours = self.throttle_wait_seconds / 3600
                    print(
                        "[throttle] Stack Exchange asked us to stop. "
                        f"Try again in about {self.throttle_wait_seconds} seconds "
                        f"(~{hours:.1f} hours)."
                    )

                if not collected:
                    print(
                        "[preserve] No new questions were collected, "
                        "so the existing JSON file will NOT be overwritten."
                    )

                    existing = self._load_existing_output(
                        output_path
                    )

                    if existing is not None:
                        return existing

                    return self._build_output(
                        tag=tag,
                        items=[],
                        failed_answer_ids=[],
                    )

                print(
                    "[checkpoint] Request failed after partial progress. "
                    "Keeping the questions already saved."
                )
                break

            raw_questions = (
                data.get("items")
                or []
            )

            if not raw_questions:
                break

            # ----------------------------------------------
            # Batch fetch accepted answers for this page.
            # ----------------------------------------------

            accepted_ids = [
                int(q["accepted_answer_id"])
                for q in raw_questions
                if q.get(
                    "accepted_answer_id"
                )
            ]

            answer_map, failed_ids = (
                self._fetch_answers_batch(
                    accepted_ids
                )
            )

            failed_answer_ids.extend(
                failed_ids
            )

            for question in raw_questions:

                normalized = (
                    self._normalize_question(
                        question=question,
                        answer_map=answer_map,
                    )
                )

                if normalized is None:
                    continue

                question_id = str(
                    normalized[
                        "source_external_id"
                    ]
                )

                if (
                    question_id
                    in seen_question_ids
                ):
                    continue

                seen_question_ids.add(
                    question_id
                )

                collected.append(
                    normalized
                )

                if (
                    len(collected)
                    >= max_questions
                ):
                    break

            self._save_output(
                output_path=output_path,
                tag=tag,
                items=collected,
                failed_answer_ids=(
                    failed_answer_ids
                ),
            )

            print(
                f"[saved] {len(collected)} questions "
                f"| quota={self._quota_text()}"
            )

            if (
                len(collected)
                >= max_questions
            ):
                break

            if not data.get(
                "has_more",
                False,
            ):
                break

            page += 1

        result = self._build_output(
            tag=tag,
            items=collected,
            failed_answer_ids=(
                failed_answer_ids
            ),
        )

        # If we reached here, at least one page succeeded or there was
        # simply no more data. Writing is safe because useful progress exists.
        if collected:
            output_path.write_text(
                json.dumps(
                    result,
                    ensure_ascii=False,
                    indent=2,
                ),
                encoding="utf-8",
            )

            print(
                f"[done] saved {len(collected)} questions "
                f"to {output_path}"
            )
        else:
            print(
                "[done] no new questions collected; "
                "existing output was preserved."
            )

        if failed_answer_ids:
            print(
                "[note] Some accepted answers were unavailable; "
                "their questions were still retained with "
                "accepted_answer=null."
            )

        return result

    def _fetch_answers_batch(
        self,
        answer_ids: list[int],
    ) -> tuple[
        dict[int, str],
        list[int],
    ]:
        """
        Fetch accepted answers in batches of <=100 IDs.

        A failed batch is retried once in smaller chunks so that one bad
        or unavailable ID does not discard the whole page.
        """

        if not answer_ids:
            return {}, []

        # Preserve order while removing duplicates.
        unique_ids = list(
            dict.fromkeys(
                answer_ids
            )
        )

        answer_map: dict[int, str] = {}
        failed_ids: list[int] = []

        for start in range(
            0,
            len(unique_ids),
            self.MAX_IDS_PER_REQUEST,
        ):
            chunk = unique_ids[
                start:
                start + self.MAX_IDS_PER_REQUEST
            ]

            fetched = (
                self._fetch_answer_chunk(
                    chunk
                )
            )

            if fetched is not None:
                answer_map.update(
                    fetched
                )

                # Missing IDs are not fatal: answers may have been
                # removed or become unavailable between requests.
                missing = [
                    answer_id
                    for answer_id in chunk
                    if answer_id
                    not in fetched
                ]

                if missing:
                    print(
                        "[answers] requested "
                        f"{len(chunk)}, received "
                        f"{len(fetched)}, missing "
                        f"{len(missing)}"
                    )

                failed_ids.extend(
                    missing
                )
                continue

            # If the large request itself failed, split it into
            # smaller chunks to isolate problematic IDs.
            smaller_size = 20

            for small_start in range(
                0,
                len(chunk),
                smaller_size,
            ):
                small_chunk = chunk[
                    small_start:
                    small_start + smaller_size
                ]

                smaller_result = (
                    self._fetch_answer_chunk(
                        small_chunk
                    )
                )

                if (
                    smaller_result
                    is None
                ):
                    failed_ids.extend(
                        small_chunk
                    )
                    continue

                answer_map.update(
                    smaller_result
                )

                missing = [
                    answer_id
                    for answer_id
                    in small_chunk
                    if answer_id
                    not in smaller_result
                ]

                failed_ids.extend(
                    missing
                )

        return (
            answer_map,
            list(
                dict.fromkeys(
                    failed_ids
                )
            ),
        )

    def _fetch_answer_chunk(
        self,
        answer_ids: list[int],
    ) -> dict[int, str] | None:

        if not answer_ids:
            return {}

        ids = ";".join(
            str(answer_id)
            for answer_id in answer_ids
        )

        data = self._get_json(
            f"/answers/{ids}",
            params={
                "site": self.site,
                "filter": "withbody",

                # IMPORTANT:
                # Stack Exchange defaults to a smaller page size.
                # Since this endpoint can receive up to 100 answer IDs,
                # explicitly request all 100 results in one response.
                "pagesize": 100,
                "page": 1,
            },
            tolerate_client_error=True,
        )

        if data is None:
            return None

        result: dict[int, str] = {}

        for answer in (
            data.get("items")
            or []
        ):
            answer_id = answer.get(
                "answer_id"
            )

            body = answer.get(
                "body"
            )

            if (
                answer_id is None
                or body is None
            ):
                continue

            result[
                int(answer_id)
            ] = body

        return result

    def _get_json(
        self,
        path: str,
        *,
        params: dict[str, Any],
        tolerate_client_error: bool = False,
    ) -> dict[str, Any] | None:
        """
        Centralized API request handling.

        Handles:
        - optional API key;
        - JSON API errors;
        - quota tracking;
        - mandatory Stack Exchange backoff;
        - transient server failures;
        - nonfatal 4xx failures for answer batches.
        """

        request_params = dict(
            params
        )

        if self.api_key:
            request_params[
                "key"
            ] = self.api_key

        url = (
            f"{self.BASE_URL}{path}"
        )

        try:
            response = self.session.get(
                url,
                params=request_params,
                timeout=self.timeout_seconds,
            )

        except requests.RequestException as exc:
            print(
                f"[network warning] {path}: {exc}"
            )
            return None

        try:
            payload = response.json()
        except ValueError:
            payload = None

        if isinstance(
            payload,
            dict,
        ):
            quota_remaining = payload.get(
                "quota_remaining"
            )

            quota_max = payload.get(
                "quota_max"
            )

            if quota_remaining is not None:
                self.last_quota_remaining = int(
                    quota_remaining
                )

            if quota_max is not None:
                self.last_quota_max = int(
                    quota_max
                )

        # API-level error details are more useful than a generic
        # requests.raise_for_status() message.
        if (
            response.status_code
            >= 400
        ):
            error_name = (
                payload.get("error_name")
                if isinstance(
                    payload,
                    dict,
                )
                else None
            )

            error_message = (
                payload.get("error_message")
                if isinstance(
                    payload,
                    dict,
                )
                else None
            )

            self.last_error_name = error_name
            self.last_error_message = error_message

            # Stack Exchange sometimes reports throttle timing inside
            # error_message rather than the normal `backoff` field.
            if (
                error_name == "throttle_violation"
                and isinstance(
                    error_message,
                    str,
                )
            ):
                match = re.search(
                    r"(\d+)\s+seconds",
                    error_message,
                    flags=re.IGNORECASE,
                )

                if match:
                    self.throttle_wait_seconds = int(
                        match.group(1)
                    )

            print(
                f"[API warning] HTTP "
                f"{response.status_code} "
                f"{path}"
                + (
                    f" | {error_name}: "
                    f"{error_message}"
                    if (
                        error_name
                        or error_message
                    )
                    else ""
                )
            )

            if (
                tolerate_client_error
                and
                400
                <= response.status_code
                < 500
            ):
                return None

            # For crawler robustness, do not destroy already collected
            # data even if a request still fails after HTTP retries.
            return None

        if not isinstance(
            payload,
            dict,
        ):
            print(
                f"[API warning] Invalid JSON "
                f"from {path}"
            )
            return None

        self.last_error_name = None
        self.last_error_message = None
        self.throttle_wait_seconds = None

        backoff = payload.get(
            "backoff"
        )

        if backoff:
            wait_seconds = (
                float(backoff)
                + 0.25
            )

            print(
                f"[backoff] waiting "
                f"{wait_seconds:.2f}s"
            )

            time.sleep(
                wait_seconds
            )

        # Stop well before exhausting the daily quota.
        if (
            self.last_quota_remaining
            is not None
            and
            self.last_quota_remaining
            <= 5
        ):
            raise RuntimeError(
                "Stack Exchange API quota is nearly exhausted "
                f"({self.last_quota_remaining} remaining). "
                "The crawler stopped to avoid consuming the final quota."
            )

        return payload

    def _normalize_question(
        self,
        *,
        question: dict[str, Any],
        answer_map: dict[int, str],
    ) -> dict[str, Any] | None:

        question_id = question.get(
            "question_id"
        )

        title = question.get(
            "title"
        )

        body = question.get(
            "body"
        )

        if (
            question_id is None
            or not title
            or not body
        ):
            return None

        accepted_answer_id = (
            question.get(
                "accepted_answer_id"
            )
        )

        accepted_answer_body = None

        if accepted_answer_id:
            accepted_answer_body = (
                answer_map.get(
                    int(
                        accepted_answer_id
                    )
                )
            )

        return {
            "source":
                "stackoverflow",

            "source_external_id":
                str(
                    question_id
                ),

            "source_url":
                question.get(
                    "link"
                ),

            "title":
                html.unescape(
                    str(title)
                ),

            "description":
                self._strip_html(
                    str(body)
                ),

            "accepted_answer":
                (
                    self._strip_html(
                        accepted_answer_body
                    )
                    if accepted_answer_body
                    else None
                ),

            "tags":
                question.get(
                    "tags"
                )
                or
                [],

            "score":
                question.get(
                    "score"
                ),

            "answer_count":
                question.get(
                    "answer_count"
                ),

            "is_answered":
                question.get(
                    "is_answered"
                ),

            "accepted_answer_id":
                accepted_answer_id,

            "creation_date":
                question.get(
                    "creation_date"
                ),

            "last_activity_date":
                question.get(
                    "last_activity_date"
                ),

            # Leave classification to importer.py.
            "question_type":
                None,

            "language":
                "Python",

            "is_validated":
                False,
        }

    def _load_existing_output(
        self,
        output_path: Path,
    ) -> dict[str, Any] | None:
        """
        Load an existing crawl result without modifying it.

        Used when the very first API request is throttled or otherwise fails.
        """

        if not output_path.exists():
            return None

        try:
            data = json.loads(
                output_path.read_text(
                    encoding="utf-8"
                )
            )
        except (
            OSError,
            json.JSONDecodeError,
        ):
            print(
                "[warning] Existing output file could not be read, "
                "but it was still left untouched."
            )
            return None

        if not isinstance(
            data,
            dict,
        ):
            return None

        print(
            "[preserve] Existing file retained with "
            f"{data.get('count', 'unknown')} questions."
        )

        return data

    def _save_output(
        self,
        *,
        output_path: Path,
        tag: str,
        items: list[dict[str, Any]],
        failed_answer_ids: list[int],
    ) -> None:

        output = self._build_output(
            tag=tag,
            items=items,
            failed_answer_ids=(
                failed_answer_ids
            ),
        )

        temp_path = (
            output_path.with_suffix(
                output_path.suffix
                + ".tmp"
            )
        )

        temp_path.write_text(
            json.dumps(
                output,
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )

        # Atomic-ish replacement prevents a half-written JSON file.
        temp_path.replace(
            output_path
        )

    def _build_output(
        self,
        *,
        tag: str,
        items: list[dict[str, Any]],
        failed_answer_ids: list[int],
    ) -> dict[str, Any]:

        return {
            "source":
                "stackoverflow",

            "tag":
                tag,

            "count":
                len(items),

            "quota_remaining":
                self.last_quota_remaining,

            "quota_max":
                self.last_quota_max,

            "accepted_answer_fetch_failures":
                len(
                    set(
                        failed_answer_ids
                    )
                ),

            "failed_answer_ids":
                list(
                    dict.fromkeys(
                        failed_answer_ids
                    )
                ),

            "items":
                items,
        }

    def _quota_text(
        self,
    ) -> str:

        if (
            self.last_quota_remaining
            is None
        ):
            return "unknown"

        if (
            self.last_quota_max
            is None
        ):
            return str(
                self.last_quota_remaining
            )

        return (
            f"{self.last_quota_remaining}"
            f"/{self.last_quota_max}"
        )

    @staticmethod
    def _strip_html(
        value: str,
    ) -> str:
        """
        Dependency-light HTML-to-text cleanup while preserving code blocks.
        """

        if not value:
            return ""

        text = re.sub(
            r"<pre><code>(.*?)</code></pre>",
            lambda match: (
                "\nCODE:\n"
                + html.unescape(
                    match.group(1)
                )
                + "\n"
            ),
            value,
            flags=(
                re.DOTALL
                | re.IGNORECASE
            ),
        )

        text = re.sub(
            r"<br\s*/?>",
            "\n",
            text,
            flags=re.IGNORECASE,
        )

        text = re.sub(
            r"</p\s*>",
            "\n\n",
            text,
            flags=re.IGNORECASE,
        )

        text = re.sub(
            r"<li\s*>",
            "\n- ",
            text,
            flags=re.IGNORECASE,
        )

        text = re.sub(
            r"<[^>]+>",
            " ",
            text,
        )

        text = html.unescape(
            text
        )

        text = re.sub(
            r"[ \t]+",
            " ",
            text,
        )

        text = re.sub(
            r" *\n *",
            "\n",
            text,
        )

        text = re.sub(
            r"\n{3,}",
            "\n\n",
            text,
        )

        return text.strip()


stack_overflow_crawler = StackOverflowCrawler()