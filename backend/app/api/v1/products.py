from typing import Literal

from fastapi import APIRouter, Query, status

from app.core.deps import DbSession, StaffUser, ensure_store_access
from app.core.errors import NotFound
from app.models.product import Product
from app.models.store import Category, Store
from app.schemas.common import Page
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate
from app.services import products as service

router = APIRouter(prefix="/products", tags=["Products"])


def _validate_refs(db, store_id: int, category_id: int | None) -> None:
    if not db.get(Store, store_id):
        raise NotFound("Store not found")
    if category_id is not None:
        cat = db.get(Category, category_id)
        if not cat or cat.store_id != store_id:
            raise NotFound("Category not found in this store")


@router.get("", response_model=Page[ProductOut])
def list_products(
    db: DbSession,
    store_id: int | None = None,
    category_id: int | None = None,
    q: str | None = Query(default=None, max_length=100),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    in_stock: bool = False,
    sort: Literal["newest", "price_asc", "price_desc", "name"] = "newest",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=60),
):
    return service.list_products(
        db, store_id=store_id, category_id=category_id, q=q, min_price=min_price, max_price=max_price,
        in_stock=in_stock, sort=sort, page=page, page_size=page_size,
    )


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: DbSession):
    return service.get_product_or_404(db, product_id)


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductCreate, db: DbSession, user: StaffUser):
    ensure_store_access(user, data.store_id)
    _validate_refs(db, data.store_id, data.category_id)
    product = Product(**data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.patch("/{product_id}", response_model=ProductOut)
def update_product(product_id: int, data: ProductUpdate, db: DbSession, user: StaffUser):
    product = service.get_product_or_404(db, product_id, active_only=False)
    ensure_store_access(user, product.store_id)
    changes = data.model_dump(exclude_unset=True)
    if "category_id" in changes:
        _validate_refs(db, product.store_id, changes["category_id"])
    for key, value in changes.items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_product(product_id: int, db: DbSession, user: StaffUser):
    product = service.get_product_or_404(db, product_id, active_only=False)
    ensure_store_access(user, product.store_id)
    product.is_active = False  # soft delete keeps order history intact
    db.commit()
