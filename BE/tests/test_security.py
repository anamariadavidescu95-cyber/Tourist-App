from jose import jwt

import security


def test_hash_and_verify_password():
    hashed = security.hash_password("pw")
    assert hashed != "pw"
    assert security.verify_password("pw", hashed)
    assert not security.verify_password("wrong", hashed)


def test_token_roundtrip():
    token = security.create_access_token({"sub": "bob", "user_id": 7})
    payload = security.verify_token(token)
    assert payload["sub"] == "bob"
    assert payload["user_id"] == 7
    assert "exp" in payload


def test_invalid_token_returns_none():
    assert security.verify_token("garbage") is None


def test_token_signed_with_other_key_rejected():
    bad = jwt.encode({"user_id": 1}, "other-key", algorithm=security.ALGORITHM)
    assert security.verify_token(bad) is None
