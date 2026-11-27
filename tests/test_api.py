from datetime import timedelta

from app.db.models import User, utcnow
from tests.conftest import tg_headers


def test_health_and_home(client):
    assert client.get("/health").json() == {"ok": True}
    home = client.get("/")
    assert home.status_code == 200
    assert "text/html" in home.headers["content-type"]
    assert client.get("/docs").status_code == 404


def test_requires_telegram(client):
    response = client.get("/api/me")
    assert response.status_code == 401
    assert response.json() == {"detail": "Open this app inside Telegram.", "code": "open_in_telegram"}


def test_dev_header_ignored_outside_dev_mode(client):
    assert client.get("/api/me", headers={"X-Dev-User": "local"}).status_code == 401


def test_new_user_state(client):
    data = client.get("/api/me", headers=tg_headers(100)).json()
    assert data["telegram_id"] == "100"
    assert data["claimed_gram"] == "0.00000000"
    assert data["mining_started"] is False
    assert data["daily_rate"] == "0.8"
    assert data["minimum_claim"] == "0.015"
    assert data["referral_reward"] == "0.4"
    assert data["channel_url"] == "https://t.me/gram_miner_news"


def test_start_mining_requires_channel(client, telegram):
    telegram.member_status = "left"
    response = client.post("/api/start-mining", headers=tg_headers(100))
    assert response.status_code == 403
    assert "gram_miner_news" in response.json()["detail"]
    assert response.json()["code"] == "channel_required"


def test_start_mining_and_claim_flow(client, telegram):
    headers = tg_headers(100)
    started = client.post("/api/start-mining", headers=headers).json()
    assert started["message"] == "Mining activated!"
    assert started["mining_started"] is True

    too_early = client.post("/api/claim", headers=headers)
    assert too_early.status_code == 400
    assert "0.015" in too_early.json()["detail"]
    assert too_early.json()["code"] == "insufficient_balance"

    with client.app.state.db.session() as db:
        user = db.get(User, "100")
        user.last_claim_at = utcnow() - timedelta(hours=12)
        db.commit()

    claimed = client.post("/api/claim", headers=headers).json()
    assert claimed["claimed_gram"].startswith("0.4")
    assert claimed["pending_gram"].startswith("0.0000")


def test_claim_before_start_is_forbidden(client):
    response = client.post("/api/claim", headers=tg_headers(100))
    assert response.status_code == 403


def test_referral_via_start_param(client):
    client.get("/api/me", headers=tg_headers(1))
    client.get("/api/me", headers=tg_headers(2, start_param="1"))
    referrer = client.get("/api/me", headers=tg_headers(1)).json()
    assert referrer["referral_count"] == 1
    assert referrer["claimed_gram"] == "0.40000000"
    assert referrer["referral_earned"] == "0.40000000"


def test_self_referral_is_ignored(client):
    data = client.get("/api/me", headers=tg_headers(5, start_param="5")).json()
    assert data["referral_count"] == 0
    assert data["claimed_gram"] == "0.00000000"


def test_referral_link(client):
    assert client.get("/api/referral-link", headers=tg_headers(9)).json() == {
        "url": "https://t.me/gram_test_bot?start=9"
    }
