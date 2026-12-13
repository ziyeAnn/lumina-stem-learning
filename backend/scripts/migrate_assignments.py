"""
SQLite migration for the normalized Assignment schema.

Run from the backend directory:

    python scripts/migrate_assignments.py

What it does:
1. Confirms the database is SQLite.
2. Backs up the current database file.
3. Checks the existing `assignments` table.
4. Adds only missing columns.
5. Leaves existing rows and all other tables untouched.
6. Can be run more than once safely.
"""

from __future__ import annotations

import shutil
import sys
from datetime import datetime
from pathlib import Path

from sqlalchemy import inspect, text


# ----------------------------------------------------------
# Make backend/ importable even when this file lives in
# backend/scripts/.
# ----------------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parents[1]

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


from database.db import engine  # noqa: E402


TABLE_NAME = "assignments"


# ----------------------------------------------------------
# SQLite column definitions for the fields added in Phase 1.
#
# JSON is supported by SQLAlchemy on SQLite and is stored in
# SQLite-compatible JSON text form.
#
# Existing rows need defaults for newly-added NOT NULL fields.
# ----------------------------------------------------------

NEW_COLUMNS: dict[str, str] = {
    "function_name": "VARCHAR",
    "language": "VARCHAR NOT NULL DEFAULT 'Python'",
    "difficulty": "VARCHAR",

    "learning_objectives": "JSON NOT NULL DEFAULT '[]'",
    "concepts": "JSON NOT NULL DEFAULT '[]'",
    "constraints": "JSON NOT NULL DEFAULT '[]'",
    "visible_examples": "JSON NOT NULL DEFAULT '[]'",
    "hidden_tests": "JSON NOT NULL DEFAULT '[]'",

    "reference_solution": "TEXT",

    "source": "VARCHAR NOT NULL DEFAULT 'teacher'",
    "source_url": "TEXT",
    "quality_score": "FLOAT",
    "is_validated": "BOOLEAN NOT NULL DEFAULT 0",
}


def get_sqlite_database_path() -> Path:
    """
    Resolve the SQLite file actually used by SQLAlchemy.

    db.py currently uses:
        sqlite:///./agentic_tutor.db

    A relative SQLite path is resolved relative to the process'
    current working directory, so run this migration from backend/.
    """

    database_name = engine.url.database

    if not database_name:
        raise RuntimeError(
            "Could not determine the SQLite database file from engine.url."
        )

    database_path = Path(database_name)

    if not database_path.is_absolute():
        database_path = (Path.cwd() / database_path).resolve()

    return database_path


def backup_database(database_path: Path) -> Path:
    """
    Create a timestamped database backup before changing the schema.
    """

    if not database_path.exists():
        raise FileNotFoundError(
            f"Database file does not exist: {database_path}"
        )

    backup_dir = database_path.parent / "db_backups"
    backup_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    backup_path = (
        backup_dir
        / f"{database_path.stem}_before_assignment_migration_{timestamp}"
          f"{database_path.suffix}"
    )

    shutil.copy2(
        database_path,
        backup_path
    )

    return backup_path


def get_existing_columns() -> set[str]:
    """
    Return the current column names in the assignments table.
    """

    inspector = inspect(engine)

    table_names = inspector.get_table_names()

    if TABLE_NAME not in table_names:
        raise RuntimeError(
            f"Table '{TABLE_NAME}' does not exist. "
            "Start the backend once so SQLAlchemy can create the base tables, "
            "then run this migration again."
        )

    return {
        column["name"]
        for column in inspector.get_columns(TABLE_NAME)
    }


def migrate_assignments() -> None:
    """
    Add all missing Assignment columns.

    This migration is idempotent:
    if a column already exists, it is skipped.
    """

    if engine.dialect.name != "sqlite":
        raise RuntimeError(
            "This migration script is written specifically for SQLite. "
            f"Detected database dialect: {engine.dialect.name}"
        )

    database_path = get_sqlite_database_path()

    print("=" * 64)
    print("Assignment schema migration")
    print("=" * 64)
    print(f"Database: {database_path}")

    backup_path = backup_database(
        database_path
    )

    print(f"Backup:   {backup_path}")
    print()

    existing_columns = get_existing_columns()

    missing_columns = [
        column_name
        for column_name in NEW_COLUMNS
        if column_name not in existing_columns
    ]

    if not missing_columns:
        print(
            "[OK] No migration is required. "
            "All normalized Assignment columns already exist."
        )
        print()
        print_current_schema()
        return

    print(
        f"Found {len(missing_columns)} missing column(s):"
    )

    for column_name in missing_columns:
        print(f"  - {column_name}")

    print()

    # engine.begin() automatically commits if all ALTER statements succeed
    # and rolls back the transaction when an exception occurs.
    with engine.begin() as connection:

        for column_name in NEW_COLUMNS:

            if column_name in existing_columns:
                print(
                    f"[SKIP] {column_name} already exists"
                )
                continue

            column_sql = NEW_COLUMNS[column_name]

            statement = (
                f'ALTER TABLE "{TABLE_NAME}" '
                f'ADD COLUMN "{column_name}" {column_sql}'
            )

            print(
                f"[ADD ] {column_name}"
            )

            connection.execute(
                text(statement)
            )

    print()
    print(
        "[OK] Assignment migration completed successfully."
    )
    print()
    print_current_schema()


def print_current_schema() -> None:
    """
    Print the final assignments-table schema for easy verification.
    """

    inspector = inspect(engine)

    columns = inspector.get_columns(
        TABLE_NAME
    )

    print("Current assignments columns:")

    for column in columns:
        nullable = (
            "NULL"
            if column.get("nullable", True)
            else "NOT NULL"
        )

        default = column.get("default")

        default_text = (
            f", default={default}"
            if default is not None
            else ""
        )

        print(
            f"  - {column['name']}: "
            f"{column['type']} "
            f"({nullable}{default_text})"
        )


if __name__ == "__main__":
    try:
        migrate_assignments()

    except Exception as error:
        print()
        print("[ERROR] Migration failed.")
        print(str(error))
        print()
        print(
            "Your original database backup was created before any "
            "schema changes were attempted."
        )
        raise
