from fastapi import APIRouter, status

from app.core.deps import CurrentUser, DbSession
from app.schemas.cart import CartItemSet, CartOut
from app.services import cart as service

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("", response_model=CartOut)
def get_cart(db: DbSession, user: CurrentUser):
    return service.get_cart(db, user)


@router.put("/items", response_model=CartOut)
def set_item(data: CartItemSet, db: DbSession, user: CurrentUser):
    return service.set_item(db, user, data.product_id, data.quantity)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(db: DbSession, user: CurrentUser):
    service.clear_cart(db, user)
