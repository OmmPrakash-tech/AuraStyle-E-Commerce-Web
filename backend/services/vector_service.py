import os
import faiss
import numpy as np

INDEX_PATH = "embeddings/vectors.index"
IDS_PATH = "embeddings/product_ids.npy"

DIMENSION = 512


class VectorDatabase:

    def __init__(self):

        if os.path.exists(INDEX_PATH):

            print("Loading existing FAISS index...")

            self.index = faiss.read_index(INDEX_PATH)

            self.product_ids = list(np.load(IDS_PATH))

        else:

            print("Creating new FAISS index...")

            self.index = faiss.IndexFlatIP(DIMENSION)

            self.product_ids = []

    def add_embedding(self, product_id, embedding):

        self.index.add(embedding)

        self.product_ids.append(product_id)

        self.save()

    def search(self, embedding, k=5):

        distances, indices = self.index.search(embedding, k)

        results = []

        for distance, idx in zip(distances[0], indices[0]):

            if idx == -1:
                continue

            results.append({
                "product_id": int(self.product_ids[idx]),
                "score": float(distance)
            })

        return results

    def save(self):

        faiss.write_index(self.index, INDEX_PATH)

        np.save(IDS_PATH, np.array(self.product_ids))