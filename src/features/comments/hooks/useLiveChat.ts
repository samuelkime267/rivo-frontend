import { useCallback, useEffect, useRef, useState } from "react";
import { AUTH_REFRESH_TOKEN } from "@/data/routes";
import api from "@/lib/api";
import { useAuth } from "@/stores";
import {
  createLiveChatSocket,
  type AuthUpdate,
  type ChatAuthResponse,
  type ChatHistoryResponse,
  type ChatMessage,
  type ChatSendResponse,
  type JoinStreamResponse,
  type LiveChatSocket,
  type ViewerCountUpdate,
} from "../services/liveChat";

const HISTORY_LIMIT = 100;
const ACK_TIMEOUT_MS = 10_000;

export type LiveChatStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error";

function emitWithAck<T>(
  emit: (ack: (response: T) => void) => void,
  timeoutMs = ACK_TIMEOUT_MS,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error("timeout"));
    }, timeoutMs);

    emit((response) => {
      window.clearTimeout(timer);
      resolve(response);
    });
  });
}

function timestamp(message: ChatMessage): number {
  if (!message.createdAt) return 0;
  const value = new Date(message.createdAt).getTime();
  return Number.isFinite(value) ? value : 0;
}

/** Merge pages and broadcasts without duplicating the sender's optimistic copy. */
export function mergeChatMessages(
  current: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();

  for (const message of current) byId.set(message.id, message);
  for (const message of incoming) byId.set(message.id, message);

  return [...byId.values()].sort((a, b) => {
    const difference = timestamp(a) - timestamp(b);
    return difference !== 0 ? difference : a.id.localeCompare(b.id);
  });
}

