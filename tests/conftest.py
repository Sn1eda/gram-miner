from __future__ import annotations

import hashlib
import hmac
import json
import time
from urllib.parse import urlencode

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app

BOT_TOKEN = "123456:TEST-TOKEN"
WEBHOOK_SECRET = "test_secret_value_that_is_long_enough_123"


class FakeTelegram:
    def __init__(self) -> None:
        self.calls: list[tuple[str, dict]] = []
        self.member_status = "member"

    @property
    def enabled(self) -> bool:
        return True

    def call(self, method: str, payload: dict | None = None):
        self.calls.append((method, payload or {}))
        return True

    def send_message(self, chat_id, text, reply_markup=None):
        return self.call("sendMessage", {"chat_id": chat_id, "text": text, "reply_markup": reply_markup})

    def get_chat_member(self, chat_id, user_id):
        self.calls.append(("getChatMember", {"chat_id": chat_id, "user_id": user_id}))
        return {"status": self.member_status}

    def set_webhook(self, url, secret_token="", allowed_updates=None):
        return self.call("setWebhook", {"url": url, "secret_token": secret_token})

    def methods(self) -> list[str]:
        return [method for method, _ in self.calls]


def make_init_data(user_id: int, token: str = BOT_TOKEN, start_param: str | None = None, auth_date: int | None = None) -> str:
    fields = {
        "auth_date": str(auth_date or int(time.time())),
        "query_id": "AAH",
        "user": json.dumps({"id": user_id, "first_name": "Test", "username": f"user{user_id}"}, separators=(",", ":")),
    }
    if start_param:
        fields["start_param"] = start_param
    check = "\n".join(f"{key}={value}" for key, value in sorted(fields.items()))
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    fields["hash"] = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    return urlencode(fields)


@pytest.fixture
def telegram() -> FakeTelegram:
    return FakeTelegram()


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(
        bot_token=BOT_TOKEN,
        bot_username="gram_test_bot",
        webhook_secret=WEBHOOK_SECRET,
        public_url="https://example.test",
        database_url=f"sqlite:///{tmp_path / 'test.db'}",
        dev_mode=False,
    )


@pytest.fixture
def client(settings, telegram):
    with TestClient(create_app(settings, telegram_client=telegram)) as test_client:
        yield test_client


def tg_headers(user_id: int, start_param: str | None = None) -> dict:
    return {"X-Telegram-Init-Data": make_init_data(user_id, start_param=start_param)}
