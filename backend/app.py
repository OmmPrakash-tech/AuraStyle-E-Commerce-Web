from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
from werkzeug.exceptions import HTTPException, Forbidden
from config import Config
from database import db
from security import limiter


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if overrides:
        app.config.update(overrides)
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)
    from encryption import init_encryption
    from services.mail_service import validate_mail_config

    init_encryption(app)
    validate_mail_config(app)
    if app.config["APP_ENV"] == "production":
        if app.config["RATELIMIT_STORAGE_URI"] == "memory://":
            raise RuntimeError(
                "Production requires shared RATELIMIT_STORAGE_URI (Redis)."
            )
        if any(
            not origin.startswith("https://")
            for origin in app.config["ALLOWED_ORIGINS"]
        ):
            raise RuntimeError("Production origins must use HTTPS.")
    hops = app.config["TRUST_PROXY_HOPS"]
    if not 0 <= hops <= 2:
        raise RuntimeError("TRUST_PROXY_HOPS must be 0, 1 or 2.")
    if hops:
        from werkzeug.middleware.proxy_fix import ProxyFix

        app.wsgi_app = ProxyFix(
            app.wsgi_app, x_for=hops, x_proto=0, x_host=0, x_port=0, x_prefix=0
        )
    db.init_app(app)
    limiter.init_app(app)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["ALLOWED_ORIGINS"]}},
        supports_credentials=True,
    )
    from routes import api

    app.register_blueprint(api, url_prefix="/api")

    @app.before_request
    def origin_guard():
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            origin = request.headers.get("Origin")
            if origin and origin not in app.config["ALLOWED_ORIGINS"]:
                raise Forbidden("Request origin is not allowed.")
            if request.headers.get("Sec-Fetch-Site") == "cross-site":
                raise Forbidden("Cross-site requests are not allowed.")

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.errorhandler(HTTPException)
    def http_error(error):
        db.session.rollback()
        return jsonify(error=error.description), error.code

    @app.errorhandler(IntegrityError)
    def conflict(error):
        db.session.rollback()
        return (
            jsonify(
                error="This record conflicts with an existing record. Refresh and retry."
            ),
            409,
        )

    @app.errorhandler(SQLAlchemyError)
    def database_error(error):
        db.session.rollback()
        app.logger.error("Database operation failed (%s).", type(error).__name__)
        return (
            jsonify(error="The database is temporarily unavailable. Please try again."),
            503,
        )

    @app.errorhandler(Exception)
    def unexpected(error):
        db.session.rollback()
        app.logger.error("Unexpected request error (%s).", type(error).__name__)
        return jsonify(error="Something went wrong. Please try again."), 500

    @app.get("/uploads/products/<path:filename>")
    def uploaded_file(filename):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename, max_age=86400)

    from cli import register_commands

    register_commands(app)
    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000, debug=False)
