from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.deps import Services
from app.api.routes import miner, telegram, web
from app.bot import build_router
from app.bot.router import BotContext
from app.core.config import Settings
from app.core.errors import AppError, register_error_handlers
from app.core.logging import setup_logging
from app.db.migrations import apply_schema
from app.db.session import Database
from app.services.channel import ChannelService
from app.services.mining import MiningService
from app.services.referrals import ReferralService
from app.services.users import UserService
from app.telegram.client import TelegramClient

log = logging.getLogger("gram-miner")


def register_webhook(client: TelegramClient, settings: Settings) -> None:
    if not client.enabled:
        log.warning("BOT_TOKEN is missing; Telegram bot commands are disabled.")
        return
    try:
        client.set_webhook(settings.webhook_url, secret_token=settings.webhook_secret)
        log.info("Telegram webhook registered.")
    except AppError as exc:
        log.error("Could not register Telegram webhook: %s", exc.detail)


def create_app(settings: Settings | None = None, telegram_client: TelegramClient | None = None) -> FastAPI:
    setup_logging()
    settings = settings or Settings.from_env()
    db = Database(settings.database_url)
    client = telegram_client or TelegramClient(settings.bot_token)
    referrals = ReferralService(settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        apply_schema(db.engine)
        register_webhook(client, settings)
        yield
        db.dispose()

    docs = settings.dev_mode
    app = FastAPI(
        title="GRAM Miner",
        lifespan=lifespan,
        docs_url="/docs" if docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if docs else None,
    )
    app.state.settings = settings
    app.state.db = db
    app.state.services = Services(
        users=UserService(referrals),
        mining=MiningService(settings),
        referrals=referrals,
        channel=ChannelService(client, settings),
    )
    app.state.bot_router = build_router()
    app.state.bot_context = BotContext(settings=settings, telegram=client, db=db, referrals=referrals)

    register_error_handlers(app)
    app.include_router(web.router)
    app.include_router(miner.router)
    app.include_router(telegram.router)
    app.mount("/static", web.StaticAssets(directory=web.STATIC_DIR), name="static")
    return app
