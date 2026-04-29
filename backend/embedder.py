from sentence_transformers import SentenceTransformer

MODEL_NAME = "all-MiniLM-L6-v2"  # ~90MB, ücretsiz, lokal çalışır

_model = None


def _get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


def embed_chunks(chunks: list[dict]) -> list[dict]:
    model = _get_model()
    texts = [c["text"] for c in chunks]
    embeddings = model.encode(texts, batch_size=64, show_progress_bar=True)
    for chunk, emb in zip(chunks, embeddings):
        chunk["embedding"] = emb.tolist()
    return chunks


def embed_query(query: str) -> list[float]:
    model = _get_model()
    return _get_model().encode([query])[0].tolist()
