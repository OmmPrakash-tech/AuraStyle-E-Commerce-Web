"""Rebuild optional CLIP embeddings for local catalog images."""

from pathlib import Path
from app import create_app
from models import Product


def main():
    from services.clip_service import get_image_embedding
    from services.vector_service import VectorDatabase

    app = create_app()
    index = VectorDatabase(reset=True)
    with app.app_context():
        for product in Product.query.filter_by(active=True):
            value = product.image_path or ((product.images or [""])[0])
            if not value or value.startswith("http"):
                continue
            image = Path(app.root_path) / value.lstrip("/")
            if image.is_file():
                index.add_embedding(product.id, get_image_embedding(str(image)))
        index.save()
        print(f"Indexed {len(index.product_ids)} local product images.")


if __name__ == "__main__":
    main()
