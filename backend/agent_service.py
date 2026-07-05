"""Continuum-powered chat agent service."""

from __future__ import annotations

import json
from collections.abc import AsyncGenerator
from typing import Any

from config import AppConfig, default_config

from continuum import (
    AgentConfig,
    AgentMemoryConfig,
    AgentMemoryScope,
    AgentRunner,
    BaseAgent,
    LogLevel,
    RunnerConfig,
    get_logger,
    setup_logging,
)
from continuum.agent.types import EventType
from continuum.core.container import get_container
from continuum.core.lifecycle import OrchestratorLifecycle, get_lifecycle_manager
from continuum.utils.sanitization import (
    InvalidIdentifierError,
    validate_conversation_id,
    validate_user_id,
)

setup_logging(level=LogLevel.INFO)
logger = get_logger(__name__)


class ChatAgentService:
    def __init__(self, config: AppConfig | None = None) -> None:
        self.config = config or default_config
        self._lifecycle: OrchestratorLifecycle | None = None
        self._container = None
        self._agent: BaseAgent | None = None
        self._runner: AgentRunner | None = None
        self._initialized = False
        self._init_error: str | None = None

    async def initialize(self) -> None:
        if self._initialized:
            return

        try:
            self._lifecycle = get_lifecycle_manager(
                fail_on_unhealthy=False,
                verify_connections=False,
                enable_signal_handlers=False,
            )
            await self._lifecycle.initialize()
            self._container = get_container()

            memory_client = self._container.memory_client
            memory_enabled = (
                self.config.enable_memory
                and memory_client is not None
                and memory_client.is_enabled
            )

            self._agent = BaseAgent(
                name=self.config.agent_name,
                instructions=self.config.system_instructions,
                model=self.config.agent_model,
                temperature=self.config.agent_temperature,
                memory_config=AgentMemoryConfig(
                    search_memories=memory_enabled,
                    store_memories=memory_enabled,
                    search_scope=AgentMemoryScope.USER,
                    store_scope=AgentMemoryScope.USER,
                    search_limit=5,
                ),
                config=AgentConfig(
                    max_turns=self.config.max_turns,
                    log_to_session=self.config.enable_session,
                ),
            )

            self._runner = AgentRunner(
                container=self._container,
                config=RunnerConfig(persist_state=False, default_max_turns=self.config.max_turns),
            )
            self._runner.register_agent(self._agent)
            self._initialized = True
            logger.info("Chat agent ready (model=%s)", self.config.agent_model)
        except Exception as exc:
            self._init_error = str(exc)
            logger.error("Agent init failed: %s", exc)
            raise

    async def _resolve_session(self, user_id: str, conversation_id: str) -> str | None:
        if not self._container or not self._runner:
            return None

        session_client = self._container.session_client
        if not session_client or not session_client.is_enabled:
            return None

        try:
            return await session_client.get_or_create_session(
                user_id=user_id,
                conversation_id=conversation_id,
            )
        except Exception as exc:
            logger.warning("Session unavailable, running stateless: %s", exc)
            return None

    async def chat(self, message: str, user_id: str, conversation_id: str) -> dict[str, Any]:
        if not self._initialized:
            await self.initialize()

        try:
            user_id = validate_user_id(user_id)
            conversation_id = validate_conversation_id(conversation_id)
        except InvalidIdentifierError as exc:
            return {"content": "", "error": str(exc)}

        session_id = await self._resolve_session(user_id, conversation_id)

        try:
            response = await self._runner.run(
                agent=self._agent,
                input=message,
                session_id=session_id,
                user_id=user_id,
            )
            return {
                "content": response.content or "",
                "session_id": session_id,
                "usage": {
                    "input_tokens": getattr(response.usage, "input_tokens", None),
                    "output_tokens": getattr(response.usage, "output_tokens", None),
                }
                if response.usage
                else None,
                "latency_ms": response.latency_ms,
            }
        except Exception as exc:
            logger.error("Chat error: %s", exc)
            return {"content": "", "error": str(exc), "session_id": session_id}

    async def chat_stream(
        self, message: str, user_id: str, conversation_id: str
    ) -> AsyncGenerator[str, None]:
        if not self._initialized:
            await self.initialize()

        try:
            user_id = validate_user_id(user_id)
            conversation_id = validate_conversation_id(conversation_id)
        except InvalidIdentifierError as exc:
            yield self._sse({"type": "error", "error": str(exc)})
            return

        session_id = await self._resolve_session(user_id, conversation_id)
        yield self._sse({"type": "start", "session_id": session_id, "user_id": user_id})

        try:
            async for event in self._runner.run_stream(
                agent=self._agent,
                input=message,
                session_id=session_id,
                user_id=user_id,
            ):
                if event.type == EventType.CONTENT_DELTA:
                    content = event.data.get("content", "")
                    if content:
                        yield self._sse({"type": "content", "content": content})

                elif event.type == EventType.TOOL_CALL_START:
                    yield self._sse(
                        {
                            "type": "tool_call",
                            "tool_name": event.data.get("tool_name", ""),
                            "status": "start",
                        }
                    )

                elif event.type == EventType.TOOL_CALL_END:
                    yield self._sse(
                        {
                            "type": "tool_call",
                            "tool_name": event.data.get("tool_name", ""),
                            "status": "end",
                        }
                    )

                elif event.type == EventType.RUN_ERROR:
                    yield self._sse(
                        {"type": "error", "error": event.data.get("error", "Unknown error")}
                    )
                    break

                elif event.type == EventType.RUN_END:
                    yield self._sse({"type": "done"})
                    break

        except Exception as exc:
            logger.error("Stream error: %s", exc)
            yield self._sse({"type": "error", "error": str(exc)})

    async def list_memories(self, user_id: str) -> dict[str, Any]:
        client = self._memory_client()
        if not client:
            return {"success": False, "error": "Memory not available"}
        try:
            entries = await client.get_all(user_id=user_id)
            return {
                "success": True,
                "memories": [{"id": e.id, "text": e.memory} for e in entries],
            }
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    async def clear_memories(self, user_id: str) -> dict[str, Any]:
        client = self._memory_client()
        if not client:
            return {"success": False, "error": "Memory not available"}
        try:
            await client.delete_all(user_id=user_id)
            return {"success": True}
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    def status(self) -> dict[str, Any]:
        memory_client = self._memory_client()
        session_client = (
            self._container.session_client if self._container else None
        )
        return {
            "ready": self._initialized,
            "error": self._init_error,
            "model": self.config.agent_model,
            "memory_enabled": bool(memory_client and memory_client.is_enabled),
            "session_enabled": bool(session_client and session_client.is_enabled),
        }

    async def shutdown(self) -> None:
        if self._lifecycle:
            await self._lifecycle.shutdown()

    def _memory_client(self):
        if not self._container:
            return None
        client = self._container.memory_client
        return client if client and client.is_enabled else None

    @staticmethod
    def _sse(payload: dict[str, Any]) -> str:
        return f"data: {json.dumps(payload)}\n\n"
