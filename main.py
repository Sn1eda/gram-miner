import os
import hmac
import hashlib
import json
import time
import logging
from urllib.parse import parse_qsl
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

import requests
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import create_engine, Column, String, Numeric, BigInteger, DateTime, text, inspect
from sqlalchemy.orm import declarative_base, sessionmaker

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("gram-miner")

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
BOT_USERNAME = os.getenv("BOT_USERNAME", "YOUR_BOT_USERNAME").lstrip("@")
WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET", "")
PUBLIC_URL = os.getenv("PUBLIC_URL", os.getenv("RENDER_EXTERNAL_URL", "https://gram-miner.onrender.com")).rstrip("/")
CHANNEL_USERNAME = "gram_miner_news"
CHANNEL_URL = f"https://t.me/{CHANNEL_USERNAME}"
DEV_MODE = os.getenv("DEV_MODE", "false").lower() == "true"

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./gram_miner.db")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://") and "+psycopg" not in DATABASE_URL:
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
Session = sessionmaker(bind=engine, expire_on_commit=False)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    telegram_id = Column(String, primary_key=True)
    username = Column(String, default="")
    claimed_gram = Column(Numeric(24, 10), default=Decimal("0"))
    demo_usd = Column(Numeric(18, 2), default=Decimal("0"))  # legacy column; no longer used or shown
    last_claim_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    mining_started_at = Column(DateTime(timezone=True), nullable=True)
    referred_by = Column(String, nullable=True)
    referral_count = Column(BigInteger, default=0)
    referral_earned = Column(Numeric(24, 10), default=Decimal("0"))

class PendingReferral(Base):
    __tablename__ = "pending_referrals"
    telegram_id = Column(String, primary_key=True)
    referrer_id = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

Base.metadata.create_all(engine)

# Safe, one-time schema update for users created by the previous version.
existing_columns = {c["name"] for c in inspect(engine).get_columns("users")}
if "mining_started_at" not in existing_columns:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE users ADD COLUMN mining_started_at TIMESTAMP WITH TIME ZONE NULL"))
if "referral_earned" not in existing_columns:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE users ADD COLUMN referral_earned NUMERIC(24, 10) NOT NULL DEFAULT 0"))

app = FastAPI(title="GRAM Miner")
app.mount("/static", StaticFiles(directory="static"), name="static")

DAILY = Decimal("0.8")
MIN_CLAIM = Decimal("0.015")
REFERRAL_REWARD = Decimal("0.4")

def telegram_api(method: str, payload: dict):
    if not BOT_TOKEN:
        raise HTTPException(503, "Bot token is not configured in Render.")
    try:
        response = requests.post(
            f"https://api.telegram.org/bot{BOT_TOKEN}/{method}",
            json=payload,
            timeout=12,
        )
        data = response.json()
    except Exception as exc:
        log.exception("Telegram API request failed")
        raise HTTPException(502, "Could not contact Telegram. Try again later.") from exc
    if not data.get("ok"):
        log.error("Telegram API %s failed: %s", method, data)
        raise HTTPException(502, data.get("description", "Telegram API error"))
    return data.get("result")

