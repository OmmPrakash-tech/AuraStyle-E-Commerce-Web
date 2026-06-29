import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app
from models import Product
from services.image_service import index_product

with app.app_context():
    products = Product.query.all()

    print(f"Found {len(products)} products")

    for product in products:
        index_product(product)

    print("Finished building FAISS index.")