from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from ..db import get_db
from ..deps import current_user
from ..models import User
from ..schemas import (CategoryIn, CategoryOut, FamilyCreateIn, FamilyJoinIn, FamilyOut,
                       LoginIn, MemberOut, RefreshIn, RegisterIn, SyncPullOut, SyncPushIn,
                       TokenOut, TransactionIn, TransactionOut, TransactionPatch, UserOut)
from ..security import decode_token
from ..services import ApiError, AuthService, FamilyService, FinanceService

router = APIRouter()

def _call(fn):
    try:
        return fn()
    except ApiError as exc:
        raise HTTPException(exc.status, exc.detail) from exc

@router.get("/health")
def health():
    return {"status": "ok"}

# --- auth (our own code: Argon2 hashing + JWT access/refresh) ---
@router.post("/auth/register", response_model=TokenOut, status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    return _call(lambda: AuthService(db).register(data)[1])

@router.post("/auth/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    return _call(lambda: AuthService(db).login(data.email, data.password))

@router.post("/auth/refresh", response_model=TokenOut)
def refresh(data: RefreshIn, db: Session = Depends(get_db)):
    user_id = decode_token(data.refresh_token, "refresh")
    if not user_id:
        raise HTTPException(401, "invalid or expired refresh token")
    return AuthService(db).refresh(user_id)

@router.get("/auth/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user

# --- family (view exists only for members) ---
@router.post("/families", response_model=FamilyOut, status_code=201)
def create_family(data: FamilyCreateIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FamilyService(db).create(user, data.name))

@router.post("/families/join", response_model=FamilyOut)
def join_family(data: FamilyJoinIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FamilyService(db).join(user, data.invite_code))

@router.get("/families/me", response_model=FamilyOut)
def my_family(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FamilyService(db).my_family(user))

@router.get("/families/me/members", response_model=list[MemberOut])
def family_members(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FamilyService(db).members(user))

@router.get("/families/me/transactions", response_model=list[TransactionOut])
def family_transactions(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FinanceService(db).list_family(user))

# --- categories ---
@router.get("/categories", response_model=list[CategoryOut])
def list_categories(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return FinanceService(db).list_categories(user)

@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(data: CategoryIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FinanceService(db).create_category(user, data))

@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _call(lambda: FinanceService(db).delete_category(user, category_id))
    return Response(status_code=204)

# --- transactions (personal view) ---
@router.get("/transactions", response_model=list[TransactionOut])
def list_transactions(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return FinanceService(db).list_personal(user)

@router.post("/transactions", response_model=TransactionOut, status_code=201)
def create_transaction(data: TransactionIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FinanceService(db).create_transaction(user, data))

@router.patch("/transactions/{tx_id}", response_model=TransactionOut)
def patch_transaction(tx_id: str, data: TransactionPatch, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _call(lambda: FinanceService(db).patch_transaction(user, tx_id, data))

@router.delete("/transactions/{tx_id}", status_code=204)
def delete_transaction(tx_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _call(lambda: FinanceService(db).delete_transaction(user, tx_id))
    return Response(status_code=204)

# --- offline sync ---
@router.post("/sync/push")
def sync_push(data: SyncPushIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return FinanceService(db).sync_push(user, data)

@router.get("/sync/pull", response_model=SyncPullOut)
def sync_pull(since: datetime | None = None, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return FinanceService(db).sync_pull(user, since)
