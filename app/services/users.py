from __future__ import annotations

from decimal import Decimal

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import TelegramIdentity
from app.db.models import User, utcnow
from app.services.referrals import ReferralService


class UserService:
    def __init__(self, referrals: ReferralService):
        self._referrals = referrals

    def get_or_create(self, db: Session, identity: TelegramIdentity) -> User:
        user = db.get(User, identity.telegram_id)
        if user is not None:
            return user
        try:
            user = self._register(db, identity)
            db.commit()
            return user
        except IntegrityError:
            db.rollback()
            existing = db.get(User, identity.telegram_id)
            if existing is None:
                raise
            return existing

    def _register(self, db: Session, identity: TelegramIdentity) -> User:
        referrer, pending = self._referrals.resolve_referrer(db, identity.telegram_id, identity.start_param)
        user = User(
            telegram_id=identity.telegram_id,
            username=identity.username,
            claimed_gram=Decimal("0"),
            demo_usd=Decimal("0"),
            last_claim_at=utcnow(),
            mining_started_at=None,
            referred_by=referrer.telegram_id if referrer else None,
            referral_count=0,
            referral_earned=Decimal("0"),
        )
        db.add(user)
        if referrer is not None:
            self._referrals.reward(referrer)
        if pending is not None:
            db.delete(pending)
        db.flush()
        return user
