from fastapi import APIRouter, status
from sqlalchemy import select

from app.core.deps import CurrentUser, DbSession
from app.models.order import Order
from app.schemas.order import CheckoutRequest, OrderOut
from app.services import orders as service

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("/checkout", response_model=list[OrderOut], status_code=status.HTTP_201_CREATED)
def checkout(data: CheckoutRequest, db: DbSession, user: CurrentUser):
    """Creates one order per store found in the cart. No real payment is processed."""
    return service.checkout(db, user, data.shipping_address)


@router.get("", response_model=list[OrderOut])
def my_orders(db: DbSession, user: CurrentUser):
    return db.scalars(
        select(Order).where(Order.user_id == user.id).order_by(Order.id.desc()).limit(50)
    ).all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, db: DbSession, user: CurrentUser):
    return service.get_order_for_user(db, order_id, user)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(order_id: int, db: DbSession, user: CurrentUser):
    order = service.get_order_for_user(db, order_id, user)
    return service.cancel_by_customer(db, order)
