from app.bot.handlers import start
from app.bot.router import Router


def build_router() -> Router:
    return Router().include(start.router)
