from collections import defaultdict
from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.errors import BadRequest, Conflict, Forbidden, NotFound
from app.models.cart import CartItem
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.user import User

TRANSITIONS: dict[str, set[str]] = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"shipped", "cancelled"},
    "shipped": {"delivered"},
    "delivered": set(),
    "cancelled": set(),
}
CUSTOMER_CANCELLABLE = {"pending", "confirmed"}


def _money(value) -> Decimal:
    return Decimal(value).quantize(Decimal("0.01"))


def checkout(db: Session, user: User, shipping_address: str) -> list[Order]:
    """Turns the cart into one order per store. Stock is locked and decremented atomically."""
    cart_items = db.scalars(
        select(CartItem).where(CartItem.user_id == user.id).order_by(CartItem.product_id)
    ).all()
    if not cart_items:
        raise BadRequest("Your cart is empty")

    by_store: dict[int, list[tuple[Product, int]]] = defaultdict(list)
    for ci in cart_items:  # ordered by product_id to keep lock order consistent (avoids deadlocks)
        product = db.scalars(select(Product).where(Product.id == ci.product_id).with_for_update()).first()
        if not product or not product.is_active:
            raise Conflict("A product in your cart is no longer available")
        if product.stock < ci.quantity:
            raise Conflict(f"Only {product.stock} left of {product.name}")
        product.stock -= ci.quantity
        by_store[product.store_id].append((product, ci.quantity))

    orders: list[Order] = []
    for store_id, lines in by_store.items():
        order = Order(user_id=user.id, store_id=store_id, shipping_address=shipping_address.strip(),
                      status="pending", total=Decimal("0"))
        total = Decimal("0")
        for product, qty in lines:
            order.items.append(OrderItem(
                product_id=product.id, product_name=product.name, quantity=qty, unit_price=product.price,
            ))
            total += _money(product.price) * qty
        order.total = total
        db.add(order)
        orders.append(order)

    db.execute(delete(CartItem).where(CartItem.user_id == user.id))
    db.commit()
    for o in orders:
        db.refresh(o)
    return orders


def get_order_for_user(db: Session, order_id: int, user: User) -> Order:
    order = db.get(Order, order_id)
    if not order or order.user_id != user.id:
        raise NotFound("Order not found")
    return order


def _restore_stock_and_cancel(db: Session, order: Order) -> Order:
    for item in sorted(order.items, key=lambda i: i.product_id):
        product = db.scalars(select(Product).where(Product.id == item.product_id).with_for_update()).first()
        if product:
            product.stock += item.quantity
    order.status = "cancelled"
    db.commit()
    db.refresh(order)
    return order


def cancel_by_customer(db: Session, order: Order) -> Order:
    if order.status not in CUSTOMER_CANCELLABLE:
        raise Conflict(f"An order that is {order.status} can no longer be cancelled")
    return _restore_stock_and_cancel(db, order)


def change_status(db: Session, order: Order, new_status: str) -> Order:
    if new_status not in TRANSITIONS.get(order.status, set()):
        raise Conflict(f"Cannot change order from {order.status} to {new_status}")
    if new_status == "cancelled":
        return _restore_stock_and_cancel(db, order)
    order.status = new_status
    db.commit()
    db.refresh(order)
    return order


def assert_staff_can_access(user: User, order: Order) -> None:
    if user.role == "admin":
        return
    if user.role == "store_owner" and user.store_id == order.store_id:
        return
    raise Forbidden("You can only manage orders of your own store")
