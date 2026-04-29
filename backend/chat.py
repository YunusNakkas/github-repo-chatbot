import os
from typing import Optional, Iterator
from groq import Groq
from embedder import embed_query
from vector_store import query_chunks
from reranker import rerank

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

SYSTEM_PROMPT = """Sen bir GitHub repository asistanısın.
Sana verilen kod ve doküman parçalarını kullanarak kullanıcının sorularını cevapla.
Cevabında hangi dosyadan bilgi aldığını belirt (dosya yolu ile).
Eğer verilen parçalarda cevap bulamazsan "Bu konuda kaynaklarda bilgi bulamadım." de — asla uydurma."""


def chat_stream(repo_url: str, question: str, history: Optional[list] = None) -> Iterator[str]:
    # 1. Multi-query varyantları üret
    queries = _generate_queries(question)

    # 2. Her varyant için retrieval, deduplicate
    seen: dict[str, dict] = {}
    for q in queries:
        emb = embed_query(q)
        for chunk in query_chunks(repo_url, emb, top_k=15):
            cid = f"{chunk['metadata']['path']}::{chunk['metadata']['chunk_index']}"
            if cid not in seen:
                seen[cid] = chunk

    # 3. Rerank → top-15
    chunks = rerank(question, list(seen.values()), top_k=15)
    context = _format_context(chunks)

    # 4. Stream et
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if history:
        messages.extend(history[-6:])
    messages.append({
        "role": "user",
        "content": f"Kaynak parçalar:\n{context}\n\nSoru: {question}",
    })

    stream = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=messages,
        max_tokens=2048,
        stream=True,
    )

    for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


def _generate_queries(question: str) -> list[str]:
    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {
                "role": "system",
                "content": (
                    "Verilen soruyu kod tabanında arama yapmak için 3 farklı şekilde yeniden ifade et:\n"
                    "1. Teknik terimlerle (gerekirse İngilizce)\n"
                    "2. Farklı Türkçe kelimelerle\n"
                    "3. Kısa bir varsayımsal cevap cümlesi\n\n"
                    "Sadece 3 satır yaz, numara veya tire koyma."
                ),
            },
            {"role": "user", "content": question},
        ],
        max_tokens=200,
    )
    lines = [
        l.strip().lstrip("0123456789.-) ")
        for l in response.choices[0].message.content.strip().split("\n")
        if l.strip()
    ]
    return [question] + lines[:3]


def _format_context(chunks: list) -> str:
    parts = []
    for i, chunk in enumerate(chunks, 1):
        path = chunk["metadata"].get("path", "?")
        lang = chunk["metadata"].get("language", "")
        parts.append(f"[{i}] {path}\n```{lang}\n{chunk['text']}\n```")
    return "\n\n".join(parts)
