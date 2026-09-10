"""Compatibility entry point for optional offline vector search."""


def search(vector, top_k=10):
    from services.vector_service import VectorDatabase

    return VectorDatabase().search(vector, k=top_k)
