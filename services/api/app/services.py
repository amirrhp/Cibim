"""Business logic layer. Raises ApiError; the API layer maps it to HTTP."""
import secrets
import string
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from .models import Category, Family, FamilyMember, Transaction, User, utcnow
from .repositories import CategoryRepo, FamilyRepo, TransactionRepo, UserRepo
from .schemas import CategoryIn, RegisterIn, SyncPushIn, TransactionIn, TransactionPatch
from .security import create_token, hash_password, verify_password

class ApiError(Exception):
    def __init__(self, status: int, detail: str):
        self.status, self.detail = status, detail

DEFAULT_CATEGORIES: list[tuple[str, str, str]] = [
    # (name, kind, icon) — sensible Persian defaults, user-editable
    ("خوراک و رستوران", "expense", "utensils"), ("سوپرمارکت", "expense", "shopping-cart"),
    ("حمل‌ونقل", "expense", "car"), ("خانه و اجاره", "expense", "home"),
    ("قبض و اشتراک", "expense", "receipt"), ("درمان و سلامت", "expense", "heart-pulse"),
    ("پوشاک", "expense", "shirt"), ("تفریح", "expense", "ticket"),
    ("آموزش", "expense", "book"), ("سایر هزینه‌ها", "expense", "ellipsis"),
    ("حقوق", "income", "briefcase"), ("سایر درآمدها", "income", "coins"),
]

def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)

class AuthService:
    def __init__(self, db: Session):
        self.db, self.users, self.categories = db, UserRepo(db), CategoryRepo(db)
    def register(self, data: RegisterIn) -> tuple[User, dict]:
        if self.users.by_email(data.email):
            raise ApiError(409, "email already registered")
        user = self.users.add(User(email=data.email.lower(), name=data.name,
                                   password_hash=hash_password(data.password)))
        for name, kind, icon in DEFAULT_CATEGORIES:
            self.categories.add(Category(user_id=user.id, name=name, kind=kind, icon=icon))
        self.db.commit()
        return user, self._tokens(user.id)
    def login(self, email: str, password: str) -> dict:
        user = self.users.by_email(email)
        if not user or not verify_password(password, user.password_hash):
            raise ApiError(401, "invalid email or password")
        return self._tokens(user.id)
    def refresh(self, user_id: str) -> dict:
        return self._tokens(user_id)
    @staticmethod
    def _tokens(user_id: str) -> dict:
        return {"access_token": create_token(user_id, "access"),
                "refresh_token": create_token(user_id, "refresh"), "token_type": "bearer"}

class FamilyService:
    def __init__(self, db: Session):
        self.db, self.families = db, FamilyRepo(db)
    def my_family(self, user: User) -> Family:
        """The family view exists only for members; everyone else gets 404."""
        member = self.families.membership(user.id)
        if not member:
            raise ApiError(404, "user does not belong to a family")
        return member.family
    def my_family_id(self, user: User) -> str | None:
        member = self.families.membership(user.id)
        return member.family_id if member else None
    def create(self, user: User, name: str) -> Family:
        if self.families.membership(user.id):
            raise ApiError(409, "user already belongs to a family")
        alphabet = string.ascii_uppercase + string.digits
        for _ in range(10):
            code = "".join(secrets.choice(alphabet) for _ in range(8))
            if not self.families.by_invite_code(code):
                break
        family = self.families.add_family(Family(name=name, invite_code=code, created_by=user.id))
        self.families.add_member(FamilyMember(family_id=family.id, user_id=user.id, role="owner"))
        self.db.commit()
        return family
    def join(self, user: User, invite_code: str) -> Family:
        if self.families.membership(user.id):
            raise ApiError(409, "user already belongs to a family")
        family = self.families.by_invite_code(invite_code)
        if not family:
            raise ApiError(404, "invalid invite code")
        self.families.add_member(FamilyMember(family_id=family.id, user_id=user.id, role="member"))
        self.db.commit()
        return family
    def members(self, user: User) -> list[dict]:
        family = self.my_family(user)
        return [{"user_id": m.user_id, "name": m.user.name, "email": m.user.email, "role": m.role}
                for m in self.families.members(family.id)]

