import io
from uuid import uuid4
import pytest
from PIL import Image
from database import db
from models import Product, Order, AuthSession
from datetime import timedelta
from models import now

ADDRESS = {
    "name": "Test Buyer",
    "line1": "12 Test Street",
    "line2": "",
    "city": "Bengaluru",
    "state": "Karnataka",
    "postalCode": "560001",
    "phone": "9876543210",
}
LINE = {"productId": 1, "quantity": 2, "size": "M", "color": "#000000"}


def place(customer, quantity=2):
    client, headers = customer
    payload = {
        "items": [{**LINE, "quantity": quantity}],
        "address": ADDRESS,
        "paymentMethod": "cash_on_delivery",
        "expectedTotal": 999 * quantity + (99 if 999 * quantity < 3000 else 0),
    }
    headers = {**headers, "Idempotency-Key": str(uuid4())}
    return client.post("/api/orders", json=payload, headers=headers), payload, headers


def test_auth_session_logout_and_password(app, customer):
    c, h = customer
    assert c.get("/api/auth/session").json["user"]["role"] == "customer"
    assert c.patch("/api/account", json={"name": "Changed Name"}).status_code == 403
    assert (
        c.patch("/api/account", json={"name": "Changed Name"}, headers=h).json["user"][
            "name"
        ]
        == "Changed Name"
    )
    second = app.test_client()
    r = second.post(
        "/api/auth/login",
        json={"email": "user@example.test", "password": "test-password-123"},
    )
    assert r.status_code == 200
    r = c.post(
        "/api/account/password",
        json={
            "currentPassword": "test-password-123",
            "newPassword": "new-password-123",
        },
        headers=h,
    )
    assert r.status_code == 200
    assert second.get("/api/orders").status_code == 401
    assert (
        c.post(
            "/api/auth/logout", headers={"X-CSRF-Token": r.json["csrfToken"]}
        ).status_code
        == 200
    )
    assert c.get("/api/orders").status_code == 401
    assert (
        c.post(
            "/api/auth/login", json={"email": "user@example.test", "password": "wrong"}
        ).status_code
        == 401
    )
    assert (
        c.post(
            "/api/auth/login",
            json={"email": "user@example.test", "password": "new-password-123"},
        ).status_code
        == 200
    )


def test_registration_validation_and_role_injection(app):
    c = app.test_client()
    for data in [[], {}, {"name": "A", "email": "bad", "password": "short"}]:
        assert c.post("/api/auth/register", json=data).status_code == 400
    r = c.post(
        "/api/auth/register",
        json={
            "name": "Role Test",
            "email": "role@example.test",
            "password": "test-password-123",
            "role": "admin",
        },
    )
    assert r.status_code == 201 and r.json["user"]["role"] == "customer"
    assert "password" not in str(r.json)
    assert (
        "HttpOnly" in r.headers["Set-Cookie"]
        and "SameSite=Lax" in r.headers["Set-Cookie"]
    )


def test_origin_and_authorization(app, customer):
    c, h = customer
    assert c.get("/api/admin/dashboard").status_code == 403
    assert c.post("/api/products", json={}, headers=h).status_code == 403
    assert (
        c.post(
            "/api/auth/login", json={}, headers={"Origin": "https://evil.test"}
        ).status_code
        == 403
    )
    assert app.test_client().delete("/api/products/1").status_code == 401
    assert c.get("/api/products/not-an-id").status_code == 404
    assert c.get("/api/products/999").status_code == 404


def test_address_ownership(app, customer):
    c, h = customer
    r = c.post("/api/addresses", json=ADDRESS, headers=h)
    assert r.status_code == 201
    id = r.json["id"]
    assert (
        c.put(
            f"/api/addresses/{id}", json={**ADDRESS, "city": "Mumbai"}, headers=h
        ).status_code
        == 200
    )
    other = app.test_client()
    rh = other.post(
        "/api/auth/register",
        json={
            "name": "Other User",
            "email": "other@example.test",
            "password": "test-password-123",
        },
    )
    assert (
        other.delete(
            f"/api/addresses/{id}", headers={"X-CSRF-Token": rh.json["csrfToken"]}
        ).status_code
        == 404
    )
    assert (
        c.post(
            "/api/addresses", json={**ADDRESS, "postalCode": "bad"}, headers=h
        ).status_code
        == 400
    )
    assert c.delete(f"/api/addresses/{id}", headers=h).status_code == 200
    assert c.get("/api/addresses").json == []


