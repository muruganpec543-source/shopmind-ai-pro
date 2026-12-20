import math

from fastapi import APIRouter, Query
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from app.core.deps import DbSession, StaffUser, ensure_store_access
from app.core.errors import NotFound
from app.models.order import Order
from app.models.product import Product
from app.schemas.common import Page
from app.schemas.order import AdminOrderOut, StatsOut, StatusUpdate
from app.services import orders as service

router = APIRouter(prefix="/admin", tags=["Admin"])


def _scope_store(user, store_id: int | None) -> int | None:
    if user.role == "store_owner":
        return user.store_id
    return store_id


@router.get("/orders", response_model=Page[AdminOrderOut])
def list_orders(
    db: DbSession, user: StaffUser, store_id: int | None = None, status: str | None = None,
    page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=100),
):
    base = select(Order)
    scope = _scope_store(user, store_id)
    if scope is not None:
        base = base.where(Order.store_id == scope)
    if status:
        base = base.where(Order.status == status)
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    rows = db.scalars(
        base.options(joinedload(Order.user)).order_by(Order.id.desc())
        .offset((page - 1) * page_size).limit(page_size)
    ).unique().all()
    items = []
    for o in rows:
        out = AdminOrderOut.model_validate(o)
        out.customer_name, out.customer_email = o.user.name, o.user.email
        items.append(out)
    return {"items": items, "total": total, "page": page, "page_size": page_size,
            "pages": max(1, math.ceil(total / page_size))}


@router.patch("/orders/{order_id}/status", response_model=AdminOrderOut)
def update_order_status(order_id: int, data: StatusUpdate, db: DbSession, user: StaffUser):
    order = db.get(Order, order_id)
    if not order:
        raise NotFound("Order not found")
    ensure_store_access(user, order.store_id)
    order = service.change_status(db, order, data.status)
    out = AdminOrderOut.model_validate(order)
    out.customer_name, out.customer_email = order.user.name, order.user.email
    return out


@router.get("/stats", response_model=StatsOut)
def stats(db: DbSession, user: StaffUser, store_id: int | None = None):
    scope = _scope_store(user, store_id)

    def scoped(stmt, col):
        return stmt.where(col == scope) if scope is not None else stmt

    products = db.scalar(scoped(select(func.count(Product.id)).where(Product.is_active.is_(True)), Product.store_id)) or 0
    orders = db.scalar(scoped(select(func.count(Order.id)), Order.store_id)) or 0
    pending = db.scalar(scoped(select(func.count(Order.id)).where(Order.status == "pending"), Order.store_id)) or 0
    revenue = db.scalar(scoped(select(func.coalesce(func.sum(Order.total), 0)).where(Order.status != "cancelled"), Order.store_id)) or 0
    low = db.scalars(
        scoped(select(Product).where(Product.is_active.is_(True), Product.stock <= 5), Product.store_id)
        .order_by(Product.stock.asc()).limit(10)
    ).all()
    return {
        "products": products, "orders": orders, "pending_orders": pending, "revenue": float(revenue),
        "low_stock": [{"id": p.id, "name": p.name, "stock": p.stock} for p in low],
    }
