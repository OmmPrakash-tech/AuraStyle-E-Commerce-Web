from database import db
from encryption import EncryptedJSON

from datetime import datetime, timezone
from sqlalchemy import JSON
from sqlalchemy.dialects.postgresql import JSONB

JSON_TYPE = JSON().with_variant(JSONB, "postgresql")


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Product(db.Model):

    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)

    catalog_key = db.Column(db.String(64), unique=True)
    name = db.Column(db.String(200), nullable=False)

    brand = db.Column(db.String(100))

    category = db.Column(db.String(100))

    color = db.Column(db.String(50))

    material = db.Column(db.String(100))

    season = db.Column(db.String(50))

    price = db.Column(db.Numeric(12, 2), nullable=False)

    image_path = db.Column(db.String(500))

    description = db.Column(db.Text)

    details = db.Column(JSON_TYPE)

    images = db.Column(JSON_TYPE)

    sizes = db.Column(JSON_TYPE)

    colors = db.Column(JSON_TYPE)

    rating = db.Column(db.Float, default=0)

    review_count = db.Column(db.Integer, default=0)

    badge = db.Column(db.String(20))

    aspect_ratio = db.Column(db.String(20), default="portrait")

    model_color = db.Column(db.String(20))

    is_3d_available = db.Column(db.Boolean, default=False)
    stock = db.Column(db.Integer, nullable=False, default=0)
    active = db.Column(db.Boolean, nullable=False, default=True)
    version = db.Column(db.Integer, nullable=False, default=1)
    __table_args__ = (db.CheckConstraint("stock >= 0", name="positive_stock"),)

    def to_dict(self):
        result = {
            key: getattr(self, key)
            for key in (
                "id",
                "name",
                "brand",
                "category",
                "color",
                "material",
                "season",
                "description",
                "image_path",
                "stock",
                "active",
                "version",
            )
        }
        result.update(
            price=float(self.price or 0),
            details=self.details or [],
            images=self.images or ([self.image_path] if self.image_path else []),
            sizes=self.sizes or [],
            colors=self.colors or [],
            rating=self.rating or 0,
            reviewCount=self.review_count or 0,
            badge=self.badge,
            aspectRatio=self.aspect_ratio or "portrait",
            modelColor=self.model_color,
            is3DAvailable=False,
        )
        return result


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(254), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="customer")
    active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=now)
    email_verified = db.Column(db.Boolean, nullable=False, default=False)

    def to_dict(self):
        return dict(
            id=self.id,
            name=self.name,
            email=self.email,
            role=self.role,
            active=self.active,
            emailVerified=self.email_verified,
            createdAt=self.created_at.isoformat() + "Z",
        )


class AuthSession(db.Model):
    __tablename__ = "auth_sessions"
    token_hash = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    csrf = db.Column(db.String(64), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False, index=True)


class Address(db.Model):
    __tablename__ = "addresses"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    data = db.Column(EncryptedJSON(), nullable=False)

    def to_dict(self):
        return dict(id=self.id, **self.data)


class Order(db.Model):
    __tablename__ = "orders"
    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    idempotency_key = db.Column(db.String(80), nullable=False)
    request_hash = db.Column(db.String(64), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="placed")
    payment_status = db.Column(db.String(20), nullable=False, default="unpaid")
    subtotal = db.Column(db.Numeric(12, 2), nullable=False)
    shipping = db.Column(db.Numeric(12, 2), nullable=False)
    total = db.Column(db.Numeric(12, 2), nullable=False)
    address = db.Column(EncryptedJSON(), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=now, index=True)
    items = db.relationship("OrderItem", lazy="selectin", cascade="all, delete-orphan")
    __table_args__ = (
        db.UniqueConstraint("user_id", "idempotency_key", name="order_idempotency"),
    )

    def to_dict(self):
        return dict(
            id=self.id,
            userId=self.user_id,
            status=self.status,
            paymentStatus=self.payment_status,
            paymentMethod="cash_on_delivery",
            subtotal=float(self.subtotal),
            shipping=float(self.shipping),
            total=float(self.total),
            currency="INR",
            address=self.address,
            createdAt=self.created_at.isoformat() + "Z",
            items=[i.to_dict() for i in self.items],
        )


class OrderItem(db.Model):
    __tablename__ = "order_items"
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(
        db.String(36), db.ForeignKey("orders.id"), nullable=False, index=True
    )
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    image = db.Column(db.String(500))
    size = db.Column(db.String(40))
    color = db.Column(db.String(40))
    quantity = db.Column(db.Integer, nullable=False)
    price = db.Column(db.Numeric(12, 2), nullable=False)

    def to_dict(self):
        return dict(
            productId=self.product_id,
            name=self.name,
            image=self.image,
            size=self.size,
            color=self.color,
            quantity=self.quantity,
            price=float(self.price),
            subtotal=float(self.price * self.quantity),
        )


class Review(db.Model):
    __tablename__ = "reviews"
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(
        db.Integer, db.ForeignKey("products.id"), nullable=False, index=True
    )
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    rating = db.Column(db.Integer, nullable=False)
    text = db.Column(db.String(1500), nullable=False)
    created_at = db.Column(db.DateTime, default=now, nullable=False)
    __table_args__ = (db.UniqueConstraint("product_id", "user_id"),)


class EmailToken(db.Model):
    __tablename__ = "email_tokens"
    token_hash = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    purpose = db.Column(db.String(20), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=now)


class MailMessage(db.Model):
    __tablename__ = "mail_outbox"
    id = db.Column(db.Integer, primary_key=True)
    payload = db.Column(EncryptedJSON(), nullable=True)
    status = db.Column(db.String(20), nullable=False, default="pending", index=True)
    attempts = db.Column(db.Integer, nullable=False, default=0)
    next_attempt_at = db.Column(db.DateTime, nullable=False, default=now)
    expires_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=now)
