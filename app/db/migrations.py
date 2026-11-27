from __future__ import annotations

import logging

from sqlalchemy import Engine, inspect, text

from app.db.models import Base

log = logging.getLogger(__name__)

USER_COLUMN_UPGRADES = {
    "mining_started_at": "ALTER TABLE users ADD COLUMN mining_started_at TIMESTAMP WITH TIME ZONE NULL",
    "referral_earned": "ALTER TABLE users ADD COLUMN referral_earned NUMERIC(24, 10) NOT NULL DEFAULT 0",
}


def apply_schema(engine: Engine) -> None:
    Base.metadata.create_all(engine)
    existing = {column["name"] for column in inspect(engine).get_columns("users")}
    for column, statement in USER_COLUMN_UPGRADES.items():
        if column in existing:
            continue
        with engine.begin() as connection:
            connection.execute(text(statement))
        log.info("Added users.%s column", column)
