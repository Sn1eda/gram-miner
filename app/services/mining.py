from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import AppError, Forbidden
from app.db.models import User, utcnow

ZERO = Decimal("0")


class MiningService:
    def __init__(self, settings: Settings):
        self._rules = settings.mining
        self._channel = settings.channel_username

    def pending(self, user: User, now: datetime | None = None) -> Decimal:
        if not user.mining_started_at:
            return ZERO
        current = now or utcnow()
        last = user.last_claim_at or user.mining_started_at
        if last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        seconds = max(ZERO, Decimal(str((current - last).total_seconds())))
        accrued = seconds * self._rules.daily_reward / Decimal(self._rules.period_seconds)
        return min(self._rules.daily_reward, accrued)

    def start(self, db: Session, user: User) -> User:
        locked = _lock(db, user)
        if not locked.mining_started_at:
            now = utcnow()
            locked.mining_started_at = now
            locked.last_claim_at = now
            db.commit()
            db.refresh(locked)
        return locked

    def claim(self, db: Session, user: User) -> User:
        locked = _lock(db, user)
        if not locked.mining_started_at:
            raise Forbidden(f"Join @{self._channel} and activate mining first.", code="mining_not_started")
        now = utcnow()
        amount = self.pending(locked, now)
        if amount < self._rules.min_claim:
            raise AppError(
                f"Insufficient balance. You need at least {self._rules.min_claim} GRAM to claim.",
                code="insufficient_balance",
            )
        locked.claimed_gram = Decimal(locked.claimed_gram or 0) + amount
        locked.last_claim_at = now
        db.commit()
        db.refresh(locked)
        return locked


def _lock(db: Session, user: User) -> User:
    locked = db.get(User, user.telegram_id, with_for_update=True, populate_existing=True)
    if locked is None:
        raise AppError("User not found.", 404, code="user_not_found")
    return locked