export default function useLiveChat(playbackId?: string | null) {
  const token = useAuth((state) => state.token);
  const setToken = useAuth((state) => state.setToken);

  const tokenRef = useRef(token);
  const socketRef = useRef<LiveChatSocket | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<LiveChatStatus>("idle");
  const [isLive, setIsLive] = useState(false);
  const [viewerCount, setViewerCount] = useState<number | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    tokenRef.current = token;
    setSessionExpired(false);

    if (!token) return;

    const socket = socketRef.current;
    if (!socket?.connected) return;

    socket.emit("chat:authenticate", { token }, (response) => {
      if (!response?.ok) setSessionExpired(true);
    });
  }, [token]);

  useEffect(() => {
    if (!playbackId) {
      socketRef.current = null;
      setMessages([]);
      setStatus("idle");
      setIsLive(false);
      setViewerCount(null);
      setIsLoadingHistory(false);
      setIsSending(false);
      setError(null);
      return;
    }

    let cancelled = false;

    setMessages([]);
    setStatus("connecting");
    setIsLive(false);
    setViewerCount(null);
    setIsLoadingHistory(false);
    setSessionExpired(false);
    setError(null);

    const socket = createLiveChatSocket(tokenRef.current);
    socketRef.current = socket;

    const handleMessage = (message: ChatMessage) => {
      if (cancelled) return;
      setMessages((current) => mergeChatMessages(current, [message]));
    };

    const handleViewers = (update: ViewerCountUpdate) => {
      if (cancelled || update.playbackId !== playbackId) return;
      setViewerCount(update.count);
    };

    const handleAuthUpdate = (update: AuthUpdate) => {
      if (cancelled || !tokenRef.current) return;
      if (!update.authenticated) setSessionExpired(true);
    };

    const handleStreamEnded = (payload: { playbackId: string }) => {
      if (cancelled || payload.playbackId !== playbackId) return;
      setIsLive(false);
    };

    const handleConnect = () => {
      if (cancelled) return;

      setStatus("connecting");
      setError(null);

      void (async () => {
        let joined = false;

        try {
          const join = await emitWithAck<JoinStreamResponse>((ack) =>
            socket.emit("stream:join", { playbackId }, ack),
          );

          if (cancelled) return;

          if (!join.ok) {
            setStatus("error");
            setError(join.message ?? "Could not join the chat.");
            return;
          }

          joined = true;
          setStatus("connected");
          setIsLive(Boolean(join.isLive));
          setViewerCount(join.viewerCount ?? null);

          if (tokenRef.current) {
            try {
              const auth = await emitWithAck<ChatAuthResponse>((ack) =>
                socket.emit("chat:authenticate", {
                  token: tokenRef.current as string,
                }, ack),
              );
              if (!cancelled) setSessionExpired(!auth.ok);
            } catch {
              // Sending will retry authentication if the token is still valid.
            }
          }

          setIsLoadingHistory(true);

          const history = await emitWithAck<ChatHistoryResponse>((ack) =>
            socket.emit("chat:history", { limit: HISTORY_LIMIT }, ack),
          );

          if (cancelled) return;

          setIsLoadingHistory(false);

          if (!history.ok) {
            setError(history.message ?? "Could not load chat history.");
            return;
          }

          setMessages((current) =>
            mergeChatMessages(current, history.messages ?? []),
          );
        } catch (caught) {
          if (cancelled) return;

          setIsLoadingHistory(false);

          if (joined) {
            setError("Could not load chat history.");
            return;
          }

          setStatus("error");
          setError(
            caught instanceof Error && caught.message === "timeout"
              ? "Chat is taking too long to respond. Retrying may help."
              : "Could not connect to chat.",
          );
        }
      })();
    };

    const handleDisconnect = () => {
      if (cancelled) return;
      setIsLoadingHistory(false);
      setStatus("reconnecting");
    };

    const handleConnectError = () => {
      if (cancelled) return;
      setIsLoadingHistory(false);
      setStatus("error");
      setError("Could not reach live chat. Reconnecting…");
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("chat:message", handleMessage);
    socket.on("viewers:update", handleViewers);
    socket.on("auth:update", handleAuthUpdate);
    socket.on("stream:ended", handleStreamEnded);

    return () => {
      cancelled = true;
      socket.removeAllListeners();
      socket.disconnect();

      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [playbackId]);

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    try {
      const { data } = await api.post(AUTH_REFRESH_TOKEN);
      const accessToken = (
        data as { data?: { accessToken?: unknown } } | undefined
      )?.data?.accessToken;

      if (typeof accessToken !== "string" || !accessToken) return null;

      tokenRef.current = accessToken;
      setToken(accessToken);
      return accessToken;
    } catch {
      return null;
    }
  }, [setToken]);

  const sendMessage = useCallback(
    async (rawContent: string): Promise<boolean> => {
      const content = rawContent.trim();
      const socket = socketRef.current;

      if (
        !content ||
        !socket?.connected ||
        status !== "connected" ||
        !isLive
      ) {
        return false;
      }

      setIsSending(true);
      setError(null);

      try {
        let response = await emitWithAck<ChatSendResponse>((ack) =>
          socket.emit("chat:send", { content }, ack),
        );

        if (!response.ok && response.code === "UNAUTHORIZED") {
          const freshToken = await refreshAccessToken();

          if (freshToken) {
            const auth = await emitWithAck<ChatAuthResponse>((ack) =>
              socket.emit("chat:authenticate", { token: freshToken }, ack),
            );

            if (auth.ok) {
              setSessionExpired(false);
              response = await emitWithAck<ChatSendResponse>((ack) =>
                socket.emit("chat:send", { content }, ack),
              );
            }
          }
        }

        if (!response.ok) {
          if (response.code === "UNAUTHORIZED") {
            setSessionExpired(true);
            setError(
              response.message ?? "Your session expired. Sign in again.",
            );
          } else if (response.code === "STREAM_READ_ONLY") {
            setIsLive(false);
            setError(response.message ?? "This stream has ended.");
          } else {
            setError(response.message ?? "Could not send your message.");
          }

          return false;
        }

        if (response.chatMessage) {
          setMessages((current) =>
            mergeChatMessages(current, [response.chatMessage as ChatMessage]),
          );
        }

        return true;
      } catch (caught) {
        setError(
          caught instanceof Error && caught.message === "timeout"
            ? "Message timed out. Try again."
            : "Could not send your message.",
        );
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [isLive, refreshAccessToken, status],
  );

  return {
    messages,
    status,
    isLive,
    viewerCount,
    isLoadingHistory,
    isSending,
    sessionExpired,
    error,
    canSend: Boolean(token) && isLive && status === "connected" && !sessionExpired,
    sendMessage,
  };
}
