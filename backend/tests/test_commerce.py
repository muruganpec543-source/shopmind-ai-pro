from app.db.session import SessionLocal
from app.models import Product
from tests.conftest import auth_headers, make_user


def stock_of(pid):
    with SessionLocal() as s:
        return s.get(Product, pid).stock


def add(client, h, pid, qty):
    return client.put("/api/v1/cart/items", json={"product_id": pid, "quantity": qty}, headers=h)


def test_product_listing_filters_and_pagination(client, shop):
    r = client.get("/api/v1/products", params={"store_id": shop["s1"].id, "q": "widget"})
    assert r.status_code == 200 and r.json()["total"] == 1
    r = client.get("/api/v1/products", params={"page_size": 1, "sort": "price_desc"})
    assert r.json()["pages"] == 2 and r.json()["items"][0]["name"] == "Red Gizmo"


def test_cart_respects_stock(client, db, shop):
    make_user(db, "c@example.com")
    h = auth_headers(client, "c@example.com")
    assert add(client, h, shop["p1"].id, 6).status_code == 409
    r = add(client, h, shop["p1"].id, 2)
    assert r.status_code == 200 and r.json()["subtotal"] == 20.0
    assert add(client, h, shop["p1"].id, 0).json()["items"] == []


def test_checkout_splits_orders_by_store_and_decrements_stock(client, db, shop):
    make_user(db, "c@example.com")
    h = auth_headers(client, "c@example.com")
    add(client, h, shop["p1"].id, 2)
    add(client, h, shop["p2"].id, 1)
    r = client.post("/api/v1/orders/checkout", json={"shipping_address": "1 Main Street, Springfield"}, headers=h)
    assert r.status_code == 201 and len(r.json()) == 2
    assert stock_of(shop["p1"].id) == 3 and stock_of(shop["p2"].id) == 2
    assert client.get("/api/v1/cart", headers=h).json()["items"] == []


def test_cancel_restores_stock_and_orders_are_private(client, db, shop):
    make_user(db, "c@example.com")
    make_user(db, "d@example.com")
    h, other = auth_headers(client, "c@example.com"), auth_headers(client, "d@example.com")
    add(client, h, shop["p1"].id, 2)
    order = client.post("/api/v1/orders/checkout", json={"shipping_address": "1 Main Street, Springfield"}, headers=h).json()[0]

    assert client.get(f"/api/v1/orders/{order['id']}", headers=other).status_code == 404
    assert client.post(f"/api/v1/orders/{order['id']}/cancel", headers=other).status_code == 404

    r = client.post(f"/api/v1/orders/{order['id']}/cancel", headers=h)
    assert r.status_code == 200 and r.json()["status"] == "cancelled"
    assert stock_of(shop["p1"].id) == 5
    assert client.post(f"/api/v1/orders/{order['id']}/cancel", headers=h).status_code == 409


def test_checkout_empty_cart(client, db):
    make_user(db, "c@example.com")
    h = auth_headers(client, "c@example.com")
    r = client.post("/api/v1/orders/checkout", json={"shipping_address": "1 Main Street, Springfield"}, headers=h)
    assert r.status_code == 400


def test_role_based_access(client, db, shop):
    make_user(db, "cust@example.com")
    make_user(db, "owner@example.com", role="store_owner", store_id=shop["s1"].id)
    cust, owner = auth_headers(client, "cust@example.com"), auth_headers(client, "owner@example.com")
    body = {"store_id": shop["s1"].id, "name": "New Thing", "price": 5, "stock": 4}

    assert client.post("/api/v1/products", json=body, headers=cust).status_code == 403
    assert client.post("/api/v1/products", json=body, headers=owner).status_code == 201
    assert client.post("/api/v1/products", json={**body, "store_id": shop["s2"].id}, headers=owner).status_code == 403
    assert client.get("/api/v1/admin/stats", headers=cust).status_code == 403
    assert client.get("/api/v1/admin/stats", headers=owner).json()["products"] == 2


def test_order_status_flow(client, db, shop):
    make_user(db, "c@example.com")
    make_user(db, "owner@example.com", role="store_owner", store_id=shop["s1"].id)
    h, owner = auth_headers(client, "c@example.com"), auth_headers(client, "owner@example.com")
    add(client, h, shop["p1"].id, 1)
    oid = client.post("/api/v1/orders/checkout", json={"shipping_address": "1 Main Street, Springfield"}, headers=h).json()[0]["id"]

    def move(status):
        return client.patch(f"/api/v1/admin/orders/{oid}/status", json={"status": status}, headers=owner)

    assert move("delivered").status_code == 409          # cannot skip steps
    assert move("confirmed").status_code == 200
    assert move("shipped").status_code == 200
    assert client.post(f"/api/v1/orders/{oid}/cancel", headers=h).status_code == 409  # too late
    assert client.get("/api/v1/admin/orders", headers=owner).json()["items"][0]["customer_email"] == "c@example.com"
