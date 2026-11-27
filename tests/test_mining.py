from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.core.config import Settings
from app.db.models import User
from app.services.mining import MiningService

NOW = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)


def make_user(hours_since_claim: float | None) -> User:
    started = NOW - timedelta(hours=hours_since_claim) if hours_since_claim is not None else None
    return User(telegram_id="1", mining_started_at=started, last_claim_at=started, claimed_gram=Decimal("0"))


def test_no_rewards_before_mining_starts():
    assert MiningService(Settings()).pending(make_user(None), NOW) == 0


def test_rewards_accrue_linearly():
    assert MiningService(Settings()).pending(make_user(12), NOW) == Decimal("0.4")


def test_rewards_are_capped_at_daily_amount():
    assert MiningService(Settings()).pending(make_user(72), NOW) == Decimal("0.8")


def test_naive_timestamps_are_treated_as_utc():
    user = make_user(6)
    user.last_claim_at = user.last_claim_at.replace(tzinfo=None)
    assert MiningService(Settings()).pending(user, NOW) == Decimal("0.2")
