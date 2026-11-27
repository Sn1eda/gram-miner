import json
import re
from pathlib import Path

import pytest

from app.bot.texts import TEXTS

I18N_DIR = Path(__file__).resolve().parents[1] / "static" / "i18n"
PLACEHOLDER = re.compile(r"\{(\w+)\}")
LOCALES = sorted(path.stem for path in I18N_DIR.glob("*.json"))


def load(locale: str) -> dict[str, str]:
    return json.loads((I18N_DIR / f"{locale}.json").read_text(encoding="utf-8"))


def test_expected_locales():
    assert LOCALES == ["en", "uk"]
    assert sorted(TEXTS) == ["en", "uk"]


@pytest.mark.parametrize("locale", LOCALES)
def test_locale_matches_english_keys_and_placeholders(locale):
    english, other = load("en"), load(locale)
    assert other.keys() == english.keys()
    for key, text in english.items():
        assert set(PLACEHOLDER.findall(other[key])) == set(PLACEHOLDER.findall(text)), key


def test_every_api_error_code_is_translated():
    codes = set()
    for path in (Path(__file__).resolve().parents[1] / "app").rglob("*.py"):
        codes |= set(re.findall(r'code="(\w+)"', path.read_text(encoding="utf-8")))
    internal = {"invalid_webhook_secret", "user_not_found"}
    english = load("en")
    missing = {code for code in codes - internal if f"errors.{code}" not in english}
    assert not missing


def test_html_keys_exist():
    html = (I18N_DIR.parent / "index.html").read_text(encoding="utf-8")
    keys = set(re.findall(r'data-i18n(?:-placeholder|-label)?="([\w.]+)"', html))
    assert keys and keys <= load("en").keys()
