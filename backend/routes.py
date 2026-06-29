from flask import Blueprint, jsonify, request
from database import db
from models import Product

api = Blueprint("api", __name__)


@api.route("/")
def home():
    return jsonify({"message": "AuraStyle Backend Running"})


# Get all products
@api.route("/products", methods=["GET"])
def get_products():
    products = Product.query.all()

    data = []

    for p in products:
        data.append({
            "id": p.id,
            "name": p.name,
            "brand": p.brand,
            "category": p.category,
            "color": p.color,
            "material": p.material,
            "season": p.season,
            "price": p.price,
            "image_path": p.image_path

        })

    return jsonify(data)


# Get one product
@api.route("/products/<int:id>", methods=["GET"])
def get_product(id):

    product = Product.query.get(id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    return jsonify({
        "id": product.id,
        "name": product.name,
        "brand": product.brand,
        "category": product.category,
        "color": product.color,
        "material": product.material,
        "season": product.season,
        "price": product.price,
        "image_path": product.image_path
    })


# Create product
@api.route("/products", methods=["POST"])
def create_product():

    data = request.json

    product = Product(
        name=data["name"],
        brand=data.get("brand"),
        category=data.get("category"),
        color=data.get("color"),
        material=data.get("material"),
        season=data.get("season"),
        price=data.get("price"),
        image_path=data.get("image_path")
    )

    db.session.add(product)
    db.session.commit()

    return jsonify({
        "message": "Product added successfully",
        "id": product.id
    }), 201


# Update product
@api.route("/products/<int:id>", methods=["PUT"])
def update_product(id):

    product = Product.query.get(id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    data = request.json

    product.name = data.get("name", product.name)
    product.brand = data.get("brand", product.brand)
    product.category = data.get("category", product.category)
    product.color = data.get("color", product.color)
    product.material = data.get("material", product.material)
    product.season = data.get("season", product.season)
    product.price = data.get("price", product.price)
    product.image_path = data.get("image_path", product.image_path)
    db.session.commit()

    return jsonify({"message": "Product updated successfully"})


# Delete product
@api.route("/products/<int:id>", methods=["DELETE"])
def delete_product(id):

    product = Product.query.get(id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    db.session.delete(product)
    db.session.commit()

    return jsonify({"message": "Product deleted successfully"})