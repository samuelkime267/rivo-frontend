import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaPaperPlane, FaRegSmile } from "react-icons/fa";
import { Loader } from "lucide-react";
import { Button, Input } from "@/components";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores";
import Comment from "./Comment";
import useLiveChat from "../hooks/useLiveChat";

type LiveChatProps = {
  playbackId?: string | null;
  className?: string;
};

const MAX_MESSAGE_LENGTH = 500;

export default function LiveChat({ playbackId, className }: LiveChatProps) {
  const token = useAuth((state) => state.token);
  const {
    messages,
    status,
    isLive,
    viewerCount,
    isLoadingHistory,
    isSending,
    sessionExpired,
    error,
    canSend,
    sendMessage,
  } = useLiveChat(playbackId);

  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, isLoadingHistory]);

  const disabled =
    !isLive || status !== "connected" || !canSend || isSending;

  const placeholder = !playbackId
    ? "Chat opens when the stream starts…"
    : sessionExpired
      ? "Sign in again to chat"
      : !token
        ? "Sign in to chat…"
        : !isLive && status === "connected"
          ? "This stream has ended"
          : status === "connecting" || status === "reconnecting"
            ? "Connecting…"
            : isSending
              ? "Sending…"
              : "Send a message…";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const content = draft.trim();
    if (!content || disabled) return;

    const sent = await sendMessage(content);
    if (sent) setDraft("");
  };

  const showSignIn =
    Boolean(playbackId) && isLive && status === "connected" && !token;
  const showExpired =
    Boolean(playbackId) && isLive && status === "connected" && sessionExpired;
  const showReadOnly =
    Boolean(playbackId) && !isLive && status === "connected";

  return (
    <div
      className={cn(
        "flex w-full flex-col rounded-lg border border-bor bg-sur lg:sticky lg:top-[5.7rem] lg:right-0 lg:h-[calc(100vh-5.7rem-1rem)]",
        className,
      )}
    >
      <div className="flex w-full items-center justify-between gap-3 border-b border-b-bor p-2.5">
        <h1 className="text-lg font-medium capitalize">Live chat</h1>

        {playbackId && (
          <span className="flex items-center gap-1.5 text-xs text-text-mute">
            <span
              className={cn("size-2 rounded-full", {
                "bg-red-500": isLive,
                "bg-text-mute": !isLive,
              })}
            />
            {status === "connecting" || status === "reconnecting"
              ? "Connecting…"
              : status === "error"
                ? "Offline"
                : isLive
                  ? `${viewerCount ?? 0} watching`
                  : "Read-only"}
          </span>
        )}
      </div>

      <div
        ref={listRef}
        className="flex h-[26rem] flex-col gap-2 overflow-y-auto p-2.5 lg:h-auto lg:min-h-0 lg:flex-1"
        aria-live="polite"
      >
        {!playbackId && (
          <p className="m-auto max-w-[15rem] text-center text-sm text-text-sec">
            Chat becomes available while the creator is live.
          </p>
        )}

        {playbackId && isLoadingHistory && messages.length === 0 && (
          <div className="m-auto">
            <Loader className="size-6 animate-spin text-pri" />
          </div>
        )}

        {playbackId &&
          !isLoadingHistory &&
          messages.length === 0 &&
          status !== "error" && (
            <p className="m-auto max-w-[15rem] text-center text-sm text-text-sec">
              {isLive
                ? "No messages yet. Say hello!"
                : "No chat messages were sent during this stream."}
            </p>
          )}

        {messages.map((message) => (
          <Comment
            key={message.id}
            username={
              message.user?.username || message.user?.name || "Guest"
            }
            profilePicture={message.user?.profilePicture}
            commentText={message.content}
            createdAt={message.createdAt}
          />
        ))}
      </div>

      <div className="w-full border-t border-t-bor p-2.5">
        {error && (
          <p className="mb-2 text-xs text-red-400" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="w-full">
          <Input
            value={draft}
            onChange={(event) =>
              setDraft(event.target.value.slice(0, MAX_MESSAGE_LENGTH))
            }
            placeholder={placeholder}
            className="flex-row-reverse pr-2"
            inputClassName="disabled:cursor-not-allowed"
            disabled={disabled}
            aria-label="Chat message"
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  aria-label="Open emoji picker"
                  disabled={disabled}
                >
                  <FaRegSmile className="size-4 text-text-pri" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-bg" align="end">
                <div className="h-24 max-w-[17rem] p-2 text-xs text-text-sec">
                  <p>Emojis and stickers are not available yet.</p>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="submit"
              aria-label="Send message"
              disabled={disabled || !draft.trim()}
              className="p-2 pr-3 disabled:opacity-40"
            >
              {isSending ? (
                <Loader className="size-4 animate-spin text-pri" />
              ) : (
                <FaPaperPlane className="size-4 text-pri" />
              )}
            </Button>
          </Input>
        </form>

        {showSignIn && (
          <p className="mt-2 text-xs text-text-sec">
            <Link to="/auth/login" className="text-pri hover:underline">
              Sign in
            </Link>{" "}
            to send messages. Everyone can read the chat.
          </p>
        )}

        {showExpired && (
          <p className="mt-2 text-xs text-text-sec">
            Your session expired.{" "}
            <Link to="/auth/login" className="text-pri hover:underline">
              Sign in again
            </Link>{" "}
            to keep chatting.
          </p>
        )}

        {showReadOnly && (
          <p className="mt-2 text-xs text-text-mute">
            This stream has ended, so chat is read-only.
          </p>
        )}
      </div>
    </div>
  );
}
