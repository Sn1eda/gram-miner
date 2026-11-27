from __future__ import annotations

import hmac
import logging
from typing import Annotated

from fastapi import APIRouter, Header, Request
from starlette.concurrency import run_in_threadpool

from app.core.errors import Forbidden

log = logging.getLogger(__name__)

router = APIRouter(tags=["telegram"])


@router.post("/telegram/webhook", include_in_schema=False)
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: Annotated[str | None, Header()] = None,
) -> dict:
    state = request.app.state
    secret = state.settings.webhook_secret
    if secret and not hmac.compare_digest(secret, x_telegram_bot_api_secret_token or ""):
        raise Forbidden("Invalid webhook secret.", code="invalid_webhook_secret")
    try:
        update = await request.json()
    except ValueError:
        log.warning("Ignored malformed Telegram update")
        return {"ok": True}
    if isinstance(update, dict):
        await run_in_threadpool(state.bot_router.dispatch, update, state.bot_context)
    return {"ok": True}
