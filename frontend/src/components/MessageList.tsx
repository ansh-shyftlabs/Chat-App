import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/chat";

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
          isUser
            ? "bg-gradient-to-br from-violet-500 to-indigo-600"
            : "ring-1 jc-border",
        )}
        style={isUser ? undefined : { background: "var(--jc-assistant-bubble)" }}
      >
        {isUser ? (
          <User className="h-4 w-4 text-white" />
        ) : (
          <Bot className="h-4 w-4 text-violet-500" />
        )}
      </div>

      <div
        className={cn(
          "max-w-[min(72%,640px)] rounded-2xl px-4 py-3",
          isUser
            ? "rounded-tr-md bg-gradient-to-br from-violet-600/90 to-indigo-700/90 text-white shadow-lg shadow-violet-900/20"
            : "rounded-tl-md ring-1 jc-border backdrop-blur-sm",
        )}
        style={isUser ? undefined : { background: "var(--jc-assistant-bubble)" }}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">{message.content}</p>
        ) : message.streaming && !message.content ? (
          <TypingIndicator />
        ) : (
          <div className="prose-chat">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
            {message.streaming && (
              <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-violet-400" />
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-1">
      <span className="typing-dot h-2 w-2 rounded-full bg-violet-400/70" />
      <span className="typing-dot h-2 w-2 rounded-full bg-violet-400/70" />
      <span className="typing-dot h-2 w-2 rounded-full bg-violet-400/70" />
    </div>
  );
}

interface MessageListProps {
  messages: ChatMessage[];
}

export function MessageList({ messages }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-6 md:px-8">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      <div ref={endRef} />
    </div>
  );
}
