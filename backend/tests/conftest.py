import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pytest
from app import create_app
from database import db
from models import User, Product, MailMessage
from werkzeug.security import generate_password_hash


@pytest.fixture
def app(tmp_path):
    app = create_app(
        {
            "TESTING": True,
            "DATA_ENCRYPTION_KEYS": "",
            "SMTP_HOST": "localhost",
            "MAIL_FROM": "store@example.test",
            "SMTP_USERNAME": "",
            "SMTP_PASSWORD": "",
            "SQLALCHEMY_DATABASE_URI": "sqlite:///" + str(tmp_path / "test.db"),
            "RATELIMIT_ENABLED": False,
            "UPLOAD_FOLDER": str(tmp_path / "uploads"),
            "OLLAMA_ENABLED": False,
        }
    )
    with app.app_context():
        db.create_all()
        db.session.add(
            User(
                name="Test Admin",
                email="admin@example.test",
                password_hash=generate_password_hash("test-password-123"),
                role="admin",
                email_verified=True,
            )
        )
        db.session.add(
            Product(
                name="Black Cotton Shirt",
                brand="AuraStyle",
                category="Apparel",
                description="Breathable cotton summer shirt",
                price=999,
                stock=5,
                color="black",
                sizes=["M", "L"],
                colors=[{"name": "Black", "hex": "#000000"}],
                images=["https://example.test/shirt.jpg"],
            )
        )
        db.session.commit()
    yield app
    with app.app_context():
        db.session.remove()
        db.engine.dispose()


@pytest.fixture
def customer(app):
    client = app.test_client()
    r = client.post(
        "/api/auth/register",
        json={
            "name": "Test Customer",
            "email": "user@example.test",
            "password": "test-password-123",
        },
    )
    assert r.status_code == 201, r.json
    with app.app_context():
        token = (
            MailMessage.query.order_by(MailMessage.id.desc())
            .first()
            .payload["body"]
            .split("/#verify-email/")[1]
            .split()[0]
        )
    assert (
        client.post("/api/auth/verify-email", json={"token": token}).status_code == 200
    )
    return client, {"X-CSRF-Token": r.json["csrfToken"]}


@pytest.fixture
def admin(app):
    client = app.test_client()
    r = client.post(
        "/api/auth/login",
        json={"email": "admin@example.test", "password": "test-password-123"},
    )
    assert r.status_code == 200, r.json
    return client, {"X-CSRF-Token": r.json["csrfToken"]}
