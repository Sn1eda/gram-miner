from __future__ import annotations

import logging
from typing import Any

import requests

from app.core.errors import ServiceUnavailable, UpstreamError

log = logging.getLogger(__name__)

API_BASE = "https://api.telegram.org"


class TelegramClient:
    def __init__(self, token: str, timeout: float = 12.0):
        self._token = token
        self._timeout = timeout
        self._http = requests.Session()

    @property
    def enabled(self) -> bool:
        return bool(self._token)

    def call(self, method: str, payload: dict[str, Any] | None = None) -> Any:
        if not self._token:
            raise ServiceUnavailable("Bot token is not configured in Render.", code="bot_not_configured")
        try:
            response = self._http.post(
                f"{API_BASE}/bot{self._token}/{method}",
                json=payload or {},
                timeout=self._timeout,
            )
            data = response.json()
        except Exception as exc:
            log.error("Telegram API %s request failed: %s", method, type(exc).__name__)
            raise UpstreamError("Could not contact Telegram. Try again later.", code="telegram_unavailable") from None
        if not data.get("ok"):
            log.error("Telegram API %s failed: %s", method, data.get("description"))
            raise UpstreamError(data.get("description", "Telegram API error"), code="telegram_error")
        return data.get("result")

    def send_message(self, chat_id: int | str, text: str, reply_markup: dict | None = None) -> Any:
        payload: dict[str, Any] = {"chat_id": chat_id, "text": text}
        if reply_markup:
            payload["reply_markup"] = reply_markup
        return self.call("sendMessage", payload)

    def get_chat_member(self, chat_id: int | str, user_id: int) -> dict:
        return self.call("getChatMember", {"chat_id": chat_id, "user_id": user_id})

    def set_webhook(self, url: str, secret_token: str = "", allowed_updates: list[str] | None = None) -> Any:
        payload: dict[str, Any] = {"url": url, "allowed_updates": allowed_updates or ["message"]}
        if secret_token:
            payload["secret_token"] = secret_token
        return self.call("setWebhook", payload)
