from __future__ import annotations

import hashlib
import hmac
import json
import time
from dataclasses import dataclass
from urllib.parse import parse_qsl

from app.core.errors import ServiceUnavailable, Unauthorized


@dataclass(frozen=True)
class TelegramIdentity:
    telegram_id: str
    username: str = ""
    start_param: str | None = None
    is_dev: bool = False


def is_telegram_id(value: object) -> bool:
    text = str(value) if value is not None else ""
    return text.isascii() and text.isdigit()


def validate_init_data(
    init_data: str,
    bot_token: str,
    ttl_seconds: int = 86400,
    now: float | None = None,
) -> TelegramIdentity:
    if not bot_token:
        raise ServiceUnavailable("Bot is not configured yet.", code="bot_not_configured")
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = pairs.pop("hash")
        auth_date = int(pairs["auth_date"])
    except Exception as exc:
        raise Unauthorized("Invalid Telegram initData.", code="invalid_session") from exc

    current_time = time.time() if now is None else now
    if current_time - auth_date > ttl_seconds:
        raise Unauthorized("Telegram session expired. Reopen the Mini App.", code="session_expired")

    data_check = "\n".join(f"{key}={value}" for key, value in sorted(pairs.items()))
    secret = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    calculated = hmac.new(secret, data_check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(calculated, received_hash):
        raise Unauthorized("Telegram signature check failed.", code="invalid_session")

    try:
        user = json.loads(pairs["user"])
        telegram_id = str(user["id"])
    except Exception as exc:
        raise Unauthorized("Telegram user data missing.", code="invalid_session") from exc

    return TelegramIdentity(
        telegram_id=telegram_id,
        username=user.get("username") or "",
        start_param=pairs.get("start_param"),
    )
