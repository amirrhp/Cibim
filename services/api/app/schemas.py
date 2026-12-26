from datetime import datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field, model_validator

Kind = Literal["expense", "income"]
Scope = Literal["personal", "family"]

class ScopeMixin(BaseModel):
    """Accepts either `family: bool` or `scope: "personal"|"family"`; scope wins if given."""
    family: bool = False
    scope: Scope | None = None

    @model_validator(mode="after")
    def _apply_scope(self):
        if self.scope is not None:
            self.family = self.scope == "family"
        return self


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    name: str = Field(min_length=1, max_length=120)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class RefreshIn(BaseModel):
    refresh_token: str

class TokenOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class UserOut(BaseModel):
    id: str
    email: EmailStr
    name: str
    model_config = {"from_attributes": True}

class FamilyCreateIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)

class FamilyJoinIn(BaseModel):
    invite_code: str

class FamilyOut(BaseModel):
    id: str
    name: str
    invite_code: str
    model_config = {"from_attributes": True}

class MemberOut(BaseModel):
    user_id: str
    name: str
    email: EmailStr
    role: str

class CategoryIn(ScopeMixin):
    id: str | None = None
    name: str = Field(min_length=1, max_length=80)
    kind: Kind
    icon: str | None = None
    color: str | None = None

class CategoryOut(BaseModel):
    id: str
    user_id: str
    family_id: str | None
    name: str
    kind: Kind
    icon: str | None
    color: str | None
    updated_at: datetime
    deleted_at: datetime | None
    model_config = {"from_attributes": True}

class TransactionIn(ScopeMixin):
    id: str | None = None
    kind: Kind
    amount: int = Field(gt=0)
    category_id: str | None = None
    note: str | None = None
    occurred_at: datetime | None = None

class TransactionPatch(BaseModel):
    kind: Kind | None = None
    amount: int | None = Field(default=None, gt=0)
    category_id: str | None = None
    note: str | None = None
    occurred_at: datetime | None = None

class TransactionOut(BaseModel):
    id: str
    user_id: str
    family_id: str | None
    category_id: str | None
    kind: Kind
    amount: int
    note: str | None
    occurred_at: datetime
    updated_at: datetime
    deleted_at: datetime | None
    model_config = {"from_attributes": True}

class SyncCategory(ScopeMixin):
    id: str
    name: str
    kind: Kind
    icon: str | None = None
    color: str | None = None
    updated_at: datetime
    deleted_at: datetime | None = None

class SyncTransaction(ScopeMixin):
    id: str
    kind: Kind
    amount: int = Field(gt=0)
    category_id: str | None = None
    note: str | None = None
    occurred_at: datetime
    updated_at: datetime
    deleted_at: datetime | None = None

class SyncPushIn(BaseModel):
    categories: list[SyncCategory] = []
    transactions: list[SyncTransaction] = []

class SyncPullOut(BaseModel):
    categories: list[CategoryOut]
    transactions: list[TransactionOut]
    server_time: datetime
