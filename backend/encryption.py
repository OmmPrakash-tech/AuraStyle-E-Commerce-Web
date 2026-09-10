"""Authenticated encryption for private JSON fields, with rolling key support."""

import json
from pathlib import Path
from cryptography.fernet import Fernet, MultiFernet
from flask import current_app
from sqlalchemy import JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import TypeDecorator


def init_encryption(app):
    keys = app.config.get("DATA_ENCRYPTION_KEYS", "")
    if not keys:
        if app.config["APP_ENV"] == "production":
            raise RuntimeError("Set DATA_ENCRYPTION_KEYS before starting production.")
        if app.testing:
            keys = Fernet.generate_key().decode()
        else:
            path = Path(app.instance_path) / "encryption.key"
            try:
                with path.open("xb") as handle:
                    handle.write(Fernet.generate_key())
                path.chmod(0o600)
            except FileExistsError:
                pass
            keys = path.read_text(encoding="ascii").strip()
    try:
        app.extensions["data_cipher"] = MultiFernet(
            [Fernet(key.strip()) for key in keys.split(",") if key.strip()]
        )
    except (ValueError, TypeError) as exc:
        raise RuntimeError(
            "DATA_ENCRYPTION_KEYS must contain valid Fernet keys."
        ) from exc


class EncryptedJSON(TypeDecorator):
    impl = JSON
    cache_ok = True

    def load_dialect_impl(self, dialect):
        return dialect.type_descriptor(
            JSONB() if dialect.name == "postgresql" else JSON()
        )

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return {
            "encrypted_v1": current_app.extensions["data_cipher"]
            .encrypt(json.dumps(value, ensure_ascii=False).encode("utf-8"))
            .decode("ascii")
        }

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, dict) and "encrypted_v1" in value:
            return json.loads(
                current_app.extensions["data_cipher"].decrypt(
                    value["encrypted_v1"].encode("ascii")
                )
            )
        # Compatibility only: db-upgrade encrypts legacy records in place.
        return value
