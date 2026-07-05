export type MessageRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  streaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface BackendStatus {
  ready: boolean;
  error?: string | null;
  model?: string;
  memory_enabled?: boolean;
  session_enabled?: boolean;
}

export interface StreamEvent {
  type: "start" | "content" | "tool_call" | "error" | "done";
  content?: string;
  error?: string;
  tool_name?: string;
  status?: string;
  session_id?: string;
  user_id?: string;
}