def test_product_search_filter_and_pagination(app):
    c = app.test_client()
    assert c.get("/api/products?q=cotton").json["total"] == 1
    assert c.get("/api/products?maxPrice=500").json["total"] == 0
    assert c.get("/api/products?category=Footwear").json["total"] == 0
    assert (
        c.get("/api/products?inStock=true&sort=price_asc").json["items"][0]["id"] == 1
    )
    assert c.get("/api/products?q=%25").json["total"] == 0
    assert c.get("/api/products?page=-1").status_code == 400
    assert c.get("/api/products?maxPrice=NaN").status_code == 400
    assert c.get("/api/categories").json == ["Apparel"]


def test_checkout_order_snapshots_idempotency(app, customer, admin):
    c, h = customer
    q = c.post("/api/checkout/quote", json={"items": [LINE]}, headers=h)
    assert q.json["total"] == 2097
    r, payload, key = place(customer)
    assert r.status_code == 201, r.json
    id = r.json["id"]
    assert r.json["paymentStatus"] == "unpaid"
    assert c.post("/api/orders", json=payload, headers=key).json["id"] == id
    assert (
        c.post(
            "/api/orders",
            json={**payload, "address": {**ADDRESS, "city": "Mumbai"}},
            headers=key,
        ).status_code
        == 409
    )
    assert c.get("/api/orders").json["total"] == 1
    with app.app_context():
        assert db.session.get(Product, 1).stock == 3
        db.session.get(Product, 1).name = "Renamed Product"
        db.session.commit()
    assert c.get("/api/orders/" + id).json["items"][0]["name"] == "Black Cotton Shirt"
    assert app.test_client().get("/api/orders/" + id).status_code == 401
    other = app.test_client()
    other.post(
        "/api/auth/register",
        json={
            "name": "Other User",
            "email": "second@example.test",
            "password": "test-password-123",
        },
    )
    assert other.get("/api/orders/" + id).status_code == 404


@pytest.mark.parametrize(
    "change,status",
    [
        (dict(quantity=0), 400),
        (dict(quantity=-1), 400),
        (dict(quantity=1.5), 400),
        (dict(quantity=True), 400),
        (dict(quantity=6), 409),
        (dict(size="XXXL"), 400),
        (dict(color="#ffffff"), 400),
        (dict(productId=999), 404),
    ],
)
def test_invalid_cart(customer, change, status):
    c, h = customer
    assert (
        c.post(
            "/api/checkout/quote", json={"items": [{**LINE, **change}]}, headers=h
        ).status_code
        == status
    )


def test_aggregate_stock_and_price_tampering(app, customer):
    c, h = customer
    assert (
        c.post(
            "/api/checkout/quote",
            json={
                "items": [{**LINE, "quantity": 3}, {**LINE, "size": "L", "quantity": 3}]
            },
            headers=h,
        ).status_code
        == 409
    )
    r = c.post(
        "/api/orders",
        json={
            "items": [LINE],
            "address": ADDRESS,
            "paymentMethod": "cash_on_delivery",
            "expectedTotal": 1,
        },
        headers={**h, "Idempotency-Key": str(uuid4())},
    )
    assert r.status_code == 409
    with app.app_context():
        assert db.session.get(Product, 1).stock == 5 and Order.query.count() == 0


def test_admin_orders_restock_and_reviews(app, customer, admin):
    c, h = customer
    a, ah = admin
    r, _, _ = place(customer)
    id = r.json["id"]
    assert (
        a.patch(
            "/api/admin/orders/" + id, json={"status": "delivered"}, headers=ah
        ).status_code
        == 409
    )
    assert (
        c.post(
            "/api/products/1/reviews",
            json={"rating": 5, "text": "Great shirt"},
            headers=h,
        ).status_code
        == 400
    )
    for status in ["processing", "shipped", "delivered"]:
        assert (
            a.patch(
                "/api/admin/orders/" + id, json={"status": status}, headers=ah
            ).status_code
            == 200
        )
    assert c.get("/api/orders/" + id).json["paymentStatus"] == "paid"
    assert (
        c.post(
            "/api/products/1/reviews",
            json={"rating": 5, "text": "Great shirt"},
            headers=h,
        ).status_code
        == 201
    )
    assert (
        c.post(
            "/api/products/1/reviews",
            json={"rating": 4, "text": "Great shirt"},
            headers=h,
        ).status_code
        == 409
    )
    assert c.get("/api/products/1").json["reviewCount"] == 1
    r, _, _ = place(customer, 1)
    id = r.json["id"]
    assert (
        a.patch(
            "/api/admin/orders/" + id, json={"status": "cancelled"}, headers=ah
        ).status_code
        == 200
    )
    assert (
        a.patch(
            "/api/admin/orders/" + id, json={"status": "cancelled"}, headers=ah
        ).status_code
        == 409
    )
    with app.app_context():
        assert db.session.get(Product, 1).stock == 3
    assert a.get("/api/admin/dashboard").json["revenue"] == 2097


