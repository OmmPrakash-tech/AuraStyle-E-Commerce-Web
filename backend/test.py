import numpy as np
from services.vector_service import VectorDatabase

db = VectorDatabase()

embedding = np.random.rand(1, 512).astype("float32")

db.add_embedding(1, embedding)

print(db.search(embedding))