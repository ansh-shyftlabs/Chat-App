import { useCallback, useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { motion } from "framer-motion";
import {
  Brain,
  Menu,
  PanelLeftClose,
  Radio,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { ChatInput } from "@/components/ChatInput";
import { LoginModal } from "@/components/LoginModal";
import { MessageList } from "@/components/MessageList";
import { Sidebar, WelcomeScreen } from "@/components/Sidebar";
import { clearMemories, fetchStatus, formatApiError, sendMessage, streamMessage } from "@/lib/api";
import {
  deleteConversation,
  deriveTitle,
  getActiveConversationId,
  getConversations,
  getStoredUserId,
  setActiveConversationId,
  setStoredUserId,
  upsertConversation,
} from "@/lib/storage";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import type { BackendStatus, ChatMessage, Conversation } from "@/types/chat";

function createConversation(): Conversation {
  const now = Date.now();
  return {
    id: uuidv4(),
    title: "New chat",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function ChatApp() {
  const [userId, setUserId] = useState<string | null>(() => getStoredUserId());
  const [conversations, setConversations] = useState<Conversation[]>(() => getConversations());
  const [activeId, setActiveId] = useState<string | null>(() => getActiveConversationId());
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [status, setStatus] = useState<BackendStatus | null>(null);
  const [streamMode, setStreamMode] = useState(true);
  const { theme, toggle: toggleTheme } = useTheme();

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const refreshStatus = useCallback(async () => {
    try {
      const s = await fetchStatus();
      setStatus(s);
    } catch {
      setStatus({ ready: false, error: "Cannot reach backend" });
    }
  }, []);

  useEffect(() => {
    refreshStatus();
    const interval = setInterval(refreshStatus, 15000);
    return () => clearInterval(interval);
  }, [refreshStatus]);

  const persistConversation = useCallback((conv: Conversation) => {
    upsertConversation(conv);
    setConversations(getConversations());
    setActiveId(conv.id);
    setActiveConversationId(conv.id);
  }, []);

  const handleLogin = (id: string) => {
    setStoredUserId(id);
    setUserId(id);
    if (!activeId || !conversations.length) {
      const conv = createConversation();
      persistConversation(conv);
    }
  };

  const handleNewChat = () => {
    const conv = createConversation();
    persistConversation(conv);
  };

  const handleSelect = (id: string) => {
    setActiveId(id);
    setActiveConversationId(id);
  };

  const handleDelete = (id: string) => {
    deleteConversation(id);
    const updated = getConversations();
    setConversations(updated);
    setActiveId(getActiveConversationId());
  };

  const handleSend = async (text: string) => {
    if (!userId || isLoading) return;

    let conv = activeConversation;
    if (!conv) {
      conv = createConversation();
      persistConversation(conv);
    }

    const userMsg: ChatMessage = {
      id: uuidv4(),
      role: "user",
      content: text,
      timestamp: Date.now(),
    };

    const assistantId = uuidv4();
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      streaming: true,
    };

    let updated: Conversation = {
      ...conv,
      messages: [...conv.messages, userMsg, assistantMsg],
      updatedAt: Date.now(),
      title: conv.messages.length === 0 ? deriveTitle([userMsg]) : conv.title,
    };

    persistConversation(updated);
    setIsLoading(true);

    try {
      if (streamMode) {
        for await (const event of streamMessage(text, userId, conv.id)) {
          if (event.type === "content" && event.content) {
            updated = {
              ...updated,
              messages: updated.messages.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + event.content! }
                  : m,
              ),
            };
            persistConversation(updated);
          } else if (event.type === "error") {
            updated = {
              ...updated,
              messages: updated.messages.map((m) =>
                m.id === assistantId
                  ? { ...m, content: `Error: ${formatApiError(event.error ?? "Unknown error")}`, streaming: false }
                  : m,
              ),
            };
            persistConversation(updated);
            break;
          } else if (event.type === "done") {
            updated = {
              ...updated,
              messages: updated.messages.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      streaming: false,
                      content: m.content || "(no response)",
                    }
                  : m,
              ),
            };
            persistConversation(updated);
          }
        }
      } else {
        const result = await sendMessage(text, userId, conv.id);
        updated = {
          ...updated,
          messages: updated.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: result.error ? `Error: ${formatApiError(result.error)}` : result.content,
                  streaming: false,
                }
              : m,
          ),
        };
        persistConversation(updated);
      }
    } catch (err) {
      updated = {
        ...updated,
        messages: updated.messages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: `Error: ${formatApiError(err instanceof Error ? err.message : "Could not reach the backend. Is it running on port 8095?")}`,
                streaming: false,
              }
            : m,
        ),
      };
      persistConversation(updated);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearMemory = async () => {
    if (!userId || !confirm("Clear all long-term memories for this user?")) return;
    const result = await clearMemories(userId);
    if (!result.success) alert(result.error ?? "Failed to clear memory");
  };

  if (!userId) {
    return <LoginModal onLogin={handleLogin} />;
  }

  return (
    <div className="jc-bg flex h-full overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{ background: "var(--jc-ambient)" }}
      />

      <Sidebar
        conversations={conversations}
        activeId={activeId}
        userId={userId}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelect={handleSelect}
        onNew={handleNewChat}
        onDelete={handleDelete}
        collapsed={!sidebarOpen}
      />

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="jc-bg-header flex items-center gap-3 border-b jc-border px-4 py-3 backdrop-blur-xl md:px-6">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-lg p-2 jc-text-muted transition-colors jc-surface-hover hover-jc-text"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>

          <div className="flex-1">
            <h2 className="truncate text-sm font-medium jc-text-secondary">
              {activeConversation?.title ?? "JustChat"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setStreamMode((v) => !v)}
              title="Toggle streaming"
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                streamMode
                  ? "bg-violet-500/20 text-violet-500"
                  : "jc-text-muted jc-surface-hover",
              )}
            >
              <Radio className="h-3.5 w-3.5" />
              Stream
            </button>

            {status?.memory_enabled && (
              <button
                onClick={handleClearMemory}
                title="Clear long-term memory"
                className="rounded-lg p-2 jc-text-muted transition-colors jc-surface-hover hover-jc-text"
              >
                <Brain className="h-4 w-4" />
              </button>
            )}

            <button
              onClick={refreshStatus}
              className="rounded-lg p-2 jc-text-muted transition-colors jc-surface-hover hover-jc-text"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <div
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
                status?.ready
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-red-500/15 text-red-400",
              )}
            >
              {status?.ready ? (
                <Wifi className="h-3 w-3" />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              {status?.ready ? "Online" : "Offline"}
            </div>
          </div>
        </header>

        {/* Messages or welcome */}
        {activeConversation && activeConversation.messages.length > 0 ? (
          <MessageList messages={activeConversation.messages} />
        ) : (
          <WelcomeScreen
            onSuggestion={handleSend}
            model={status?.model}
            memoryEnabled={status?.memory_enabled}
          />
        )}

        <ChatInput onSend={handleSend} disabled={isLoading || !status?.ready} />

        {!status?.ready && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-xl bg-amber-500/15 px-4 py-2 text-xs text-amber-300 ring-1 ring-amber-500/25"
          >
            Backend offline — start the API and set your LLM key in backend/.env
          </motion.div>
        )}
      </main>
    </div>
  );
}
