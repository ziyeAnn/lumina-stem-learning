from sqlalchemy import inspect, text

from database.db import engine


def add_column_if_missing(
    table_name: str,
    column_name: str,
) -> bool:

    inspector = inspect(engine)

    columns = {
        column["name"]
        for column in inspector.get_columns(
            table_name
        )
    }

    if column_name in columns:
        print(
            f"{table_name}.{column_name} "
            "already exists"
        )
        return False

    with engine.begin() as connection:
        connection.execute(
            text(
                f"ALTER TABLE {table_name} "
                f"ADD COLUMN {column_name} "
                "VARCHAR NOT NULL "
                "DEFAULT 'coding_task'"
            )
        )

    print(
        f"Added {table_name}.{column_name}"
    )

    return True


def main() -> None:

    add_column_if_missing(
        "assignments",
        "question_type",
    )

    add_column_if_missing(
        "question_bank_items",
        "question_type",
    )

    print("Migration complete.")


if __name__ == "__main__":
    main()
