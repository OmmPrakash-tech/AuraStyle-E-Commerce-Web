from pathlib import Path


def index_product(product):
    from services.clip_service import get_image_embedding
    from services.vector_service import VectorDatabase

    value = product.image_path
    if not value or value.startswith("http"):
        return False
    path = Path(__file__).resolve().parents[1] / value.lstrip("/")
    if not path.is_file():
        return False
    index = VectorDatabase()
    index.add_embedding(product.id, get_image_embedding(str(path)))
    index.save()
    return True
