from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import BigInteger, DateTime, Numeric, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    telegram_id: Mapped[str] = mapped_column(String, primary_key=True)
    username: Mapped[str | None] = mapped_column(String, default="")
    claimed_gram: Mapped[Decimal | None] = mapped_column(Numeric(24, 10), default=Decimal("0"))
    demo_usd: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), default=Decimal("0"))
    last_claim_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=utcnow)
    mining_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    referred_by: Mapped[str | None] = mapped_column(String, nullable=True)
    referral_count: Mapped[int | None] = mapped_column(BigInteger, default=0)
    referral_earned: Mapped[Decimal | None] = mapped_column(Numeric(24, 10), default=Decimal("0"))


class PendingReferral(Base):
    __tablename__ = "pending_referrals"

    telegram_id: Mapped[str] = mapped_column(String, primary_key=True)
    referrer_id: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=utcnow)
