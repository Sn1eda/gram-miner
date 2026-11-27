from __future__ import annotations


def url_button(text: str, url: str) -> dict:
    return {"text": text, "url": url}


def web_app_button(text: str, url: str) -> dict:
    return {"text": text, "web_app": {"url": url}}


def inline_keyboard(*rows: list[dict]) -> dict:
    return {"inline_keyboard": [list(row) for row in rows]}
