from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Header, Request
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import Unauthorized
from app.core.security import TelegramIdentity, validate_init_data
from app.db.models import User
from app.services.channel import ChannelService
from app.services.mining import MiningService
from app.services.referrals import ReferralService
from app.services.users import UserService


@dataclass(frozen=True)
class Services:
    users: UserService
    mining: MiningService
    referrals: ReferralService
    channel: ChannelService


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_services(request: Request) -> Services:
    return request.app.state.services


def get_db(request: Request) -> Iterator[Session]:
    with request.app.state.db.session() as session:
        yield session


def get_identity(
    settings: Annotated[Settings, Depends(get_settings)],
    x_telegram_init_data: Annotated[str | None, Header()] = None,
    x_dev_user: Annotated[str | None, Header()] = None,
) -> TelegramIdentity:
    if x_telegram_init_data:
        return validate_init_data(x_telegram_init_data, settings.bot_token, settings.init_data_ttl_seconds)
    if settings.dev_mode and x_dev_user:
        return TelegramIdentity(telegram_id=str(x_dev_user), username="Local tester", is_dev=True)
    raise Unauthorized("Open this app inside Telegram.", code="open_in_telegram")


def get_current_user(
    identity: Annotated[TelegramIdentity, Depends(get_identity)],
    db: Annotated[Session, Depends(get_db)],
    services: Annotated[Services, Depends(get_services)],
) -> User:
    return services.users.get_or_create(db, identity)


SettingsDep = Annotated[Settings, Depends(get_settings)]
ServicesDep = Annotated[Services, Depends(get_services)]
DbDep = Annotated[Session, Depends(get_db)]
IdentityDep = Annotated[TelegramIdentity, Depends(get_identity)]
CurrentUser = Annotated[User, Depends(get_current_user)]
