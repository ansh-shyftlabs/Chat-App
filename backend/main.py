"""FastAPI backend for the Continuum chat app."""

from __future__ import annotations

from contextlib import asynccontextmanager

import uvicorn
from agent_service import ChatAgentService
from config import default_config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

_service: ChatAgentService | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _service
    _service = ChatAgentService(config=default_config)
    try:
        await _service.initialize()
        print(f"[ok] Continuum chat agent ready - model: {default_config.agent_model}")
    except Exception as exc:
        print(f"[error] Agent init failed: {exc}")
        print("  Tip: set OPENAI_API_KEY (or GEMINI_API_KEY) in backend/.env")
    yield
    if _service:
        await _service.shutdown()


app = FastAPI(title="Continuum Chat", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in default_config.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=8000)
    user_id: str = Field(..., min_length=1, max_length=128)
    conversation_id: str = Field(..., min_length=1, max_length=128)


class UserRequest(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=128)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/status")
async def status():
    if not _service:
        return {"ready": False, "error": "Service not started"}
    return _service.status()


@app.post("/chat")
async def chat(req: ChatRequest):
    if not _service or not _service._initialized:
        return {"content": "", "error": "Agent not ready. Check API keys and restart backend."}
    return await _service.chat(req.message, req.user_id, req.conversation_id)


@app.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    if not _service or not _service._initialized:

        async def error_stream():
            yield 'data: {"type": "error", "error": "Agent not ready. Check API keys."}\n\n'

        return StreamingResponse(error_stream(), media_type="text/event-stream")

    return StreamingResponse(
        _service.chat_stream(req.message, req.user_id, req.conversation_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/memory/list")
async def list_memories(user_id: str):
    if not _service:
        return {"success": False, "error": "Service not started"}
    return await _service.list_memories(user_id)


@app.post("/memory/clear")
async def clear_memories(req: UserRequest):
    if not _service:
        return {"success": False, "error": "Service not started"}
    return await _service.clear_memories(req.user_id)


if __name__ == "__main__":
    print(f"Continuum Chat API at http://localhost:{default_config.port}")
    uvicorn.run(app, host=default_config.host, port=default_config.port)
