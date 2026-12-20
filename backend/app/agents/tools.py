"""Tools the agents can call. Built per request so they are bound to the caller's DB session and identity."""
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models.order import Order
from app.models.product import Product
from app.models.store import Category, Store
from app.models.user import User
from app.services import orders as order_service
from app.services import products as product_service
from sqlalchemy import select


def _product(p: Product) -> dict:
    return {
        "id": p.id, "name": p.name, "description": (p.description or "")[:300],
        "price": float(p.price), "stock": p.stock, "in_stock": p.stock > 0,
    }


def _order(o: Order) -> dict:
    return {
        "id": o.id, "status": o.status, "total": float(o.total),
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "items": [{"name": i.product_name, "quantity": i.quantity, "unit_price": float(i.unit_price)} for i in o.items],
    }


def build_tools(db: Session, user: User, store_id: int) -> dict[str, list]:
    def search_products(query: str, max_price: float = 0.0) -> dict:
        """Search active products in the current store by keywords. Use max_price=0 for no price limit."""
        found = product_service.search_keywords(db, query, store_id, max_price)
        return {"count": len(found), "products": [_product(p) for p in found]}

    def get_product_details(product_id: int) -> dict:
        """Get full details of one product by its numeric id."""
        p = db.get(Product, product_id)
        if not p or not p.is_active or p.store_id != store_id:
            return {"error": "Product not found in this store"}
        return _product(p)

    def check_stock(product_id: int) -> dict:
        """Check the live stock quantity of one product by id."""
        p = db.get(Product, product_id)
        if not p or not p.is_active or p.store_id != store_id:
            return {"error": "Product not found in this store"}
        return {"id": p.id, "name": p.name, "stock": p.stock, "in_stock": p.stock > 0}

    def list_categories() -> dict:
        """List product categories of the current store."""
        cats = db.scalars(select(Category).where(Category.store_id == store_id)).all()
        return {"categories": [c.name for c in cats]}

    def list_my_orders() -> dict:
        """List the current customer's most recent orders."""
        orders = db.scalars(
            select(Order).where(Order.user_id == user.id).order_by(Order.id.desc()).limit(10)
        ).all()
        return {"orders": [_order(o) for o in orders]}

    def get_order_details(order_id: int) -> dict:
        """Get one of the current customer's orders by id."""
        o = db.get(Order, order_id)
        if not o or o.user_id != user.id:
            return {"error": "Order not found"}
        return _order(o)

    def cancel_my_order(order_id: int, customer_confirmed: bool) -> dict:
        """Cancel the customer's order. Set customer_confirmed=true ONLY after the customer explicitly confirmed."""
        o = db.get(Order, order_id)
        if not o or o.user_id != user.id:
            return {"error": "Order not found"}
        if not customer_confirmed:
            return {"status": "confirmation_required", "order": _order(o)}
        try:
            return {"status": "cancelled", "order": _order(order_service.cancel_by_customer(db, o))}
        except AppError as exc:
            return {"status": "failed", "reason": exc.message}

    def get_store_policies() -> dict:
        """Get the shipping, returns and warranty policy text of the current store."""
        store = db.get(Store, store_id)
        text = (store.policies if store else "") or ""
        return {"policies": text or "No policy information is available."}

    return {
        "shopping": [search_products, get_product_details, list_categories],
        "recommendation": [search_products, get_product_details, list_categories],
        "inventory": [search_products, check_stock],
        "orders": [list_my_orders, get_order_details, cancel_my_order],
        "support": [get_store_policies],
    }
