from datetime import datetime, timedelta, timezone
import jwt
from pwdlib import PasswordHash
from .config import settings

_password_hash = PasswordHash.recommended()  # Argon2id

def hash_password(password: str) -> str:
    return _password_hash.hash(password)

def verify_password(password: str, password_hash: str) -> bool:
    return _password_hash.verify(password, password_hash)

def create_token(user_id: str, token_type: str) -> str:
    now = datetime.now(timezone.utc)
    delta = (timedelta(minutes=settings.access_token_minutes) if token_type == "access"
             else timedelta(days=settings.refresh_token_days))
    payload = {"sub": user_id, "type": token_type, "iat": now, "exp": now + delta}
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")

def decode_token(token: str, expected_type: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    if payload.get("type") != expected_type:
        return None
    return payload.get("sub")
