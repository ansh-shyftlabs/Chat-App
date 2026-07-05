import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, placeholder }: ChatInputProps) {
  const [value, setValue] = useState("");

  const submit = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
  };

  return (
    <div className="jc-bg-input-bar border-t jc-border px-4 py-4 backdrop-blur-xl md:px-8">
      <div className="mx-auto flex max-w-3xl items-end gap-3">
        <div className="relative flex-1">
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            disabled={disabled}
            rows={1}
            placeholder={placeholder ?? "Message JustChat…"}
            className={cn(
              "w-full resize-none rounded-2xl px-4 py-3.5 pr-12",
              "text-[0.9375rem] jc-text jc-surface ring-1 jc-ring",
              "placeholder:jc-text-subtle transition-all",
              "focus:outline-none focus:ring-2 focus:ring-violet-500/50",
              "disabled:opacity-50",
              "max-h-32 min-h-[52px]",
            )}
            style={{ fieldSizing: "content" } as React.CSSProperties}
          />
        </div>
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={submit}
          disabled={disabled || !value.trim()}
          className={cn(
            "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl",
            "bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-900/30",
            "transition-opacity disabled:cursor-not-allowed disabled:opacity-40",
          )}
        >
          <ArrowUp className="h-5 w-5" />
        </motion.button>
      </div>
      <p className="mx-auto mt-2 max-w-3xl text-center text-xs jc-text-subtle">
        JustChat · Shift+Enter for newline
      </p>
    </div>
  );
}
