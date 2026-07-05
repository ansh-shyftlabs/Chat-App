import type { Conversation } from "@/types/chat";

const STORAGE_KEY = "continuum-chat-data";

interface StoredData {
  userId: string | null;
  conversations: Conversation[];
  activeConversationId: string | null;
}

function load(): StoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as StoredData;
  } catch {
    /* ignore */
  }
  return { userId: null, conversations: [], activeConversationId: null };
}

function save(data: StoredData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getStoredUserId(): string | null {
  return load().userId;
}

export function setStoredUserId(userId: string) {
  const data = load();
  data.userId = userId;
  save(data);
}

export function getConversations(): Conversation[] {
  return load()
    .conversations.map((c) => ({
      ...c,
      createdAt: c.createdAt ?? c.updatedAt ?? Date.now(),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getActiveConversationId(): string | null {
  return load().activeConversationId;
}

export function setActiveConversationId(id: string | null) {
  const data = load();
  data.activeConversationId = id;
  save(data);
}

export function upsertConversation(conversation: Conversation) {
  const data = load();
  const idx = data.conversations.findIndex((c) => c.id === conversation.id);
  if (idx >= 0) {
    data.conversations[idx] = conversation;
  } else {
    data.conversations.unshift(conversation);
  }
  data.activeConversationId = conversation.id;
  save(data);
}

export function deleteConversation(id: string) {
  const data = load();
  data.conversations = data.conversations.filter((c) => c.id !== id);
  if (data.activeConversationId === id) {
    data.activeConversationId = data.conversations[0]?.id ?? null;
  }
  save(data);
}

export function deriveTitle(messages: Conversation["messages"]): string {
  const first = messages.find((m) => m.role === "user");
  if (!first) return "New chat";
  const text = first.content.trim();
  return text.length > 36 ? `${text.slice(0, 36)}…` : text;
}
