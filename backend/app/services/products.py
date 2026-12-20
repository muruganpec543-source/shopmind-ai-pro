import math
import re
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import NotFound
from app.models.product import Product

SORTS = {
    "newest": Product.id.desc(),
    "price_asc": Product.price.asc(),
    "price_desc": Product.price.desc(),
    "name": Product.name.asc(),
}

STOPWORDS = {
    "the", "and", "for", "with", "you", "have", "any", "can", "what", "show", "need", "want",
    "looking", "find", "some", "are", "there", "does", "this", "that", "from", "about", "please",
    "much", "many", "price", "under", "over", "cheap", "best",
}


def list_products(
    db: Session, *, store_id: int | None, category_id: int | None, q: str | None,
    min_price: float | None, max_price: float | None, in_stock: bool,
    sort: str, page: int, page_size: int, include_inactive: bool = False,
):
    stmt = select(Product)
    if not include_inactive:
        stmt = stmt.where(Product.is_active.is_(True))
    if store_id is not None:
        stmt = stmt.where(Product.store_id == store_id)
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Product.name.ilike(like), Product.description.ilike(like)))
    if min_price is not None:
        stmt = stmt.where(Product.price >= Decimal(str(min_price)))
    if max_price is not None:
        stmt = stmt.where(Product.price <= Decimal(str(max_price)))
    if in_stock:
        stmt = stmt.where(Product.stock > 0)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(
        stmt.order_by(SORTS.get(sort, SORTS["newest"])).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return {
        "items": items, "total": total, "page": page, "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }


def get_product_or_404(db: Session, product_id: int, *, active_only: bool = True) -> Product:
    product = db.get(Product, product_id)
    if not product or (active_only and not product.is_active):
        raise NotFound("Product not found")
    return product


def search_keywords(db: Session, query: str, store_id: int, max_price: float = 0.0, limit: int = 8):
    """Keyword search used by the AI agents (OR across meaningful words)."""
    words = [w for w in re.findall(r"[a-zA-Z0-9]+", query.lower()) if len(w) > 2 and w not in STOPWORDS][:6]
    stmt = select(Product).where(Product.is_active.is_(True), Product.store_id == store_id)
    if words:
        stmt = stmt.where(or_(*[
            or_(Product.name.ilike(f"%{w}%"), Product.description.ilike(f"%{w}%")) for w in words
        ]))
    if max_price and max_price > 0:
        stmt = stmt.where(Product.price <= Decimal(str(max_price)))
    return db.scalars(stmt.order_by(Product.stock.desc()).limit(limit)).all()
