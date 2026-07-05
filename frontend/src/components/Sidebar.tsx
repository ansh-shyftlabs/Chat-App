import { motion } from "framer-motion";
import {
  BookOpen,
  Code2,
  Lightbulb,
  MessageSquarePlus,
  Moon,
  PenLine,
  Sun,
  Trash2,
} from "lucide-react";
import { JustChatLogo } from "@/components/JustChatLogo";
import { formatChatDate } from "@/lib/formatDate";
import type { Theme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types/chat";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  userId: string;
  theme: Theme;
  onToggleTheme: () => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  collapsed?: boolean;
}

export function Sidebar({
  conversations,
  activeId,
  userId,
  theme,
  onToggleTheme,
  onSelect,
  onNew,
  onDelete,
  collapsed,
}: SidebarProps) {
  if (collapsed) return null;

  return (
    <aside className="jc-bg-sidebar flex w-72 shrink-0 flex-col border-r jc-border backdrop-blur-xl">
      <div className="border-b jc-border p-4">
        <div className="mb-4 flex items-center gap-2.5">
          <JustChatLogo size={36} />
          <div>
            <h1 className="text-sm font-semibold jc-text">JustChat</h1>
            <p className="text-xs jc-text-muted">AI Chat</p>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={onNew}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl py-2.5",
            "jc-surface text-sm font-medium jc-text-secondary ring-1 jc-ring",
            "transition-colors jc-surface-hover",
          )}
        >
          <MessageSquarePlus className="h-4 w-4" />
          New chat
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {conversations.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs jc-text-subtle">No conversations yet</p>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              className={cn(
                "group mb-0.5 flex items-center gap-1 rounded-lg transition-colors",
                activeId === conv.id ? "jc-surface-active" : "jc-surface-hover",
              )}
            >
              <button
                onClick={() => onSelect(conv.id)}
                className="min-w-0 flex-1 px-3 py-2.5 text-left"
              >
                <span className="block truncate text-sm jc-text-secondary">{conv.title}</span>
                <span className="mt-0.5 block text-[10px] jc-text-subtle">
                  {formatChatDate(conv.createdAt)}
                </span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(conv.id);
                }}
                className="mr-1 rounded-md p-1.5 jc-text-subtle opacity-0 transition-all hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="space-y-3 border-t jc-border p-4">
        <button
          onClick={onToggleTheme}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm",
            "jc-surface jc-text-secondary ring-1 jc-ring transition-colors jc-surface-hover",
          )}
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-4 w-4" />
              Light mode
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              Dark mode
            </>
          )}
        </button>
        <p className="truncate text-xs jc-text-muted">
          Signed in as <span className="jc-text-secondary">{userId}</span>
        </p>
      </div>
    </aside>
  );
}

const SUGGESTIONS = [
  { icon: Lightbulb, text: "Explain quantum computing simply" },
  { icon: Code2, text: "Write a Python async web scraper" },
  { icon: PenLine, text: "Help me draft a project proposal" },
  { icon: BookOpen, text: "Summarize the key ideas in stoicism" },
];

interface WelcomeScreenProps {
  onSuggestion: (text: string) => void;
  model?: string;
  memoryEnabled?: boolean;
}

export function WelcomeScreen({ onSuggestion, model, memoryEnabled }: WelcomeScreenProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-2xl text-center"
      >
        <div className="mx-auto mb-6">
          <JustChatLogo size={64} className="mx-auto" />
        </div>
        <h2 className="mb-2 text-2xl font-semibold tracking-tight jc-text">
          What can I help you with?
        </h2>
        <p className="mb-8 text-sm jc-text-muted">
          {model ? `Model: ${model}` : "JustChat assistant"}
          {memoryEnabled && " · Memory enabled"}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map(({ icon: Icon, text }, i) => (
            <motion.button
              key={text}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => onSuggestion(text)}
              className={cn(
                "flex items-start gap-3 rounded-2xl p-4 text-left",
                "jc-surface ring-1 jc-ring transition-all jc-surface-hover",
              )}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
              <span className="text-sm jc-text-secondary">{text}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
