import { motion } from "framer-motion";
import { User } from "lucide-react";
import { JustChatLogo } from "@/components/JustChatLogo";

interface LoginModalProps {
  onLogin: (userId: string) => void;
}

export function LoginModal({ onLogin }: LoginModalProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("userId") as HTMLInputElement;
    const value = input.value.trim();
    if (value) onLogin(value);
  };

  return (
    <div className="jc-bg fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl p-8 shadow-2xl ring-1 jc-border"
        style={{ background: "var(--jc-modal-bg)" }}
      >
        <div className="mb-6 flex items-center justify-center">
          <JustChatLogo size={56} />
        </div>

        <h2 className="mb-1 text-center text-xl font-semibold jc-text">Welcome to JustChat</h2>
        <p className="mb-6 text-center text-sm jc-text-muted">
          Enter a name to start. Reuse the same name and the assistant will remember you across
          sessions.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 jc-text-subtle" />
            <input
              name="userId"
              type="text"
              autoFocus
              placeholder="e.g. alice, dev_01"
              className="w-full rounded-xl py-3 pl-10 pr-4 jc-text ring-1 jc-ring jc-surface placeholder:jc-text-subtle focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/30"
          >
            Start chatting
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
