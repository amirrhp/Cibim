from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from .db import get_db
from .models import User
from .repositories import UserRepo
from .security import decode_token

_bearer = HTTPBearer(auto_error=False)

def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
                 db: Session = Depends(get_db)) -> User:
    if not credentials:
        raise HTTPException(401, "missing bearer token")
    user_id = decode_token(credentials.credentials, "access")
    user = UserRepo(db).by_id(user_id) if user_id else None
    if not user:
        raise HTTPException(401, "invalid or expired token")
    return user
