from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.errors import Conflict
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.product import ProductOut
from app.services.products import get_product_or_404


def get_cart(db: Session, user: User) -> dict:
    rows = db.execute(
        select(CartItem, Product).join(Product, Product.id == CartItem.product_id)
        .where(CartItem.user_id == user.id, Product.is_active.is_(True))
        .order_by(CartItem.id)
    ).all()
    lines, subtotal, count = [], Decimal("0"), 0
    for item, product in rows:
        line_total = Decimal(product.price) * item.quantity
        subtotal += line_total
        count += item.quantity
        lines.append({
            "product": ProductOut.model_validate(product),
            "quantity": item.quantity,
            "line_total": float(line_total),
        })
    return {"items": lines, "subtotal": float(subtotal), "item_count": count}


def set_item(db: Session, user: User, product_id: int, quantity: int) -> dict:
    item = db.scalars(
        select(CartItem).where(CartItem.user_id == user.id, CartItem.product_id == product_id)
    ).first()
    if quantity == 0:
        if item:
            db.delete(item)
            db.commit()
        return get_cart(db, user)

    product = get_product_or_404(db, product_id)
    if quantity > product.stock:
        raise Conflict(f"Only {product.stock} of {product.name} in stock")
    if item:
        item.quantity = quantity
    else:
        db.add(CartItem(user_id=user.id, product_id=product_id, quantity=quantity))
    db.commit()
    return get_cart(db, user)


def clear_cart(db: Session, user: User) -> None:
    db.execute(delete(CartItem).where(CartItem.user_id == user.id))
    db.commit()
