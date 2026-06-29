from services.clip_service import get_image_embedding
from services.vector_service import VectorDatabase

vector_db = VectorDatabase()


def index_product(product):
    """
    Generate embedding for a product image
    and add it to the FAISS index.
    """

    if not product.image_path:
        print(f"Product {product.id} has no image.")
        return

    embedding = get_image_embedding(product.image_path)

    vector_db.add_embedding(product.id, embedding)

    print(f"Indexed Product {product.id}: {product.name}")