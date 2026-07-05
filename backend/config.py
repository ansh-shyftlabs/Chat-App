"""Chat app configuration."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

_ROOT = Path(__file__).resolve().parent
_CONTINUUM_ROOT = _ROOT.parent.parent / "continuum"

# Load local .env first, then continuum root .env as fallback.
load_dotenv(_ROOT / ".env")
load_dotenv(_CONTINUUM_ROOT / ".env", override=False)


@dataclass(frozen=True)
class AppConfig:
    host: str = os.getenv("CHAT_HOST", "0.0.0.0")
    port: int = int(os.getenv("CHAT_PORT", "8095"))
    cors_origins: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )

    agent_name: str = os.getenv("CHAT_AGENT_NAME", "continuum-chat")
    agent_model: str = os.getenv("DEFAULT_LLM_MODEL", "gpt-4o-mini")
    agent_temperature: float = float(os.getenv("DEFAULT_LLM_TEMPERATURE", "0.7"))
    max_turns: int = int(os.getenv("CHAT_MAX_TURNS", "25"))

    enable_session: bool = os.getenv("SESSION_ENABLED", "true").lower() == "true"
    enable_memory: bool = os.getenv("MEMORY_ENABLED", "true").lower() == "true"

    system_instructions: str = os.getenv(
        "CHAT_SYSTEM_INSTRUCTIONS",
        (
            "You are Continuum, a thoughtful and capable AI assistant. "
            "Be concise, warm, and helpful. Use markdown when it improves clarity. "
            "Remember user preferences when relevant. "
            "If you don't know something, say so honestly."
        ),
    )


default_config = AppConfig()
