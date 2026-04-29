MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L-6-v2"

_reranker = None
_available = None


def _get_reranker():
    global _reranker, _available
    if _available is None:
        try:
            from sentence_transformers import CrossEncoder
            _reranker = CrossEncoder(MODEL_NAME)
            _available = True
        except Exception as e:
            print(f"[reranker] Cross-encoder yüklenemedi, atlanıyor: {e}")
            _available = False
    return _reranker if _available else None


def rerank(query: str, chunks: list, top_k: int = 15) -> list:
    if len(chunks) <= top_k:
        return chunks

    reranker = _get_reranker()
    if reranker is None:
        return chunks[:top_k]

    pairs = [(query, c["text"]) for c in chunks]
    scores = reranker.predict(pairs)
    ranked = sorted(zip(scores, chunks), key=lambda x: x[0], reverse=True)
    return [c for _, c in ranked[:top_k]]
