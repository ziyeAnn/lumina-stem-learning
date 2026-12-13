#!/usr/bin/env python3
"""
Recover the most recent completed 25 x 3 x 3 base benchmark from SQLite.

Use this after a run finished all [BASE 75/75] calls but failed while
writing CSV files. The tutoring comparison function already committed
ExperimentLog rows to SQLite, so the expensive LLM calls do not need
to be repeated.

Run from backend/:
    python scripts/recover_latest_base_experiment.py

Default recovery target:
    latest 225 comparison logs for the dedicated experiment student
    across [EXP] assignments.
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database.db import SessionLocal
from database import models

EXPERIMENT_STUDENT_EMAIL = "controlled-eval@local.test"
METHODS = ["rule_based", "single_llm", "personalized_pomdp"]


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)

    if not rows:
        path.write_text("", encoding="utf-8")
        return

    fields = []
    for row in rows:
        for key in row:
            if key not in fields:
                fields.append(key)

    with path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def mean_or_none(values):
    clean = []
    for value in values:
        if value is None:
            continue
        try:
            clean.append(float(value))
        except (TypeError, ValueError):
            pass
    return sum(clean) / len(clean) if clean else None


def pct_or_none(values):
    clean = [bool(v) for v in values if v is not None]
    if not clean:
        return None
    return 100.0 * sum(1 for v in clean if v) / len(clean)


def load_cases(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def scenario_lookup(pack):
    lookup = {}
    title_to_task = {}

    for task in pack["tasks"]:
        title_to_task[f"[EXP] {task['title']}"] = task["task_key"]

    for s in pack["base_scenarios"]:
        key = (
            s["task_key"],
            round(float(s["pause_time"]), 6),
            int(s["error_count"])
        )
        lookup[key] = s

    return lookup, title_to_task


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--logs", type=int, default=225)
    parser.add_argument("--data", default=None)
    parser.add_argument("--output-dir", default=None)
    args = parser.parse_args()

    data_path = (
        Path(args.data).expanduser().resolve()
        if args.data
        else BACKEND_DIR / "experiment_data" / "controlled_experiment_cases.json"
    )

    if not data_path.exists():
        raise SystemExit(f"Experiment JSON not found: {data_path}")

    pack = load_cases(data_path)
    scenario_by_condition, title_to_task = scenario_lookup(pack)

    output_dir = (
        Path(args.output_dir).expanduser().resolve()
        if args.output_dir
        else (
            BACKEND_DIR
            / "experiment_results"
            / f"recovered_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        )
    )
    output_dir.mkdir(parents=True, exist_ok=True)

    db = SessionLocal()

    try:
        student = (
            db.query(models.Student)
            .filter(models.Student.email == EXPERIMENT_STUDENT_EMAIL)
            .first()
        )
        if not student:
            raise SystemExit("Dedicated experiment student was not found.")

        exp_assignments = (
            db.query(models.Assignment)
            .filter(models.Assignment.title.like("[EXP] %"))
            .all()
        )
        assignment_by_id = {a.id: a for a in exp_assignments}
        assignment_ids = list(assignment_by_id)

        if not assignment_ids:
            raise SystemExit("No [EXP] assignments found.")

        logs_desc = (
            db.query(models.ExperimentLog)
            .filter(models.ExperimentLog.student_id == student.id)
            .filter(models.ExperimentLog.assignment_id.in_(assignment_ids))
            .filter(models.ExperimentLog.episode_id.is_(None))
            .filter(models.ExperimentLog.model_variant.in_(METHODS))
            .order_by(models.ExperimentLog.id.desc())
            .limit(args.logs)
            .all()
        )

        if len(logs_desc) < args.logs:
            print(
                f"[WARN] Requested {args.logs} logs but found only "
                f"{len(logs_desc)}."
            )

        logs = list(reversed(logs_desc))

        variant_counts = Counter(log.model_variant for log in logs)
        print("Recovered logs:", len(logs))
        print("Variant counts:", dict(variant_counts))

        # Convert raw DB logs into method-level rows.
        method_rows = []
        for log in logs:
            assignment = assignment_by_id.get(log.assignment_id)
            if assignment is None:
                continue

            task_key = title_to_task.get(assignment.title)
            condition_key = (
                task_key,
                round(float(log.pause_time or 0.0), 6),
                int(log.error_count or 0)
            )
            scenario = scenario_by_condition.get(condition_key, {})

            if log.model_variant == "single_llm":
                traceable = False
                structural = None
            else:
                traceable = True
                structural = (
                    None
                    if log.hint_level is None or log.teacher_max_hint_level is None
                    else float(log.hint_level) <= float(log.teacher_max_hint_level)
                )

            method_rows.append({
                "experiment_log_id": log.id,
                "created_at": log.created_at.isoformat() if log.created_at else None,
                "scenario_id": scenario.get("scenario_id"),
                "task_key": task_key,
                "scenario_name": scenario.get("scenario_name"),
                "method": log.model_variant,
                "assignment_id": log.assignment_id,
                "pause_time": log.pause_time,
                "error_count": log.error_count,
                "confusion_level": log.confusion_level,
                "mastery_score": log.mastery_score,
                "actual_misconception": log.misconception,
                "expected_misconception": scenario.get("expected_misconception"),
                "expected_pedagogy": scenario.get("expected_pedagogy"),
                "strategy": log.pedagogy_strategy,
                "hint_level": log.hint_level,
                "answer_policy": log.answer_policy,
                "teacher_max_hint_level": log.teacher_max_hint_level,
                "teacher_policy_limited": log.teacher_policy_limited,
                "most_likely_state": log.most_likely_state,
                "belief_entropy": log.belief_entropy,
                "decision_traceable": traceable,
                "structural_policy_compliant": structural,
                "llm_used": log.llm_used,
                "prompt_tokens": log.prompt_tokens,
                "completion_tokens": log.completion_tokens,
                "total_tokens": log.total_tokens,
                "llm_latency_ms": log.llm_latency_ms,
                "total_latency_ms": log.total_latency_ms,
                "response_length_chars": log.response_length_chars,
                "tutor_response": log.tutor_response
            })

        # Assign repeat numbers by scenario + method in chronological order.
        seen = defaultdict(int)
        for row in method_rows:
            key = (row["scenario_id"], row["method"])
            seen[key] += 1
            row["repeat"] = seen[key]

        # Build one call-level row from each POMDP method row.
        call_rows = []
        for row in method_rows:
            if row["method"] != "personalized_pomdp":
                continue

            call_rows.append({
                "scenario_id": row["scenario_id"],
                "task_key": row["task_key"],
                "scenario_name": row["scenario_name"],
                "repeat": row["repeat"],
                "pause_time": row["pause_time"],
                "error_count": row["error_count"],
                "confusion_level": row["confusion_level"],
                "mastery_score": row["mastery_score"],
                "actual_misconception": row["actual_misconception"],
                "pomdp_strategy": row["strategy"],
                "pomdp_hint_level": row["hint_level"],
                "pomdp_answer_policy": row["answer_policy"],
                "pomdp_state": row["most_likely_state"],
                "pomdp_belief_entropy": row["belief_entropy"]
            })

        grouped = defaultdict(list)
        for row in method_rows:
            grouped[row["method"]].append(row)

        method_summary = []
        for method in METHODS:
            group = grouped.get(method, [])
            method_summary.append({
                "method": method,
                "n": len(group),
                "decision_traceability_rate_pct":
                    pct_or_none([r["decision_traceable"] for r in group]),
                "structural_policy_compliance_pct":
                    pct_or_none([r["structural_policy_compliant"] for r in group]),
                "mean_total_latency_ms":
                    mean_or_none([r["total_latency_ms"] for r in group]),
                "mean_llm_latency_ms":
                    mean_or_none([r["llm_latency_ms"] for r in group]),
                "mean_prompt_tokens":
                    mean_or_none([r["prompt_tokens"] for r in group]),
                "mean_completion_tokens":
                    mean_or_none([r["completion_tokens"] for r in group]),
                "mean_total_tokens":
                    mean_or_none([r["total_tokens"] for r in group]),
                "mean_response_length_chars":
                    mean_or_none([r["response_length_chars"] for r in group])
            })

        pomdp_rows = [r for r in method_rows if r["method"] == "personalized_pomdp"]
        strategy_counts = Counter((r["strategy"] or "None") for r in pomdp_rows)
        strategy_distribution = [
            {
                "strategy": strategy,
                "count": count,
                "percentage": 100.0 * count / len(pomdp_rows) if pomdp_rows else 0.0
            }
            for strategy, count in sorted(strategy_counts.items())
        ]

        write_csv(output_dir / "call_level_results.csv", call_rows)
        write_csv(output_dir / "method_level_results.csv", method_rows)
        write_csv(output_dir / "method_summary.csv", method_summary)
        write_csv(output_dir / "strategy_distribution.csv", strategy_distribution)

        summary = {
            "recovered_at": datetime.now().isoformat(),
            "source": "experiment_logs table",
            "requested_latest_logs": args.logs,
            "recovered_logs": len(logs),
            "variant_counts": dict(variant_counts),
            "call_level_rows": len(call_rows),
            "method_level_rows": len(method_rows),
            "method_summary": method_summary,
            "strategy_distribution": strategy_distribution,
            "note": (
                "Recovered from committed ExperimentLog rows after the "
                "runner completed all expensive LLM calls but failed while "
                "writing CSV files."
            )
        }

        (output_dir / "run_summary.json").write_text(
            json.dumps(summary, indent=2, ensure_ascii=False),
            encoding="utf-8"
        )

        print("Recovered call-level rows:", len(call_rows))
        print("Recovered method-level rows:", len(method_rows))
        print("Saved to:", output_dir)

    finally:
        db.close()


if __name__ == "__main__":
    main()
