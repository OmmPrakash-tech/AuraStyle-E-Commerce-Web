from datetime import timedelta
from hashlib import sha256
from email import message_from_bytes
import json
import socket
import smtplib
import pytest
from cryptography.fernet import Fernet, MultiFernet, InvalidToken
from sqlalchemy import text
from database import db
from models import User, Address, Order, EmailToken, MailMessage, now
from services.mail_service import deliver_batch
from test_commerce import ADDRESS, LINE, place


def register(app, address="new@example.test"):
    c = app.test_client()
    r = c.post(
        "/api/auth/register",
        json={
            "email": address,
            "name": "Email Customer",
            "password": "original-password-123",
        },
    )
    assert r.status_code == 201, r.json
    return c, {"X-CSRF-Token": r.json["csrfToken"]}


def link(app, purpose, recipient="new@example.test"):
    with app.app_context():
        messages = [
            m.payload
            for m in MailMessage.query.order_by(MailMessage.id)
            if m.payload
            and m.payload["to"] == recipient
            and f"/#{purpose}/" in m.payload["body"]
        ]
        return messages[-1]["body"].split(f"/#{purpose}/")[1].split()[0]


def test_verification_single_use_and_checkout_gate(app):
    c, headers = register(app)
    assert c.get("/api/auth/session").json["user"]["emailVerified"] is False
    assert c.post("/api/orders", json={}, headers=headers).status_code == 403
    token = link(app, "verify-email")
    assert c.post("/api/auth/verify-email", json={"token": token}).status_code == 200
    assert c.get("/api/auth/session").json["user"]["emailVerified"] is True
    assert c.post("/api/auth/verify-email", json={"token": token}).status_code == 400
    assert place((c, headers))[0].status_code == 201


def test_reset_revokes_sessions_tokens_and_old_password(app):
    c, _ = register(app)
    other = app.test_client()
    other.post(
        "/api/auth/login",
        json={"email": "new@example.test", "password": "original-password-123"},
    )
    r = c.post("/api/auth/forgot-password", json={"email": "new@example.test"})
    assert r.status_code == 202
    token = link(app, "reset-password")
    payload = {"token": token, "newPassword": "replacement-password-123"}
    assert c.post("/api/auth/reset-password", json=payload).status_code == 200
    assert other.get("/api/orders").status_code == 401
    assert c.get("/api/auth/session").json["user"] is None
    assert c.post("/api/auth/reset-password", json=payload).status_code == 400
    assert (
        c.post(
            "/api/auth/login",
            json={"email": "new@example.test", "password": "original-password-123"},
        ).status_code
        == 401
    )
    assert (
        c.post(
            "/api/auth/login",
            json={"email": "new@example.test", "password": "replacement-password-123"},
        ).status_code
        == 200
    )
    with app.app_context():
        assert EmailToken.query.count() == 0
        assert (
            User.query.filter_by(email="new@example.test")
            .first()
            .password_hash.startswith("scrypt:")
        )


def test_expired_wrong_purpose_and_weak_password(app):
    c, _ = register(app)
    verify = link(app, "verify-email")
    assert (
        c.post(
            "/api/auth/reset-password",
            json={"token": verify, "newPassword": "replacement-password-123"},
        ).status_code
        == 400
    )
    c.post("/api/auth/forgot-password", json={"email": "new@example.test"})
    token = link(app, "reset-password")
    assert (
        c.post(
            "/api/auth/reset-password", json={"token": token, "newPassword": "short"}
        ).status_code
        == 400
    )
    with app.app_context():
        db.session.get(EmailToken, sha256(token.encode()).hexdigest()).expires_at = (
            now() - timedelta(seconds=1)
        )
        db.session.commit()
    assert (
        c.post(
            "/api/auth/reset-password",
            json={"token": token, "newPassword": "replacement-password-123"},
        ).status_code
        == 400
    )


