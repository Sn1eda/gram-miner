from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import TYPE_CHECKING, Callable

if TYPE_CHECKING:
    from app.core.config import Settings
    from app.db.session import Database
    from app.services.referrals import ReferralService
    from app.telegram.client import TelegramClient

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class BotContext:
    settings: Settings
    telegram: TelegramClient
    db: Database
    referrals: ReferralService


@dataclass(frozen=True)
class IncomingMessage:
    chat_id: int
    chat_type: str
    text: str
    command: str | None
    args: str
    language_code: str | None = None

    @property
    def is_private(self) -> bool:
        return self.chat_type == "private"

    @classmethod
    def from_update(cls, update: dict) -> IncomingMessage | None:
        message = update.get("message") or {}
        chat = message.get("chat") or {}
        if "id" not in chat:
            return None
        text = (message.get("text") or "").strip()
        command, args = None, ""
        if text.startswith("/"):
            head, _, rest = text.partition(" ")
            command = head[1:].split("@", 1)[0].lower() or None
            args = rest.strip()
        return cls(
            chat_id=chat["id"],
            chat_type=chat.get("type", ""),
            text=text,
            command=command,
            args=args,
            language_code=(message.get("from") or {}).get("language_code"),
        )


Handler = Callable[[IncomingMessage, BotContext], None]


@dataclass(frozen=True)
class _Route:
    handler: Handler
    private_only: bool


class Router:
    def __init__(self) -> None:
        self._commands: dict[str, _Route] = {}

    def command(self, *names: str, private_only: bool = True) -> Callable[[Handler], Handler]:
        def register(handler: Handler) -> Handler:
            for name in names:
                self._commands[name.lstrip("/").lower()] = _Route(handler, private_only)
            return handler

        return register

    def include(self, other: Router) -> Router:
        self._commands.update(other._commands)
        return self

    def dispatch(self, update: dict, ctx: BotContext) -> bool:
        message = IncomingMessage.from_update(update)
        if message is None or message.command is None:
            return False
        route = self._commands.get(message.command)
        if route is None or (route.private_only and not message.is_private):
            return False
        try:
            route.handler(message, ctx)
        except Exception:
            log.exception("Bot handler /%s failed", message.command)
        return True
