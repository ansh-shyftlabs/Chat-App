# Continuum Chat App

A full-stack AI chat application built with **Continuum** (agent runtime) and a modern React frontend.

## Architecture

```
┌─────────────────────┐     REST + SSE      ┌──────────────────────────┐
│  React Frontend     │ ◄────────────────► │  FastAPI + Continuum     │
│  (port 5173)        │   /chat, /stream   │  (port 8095)             │
└─────────────────────┘                     └───────────┬──────────────┘
                                                      │
                              ┌───────────────────────┼────────────────┐
                              ▼                       ▼                ▼
                         OpenAI/Gemini            Redis sessions    Qdrant memory
```

## Features

- Streaming responses with live token display
- Multi-turn conversation history (Redis sessions)
- Long-term memory across sessions (optional, via Qdrant)
- Conversation sidebar with local persistence
- Dark glass-morphism UI with markdown rendering

## Prerequisites

- **Python 3.13+**
- **Node.js 18+**
- **Docker** (optional, for sessions + memory via `continuum up`)
- An **LLM API key** (OpenAI or Gemini)

## Quick start

### 1. Start Continuum infrastructure (optional but recommended)

From the `continuum` folder:

```bash
cd ../continuum
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -e .
continuum up
```

This starts Redis + Qdrant for sessions and memory.

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux

cp .env.example .env
# Edit .env — add your OPENAI_API_KEY (or GEMINI_API_KEY)

pip install -r requirements.txt
python main.py
```

API runs at **http://localhost:8095**

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open **http://localhost:5173**

## Environment variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | OpenAI API key |
| `DEFAULT_LLM_MODEL` | Model string (e.g. `gpt-4o-mini`) |
| `SESSION_ENABLED` | Enable Redis session history |
| `MEMORY_ENABLED` | Enable long-term vector memory |
| `CHAT_PORT` | API port (default `8095`) |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend URL (default `http://localhost:8095`) |

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/status` | Agent readiness, model, memory/session flags |
| `POST` | `/chat` | Non-streaming chat |
| `POST` | `/chat/stream` | SSE streaming chat |
| `GET` | `/memory/list?user_id=` | List user memories |
| `POST` | `/memory/clear` | Clear user memories |

## Project structure

```
chat-app/
├── backend/
│   ├── main.py           # FastAPI app
│   ├── agent_service.py  # Continuum AgentRunner wrapper
│   ├── config.py         # Settings
│   └── requirements.txt
└── frontend/
    └── src/
        ├── components/   # Chat UI
        └── lib/          # API + localStorage
```

## Troubleshooting

- **"Backend offline"** — Start `python main.py` in `backend/` and ensure `OPENAI_API_KEY` is set.
- **Sessions not persisting** — Run `continuum up` and check Redis is on port `6380`.
- **Memory not working** — Requires Qdrant from `continuum up` and a valid embedder API key.

## License

Built on [Continuum](https://github.com/shyftlabs/continuum) (Apache 2.0).