def test_generic_responses_and_mail_configuration(app):
    c, _ = register(app)
    known = c.post("/api/auth/forgot-password", json={"email": "new@example.test"})
    missing = c.post(
        "/api/auth/forgot-password", json={"email": "missing@example.test"}
    )
    assert known.status_code == missing.status_code == 202
    assert known.json == missing.json
    c.post("/api/auth/forgot-password", json={"email": "new@example.test"})
    with app.app_context():
        assert EmailToken.query.filter_by(purpose="reset").count() == 1
    app.config["SMTP_HOST"] = ""
    assert (
        c.post(
            "/api/auth/forgot-password", json={"email": "new@example.test"}
        ).status_code
        == 503
    )
    assert c.get("/api/products").status_code == 200
    assert c.get("/api/_test/mail").status_code == 404


def test_private_data_encrypted_and_key_rotation(app, customer):
    c, h = customer
    assert c.post("/api/addresses", json=ADDRESS, headers=h).status_code == 201
    order = place(customer)[0]
    assert order.status_code == 201
    with app.app_context():
        raw = str(db.session.execute(text("SELECT data FROM addresses")).scalar())
        raw_order = str(db.session.execute(text("SELECT address FROM orders")).scalar())
        raw_mail = str(
            db.session.execute(text("SELECT payload FROM mail_outbox")).scalar()
        )
        assert "encrypted_v1" in raw and "12 Test Street" not in raw
        assert "encrypted_v1" in raw_order and "9876543210" not in raw_order
        assert "encrypted_v1" in raw_mail and "user@example.test" not in raw_mail
        old_cipher = app.extensions["data_cipher"]
        new_key = Fernet.generate_key()
        app.extensions["data_cipher"] = MultiFernet(
            [Fernet(new_key), *old_cipher._fernets]
        )
        result = app.test_cli_runner().invoke(args=["encrypt-private-data"])
        assert result.exit_code == 0, result.output
        app.extensions["data_cipher"] = MultiFernet([Fernet(new_key)])
        db.session.expire_all()
        assert Address.query.first().data["line1"] == ADDRESS["line1"]
        assert Order.query.first().address["phone"] == ADDRESS["phone"]
    assert c.get("/api/addresses").json[0]["line1"] == ADDRESS["line1"]


def test_cipher_rejects_tampering(app):
    from encryption import EncryptedJSON

    field = EncryptedJSON()
    with app.app_context():
        value = field.process_bind_param({"private": "value"}, None)
        token = value["encrypted_v1"]
        value["encrypted_v1"] = (
            token[:30] + ("A" if token[30] != "A" else "B") + token[31:]
        )
        with pytest.raises(InvalidToken):
            field.process_result_value(value, None)


def test_smtp_real_transport_retry_and_redaction(app, monkeypatch):
    from aiosmtpd.controller import Controller

    received = []

    class Inbox:
        async def handle_DATA(self, server, session, envelope):
            received.append(envelope.content)
            return "250 Accepted"

    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    server = Controller(Inbox(), hostname="127.0.0.1", port=port)
    server.start()
    try:
        app.config.update(SMTP_HOST="127.0.0.1", SMTP_PORT=port, SMTP_SECURITY="none")
        register(app)
        with app.app_context():
            assert deliver_batch() == (1, 0)
            assert MailMessage.query.first().payload is None
            assert MailMessage.query.first().status == "sent"
        msg = message_from_bytes(received[0])
        assert msg["To"] == "new@example.test"
        assert b"verify-email" in received[0]
        c = app.test_client()
        c.post("/api/auth/forgot-password", json={"email": "new@example.test"})
        from services import mail_service

        def fail(*args):
            raise smtplib.SMTPAuthenticationError(535, b"test refusal")

        with monkeypatch.context() as patch:
            patch.setattr(mail_service, "send_smtp", fail)
            with app.app_context():
                assert deliver_batch() == (0, 1)
                item = MailMessage.query.filter_by(status="pending").first()
                assert item.attempts == 1 and item.payload
                item.next_attempt_at = now() - timedelta(seconds=1)
                db.session.commit()
        with app.app_context():
            assert deliver_batch() == (1, 0)
    finally:
        server.stop()


