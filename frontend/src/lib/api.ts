import type { BackendStatus, StreamEvent } from "@/types/chat";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8095";

export function formatApiError(error: string): string {
  if (error.includes("insufficient_quota") || error.includes("LLM_RATE_LIMIT")) {
    return "OpenAI quota exceeded. Add billing at platform.openai.com, or set GEMINI_API_KEY in backend/.env (free at aistudio.google.com/apikey).";
  }
  if (error.includes("Please pass a valid API key") || error.includes("LLM_INVALID_REQUEST")) {
    return "Invalid Gemini API key. Get one at aistudio.google.com/apikey — it should start with AIzaSy. Update GEMINI_API_KEY in backend/.env and restart the backend.";
  }
  if (error.length > 200) {
    const match = error.match(/'message':\s*'([^']+)'/);
    if (match) return match[1];
    return error.slice(0, 200) + "...";
  }
  return error;
}

export async function fetchStatus(): Promise<BackendStatus> {
  const res = await fetch(`${API_BASE}/status`);
  return res.json();
}

export async function sendMessage(
  message: string,
  userId: string,
  conversationId: string,
): Promise<{ content: string; error?: string }> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      user_id: userId,
      conversation_id: conversationId,
    }),
  });
  return res.json();
}

export async function* streamMessage(
  message: string,
  userId: string,
  conversationId: string,
): AsyncGenerator<StreamEvent> {
  const res = await fetch(`${API_BASE}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      user_id: userId,
      conversation_id: conversationId,
    }),
  });

  if (!res.ok || !res.body) {
    yield { type: "error", error: `Request failed (${res.status})` };
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      try {
        yield JSON.parse(line.slice(6)) as StreamEvent;
      } catch {
        /* skip malformed */
      }
    }
  }
}

export async function clearMemories(userId: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${API_BASE}/memory/clear`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId }),
  });
  return res.json();
}
