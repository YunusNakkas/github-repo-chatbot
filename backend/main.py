import os
import json
from dotenv import load_dotenv
load_dotenv()

from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

from github_loader import load_repo_files
from chunker import chunk_files
from embedder import embed_chunks
from vector_store import upsert_chunks, repo_exists
from chat import chat_stream

app = FastAPI(title="GitHub Repo Chatbot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # production'da frontend URL'ini yaz
    allow_methods=["*"],
    allow_headers=["*"],
)


class IndexRequest(BaseModel):
    repo_url: str


class ChatRequest(BaseModel):
    repo_url: str
    question: str
    history: Optional[list] = None


FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")

@app.get("/", include_in_schema=False)
def serve_frontend():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))

@app.get("/style.css", include_in_schema=False)
def serve_css():
    return FileResponse(os.path.join(FRONTEND_DIR, "style.css"))

@app.get("/script.js", include_in_schema=False)
def serve_js():
    return FileResponse(os.path.join(FRONTEND_DIR, "script.js"))

@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/index")
def index_repo(req: IndexRequest):
    """Repo'yu çekip Vector DB'ye indexler."""
    if repo_exists(req.repo_url):
        return {"message": "Repo zaten indexlenmiş.", "repo_url": req.repo_url}

    try:
        files = load_repo_files(req.repo_url)
        if not files:
            raise HTTPException(status_code=400, detail="Repo'da indexlenecek dosya bulunamadı.")

        chunks = chunk_files(files)
        chunks = embed_chunks(chunks)
        upsert_chunks(req.repo_url, chunks)

        return {
            "message": "Indexleme tamamlandı.",
            "repo_url": req.repo_url,
            "file_count": len(files),
            "chunk_count": len(chunks),
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=429, detail=str(e))


@app.post("/chat")
def chat_endpoint(req: ChatRequest):
    """Soru sorar, SSE stream olarak cevap döner."""
    if not repo_exists(req.repo_url):
        raise HTTPException(
            status_code=400,
            detail="Bu repo henüz indexlenmemiş. Önce /index endpoint'ini çağır.",
        )

    def generate():
        try:
            for token in chat_stream(req.repo_url, req.question, req.history):
                yield f"data: {json.dumps(token)}\n\n"
        except Exception as e:
            err = str(e)[:200]
            yield f"data: {json.dumps({'error': err})}\n\n"
        finally:
            yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
