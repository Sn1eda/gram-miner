from __future__ import annotations

import logging

from app.bot.router import BotContext, IncomingMessage, Router
from app.bot.texts import texts_for
from app.core.errors import AppError
from app.telegram.keyboards import inline_keyboard, url_button, web_app_button

log = logging.getLogger(__name__)

router = Router()


@router.command("start")
def start(message: IncomingMessage, ctx: BotContext) -> None:
    if message.args:
        with ctx.db.session() as db:
            ctx.referrals.remember_invite(db, invitee_id=str(message.chat_id), referrer_id=message.args)

    texts = texts_for(message.language_code)
    keyboard = inline_keyboard(
        [
            url_button(texts.join_channel, ctx.settings.channel_url),
            web_app_button(texts.start_app, ctx.settings.web_app_url),
        ]
    )
    try:
        ctx.telegram.send_message(message.chat_id, texts.welcome, reply_markup=keyboard)
    except AppError:
        log.warning("Could not send /start reply to %s", message.chat_id)