def validate_init_data(init_data: str):
    if not BOT_TOKEN:
        raise HTTPException(503, "Bot is not configured yet.")
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = pairs.pop("hash")
        auth_date = int(pairs["auth_date"])
    except Exception:
        raise HTTPException(401, "Invalid Telegram initData.")
    if time.time() - auth_date > 86400:
        raise HTTPException(401, "Telegram session expired. Reopen the Mini App.")
    data_check = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
    secret = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
    calculated = hmac.new(secret, data_check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(calculated, received_hash):
        raise HTTPException(401, "Telegram signature check failed.")
    try:
        info = json.loads(pairs["user"])
        # Telegram sends start_param as a top-level initData field, not inside user.
        info["start_param"] = pairs.get("start_param")
        return info
    except Exception:
        raise HTTPException(401, "Telegram user data missing.")

def current_user(x_telegram_init_data: str | None, x_dev_user: str | None, db):
    if x_telegram_init_data:
        info = validate_init_data(x_telegram_init_data)
        tid = str(info["id"])
        username = info.get("username", "")
        start_param = info.get("start_param")
    elif DEV_MODE and x_dev_user:
        tid = str(x_dev_user)
        username = "Local tester"
        start_param = None
    else:
        raise HTTPException(401, "Open this app inside Telegram.")

    user = db.get(User, tid)
    if not user:
        pending_invite = db.get(PendingReferral, tid)
        referrer_id = start_param if start_param and str(start_param).isdigit() else None
        if not referrer_id and pending_invite:
            referrer_id = pending_invite.referrer_id
        referrer = None
        if referrer_id and str(referrer_id).isdigit() and str(referrer_id) != tid:
            referrer = db.get(User, str(referrer_id))
        now = datetime.now(timezone.utc)
        user = User(
            telegram_id=tid,
            username=username,
            claimed_gram=Decimal("0"),
            demo_usd=Decimal("0"),
            last_claim_at=now,
            mining_started_at=None,
            referred_by=referrer.telegram_id if referrer else None,
            referral_count=0,
            referral_earned=Decimal("0"),
        )
        db.add(user)
        if referrer:
            # Count and reward only after the invited Telegram user opens the app.
            referrer.referral_count = int(referrer.referral_count or 0) + 1
            referrer.claimed_gram = Decimal(referrer.claimed_gram or 0) + REFERRAL_REWARD
            referrer.referral_earned = Decimal(referrer.referral_earned or 0) + REFERRAL_REWARD
        if pending_invite:
            db.delete(pending_invite)
        db.commit()
    return user

def is_channel_member(telegram_id: str) -> bool:
    result = telegram_api("getChatMember", {"chat_id": f"@{CHANNEL_USERNAME}", "user_id": int(telegram_id)})
    status = result.get("status")
    return status in ("creator", "administrator", "member") or (
        status == "restricted" and bool(result.get("is_member"))
    )

def mining(user):
    if not user.mining_started_at:
        return Decimal("0")
    now = datetime.now(timezone.utc)
    last = user.last_claim_at or user.mining_started_at
    if last.tzinfo is None:
        last = last.replace(tzinfo=timezone.utc)
    seconds = max(0, Decimal(str((now - last).total_seconds())))
    return min(DAILY, seconds * DAILY / Decimal(86400))

def payload(user):
    p = mining(user)
    claimed = Decimal(user.claimed_gram or 0)
    return {
        "telegram_id": user.telegram_id,
        "username": user.username,
        "pending_gram": f"{p:.8f}",
        "claimed_gram": f"{claimed:.8f}",
        "total_gram": f"{(claimed + p):.8f}",
        "referral_count": int(user.referral_count or 0),
        "referral_earned": f"{Decimal(user.referral_earned or 0):.8f}",
        "referral_reward": f"{REFERRAL_REWARD:.1f}",
        "minimum_claim": "0.015",
        "daily_rate": "0.8",
        "mining_started": user.mining_started_at is not None,
        "channel_username": CHANNEL_USERNAME,
        "channel_url": CHANNEL_URL,
    }

@app.on_event("startup")
def register_telegram_webhook():
    if not BOT_TOKEN:
        log.warning("BOT_TOKEN is missing; Telegram bot commands are disabled.")
        return
    webhook_url = f"{PUBLIC_URL}/telegram/webhook"
    data = {"url": webhook_url, "allowed_updates": ["message"]}
    if WEBHOOK_SECRET:
        data["secret_token"] = WEBHOOK_SECRET
    try:
        response = requests.post(f"https://api.telegram.org/bot{BOT_TOKEN}/setWebhook", json=data, timeout=12)
        result = response.json()
        if result.get("ok"):
            log.info("Telegram webhook registered.")
        else:
            log.error("Could not register Telegram webhook: %s", result)
    except Exception:
        log.exception("Could not register Telegram webhook")

@app.post("/telegram/webhook")
async def telegram_webhook(request: Request, x_telegram_bot_api_secret_token: str | None = Header(default=None)):
    if WEBHOOK_SECRET and not hmac.compare_digest(WEBHOOK_SECRET, x_telegram_bot_api_secret_token or ""):
        raise HTTPException(403, "Invalid webhook secret.")
    update = await request.json()
    message = update.get("message") or {}
    chat = message.get("chat") or {}
    text_message = (message.get("text") or "").strip()
    if chat.get("type") == "private" and text_message.split(" ", 1)[0].split("@", 1)[0] == "/start":
        chat_id = chat.get("id")
        # Telegram's classic bot deep link arrives as /start REFERRER_ID.
        # Save attribution here, then award it only after the new user opens the Mini App.
        parts = text_message.split(maxsplit=1)
        if len(parts) > 1 and str(parts[1]).isdigit() and str(parts[1]) != str(chat_id):
            with Session() as db:
                if not db.get(User, str(chat_id)) and db.get(User, str(parts[1])):
                    db.merge(PendingReferral(telegram_id=str(chat_id), referrer_id=str(parts[1])))
                    db.commit()
        welcome = (
            "Welcome to Gram Miner! 🤝!\n\n"
            "🚀 Discover the Mine-To-Earn experience inside Telegram.\n\n"
            "Join our official news channel first to unlock mining. "
            "After joining, open the app and tap “Check subscription”.\n\n"
            "Tap Start App 👇"
        )
        keyboard = {
            "inline_keyboard": [[
                {"text": "📢 Join Gram Miner News", "url": CHANNEL_URL},
                {"text": "🚀 Start App", "web_app": {"url": f"{PUBLIC_URL}/"}},
            ]]
        }
        try:
            telegram_api("sendMessage", {"chat_id": chat_id, "text": welcome, "reply_markup": keyboard})
        except HTTPException:
            log.exception("Could not send /start reply")
    return {"ok": True}

@app.get("/")
def home():
    return FileResponse("static/index.html")

@app.get("/health")
def health():
    return {"ok": True}

@app.get("/api/config")
def config():
    return {"bot_username": BOT_USERNAME, "channel_username": CHANNEL_USERNAME, "channel_url": CHANNEL_URL}

@app.get("/api/me")
def me(
    x_telegram_init_data: str | None = Header(default=None),
    x_dev_user: str | None = Header(default=None),
):
    with Session() as db:
        user = current_user(x_telegram_init_data, x_dev_user, db)
        db.refresh(user)
        return payload(user)

@app.get("/api/channel-status")
def channel_status(
    x_telegram_init_data: str | None = Header(default=None),
    x_dev_user: str | None = Header(default=None),
):
    with Session() as db:
        user = current_user(x_telegram_init_data, x_dev_user, db)
        try:
            member = is_channel_member(user.telegram_id)
        except HTTPException as exc:
            if DEV_MODE and x_dev_user:
                return {"is_member": False, "detail": "Channel membership can only be checked for real Telegram users."}
            raise exc
        return {"is_member": member, "channel_url": CHANNEL_URL}

@app.post("/api/start-mining")
def start_mining(
    x_telegram_init_data: str | None = Header(default=None),
    x_dev_user: str | None = Header(default=None),
):
    with Session() as db:
        user = current_user(x_telegram_init_data, x_dev_user, db)
        if DEV_MODE and x_dev_user:
            raise HTTPException(400, "Open the Mini App in Telegram to verify channel membership.")
        if not is_channel_member(user.telegram_id):
            raise HTTPException(403, "Please join @gram_miner_news and then check your subscription.")
        if not user.mining_started_at:
            now = datetime.now(timezone.utc)
            user.mining_started_at = now
            user.last_claim_at = now
            db.commit()
            db.refresh(user)
        return {"message": "Mining activated!", **payload(user)}

@app.post("/api/claim")
def claim(
    x_telegram_init_data: str | None = Header(default=None),
    x_dev_user: str | None = Header(default=None),
):
    with Session() as db:
        user = current_user(x_telegram_init_data, x_dev_user, db)
        if not user.mining_started_at:
            raise HTTPException(403, "Join @gram_miner_news and activate mining first.")
        amount = mining(user)
        if amount < MIN_CLAIM:
            raise HTTPException(400, "Insufficient balance. You need at least 0.015 GRAM to claim.")
        user.claimed_gram = Decimal(user.claimed_gram or 0) + amount
        user.last_claim_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(user)
        return {"message": "Claim successful. GRAM credited to your in-app balance.", **payload(user)}

@app.get("/api/referral-link")
def referral_link(
    x_telegram_init_data: str | None = Header(default=None),
    x_dev_user: str | None = Header(default=None),
):
    with Session() as db:
        user = current_user(x_telegram_init_data, x_dev_user, db)
        return {"url": f"https://t.me/{BOT_USERNAME}?start={user.telegram_id}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
