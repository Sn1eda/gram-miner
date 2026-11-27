from __future__ import annotations

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbDep, IdentityDep, ServicesDep, SettingsDep
from app.api.schemas import ActionResult, ChannelStatus, PublicConfig, ReferralLink, UserState
from app.core.errors import Forbidden

router = APIRouter(prefix="/api", tags=["miner"])


@router.get("/config", response_model=PublicConfig)
def config(settings: SettingsDep) -> PublicConfig:
    return PublicConfig(
        bot_username=settings.bot_username,
        channel_username=settings.channel_username,
        channel_url=settings.channel_url,
    )


@router.get("/me", response_model=UserState)
def me(user: CurrentUser, db: DbDep, services: ServicesDep, settings: SettingsDep) -> UserState:
    db.refresh(user)
    return UserState.build(user, services.mining.pending(user), settings)


@router.get("/channel-status", response_model=ChannelStatus)
def channel_status(
    user: CurrentUser, identity: IdentityDep, services: ServicesDep, settings: SettingsDep
) -> ChannelStatus:
    return ChannelStatus(is_member=services.channel.is_member(identity), channel_url=settings.channel_url)


@router.post("/start-mining", response_model=ActionResult)
def start_mining(
    user: CurrentUser, identity: IdentityDep, db: DbDep, services: ServicesDep, settings: SettingsDep
) -> ActionResult:
    if not services.channel.is_member(identity):
        raise Forbidden(
            f"Please join @{settings.channel_username} and then check your subscription.",
            code="channel_required",
        )
    user = services.mining.start(db, user)
    state = UserState.build(user, services.mining.pending(user), settings)
    return ActionResult(message="Mining activated!", **state.model_dump())


@router.post("/claim", response_model=ActionResult)
def claim(user: CurrentUser, db: DbDep, services: ServicesDep, settings: SettingsDep) -> ActionResult:
    user = services.mining.claim(db, user)
    state = UserState.build(user, services.mining.pending(user), settings)
    return ActionResult(message="Claim successful. GRAM credited to your in-app balance.", **state.model_dump())


@router.get("/referral-link", response_model=ReferralLink)
def referral_link(user: CurrentUser, services: ServicesDep) -> ReferralLink:
    return ReferralLink(url=services.referrals.link_for(user))
