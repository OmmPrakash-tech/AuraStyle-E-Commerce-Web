import os
import pickle
import faiss
import numpy as np

from embedding import get_image_embedding
from app import app
from models import Product

EMBEDDING_DIM = 512

vectors = []
product_ids = []

with app.app_context():

    products = Product.query.all()

    for product in products:

        image_path = product.image_path

        if not os.path.exists(image_path):
            print(f"Image not found: {image_path}")
            continue

        embedding = get_image_embedding(image_path)

        vectors.append(embedding[0])
        product_ids.append(product.id)

vectors = np.array(vectors).astype("float32")

index = faiss.IndexFlatIP(EMBEDDING_DIM)
index.add(vectors)

os.makedirs("../embeddings", exist_ok=True)

faiss.write_index(index, "../embeddings/vectors.index")

with open("../embeddings/product_ids.pkl", "wb") as f:
    pickle.dump(product_ids, f)

print("FAISS index created successfully!")
print(f"Indexed {len(product_ids)} products.")