"""Isolated browser-test backend. Never opens the store database."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tempfile import TemporaryDirectory
from werkzeug.security import generate_password_hash
from app import create_app
from database import db
from models import User, Product, MailMessage
from flask import request, jsonify
from PIL import Image
from waitress import serve

if __name__ == "__main__":
    work = Path(__file__).resolve().parents[1] / ".test-runtime"
    work.mkdir(exist_ok=True)
    with TemporaryDirectory(prefix="browser-", dir=work) as temp:
        folder = Path(temp)
        app = create_app(
            {
                "TESTING": True,
                "DATA_ENCRYPTION_KEYS": "",
                "PUBLIC_APP_URL": "http://127.0.0.1:3101",
                "SMTP_HOST": "localhost",
                "MAIL_FROM": "store@example.test",
                "SMTP_USERNAME": "",
                "SMTP_PASSWORD": "",
                "SQLALCHEMY_DATABASE_URI": "sqlite:///" + str(folder / "test.db"),
                "UPLOAD_FOLDER": str(folder / "images"),
                "RATELIMIT_ENABLED": False,
                "OLLAMA_ENABLED": False,
                "APP_ENV": "development",
                "COOKIE_SECURE": False,
                "ALLOWED_ORIGINS": ["http://127.0.0.1:3101"],
            }
        )
        Image.new("RGB", (400, 500), (40, 40, 50)).save(folder / "images" / "shirt.jpg")
        with app.app_context():
            db.create_all()
            db.session.add(
                User(
                    name="Test Administrator",
                    email="admin@example.test",
                    password_hash=generate_password_hash("browser-test-password"),
                    role="admin",
                    email_verified=True,
                )
            )
            for name, price, category in [
                ("Black Cotton Shirt", 999, "Apparel"),
                ("White Sneakers", 1999, "Footwear"),
                ("Blue Summer Dress", 1499, "Apparel"),
            ]:
                db.session.add(
                    Product(
                        name=name,
                        brand="AuraStyle",
                        description="Cotton summer collection",
                        price=price,
                        category=category,
                        color=name.split()[0].lower(),
                        stock=12,
                        sizes=["M", "L"],
                        colors=[{"name": "Black", "hex": "#000000"}],
                        images=["/uploads/products/shirt.jpg"],
                        details=["Test catalog item"],
                    )
                )
            db.session.commit()

        # This mailbox exists only in this standalone isolated test process.
        # It is never registered by create_app or available on the real store.
        @app.get("/api/_test/mail")
        def test_mailbox():
            recipient = request.args.get("email")
            return jsonify(
                [
                    m.payload
                    for m in MailMessage.query.order_by(MailMessage.id)
                    if m.payload and m.payload["to"] == recipient
                ]
            )

        serve(app, host="127.0.0.1", port=5101, threads=4)
