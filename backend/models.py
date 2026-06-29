from database import db

from sqlalchemy.dialects.postgresql import JSONB


class Product(db.Model):

    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)

    name = db.Column(db.String(200), nullable=False)

    brand = db.Column(db.String(100))

    category = db.Column(db.String(100))

    color = db.Column(db.String(50))

    material = db.Column(db.String(100))

    season = db.Column(db.String(50))

    price = db.Column(db.Float)

    image_path = db.Column(db.String(500))

    description = db.Column(db.Text)

    details = db.Column(JSONB)

    images = db.Column(JSONB)

    sizes = db.Column(JSONB)

    colors = db.Column(JSONB)

    rating = db.Column(db.Float, default=0)

    review_count = db.Column(db.Integer, default=0)

    badge = db.Column(db.String(20))

    aspect_ratio = db.Column(db.String(20), default="portrait")

    model_color = db.Column(db.String(20))

    is_3d_available = db.Column(db.Boolean, default=False)