"""Optional local FAISS index; not imported by core storefront requests."""

from pathlib import Path
import faiss
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "embeddings"


class VectorDatabase:
    def __init__(self, reset=False):
        ROOT.mkdir(exist_ok=True)
        self.index = faiss.IndexFlatIP(512)
        self.product_ids = []
        if (
            not reset
            and (ROOT / "vectors.index").exists()
            and (ROOT / "product_ids.npy").exists()
        ):
            self.index = faiss.read_index(str(ROOT / "vectors.index"))
            self.product_ids = np.load(
                ROOT / "product_ids.npy", allow_pickle=False
            ).tolist()
            if self.index.ntotal != len(self.product_ids):
                raise ValueError("Index metadata mismatch. Rebuild index.")

    def add_embedding(self, product_id, embedding):
        if product_id in self.product_ids:
            return
        self.index.add(embedding.astype("float32"))
        self.product_ids.append(product_id)

    def search(self, embedding, k=5):
        scores, ids = self.index.search(embedding.astype("float32"), k)
        return [
            dict(product_id=int(self.product_ids[i]), score=float(score))
            for score, i in zip(scores[0], ids[0])
            if 0 <= i < len(self.product_ids)
        ]

    def save(self):
        faiss.write_index(self.index, str(ROOT / "vectors.index"))
        np.save(
            ROOT / "product_ids.npy",
            np.array(self.product_ids, dtype="int64"),
            allow_pickle=False,
        )
