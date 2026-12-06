import { io, type Socket } from "socket.io-client";
import { BACKEND_URL } from "@/config/env";

export type ChatUser = {
  id: string;
  name: string;
  username: string | null;
  profilePicture: string | null;
};

/**
 * Public message shape returned by the backend. Timestamps arrive as ISO
 * strings over Socket.IO because every payload is JSON.
 */
export type ChatMessage = {
  id: string;
  playbackId: string;
  content: string;
  createdAt: string | null;
  user: ChatUser | null;
};

export type ChatAck = {
  ok: boolean;
  code?: string;
  message?: string;
  retryAfterMs?: number;
};

export type JoinStreamResponse = ChatAck & {
  playbackId?: string;
  viewerCount?: number;
  isLive?: boolean;
};

export type ChatHistoryResponse = ChatAck & {
  messages?: ChatMessage[];
};

export type ChatSendResponse = ChatAck & {
  chatMessage?: ChatMessage;
};

export type ChatAuthResponse = ChatAck & {
  user?: ChatUser;
};

export type ViewerCountUpdate = {
  playbackId: string;
  count: number;
};

export type AuthUpdate = {
  authenticated: boolean;
  user?: ChatUser;
};

export type ChatServerEvents = {
  "viewers:update": (update: ViewerCountUpdate) => void;
  "stream:ended": (payload: { playbackId: string }) => void;
  "chat:message": (message: ChatMessage) => void;
  "auth:update": (payload: AuthUpdate) => void;
};

export type ChatClientEvents = {
  "stream:join": (
    payload: { playbackId: string },
    ack: (response: JoinStreamResponse) => void,
  ) => void;
  "stream:leave": (
    payload: Record<string, never>,
    ack: (response: ChatAck) => void,
  ) => void;
  "chat:history": (
    payload: { before?: string; limit?: number },
    ack: (response: ChatHistoryResponse) => void,
  ) => void;
  "chat:send": (
    payload: { content: string },
    ack: (response: ChatSendResponse) => void,
  ) => void;
  "chat:authenticate": (
    payload: { token: string },
    ack: (response: ChatAuthResponse) => void,
  ) => void;
};

export type LiveChatSocket = Socket<ChatServerEvents, ChatClientEvents>;

const VIEWER_ID_KEY = "rivo.viewer-id";
const VIEWER_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Stable per-browser identifier used to count a guest once even when several
 * tabs are open. Matches the backend's accepted viewer id format.
 */
export function getViewerId(): string {
  const fallback = () => {
    const random = Math.random().toString(36).slice(2, 10);
    return `${Date.now().toString(36)}${random}`.slice(0, 64);
  };

  if (typeof window === "undefined") return fallback();

  try {
    const existing = window.localStorage.getItem(VIEWER_ID_KEY);
    if (existing && VIEWER_ID_PATTERN.test(existing)) return existing;

    const id =
      typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : fallback();

    window.localStorage.setItem(VIEWER_ID_KEY, id);
    return id;
  } catch {
    return fallback();
  }
}

export function createLiveChatSocket(
  token?: string | null,
): LiveChatSocket {
  return io(BACKEND_URL, {
    path: "/socket.io",
    withCredentials: true,
    auth: {
      viewerId: getViewerId(),
      ...(token ? { token } : {}),
    },
  });
}