def test_seed_is_idempotent_and_preserves_edits(app):
    from models import Product

    runner = app.test_cli_runner()
    r = runner.invoke(args=["seed-catalog"])
    assert r.exit_code == 0, r.output
    with app.app_context():
        assert Product.query.count() == 25
        item = Product.query.filter_by(catalog_key="aurastyle-sample-001").first()
        item.stock = 7
        item.name = "Edited by administrator"
        db.session.commit()
    r = runner.invoke(args=["seed-catalog"])
    assert r.exit_code == 0, r.output
    with app.app_context():
        assert Product.query.count() == 25
        assert (
            Product.query.filter_by(catalog_key="aurastyle-sample-001").first().stock
            == 7
        )


def test_legacy_address_migration(app, customer):
    with app.app_context():
        legacy = {**ADDRESS, "country": "India"}
        user = User.query.filter_by(email="user@example.test").first()
        db.session.execute(
            text("INSERT INTO addresses (user_id, data) VALUES (:uid, :data)"),
            {"uid": user.id, "data": json.dumps(legacy)},
        )
        db.session.commit()
        result = app.test_cli_runner().invoke(args=["db-upgrade"])
        assert result.exit_code == 0, result.output
        assert "encrypted_v1" in str(
            db.session.execute(text("SELECT data FROM addresses")).scalar()
        )
        assert Address.query.first().data["line1"] == ADDRESS["line1"]


def test_resend_csrf_and_expired_outbox(app):
    c, h = register(app)
    assert c.post("/api/auth/resend-verification").status_code == 403
    assert c.post("/api/auth/resend-verification", headers=h).status_code == 202
    with app.app_context():
        assert EmailToken.query.count() == 1
        item = MailMessage.query.first()
        item.expires_at = now() - timedelta(seconds=1)
        db.session.commit()
        assert deliver_batch() == (0, 0)
        assert MailMessage.query.first().status == "expired"
        assert MailMessage.query.first().payload is None


def test_mail_configuration_rejects_insecure_production(app):
    from services.mail_service import validate_mail_config

    app.config.update(
        APP_ENV="production",
        PUBLIC_APP_URL="https://shop.example.test",
        ALLOWED_ORIGINS=["https://shop.example.test"],
        SMTP_SECURITY="none",
    )
    with pytest.raises(RuntimeError, match="TLS"):
        validate_mail_config(app)
    app.config.update(SMTP_SECURITY="starttls")
    validate_mail_config(app)
    app.config["PUBLIC_APP_URL"] = "https://attacker.example.test"
    with pytest.raises(RuntimeError, match="ALLOWED_ORIGINS"):
        validate_mail_config(app)


def test_smtp_starttls_and_ssl_use_verified_context(app, monkeypatch):
    import ssl
    from services import mail_service

    calls = []

    class SMTP:
        def __init__(self, host, port, **kwargs):
            calls.append(("connect", kwargs))

        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def ehlo(self):
            calls.append(("ehlo", None))

        def starttls(self, context):
            calls.append(("tls", context))

        def login(self, username, password):
            calls.append(("login", None))

        def send_message(self, msg):
            calls.append(("send", None))
            return {}

    monkeypatch.setattr(mail_service.smtplib, "SMTP", SMTP)
    monkeypatch.setattr(mail_service.smtplib, "SMTP_SSL", SMTP)
    payload = {"to": "customer@example.test", "subject": "Test", "body": "Test"}
    with app.app_context():
        app.config.update(
            SMTP_SECURITY="starttls", SMTP_USERNAME="test", SMTP_PASSWORD="test"
        )
        mail_service.send_smtp(payload, "<test@example.test>")
        assert [c[0] for c in calls] == [
            "connect",
            "ehlo",
            "tls",
            "ehlo",
            "login",
            "send",
        ]
        assert (
            calls[2][1].verify_mode == ssl.CERT_REQUIRED and calls[2][1].check_hostname
        )
        calls.clear()
        app.config["SMTP_SECURITY"] = "ssl"
        mail_service.send_smtp(payload, "<test@example.test>")
        assert calls[0][1]["context"].verify_mode == ssl.CERT_REQUIRED
