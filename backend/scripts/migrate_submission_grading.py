"""One-time SQLite migration for submission grading fields.
Run from backend/: python scripts/migrate_submission_grading.py
"""
from pathlib import Path
import sqlite3

DB_PATH = Path(__file__).resolve().parents[1] / "agentic_tutor.db"


def main():
    if not DB_PATH.exists():
        raise SystemExit(f"Database not found: {DB_PATH}")

    connection = sqlite3.connect(DB_PATH)
    try:
        columns = {
            row[1]
            for row in connection.execute(
                "PRAGMA table_info(submissions)"
            ).fetchall()
        }

        migrations = [
            ("score", "ALTER TABLE submissions ADD COLUMN score REAL"),
            ("teacher_feedback", "ALTER TABLE submissions ADD COLUMN teacher_feedback TEXT"),
            ("graded_at", "ALTER TABLE submissions ADD COLUMN graded_at DATETIME"),
        ]

        for name, sql in migrations:
            if name in columns:
                print(f"[skip] {name} already exists")
                continue
            connection.execute(sql)
            print(f"[added] {name}")

        connection.commit()
        print("Submission grading migration complete.")
    finally:
        connection.close()


if __name__ == "__main__":
    main()
