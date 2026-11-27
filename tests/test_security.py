import time

import pytest

from app.core.errors import ServiceUnavailable, Unauthorized
from app.core.security import validate_init_data
from tests.conftest import BOT_TOKEN, make_init_data


def test_valid_init_data_returns_identity():
    identity = validate_init_data(make_init_data(42, start_param="777"), BOT_TOKEN)
    assert identity.telegram_id == "42"
    assert identity.username == "user42"
    assert identity.start_param == "777"
    assert identity.is_dev is False


def test_wrong_token_is_rejected():
    with pytest.raises(Unauthorized, match="signature"):
        validate_init_data(make_init_data(42, token="999:OTHER"), BOT_TOKEN)


def test_tampered_payload_is_rejected():
    tampered = make_init_data(42).replace("user42", "user43")
    with pytest.raises(Unauthorized):
        validate_init_data(tampered, BOT_TOKEN)


def test_expired_session_is_rejected():
    old = int(time.time()) - 90000
    with pytest.raises(Unauthorized, match="expired"):
        validate_init_data(make_init_data(42, auth_date=old), BOT_TOKEN)


def test_garbage_is_rejected():
    with pytest.raises(Unauthorized, match="Invalid"):
        validate_init_data("not-init-data", BOT_TOKEN)


def test_missing_bot_token():
    with pytest.raises(ServiceUnavailable):
        validate_init_data(make_init_data(42), "")