class FinanceService:
    def __init__(self, db: Session):
        self.db = db
        self.categories, self.transactions = CategoryRepo(db), TransactionRepo(db)
        self.family_service = FamilyService(db)

    def _family_id_for_write(self, user: User, family: bool) -> str | None:
        if not family:
            return None
        return self.family_service.my_family(user).id  # 404 if not a member

    # --- categories ---
    def list_categories(self, user: User) -> list[Category]:
        return self.categories.visible(user.id, self.family_service.my_family_id(user))
    def create_category(self, user: User, data: CategoryIn) -> Category:
        category = Category(id=data.id or Category().id, user_id=user.id,
                            family_id=self._family_id_for_write(user, data.family),
                            name=data.name, kind=data.kind, icon=data.icon, color=data.color)
        self.categories.add(category); self.db.commit(); return category
    def delete_category(self, user: User, category_id: str) -> None:
        category = self._owned_category(user, category_id)
        category.deleted_at = category.updated_at = utcnow()
        self.db.commit()
    def _owned_category(self, user: User, category_id: str) -> Category:
        category = self.categories.by_id(category_id)
        if not category or category.deleted_at:
            raise ApiError(404, "category not found")
        if category.user_id != user.id and category.family_id != self.family_service.my_family_id(user):
            raise ApiError(404, "category not found")
        return category

    # --- transactions ---
    def list_personal(self, user: User) -> list[Transaction]:
        return self.transactions.personal(user.id)
    def list_family(self, user: User) -> list[Transaction]:
        return self.transactions.family(self.family_service.my_family(user).id)
    def create_transaction(self, user: User, data: TransactionIn) -> Transaction:
        tx = Transaction(id=data.id or Transaction().id, user_id=user.id,
                         family_id=self._family_id_for_write(user, data.family),
                         category_id=data.category_id, kind=data.kind, amount=data.amount,
                         note=data.note, occurred_at=_aware(data.occurred_at) if data.occurred_at else utcnow())
        self.transactions.add(tx); self.db.commit(); return tx
    def patch_transaction(self, user: User, tx_id: str, data: TransactionPatch) -> Transaction:
        tx = self._owned_transaction(user, tx_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(tx, field, _aware(value) if field == "occurred_at" and value else value)
        tx.updated_at = utcnow(); self.db.commit(); return tx
    def delete_transaction(self, user: User, tx_id: str) -> None:
        tx = self._owned_transaction(user, tx_id)
        tx.deleted_at = tx.updated_at = utcnow()  # tombstone so sync propagates the delete
        self.db.commit()
    def _owned_transaction(self, user: User, tx_id: str) -> Transaction:
        tx = self.transactions.by_id(tx_id)
        if not tx or tx.deleted_at:
            raise ApiError(404, "transaction not found")
        # Only the creator edits/deletes; family members can view family transactions.
        if tx.user_id != user.id:
            raise ApiError(404, "transaction not found")
        return tx

    # --- sync: last-write-wins by updated_at, tombstones included ---
    def sync_push(self, user: User, data: SyncPushIn) -> dict:
        family_id = self.family_service.my_family_id(user)
        applied = {"categories": 0, "transactions": 0}
        for item in data.categories:
            existing = self.categories.by_id(item.id)
            if existing and existing.user_id != user.id:
                continue  # never overwrite someone else's row
            if existing and _aware(existing.updated_at) >= _aware(item.updated_at):
                continue  # server copy is newer or equal: LWW keeps it
            target_family = family_id if item.family else None
            if existing:
                existing.name, existing.kind = item.name, item.kind
                existing.icon, existing.color = item.icon, item.color
                existing.family_id, existing.updated_at, existing.deleted_at = target_family, _aware(item.updated_at), item.deleted_at
            else:
                self.categories.add(Category(id=item.id, user_id=user.id, family_id=target_family,
                    name=item.name, kind=item.kind, icon=item.icon, color=item.color,
                    updated_at=_aware(item.updated_at), deleted_at=item.deleted_at))
            applied["categories"] += 1
        for item in data.transactions:
            existing = self.transactions.by_id(item.id)
            if existing and existing.user_id != user.id:
                continue
            if existing and _aware(existing.updated_at) >= _aware(item.updated_at):
                continue
            target_family = family_id if item.family else None
            if existing:
                existing.kind, existing.amount = item.kind, item.amount
                existing.category_id, existing.note = item.category_id, item.note
                existing.occurred_at, existing.family_id = _aware(item.occurred_at), target_family
                existing.updated_at, existing.deleted_at = _aware(item.updated_at), item.deleted_at
            else:
                self.transactions.add(Transaction(id=item.id, user_id=user.id, family_id=target_family,
                    category_id=item.category_id, kind=item.kind, amount=item.amount, note=item.note,
                    occurred_at=_aware(item.occurred_at), updated_at=_aware(item.updated_at),
                    deleted_at=item.deleted_at))
            applied["transactions"] += 1
        self.db.commit()
        return {"applied": applied, "server_time": utcnow()}

    def sync_pull(self, user: User, since: datetime | None) -> dict:
        family_id = self.family_service.my_family_id(user)
        return {
            "categories": self.categories.changed_since(user.id, family_id, _aware(since) if since else None),
            "transactions": self.transactions.changed_since(user.id, family_id, _aware(since) if since else None),
            "server_time": utcnow(),
        }
