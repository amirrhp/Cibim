"""Data-access layer: all SQL lives here, services stay storage-agnostic."""
from datetime import datetime
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from .models import Category, Family, FamilyMember, Transaction, User

class UserRepo:
    def __init__(self, db: Session): self.db = db
    def by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email.lower()))
    def by_id(self, user_id: str) -> User | None:
        return self.db.get(User, user_id)
    def add(self, user: User) -> User:
        self.db.add(user); self.db.flush(); return user

class FamilyRepo:
    def __init__(self, db: Session): self.db = db
    def membership(self, user_id: str) -> FamilyMember | None:
        return self.db.scalar(select(FamilyMember).where(FamilyMember.user_id == user_id))
    def by_invite_code(self, code: str) -> Family | None:
        return self.db.scalar(select(Family).where(Family.invite_code == code.strip().upper()))
    def members(self, family_id: str) -> list[FamilyMember]:
        return list(self.db.scalars(select(FamilyMember).where(FamilyMember.family_id == family_id)))
    def add_family(self, family: Family) -> Family:
        self.db.add(family); self.db.flush(); return family
    def add_member(self, member: FamilyMember) -> FamilyMember:
        self.db.add(member); self.db.flush(); return member

class CategoryRepo:
    def __init__(self, db: Session): self.db = db
    def by_id(self, category_id: str) -> Category | None:
        return self.db.get(Category, category_id)
    def visible(self, user_id: str, family_id: str | None) -> list[Category]:
        cond = Category.user_id == user_id
        if family_id:
            cond = or_(cond, Category.family_id == family_id)
        return list(self.db.scalars(select(Category).where(cond, Category.deleted_at.is_(None))
                                    .order_by(Category.kind, Category.name)))
    def changed_since(self, user_id: str, family_id: str | None, since: datetime | None) -> list[Category]:
        cond = Category.user_id == user_id
        if family_id:
            cond = or_(cond, Category.family_id == family_id)
        q = select(Category).where(cond)  # tombstones included for sync
        if since:
            q = q.where(Category.updated_at > since)
        return list(self.db.scalars(q.order_by(Category.updated_at)))
    def add(self, category: Category) -> Category:
        self.db.add(category); self.db.flush(); return category

class TransactionRepo:
    def __init__(self, db: Session): self.db = db
    def by_id(self, tx_id: str) -> Transaction | None:
        return self.db.get(Transaction, tx_id)
    def personal(self, user_id: str) -> list[Transaction]:
        return list(self.db.scalars(select(Transaction).where(
            Transaction.user_id == user_id, Transaction.deleted_at.is_(None))
            .order_by(Transaction.occurred_at.desc())))
    def family(self, family_id: str) -> list[Transaction]:
        return list(self.db.scalars(select(Transaction).where(
            Transaction.family_id == family_id, Transaction.deleted_at.is_(None))
            .order_by(Transaction.occurred_at.desc())))
    def changed_since(self, user_id: str, family_id: str | None, since: datetime | None) -> list[Transaction]:
        cond = Transaction.user_id == user_id
        if family_id:
            cond = or_(cond, Transaction.family_id == family_id)
        q = select(Transaction).where(cond)  # tombstones included for sync
        if since:
            q = q.where(Transaction.updated_at > since)
        return list(self.db.scalars(q.order_by(Transaction.updated_at)))
    def add(self, tx: Transaction) -> Transaction:
        self.db.add(tx); self.db.flush(); return tx
