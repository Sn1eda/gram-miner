from __future__ import annotations

from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import is_telegram_id
from app.db.models import PendingReferral, User


class ReferralService:
    def __init__(self, settings: Settings):
        self._reward = settings.mining.referral_reward
        self._bot_username = settings.bot_username

    def link_for(self, user: User) -> str:
        return f"https://t.me/{self._bot_username}?start={user.telegram_id}"

    def remember_invite(self, db: Session, invitee_id: str, referrer_id: str) -> bool:
        if not is_telegram_id(referrer_id) or referrer_id == invitee_id:
            return False
        if db.get(User, invitee_id) is not None or db.get(User, referrer_id) is None:
            return False
        db.merge(PendingReferral(telegram_id=invitee_id, referrer_id=referrer_id))
        db.commit()
        return True

    def resolve_referrer(
        self, db: Session, invitee_id: str, start_param: str | None
    ) -> tuple[User | None, PendingReferral | None]:
        pending = db.get(PendingReferral, invitee_id)
        referrer_id = start_param if is_telegram_id(start_param) else None
        if not referrer_id and pending is not None:
            referrer_id = pending.referrer_id
        if not referrer_id or not is_telegram_id(referrer_id) or referrer_id == invitee_id:
            return None, pending
        return db.get(User, referrer_id, with_for_update=True), pending

    def reward(self, referrer: User) -> None:
        referrer.referral_count = int(referrer.referral_count or 0) + 1
        referrer.claimed_gram = Decimal(referrer.claimed_gram or 0) + self._reward
        referrer.referral_earned = Decimal(referrer.referral_earned or 0) + self._reward
