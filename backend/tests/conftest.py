import os

os.environ.update(
    DATABASE_URL="sqlite:///./test_shopmind.db",
    SECRET_KEY="test-secret-key-test-secret-key-1234",
    ENVIRONMENT="test",
    AUTO_CREATE_TABLES="false",
    SEED_DEMO_DATA="false",
    ADMIN_EMAIL="",
    ADMIN_PASSWORD="",
    GEMINI_API_KEY="test",
    RATE_LIMIT_AUTH_PER_MINUTE="10000",
    RATE_LIMIT_CHAT_PER_MINUTE="10000",
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Category, Product, Store, User  # noqa: E402

PASSWORD = "Password123"


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def db():
    with SessionLocal() as session:
        yield session


@pytest.fixture
def shop(db):
    """Two stores with one product each (stock 5 / 3)."""
    s1, s2 = Store(name="Store One", slug="one", policies="Returns within 30 days."), Store(name="Store Two", slug="two")
    db.add_all([s1, s2])
    db.flush()
    c1 = Category(store_id=s1.id, name="Gadgets")
    db.add(c1)
    db.flush()
    p1 = Product(store_id=s1.id, category_id=c1.id, name="Blue Widget", description="A widget", price=10, stock=5)
    p2 = Product(store_id=s2.id, name="Red Gizmo", description="A gizmo", price=20, stock=3)
    db.add_all([p1, p2])
    db.commit()
    return {"s1": s1, "s2": s2, "p1": p1, "p2": p2}


def make_user(db, email, role="customer", store_id=None, name="Test User"):
    user = User(name=name, email=email, hashed_password=hash_password(PASSWORD), role=role, store_id=store_id)
    db.add(user)
    db.commit()
    return user


def auth_headers(client, email):
    r = client.post("/api/v1/auth/login", data={"username": email, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
