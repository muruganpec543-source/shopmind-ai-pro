from fastapi import APIRouter, status
from sqlalchemy import select

from app.core.deps import AdminUser, DbSession, StaffUser, ensure_store_access
from app.core.errors import Conflict, NotFound
from app.models.store import Category, Store
from app.schemas.store import CategoryCreate, CategoryOut, StoreCreate, StoreOut, StoreUpdate

router = APIRouter(prefix="/stores", tags=["Stores"])


def _store_or_404(db, store_id: int) -> Store:
    store = db.get(Store, store_id)
    if not store:
        raise NotFound("Store not found")
    return store


@router.get("", response_model=list[StoreOut])
def list_stores(db: DbSession):
    return db.scalars(select(Store).where(Store.is_active.is_(True)).order_by(Store.id)).all()


@router.post("", response_model=StoreOut, status_code=status.HTTP_201_CREATED)
def create_store(data: StoreCreate, db: DbSession, admin: AdminUser):
    if db.scalars(select(Store).where(Store.slug == data.slug)).first():
        raise Conflict("Store slug already exists")
    store = Store(**data.model_dump())
    db.add(store)
    db.commit()
    db.refresh(store)
    return store


@router.patch("/{store_id}", response_model=StoreOut)
def update_store(store_id: int, data: StoreUpdate, db: DbSession, user: StaffUser):
    ensure_store_access(user, store_id)
    store = _store_or_404(db, store_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        if key == "is_active" and user.role != "admin":
            continue
        setattr(store, key, value)
    db.commit()
    db.refresh(store)
    return store


@router.get("/{store_id}/categories", response_model=list[CategoryOut])
def list_categories(store_id: int, db: DbSession):
    _store_or_404(db, store_id)
    return db.scalars(select(Category).where(Category.store_id == store_id).order_by(Category.name)).all()


@router.post("/{store_id}/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(store_id: int, data: CategoryCreate, db: DbSession, user: StaffUser):
    ensure_store_access(user, store_id)
    _store_or_404(db, store_id)
    if db.scalars(select(Category).where(Category.store_id == store_id, Category.name == data.name)).first():
        raise Conflict("Category already exists")
    cat = Category(store_id=store_id, name=data.name)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat
