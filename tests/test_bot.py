from app.db.models import PendingReferral
from tests.conftest import WEBHOOK_SECRET, tg_headers

SECRET_HEADER = {"X-Telegram-Bot-Api-Secret-Token": WEBHOOK_SECRET}


def start_update(chat_id: int, text: str = "/start", chat_type: str = "private", language: str | None = None) -> dict:
    message = {"message_id": 1, "chat": {"id": chat_id, "type": chat_type}, "text": text}
    if language:
        message["from"] = {"id": chat_id, "is_bot": False, "first_name": "T", "language_code": language}
    return {"update_id": 1, "message": message}


def test_start_is_localized(client, telegram):
    client.post("/telegram/webhook", json=start_update(11, language="uk"), headers=SECRET_HEADER)
    _, payload = telegram.calls[-1]
    assert payload["text"].startswith("Ласкаво просимо")
    assert payload["reply_markup"]["inline_keyboard"][0][1]["text"] == "🚀 Відкрити застосунок"

    client.post("/telegram/webhook", json=start_update(12, language="de"), headers=SECRET_HEADER)
    _, payload = telegram.calls[-1]
    assert payload["text"].startswith("Welcome to Gram Miner")


def test_webhook_registered_on_startup(client, telegram):
    method, payload = telegram.calls[0]
    assert method == "setWebhook"
    assert payload == {"url": "https://example.test/telegram/webhook", "secret_token": WEBHOOK_SECRET}


def test_rejects_wrong_secret(client):
    response = client.post("/telegram/webhook", json=start_update(10), headers={"X-Telegram-Bot-Api-Secret-Token": "x"})
    assert response.status_code == 403


def test_start_sends_welcome(client, telegram):
    assert client.post("/telegram/webhook", json=start_update(10), headers=SECRET_HEADER).json() == {"ok": True}
    method, payload = telegram.calls[-1]
    assert method == "sendMessage"
    assert payload["chat_id"] == 10
    buttons = payload["reply_markup"]["inline_keyboard"][0]
    assert buttons[0]["url"] == "https://t.me/gram_miner_news"
    assert buttons[1]["web_app"]["url"] == "https://example.test/"


def test_start_ignored_in_groups(client, telegram):
    client.post("/telegram/webhook", json=start_update(-100, chat_type="group"), headers=SECRET_HEADER)
    assert "sendMessage" not in telegram.methods()


def test_start_with_referral_rewards_after_app_open(client):
    client.get("/api/me", headers=tg_headers(1))
    client.post("/telegram/webhook", json=start_update(20, "/start 1"), headers=SECRET_HEADER)
    with client.app.state.db.session() as db:
        assert db.get(PendingReferral, "20").referrer_id == "1"

    client.get("/api/me", headers=tg_headers(20))
    referrer = client.get("/api/me", headers=tg_headers(1)).json()
    assert referrer["referral_count"] == 1
    with client.app.state.db.session() as db:
        assert db.get(PendingReferral, "20") is None


def test_unknown_referrer_is_not_saved(client):
    client.post("/telegram/webhook", json=start_update(30, "/start 999"), headers=SECRET_HEADER)
    with client.app.state.db.session() as db:
        assert db.get(PendingReferral, "30") is None


def test_malformed_update_is_acknowledged(client):
    response = client.post("/telegram/webhook", content=b"{bad", headers=SECRET_HEADER)
    assert response.json() == {"ok": True}
