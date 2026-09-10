from functools import wraps
from hashlib import sha256
from datetime import timedelta
import secrets
from flask import request, g, current_app, jsonify
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.exceptions import Unauthorized, Forbidden
from database import db
from models import AuthSession, User, now

limiter = Limiter(key_func=get_remote_address, default_limits=["300 per minute"])
COOKIE = "aurastyle_session"


def current_user():
    token = request.cookies.get(COOKIE, "")
    auth = (
        db.session.get(AuthSession, sha256(token.encode()).hexdigest())
        if token
        else None
    )
    user = (
        db.session.get(User, auth.user_id) if auth and auth.expires_at > now() else None
    )
    if not user or not user.active:
        return None, None
    return user, auth


def require_user(admin=False):
    def decorator(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            g.user, g.auth = current_user()
            if not g.user:
                raise Unauthorized("Please sign in to continue.")
            if admin and g.user.role != "admin":
                raise Forbidden("Administrator access required.")
            if request.method not in (
                "GET",
                "HEAD",
                "OPTIONS",
            ) and not secrets.compare_digest(
                request.headers.get("X-CSRF-Token", ""), g.auth.csrf
            ):
                raise Forbidden(
                    "Your session could not be verified. Refresh and try again."
                )
            return fn(*args, **kwargs)

        return wrapped

    return decorator


def sign_in(user):
    old = request.cookies.get(COOKIE, "")
    if old:
        db.session.query(AuthSession).filter_by(
            token_hash=sha256(old.encode()).hexdigest()
        ).delete()
    db.session.query(AuthSession).filter(AuthSession.expires_at < now()).delete()
    token, csrf = secrets.token_urlsafe(32), secrets.token_hex(32)
    db.session.add(
        AuthSession(
            token_hash=sha256(token.encode()).hexdigest(),
            user_id=user.id,
            csrf=csrf,
            expires_at=now() + timedelta(days=7),
        )
    )
    db.session.commit()
    response = jsonify(user=user.to_dict(), csrfToken=csrf)
    response.set_cookie(
        COOKIE,
        token,
        max_age=604800,
        httponly=True,
        secure=current_app.config["COOKIE_SECURE"],
        samesite="Lax",
        path="/",
    )
    return response
