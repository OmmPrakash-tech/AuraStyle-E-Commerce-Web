import faiss
import numpy as np
import pickle

index = faiss.read_index("../embeddings/vectors.index")

with open("../embeddings/product_ids.pkl", "rb") as f:

    product_ids = pickle.load(f)


def search(vector, top_k=10):

    scores, ids = index.search(vector.astype(np.float32), top_k)

    results = []

    for score, idx in zip(scores[0], ids[0]):

        if idx == -1:
            continue

        results.append({

            "id": product_ids[idx],

            "score": float(score)

        })

    return results