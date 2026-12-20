import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models.product import Product
from app.models.store import Category, Store
from app.models.user import User

log = logging.getLogger(__name__)

IMAGES = {'Wireless Headphones': 'headphones', 'Bluetooth Speaker': 'speaker', 'Mechanical Keyboard': 'keyboard', 'Laptop Backpack': 'backpack', 'Smart Watch': 'smartwatch', 'Running Shoes': 'running-shoes', 'Rain Jacket': 'rain-jacket'}

DEMO = [
    {
        "name": "TechHub", "slug": "techhub", "description": "Gadgets and accessories",
        "policies": "Shipping: free over $50, 3-5 business days. Returns: 30 days, unused items. Warranty: 12 months on electronics.",
        "categories": {
            "Audio": [("Wireless Headphones", "Noise-cancelling over-ear headphones, 30h battery", 129.99, 25),
                      ("Bluetooth Speaker", "Portable waterproof speaker, 12h playtime", 59.00, 40)],
            "Computing": [("Mechanical Keyboard", "Hot-swappable RGB mechanical keyboard", 74.00, 15),
                          ("Laptop Backpack", "Water-resistant backpack fits 15.6 inch laptops", 49.90, 30)],
            "Wearables": [("Smart Watch", "Fitness tracking watch with heart-rate monitor", 159.00, 12)],
        },
    },
    {
        "name": "Urban Wear", "slug": "urban-wear", "description": "Everyday fashion",
        "policies": "Shipping: flat $5, 2-4 business days. Returns: 14 days with tags attached.",
        "categories": {
            "Footwear": [("Running Shoes", "Lightweight breathable running shoes", 89.50, 40)],
            "Outerwear": [("Rain Jacket", "Packable waterproof jacket", 79.00, 20)],
        },
    },
]


def _ensure_user(db: Session, name: str, email: str, password: str, role: str, store_id: int | None = None):
    if db.scalars(select(User).where(User.email == email.lower())).first():
        return
    db.add(User(name=name, email=email.lower(), hashed_password=hash_password(password), role=role, store_id=store_id))
    db.commit()


def seed(db: Session) -> None:
    if settings.SEED_DEMO_DATA:
        _ensure_user(db, "Demo Admin", "demo@shopmind.ai", "Demo12345", "admin")

    if settings.ADMIN_EMAIL and settings.ADMIN_PASSWORD:
        _ensure_user(db, "Admin", settings.ADMIN_EMAIL, settings.ADMIN_PASSWORD, "admin")

    if not settings.SEED_DEMO_DATA or db.scalars(select(Store)).first():
        return

    first_store_id = None
    for s in DEMO:
        store = Store(name=s["name"], slug=s["slug"], description=s["description"], policies=s["policies"])
        db.add(store)
        db.flush()
        first_store_id = first_store_id or store.id
        for cat_name, products in s["categories"].items():
            cat = Category(store_id=store.id, name=cat_name)
            db.add(cat)
            db.flush()
            for n, d, p, stock in products:
                db.add(Product(store_id=store.id, category_id=cat.id, name=n, description=d, price=p, stock=stock,
                               image_url=f"/images/products/{IMAGES.get(n, '')}.svg" if n in IMAGES else ""))
    db.commit()

    if settings.ADMIN_PASSWORD and first_store_id:
        _ensure_user(db, "TechHub Owner", "owner@techhub.test", settings.ADMIN_PASSWORD, "store_owner", first_store_id)
    log.info("Seeded demo data")
