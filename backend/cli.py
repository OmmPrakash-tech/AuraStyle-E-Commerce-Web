import json
from pathlib import Path
from datetime import datetime
import click
from sqlalchemy import inspect, text
from werkzeug.security import generate_password_hash
from database import db
from models import Product, User, Address, Order, MailMessage
from sqlalchemy.orm.attributes import flag_modified


def register_commands(app):
    @app.cli.command("db-upgrade")
    def upgrade():
        """Add commerce tables and safely extend the original product schema."""
        inspector = inspect(db.engine)
        if "products" in inspector.get_table_names():
            # Private catalog snapshot before modifying schema; never store credentials.
            backup_dir = Path(app.root_path) / "backups"
            backup_dir.mkdir(exist_ok=True)
            with db.engine.connect() as conn:
                records = [
                    dict(row)
                    for row in conn.execute(text("SELECT * FROM products")).mappings()
                ]
            (
                backup_dir
                / (datetime.now().strftime("%Y%m%d-%H%M%S") + "-products.json")
            ).write_text(json.dumps(records, default=str, indent=2), encoding="utf-8")
            columns = {c["name"] for c in inspector.get_columns("products")}
            with db.engine.begin() as conn:
                for name, definition in {
                    "stock": "INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)",
                    "catalog_key": "VARCHAR(64)",
                    "active": "BOOLEAN NOT NULL DEFAULT TRUE",
                    "version": "INTEGER NOT NULL DEFAULT 1",
                }.items():
                    if name not in columns:
                        conn.execute(
                            text(f"ALTER TABLE products ADD COLUMN {name} {definition}")
                        )
                if db.engine.dialect.name == "postgresql":
                    conn.execute(
                        text(
                            "ALTER TABLE products ALTER COLUMN price TYPE NUMERIC(12,2) USING ROUND(price::numeric,2)"
                        )
                    )
        if "users" in inspector.get_table_names():
            columns = {c["name"] for c in inspector.get_columns("users")}
            if "email_verified" not in columns:
                with db.engine.begin() as conn:
                    conn.execute(
                        text(
                            "ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE"
                        )
                    )
                    conn.execute(
                        text(
                            "UPDATE users SET email_verified = TRUE WHERE role = 'admin'"
                        )
                    )
        db.create_all()
        _encrypt_private_data()

        with db.engine.begin() as conn:
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_products_catalog ON products (active, category, price)"
                )
            )
        with db.engine.begin() as conn:
            conn.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS ix_products_catalog_key ON products (catalog_key)"
                )
            )
        click.echo(
            "Schema upgraded. Existing products retained; verify inventory before selling."
        )

    @app.cli.command("create-admin")
    @click.option("--email", prompt=True)
    @click.option("--name", prompt=True)
    @click.password_option(confirmation_prompt=True)
    def create_admin(email, name, password):
        """Create an admin without default or hard-coded credentials."""
        from validation import (
            email as validate_email,
            password as validate_password,
            text as validate_text,
        )

        email = validate_email({"email": email})
        name = validate_text({"name": name}, "name", 2, 100)
        validate_password({"password": password})
        if User.query.filter_by(email=email).first():
            raise click.ClickException("Account already exists. No role was changed.")
        db.session.add(
            User(
                email=email,
                name=name,
                password_hash=generate_password_hash(password),
                role="admin",
                email_verified=True,
            )
        )
        db.session.commit()
        click.echo("Administrator created.")

    @app.cli.command("encrypt-private-data")
    def encrypt_private_data():
        _encrypt_private_data()

    def _encrypt_private_data():
        """Encrypt legacy private data or re-encrypt with the first configured key."""
        count = 0
        for model, field in (
            (Address, "data"),
            (Order, "address"),
            (MailMessage, "payload"),
        ):
            for item in db.session.execute(
                db.select(model).execution_options(yield_per=100)
            ).scalars():
                if getattr(item, field) is not None:
                    flag_modified(item, field)
                    count += 1
        db.session.commit()
        click.echo(f"Encrypted {count} private records with the current key.")

    @app.cli.command("mail-worker")
    @click.option("--once", is_flag=True, help="Process a single batch and exit.")
    def mail_worker(once):
        """Deliver queued email with bounded retries. Never prints recipient data or links."""
        import time
        from services.mail_service import deliver_batch, require_mail
        from sqlalchemy.exc import SQLAlchemyError

        require_mail()
        while True:
            try:
                sent, failed = deliver_batch()
                if sent or failed or once:
                    click.echo(f"SMTP accepted: {sent}; failed attempts: {failed}.")
                if once and failed:
                    raise click.ClickException(
                        "Some deliveries failed; inspect SMTP configuration and retry the worker."
                    )
            except SQLAlchemyError as exc:
                db.session.rollback()
                if once:
                    raise click.ClickException(
                        "Mail queue database unavailable."
                    ) from exc
                app.logger.error(
                    "Mail queue database unavailable (%s)", type(exc).__name__
                )
            finally:
                db.session.remove()
            if once:
                break
            time.sleep(5)

    @app.cli.command("mail-status")
    def mail_status():
        """Show aggregate delivery state without revealing customer data."""
        for status, count in db.session.query(
            MailMessage.status, db.func.count()
        ).group_by(MailMessage.status):
            click.echo(f"{status}: {count}")

    @app.cli.command("seed-catalog")
    def seed_catalog():
        """Add curated sample inventory once; preserve all existing products and edits."""
        from validation import product_data

        records = json.loads(
            (Path(app.root_path) / "data" / "catalog.json").read_text(encoding="utf-8")
        )
        added = 0
        for record in records:
            key = record["catalog_key"]
            if Product.query.filter_by(catalog_key=key).first():
                continue
            values = product_data(record)
            db.session.add(Product(catalog_key=key, **values))
            added += 1
        db.session.commit()
        click.echo(
            f"Added {added} sample products. Existing inventory was not changed."
        )
