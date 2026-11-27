from __future__ import annotations

import os
from dataclasses import dataclass, field
from decimal import Decimal

DEFAULT_PUBLIC_URL = "https://gram-miner.onrender.com"
DEFAULT_CHANNEL = "gram_miner_news"
DEFAULT_SQLITE_URL = "sqlite:///./gram_miner.db"


def _env(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


@dataclass(frozen=True)
class MiningRules:
    daily_reward: Decimal = Decimal("0.8")
    min_claim: Decimal = Decimal("0.015")
    referral_reward: Decimal = Decimal("0.4")
    period_seconds: int = 86400


@dataclass(frozen=True)
class Settings:
    bot_token: str = ""
    bot_username: str = "YOUR_BOT_USERNAME"
    webhook_secret: str = ""
    public_url: str = DEFAULT_PUBLIC_URL
    channel_username: str = DEFAULT_CHANNEL
    database_url: str = DEFAULT_SQLITE_URL
    dev_mode: bool = False
    init_data_ttl_seconds: int = 86400
    mining: MiningRules = field(default_factory=MiningRules)

    @property
    def channel_url(self) -> str:
        return f"https://t.me/{self.channel_username}"

    @property
    def webhook_url(self) -> str:
        return f"{self.public_url}/telegram/webhook"

    @property
    def web_app_url(self) -> str:
        return f"{self.public_url}/"

    @classmethod
    def from_env(cls) -> Settings:
        public_url = _env("PUBLIC_URL") or _env("RENDER_EXTERNAL_URL") or DEFAULT_PUBLIC_URL
        return cls(
            bot_token=_env("BOT_TOKEN"),
            bot_username=_env("BOT_USERNAME", "YOUR_BOT_USERNAME").lstrip("@"),
            webhook_secret=_env("WEBHOOK_SECRET"),
            public_url=public_url.rstrip("/"),
            channel_username=_env("CHANNEL_USERNAME", DEFAULT_CHANNEL).lstrip("@"),
            database_url=normalize_database_url(_env("DATABASE_URL", DEFAULT_SQLITE_URL)),
            dev_mode=_env_bool("DEV_MODE"),
        )
