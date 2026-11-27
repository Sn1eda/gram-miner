from __future__ import annotations

from dataclasses import dataclass

DEFAULT_LOCALE = "en"


@dataclass(frozen=True)
class BotTexts:
    welcome: str
    join_channel: str
    start_app: str


TEXTS: dict[str, BotTexts] = {
    "en": BotTexts(
        welcome=(
            "Welcome to Gram Miner! 🤝!\n\n"
            "🚀 Discover the Mine-To-Earn experience inside Telegram.\n\n"
            "Join our official news channel first to unlock mining. "
            "After joining, open the app and tap “Check subscription”.\n\n"
            "Tap Start App 👇"
        ),
        join_channel="📢 Join Gram Miner News",
        start_app="🚀 Start App",
    ),
    "uk": BotTexts(
        welcome=(
            "Ласкаво просимо до Gram Miner! 🤝\n\n"
            "🚀 Відкрийте для себе Mine-To-Earn прямо в Telegram.\n\n"
            "Щоб розблокувати майнінг, спершу підпишіться на наш офіційний канал новин. "
            "Після підписки відкрийте застосунок і натисніть «Перевірити й почати майнінг».\n\n"
            "Натисніть «Відкрити застосунок» 👇"
        ),
        join_channel="📢 Канал Gram Miner News",
        start_app="🚀 Відкрити застосунок",
    ),
}


def texts_for(language_code: str | None) -> BotTexts:
    locale = (language_code or "").split("-", 1)[0].lower()
    return TEXTS.get(locale, TEXTS[DEFAULT_LOCALE])
