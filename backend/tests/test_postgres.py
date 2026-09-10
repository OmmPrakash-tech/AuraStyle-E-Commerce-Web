"""Opt-in concurrency tests in a disposable PostgreSQL schema, never public tables."""

import os
from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import create_engine, text
import pytest
from config import Config
from app import create_app
from database import db
from models import User, Product, Order
from werkzeug.security import generate_password_hash
from test_commerce import ADDRESS, LINE

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_POSTGRES_TESTS") != "1",
    reason="Set RUN_POSTGRES_TESTS=1 for isolated PostgreSQL concurrency checks",
)


@pytest.fixture
def pg_app(tmp_path):
    schema = "aurastyle_test_" + uuid4().hex
    assert schema.startswith("aurastyle_test_") and schema.replace("_", "").isalnum()
    engine = create_engine(Config.SQLALCHEMY_DATABASE_URI)
    with engine.begin() as conn:
        conn.execute(text(f'CREATE SCHEMA "{schema}"'))
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": Config.SQLALCHEMY_DATABASE_URI,
            "SQLALCHEMY_ENGINE_OPTIONS": {
                "connect_args": {"options": "-csearch_path=" + schema}
            },
            "RATELIMIT_ENABLED": False,
            "OLLAMA_ENABLED": False,
            "UPLOAD_FOLDER": str(tmp_path / "images"),
        }
    )
    try:
        with app.app_context():
            db.create_all()
            db.session.add(
                Product(
                    name="Concurrency Shirt",
                    brand="AuraStyle",
                    category="Apparel",
                    description="Test inventory",
                    price=999,
                    stock=3,
                    sizes=["M"],
                    colors=[{"name": "Black", "hex": "#000000"}],
                )
            )
            db.session.commit()
        yield app
    finally:
        with app.app_context():
            db.session.remove()
            db.engine.dispose()
        with engine.begin() as conn:
            conn.execute(text(f'DROP SCHEMA "{schema}" CASCADE'))
        engine.dispose()


def buyer(app, index):
    c = app.test_client()
    r = c.post(
        "/api/auth/register",
        json={
            "name": "Concurrent Buyer",
            "email": f"buyer{index}@example.test",
            "password": "test-password-123",
        },
    )
    assert r.status_code == 201, r.json
    with app.app_context():
        User.query.filter_by(
            email=f"buyer{index}@example.test"
        ).first().email_verified = True
        db.session.commit()
    return c, {"X-CSRF-Token": r.json["csrfToken"], "Idempotency-Key": str(uuid4())}


def test_simultaneous_purchases_do_not_oversell(pg_app):
    buyers = [buyer(pg_app, i) for i in range(2)]
    payload = {
        "items": [LINE],
        "address": ADDRESS,
        "paymentMethod": "cash_on_delivery",
        "expectedTotal": 2097,
    }

    def run(pair):
        return pair[0].post("/api/orders", json=payload, headers=pair[1]).status_code

    with ThreadPoolExecutor(2) as executor:
        statuses = list(executor.map(run, buyers))
    assert sorted(statuses) == [201, 409], statuses
    with pg_app.app_context():
        assert db.session.get(Product, 1).stock == 1 and Order.query.count() == 1


def test_simultaneous_idempotent_requests_create_one_order(pg_app):
    c, h = buyer(pg_app, 1)
    second = pg_app.test_client()
    second.set_cookie("aurastyle_session", c.get_cookie("aurastyle_session").value)
    payload = {
        "items": [LINE],
        "address": ADDRESS,
        "paymentMethod": "cash_on_delivery",
        "expectedTotal": 2097,
    }

    def run(client):
        return client.post("/api/orders", json=payload, headers=h)

    with ThreadPoolExecutor(2) as executor:
        responses = list(executor.map(run, [c, second]))
    assert sorted(r.status_code for r in responses) == [200, 201]
    assert responses[0].json["id"] == responses[1].json["id"]
    with pg_app.app_context():
        assert db.session.get(Product, 1).stock == 1 and Order.query.count() == 1


def test_concurrent_reset_link_is_single_use(pg_app):
    from models import EmailToken, AuthSession, now
    from hashlib import sha256
    from datetime import timedelta
    import secrets

    c, _ = buyer(pg_app, 10)
    token = secrets.token_urlsafe(32)
    with pg_app.app_context():
        user = User.query.filter_by(email="buyer10@example.test").first()
        db.session.add(
            EmailToken(
                token_hash=sha256(token.encode()).hexdigest(),
                user_id=user.id,
                purpose="reset",
                expires_at=now() + timedelta(minutes=30),
            )
        )
        db.session.commit()

    def run(index):
        return (
            pg_app.test_client()
            .post(
                "/api/auth/reset-password",
                json={"token": token, "newPassword": f"concurrent-password-{index}"},
            )
            .status_code
        )

    with ThreadPoolExecutor(2) as pool:
        statuses = list(pool.map(run, range(2)))
    assert sorted(statuses) == [200, 400]
    assert c.get("/api/orders").status_code == 401
    with pg_app.app_context():
        assert AuthSession.query.count() == 0 and EmailToken.query.count() == 0
