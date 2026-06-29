from database import db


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