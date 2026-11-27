from __future__ import annotations

from decimal import Decimal

from pydantic import BaseModel

from app.core.config import Settings
from app.db.models import User


class UserState(BaseModel):
    telegram_id: str
    username: str
    pending_gram: str
    claimed_gram: str
    total_gram: str
    referral_count: int
    referral_earned: str
    referral_reward: str
    minimum_claim: str
    daily_rate: str
    mining_started: bool
    channel_username: str
    channel_url: str

    @classmethod
    def build(cls, user: User, pending: Decimal, settings: Settings) -> UserState:
        claimed = Decimal(user.claimed_gram or 0)
        rules = settings.mining
        return cls(
            telegram_id=user.telegram_id,
            username=user.username or "",
            pending_gram=f"{pending:.8f}",
            claimed_gram=f"{claimed:.8f}",
            total_gram=f"{claimed + pending:.8f}",
            referral_count=int(user.referral_count or 0),
            referral_earned=f"{Decimal(user.referral_earned or 0):.8f}",
            referral_reward=f"{rules.referral_reward:.1f}",
            minimum_claim=str(rules.min_claim),
            daily_rate=str(rules.daily_reward),
            mining_started=user.mining_started_at is not None,
            channel_username=settings.channel_username,
            channel_url=settings.channel_url,
        )


class ActionResult(UserState):
    message: str


class ChannelStatus(BaseModel):
    is_member: bool
    channel_url: str


class ReferralLink(BaseModel):
    url: str


class PublicConfig(BaseModel):
    bot_username: str
    channel_username: str
    channel_url: str
