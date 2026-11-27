from __future__ import annotations

import logging

from app.core.config import Settings
from app.core.security import TelegramIdentity
from app.telegram.client import TelegramClient

log = logging.getLogger(__name__)

MEMBER_STATUSES = {"creator", "administrator", "member"}


class ChannelService:
    def __init__(self, telegram: TelegramClient, settings: Settings):
        self._telegram = telegram
        self._channel = settings.channel_username

    def is_member(self, identity: TelegramIdentity) -> bool:
        if identity.is_dev:
            log.warning("DEV_MODE: channel check skipped for %s", identity.telegram_id)
            return True
        result = self._telegram.get_chat_member(f"@{self._channel}", int(identity.telegram_id))
        status = result.get("status")
        return status in MEMBER_STATUSES or (status == "restricted" and bool(result.get("is_member")))
