from app.core.config import settings
from tests.conftest import PASSWORD, auth_headers, make_user


def test_register_login_me(client):
    r = client.post("/api/v1/auth/register", json={"name": "Ann Lee", "email": "Ann@Example.com", "password": PASSWORD})
    assert r.status_code == 201
    assert r.json()["email"] == "ann@example.com" and r.json()["role"] == "customer"

    headers = auth_headers(client, "ann@example.com")
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200 and me.json()["name"] == "Ann Lee"


def test_duplicate_email_and_bad_password(client, db):
    make_user(db, "a@example.com")
    r = client.post("/api/v1/auth/register", json={"name": "Dup", "email": "a@example.com", "password": PASSWORD})
    assert r.status_code == 409
    r = client.post("/api/v1/auth/login", data={"username": "a@example.com", "password": "wrong-password"})
    assert r.status_code == 401


def test_protected_route_requires_token(client):
    assert client.get("/api/v1/cart").status_code == 401


def test_refresh_rotation_and_logout(client, db):
    make_user(db, "a@example.com")
    auth_headers(client, "a@example.com")  # sets the httpOnly refresh cookie
    r = client.post("/api/v1/auth/refresh")
    assert r.status_code == 200 and r.json()["access_token"]
    assert client.post("/api/v1/auth/logout").status_code == 200
    assert client.post("/api/v1/auth/refresh").status_code == 401


def test_demo_login(client, db, monkeypatch):
    monkeypatch.setattr(settings, "SEED_DEMO_DATA", True)
    monkeypatch.setattr(settings, "DEMO_LOGIN_ENABLED", True)
    make_user(db, "demo@shopmind.ai", role="admin")
    r = client.post("/api/v1/auth/demo")
    assert r.status_code == 200
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200 and me.json()["role"] == "admin"


def test_demo_login_can_be_enabled_in_production(client, db, monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "SEED_DEMO_DATA", True)
    monkeypatch.setattr(settings, "DEMO_LOGIN_ENABLED", True)
    make_user(db, "demo@shopmind.ai", role="admin")
    assert client.post("/api/v1/auth/demo").status_code == 200
