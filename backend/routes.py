from flask import Blueprint, jsonify, request
from database import db
from models import Product
from services.clip_service import get_text_embedding
from services.vector_service import VectorDatabase
from models import Product

vector_db = VectorDatabase()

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
        "price": p.price,

        "description": p.description,
        "details": p.details,

        "category": p.category,

        "images": p.images,
        "image_path": p.image_path,

        "sizes": p.sizes,
        "colors": p.colors,

        "color": p.color,
        "material": p.material,
        "season": p.season,

        "rating": p.rating,
        "reviewCount": p.review_count,

        "badge": p.badge,
        "aspectRatio": p.aspect_ratio,
        "modelColor": p.model_color,
        "is3DAvailable": p.is_3d_available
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
        "price": product.price,

        "description": product.description,
        "details": product.details or [],

        "category": product.category,

        "images": product.images or [],
        "image_path": product.image_path,

        "sizes": product.sizes or [],
        "colors": product.colors,

        "color": product.color or [],
        "material": product.material,
        "season": product.season,

        "rating": product.rating,
        "reviewCount": product.review_count,

        "badge": product.badge,
        "aspectRatio": product.aspect_ratio,
        "modelColor": product.model_color,
        "is3DAvailable": product.is_3d_available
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

        description=data.get("description"),

        details=data.get("details", []),

        images=data.get("images", []),

        image_path=data.get("image_path"),

        sizes=data.get("sizes", []),

        colors=data.get("colors", []),

        rating=data.get("rating", 0),

        review_count=data.get("reviewCount", 0),

        badge=data.get("badge"),

        aspect_ratio=data.get("aspectRatio", "portrait"),

        model_color=data.get("modelColor"),

        is_3d_available=data.get("is3DAvailable", False)
    )

    db.session.add(product)
    db.session.commit()

    return jsonify({
        "message": "Product added successfully",
        "product": product.to_dict()
    }), 201

# Update product
@api.route("/products/<int:id>", methods=["PUT"])
def update_product(id):

    product = db.session.get(Product, id)

    if product is None:
        return jsonify({"error": "Product not found"}), 404

    data = request.json

    product.name = data.get("name", product.name)
    product.brand = data.get("brand", product.brand)
    product.category = data.get("category", product.category)

    product.color = data.get("color", product.color)
    product.material = data.get("material", product.material)
    product.season = data.get("season", product.season)

    product.price = data.get("price", product.price)

    product.description = data.get("description", product.description)

    product.details = data.get("details", product.details)

    product.images = data.get("images", product.images)

    product.image_path = data.get("image_path", product.image_path)

    product.sizes = data.get("sizes", product.sizes)

    product.colors = data.get("colors", product.colors)

    product.rating = data.get("rating", product.rating)

    product.review_count = data.get("reviewCount", product.review_count)

    product.badge = data.get("badge", product.badge)

    product.aspect_ratio = data.get("aspectRatio", product.aspect_ratio)

    product.model_color = data.get("modelColor", product.model_color)

    product.is_3d_available = data.get(
        "is3DAvailable",
        product.is_3d_available
    )

    db.session.commit()

    return jsonify({
        "message": "Product updated successfully",
        "product": product.to_dict()
    })

# Delete product
@api.route("/products/<int:id>", methods=["DELETE"])
def delete_product(id):

    product = db.session.get(Product, id)

    if product is None:
        return jsonify({
            "error": "Product not found"
        }), 404

    db.session.delete(product)
    db.session.commit()

    return jsonify({
        "message": "Product deleted successfully",
        "deletedProductId": id
    }), 200


@api.route("/search/text", methods=["POST"])
def search_text():

    data = request.get_json()

    if not data or "query" not in data:
        return jsonify({"error": "Query is required"}), 400

    query = data["query"]

    # Generate CLIP embedding
    embedding = get_text_embedding(query)

    # Search FAISS
    results = vector_db.search(embedding, k=10)

    response = []

    for result in results:

        product = Product.query.get(result["product_id"])

        if not product:
            continue

        response.append({
            "id": product.id,
            "name": product.name,
            "brand": product.brand,
            "category": product.category,
            "color": product.color,
            "material": product.material,
            "season": product.season,
            "price": product.price,
            "image_path": product.image_path,
            "images": product.images,
            "score": round(result["score"], 4)
        })

    return jsonify(response)