"""Durable encrypted SMTP outbox. Run flask mail-worker alongside the API."""

from datetime import timedelta
from email.message import EmailMessage
from email.utils import make_msgid
from hashlib import sha256
import secrets
import smtplib
import ssl
from urllib.parse import urlsplit
from flask import current_app
from werkzeug.exceptions import ServiceUnavailable
from database import db
from models import EmailToken, MailMessage, now


def configured():
    return bool(current_app.config["SMTP_HOST"] and current_app.config["MAIL_FROM"])


def validate_mail_config(app):
    cfg = app.config
    url = urlsplit(cfg["PUBLIC_APP_URL"])
    if (
        url.scheme not in ("http", "https")
        or not url.netloc
        or url.username
        or url.password
        or url.query
        or url.fragment
        or url.path not in ("", "/")
    ):
        raise RuntimeError(
            "PUBLIC_APP_URL must be the frontend origin without a path or credentials."
        )
    if cfg["PUBLIC_APP_URL"].rstrip("/") not in cfg["ALLOWED_ORIGINS"]:
        raise RuntimeError("PUBLIC_APP_URL must be in ALLOWED_ORIGINS.")
    if cfg["SMTP_SECURITY"] not in ("starttls", "ssl", "none"):
        raise RuntimeError("SMTP_SECURITY must be starttls, ssl or none.")
    if bool(cfg["SMTP_USERNAME"]) != bool(cfg["SMTP_PASSWORD"]):
        raise RuntimeError("Set both SMTP_USERNAME and SMTP_PASSWORD.")
    if cfg["MAIL_FROM"] and (
        "@" not in cfg["MAIL_FROM"] or any(c in cfg["MAIL_FROM"] for c in "\r\n")
    ):
        raise RuntimeError("MAIL_FROM must be an email address.")
    if cfg["APP_ENV"] == "production":
        if url.scheme != "https" or cfg["SMTP_SECURITY"] == "none":
            raise RuntimeError(
                "Production email requires HTTPS links and TLS for SMTP."
            )
        if not cfg["SMTP_HOST"] or not cfg["MAIL_FROM"]:
            raise RuntimeError("Production requires SMTP_HOST and MAIL_FROM.")


def require_mail():
    if not configured():
        raise ServiceUnavailable(
            "Email delivery is not configured yet. Please contact the store administrator."
        )


def queue_message(recipient, subject, message, expires=None):
    db.session.add(
        MailMessage(
            payload={"to": recipient, "subject": subject, "body": message},
            expires_at=expires or now() + timedelta(hours=24),
        )
    )


def queue_link(user, purpose):
    # Bound per-account mail independently of the request's IP. Keep earlier links
    # usable so a repeated request cannot invalidate a link already in transit.
    recent = (
        EmailToken.query.filter_by(user_id=user.id, purpose=purpose)
        .filter(EmailToken.created_at > now() - timedelta(minutes=2))
        .first()
    )
    if recent:
        return
    token = secrets.token_urlsafe(32)
    expiry = now() + (
        timedelta(minutes=30) if purpose == "reset" else timedelta(hours=24)
    )
    db.session.add(
        EmailToken(
            token_hash=sha256(token.encode()).hexdigest(),
            user_id=user.id,
            purpose=purpose,
            expires_at=expiry,
        )
    )
    page = "reset-password" if purpose == "reset" else "verify-email"
    link = current_app.config["PUBLIC_APP_URL"].rstrip("/") + "/#" + page + "/" + token
    action = "Reset your password" if purpose == "reset" else "Verify your email"
    duration = "30 minutes" if purpose == "reset" else "24 hours"
    queue_message(
        user.email,
        "AuraStyle — " + action,
        f"Hello {user.name},\n\n{action} using this single-use link:\n{link}\n\n"
        f"This link expires in {duration}. If you did not request this, ignore this email. "
        "Never share this link or your password.\n\nAuraStyle",
        expiry,
    )


def send_smtp(payload, message_id):
    cfg = current_app.config
    message = EmailMessage()
    message["From"] = cfg["MAIL_FROM"]
    message["To"] = payload["to"]
    message["Subject"] = payload["subject"]
    message["Message-ID"] = message_id
    message.set_content(payload["body"])
    context = ssl.create_default_context()
    smtp_class = smtplib.SMTP_SSL if cfg["SMTP_SECURITY"] == "ssl" else smtplib.SMTP
    kwargs = {"timeout": 15}
    if cfg["SMTP_SECURITY"] == "ssl":
        kwargs["context"] = context
    with smtp_class(cfg["SMTP_HOST"], cfg["SMTP_PORT"], **kwargs) as smtp:
        smtp.ehlo()
        if cfg["SMTP_SECURITY"] == "starttls":
            smtp.starttls(context=context)
            smtp.ehlo()
        if cfg["SMTP_USERNAME"]:
            smtp.login(cfg["SMTP_USERNAME"], cfg["SMTP_PASSWORD"])
        if smtp.send_message(message):
            raise smtplib.SMTPException("Recipient refused")


def deliver_batch(limit=20):
    require_mail()
    sent = failed = 0
    for _ in range(limit):
        # PostgreSQL row locks let workers share the queue. SQLite: run one worker.
        item = (
            MailMessage.query.filter_by(status="pending")
            .filter(MailMessage.next_attempt_at <= now())
            .order_by(MailMessage.id)
            .with_for_update(skip_locked=True)
            .first()
        )
        if not item:
            db.session.rollback()
            break
        if item.expires_at <= now():
            item.status, item.payload = "expired", None
            db.session.commit()
            continue
        item.attempts += 1
        try:
            send_smtp(item.payload, make_msgid(idstring=f"aurastyle-{item.id}"))
        except (smtplib.SMTPException, OSError) as exc:
            failed += 1
            item.next_attempt_at = now() + timedelta(
                seconds=min(900, 30 * 2 ** min(item.attempts, 5))
            )
            if item.attempts >= 8:
                item.status, item.payload = "failed", None
            current_app.logger.warning(
                "SMTP delivery failed for queue record %s (%s)",
                item.id,
                type(exc).__name__,
            )
        else:
            sent += 1
            item.status, item.payload = "sent", None
        db.session.commit()
    EmailToken.query.filter(EmailToken.expires_at <= now()).delete()
    MailMessage.query.filter(
        MailMessage.created_at < now() - timedelta(days=7)
    ).delete()
    db.session.commit()
    return sent, failed