def test_admin_crud_upload_and_optimistic_lock(app, admin):
    a, h = admin
    data = {
        "name": "New Shirt",
        "brand": "AuraStyle",
        "category": "Apparel",
        "description": "Cotton shirt",
        "price": 1200,
        "stock": 4,
        "images": ["https://example.test/a.jpg"],
    }
    r = a.post("/api/products", json=data, headers=h)
    assert r.status_code == 201, r.json
    product = r.json["product"]
    id = product["id"]
    assert (
        a.put(
            f"/api/products/{id}", json={**product, "price": 1300}, headers=h
        ).status_code
        == 200
    )
    assert a.put(f"/api/products/{id}", json=product, headers=h).status_code == 409
    assert a.delete(f"/api/products/{id}", headers=h).status_code == 200
    assert a.get(f"/api/products/{id}").status_code == 404
    raw = io.BytesIO()
    Image.new("RGB", (20, 20)).save(raw, "PNG")
    raw.seek(0)
    r = a.post("/api/uploads", data={"image": (raw, "photo.png")}, headers=h)
    assert r.status_code == 201 and a.get(r.json["url"]).status_code == 200
    assert (
        a.post(
            "/api/uploads",
            data={"image": (io.BytesIO(b"<script>bad</script>"), "bad.png")},
            headers=h,
        ).status_code
        == 400
    )


def test_ai_fallback_grounding(app, customer, monkeypatch):
    c, _ = customer
    r = c.post("/api/stylist", json={"query": "black shirt under ₹1500"})
    assert r.status_code == 200 and r.json["mode"] == "catalog"
    assert r.json["suggestedProducts"] == [1]
    assert "999.00" in r.json["text"]
    assert (
        c.post("/api/stylist", json={"query": "black shirt under ₹500"}).json[
            "products"
        ]
        == []
    )
    app.config["OLLAMA_ENABLED"] = True
    monkeypatch.setattr(
        "services.stylist_service.urlopen",
        lambda *a, **k: (_ for _ in ()).throw(OSError()),
    )
    assert (
        c.post("/api/stylist", json={"query": "black shirt"}).json["mode"] == "catalog"
    )


def test_expired_session_and_disabled_account(app, customer, admin):
    c, h = customer
    a, ah = admin
    user = c.get("/api/auth/session").json["user"]
    assert (
        a.patch(
            "/api/admin/users/" + str(user["id"]), json={"active": False}, headers=ah
        ).status_code
        == 200
    )
    assert c.get("/api/orders").status_code == 401
    a.patch("/api/admin/users/" + str(user["id"]), json={"active": True}, headers=ah)
    c.post(
        "/api/auth/login",
        json={"email": "user@example.test", "password": "test-password-123"},
    )
    with app.app_context():
        auth = AuthSession.query.filter_by(user_id=user["id"]).first()
        auth.expires_at = now() - timedelta(days=1)
        db.session.commit()
    assert c.get("/api/orders").status_code == 401


def test_price_edit_between_quote_and_reservation_rejects_checkout(
    app, customer, monkeypatch
):
    import routes

    original = routes.quote

    def changed_price(data):
        pricing, quantities = original(data)
        product = db.session.get(Product, 1)
        product.price = 1200
        product.version += 1
        db.session.commit()
        return pricing, quantities

    monkeypatch.setattr(routes, "quote", changed_price)
    response, _, _ = place(customer)
    assert response.status_code == 409
    with app.app_context():
        assert Order.query.count() == 0
        assert db.session.get(Product, 1).stock == 5
