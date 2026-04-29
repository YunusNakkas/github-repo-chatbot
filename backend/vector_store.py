import os
import chromadb
from chromadb.config import Settings

_client = None
_collection_cache: dict[str, chromadb.Collection] = {}


def _get_client() -> chromadb.ClientAPI:
    global _client
    if _client is None:
        path = os.getenv("CHROMA_PATH", "./chroma_db")
        _client = chromadb.PersistentClient(path=path)
    return _client


def _collection_name(repo_url: str) -> str:
    # URL'i collection ismine çevir (chroma harf/sayı/- kabul eder)
    return repo_url.replace("https://github.com/", "").replace("/", "--").replace(".", "-")[:60]


def upsert_chunks(repo_url: str, chunks: list[dict]) -> None:
    col = _get_or_create(repo_url)
    ids = [f"{c['metadata']['path']}::{c['metadata']['chunk_index']}" for c in chunks]
    docs = [c["text"] for c in chunks]
    embs = [c["embedding"] for c in chunks]
    metas = [c["metadata"] for c in chunks]

    # Chroma max 5461 item per call — batch'le
    batch = 500
    for i in range(0, len(ids), batch):
        col.upsert(
            ids=ids[i : i + batch],
            documents=docs[i : i + batch],
            embeddings=embs[i : i + batch],
            metadatas=metas[i : i + batch],
        )


def query_chunks(repo_url: str, query_embedding: list[float], top_k: int = 7) -> list[dict]:
    col = _get_or_create(repo_url)
    result = col.query(query_embeddings=[query_embedding], n_results=top_k)
    chunks = []
    for doc, meta in zip(result["documents"][0], result["metadatas"][0]):
        chunks.append({"text": doc, "metadata": meta})
    return chunks


def repo_exists(repo_url: str) -> bool:
    try:
        col = _get_or_create(repo_url)
        return col.count() > 0
    except Exception:
        return False


def _get_or_create(repo_url: str) -> chromadb.Collection:
    name = _collection_name(repo_url)
    if name not in _collection_cache:
        client = _get_client()
        _collection_cache[name] = client.get_or_create_collection(
            name=name,
            metadata={"hnsw:space": "cosine"},
        )
    return _collection_cache[name]
