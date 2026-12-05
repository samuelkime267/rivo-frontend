import { Link, useParams } from "react-router-dom";
import { Loader } from "lucide-react";
import { FaEye } from "react-icons/fa";
import { Button, LiveStream } from "@/components";
import { LiveChat } from "@/features/comments/components";
import {
  usePlaybackToken,
  useStreamByPlaybackId,
} from "@/features/stream/utils";
import { PLAYBACK_URL } from "@/config/env";
import { AppError } from "@/utils";

function formatDate(value: Date | null | undefined): string {
  if (!value) return "-";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function CenteredMessage({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <main className="flex min-h-[60vh] w-full items-center justify-center p-4">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <p className="text-2xl font-medium">{title}</p>
        {description && <p className="text-text-sec">{description}</p>}
        <Link to="/">
          <Button btnType="primary" className="w-fit">
            Back to home
          </Button>
        </Link>
      </div>
    </main>
  );
}

export default function Watch() {
  const { playbackId } = useParams<{ playbackId: string }>();
  const streamQuery = useStreamByPlaybackId(playbackId);
  const stream = streamQuery.data;

  const tokenQuery = usePlaybackToken(playbackId, Boolean(stream?.isLive));

  if (!playbackId) {
    return <CenteredMessage title="Invalid stream link" />;
  }

  if (streamQuery.isLoading) {
    return (
      <main className="flex min-h-[60vh] w-full items-center justify-center">
        <Loader className="size-10 animate-spin text-pri" />
      </main>
    );
  }

  if (streamQuery.isError || !stream) {
    const notFound =
      streamQuery.error instanceof AppError &&
      streamQuery.error.statusCode === 404;

    return (
      <CenteredMessage
        title={notFound ? "Stream not found" : "Could not load stream"}
        description={
          notFound
            ? "This stream may have been removed or the link is incorrect."
            : "Something went wrong while loading this stream. Please try again."
        }
      />
    );
  }

  const isLive = stream.isLive;

  const liveUrl =
    isLive && tokenQuery.data
      ? `${PLAYBACK_URL}/hls/${stream.playbackId}/index.m3u8?token=${encodeURIComponent(
          tokenQuery.data.token,
        )}&expires=${tokenQuery.data.expires}`
      : null;

  const streamUrl = liveUrl ?? stream.vodUrl ?? null;
  const creatorName = stream.creator?.name || "Unknown creator";
  const username = stream.creator?.username;

  return (
    <main className="w-full p-4">
      <div className="relative grid w-full grid-cols-[1fr_20rem] gap-4">
        <div className="flex w-full flex-col items-start justify-start gap-4">
          {streamUrl ? (
            <LiveStream streamUrl={streamUrl} />
          ) : (
            <div className="flex aspect-[16/10] w-full max-w-[862px] flex-col items-center justify-center gap-3 rounded-lg border border-bor bg-sur p-6 text-center">
              {isLive ? (
                tokenQuery.isError ? (
                  <>
                    <p className="text-lg font-medium">Stream is offline</p>
                    <p className="max-w-sm text-sm text-text-sec">
                      The creator is no longer live. The recording will appear
                      here once it has been processed.
                    </p>
                  </>
                ) : (
                  <>
                    <Loader className="size-8 animate-spin text-pri" />
                    <p className="text-sm text-text-sec">
                      Preparing the live stream...
                    </p>
                  </>
                )
              ) : (
                <>
                  <p className="text-lg font-medium">Stream has ended</p>
                  <p className="max-w-sm text-sm text-text-sec">
                    The recording is still being prepared. This page checks
                    automatically.
                  </p>
                </>
              )}
            </div>
          )}

          <div className="w-full max-w-[862px] space-y-4 rounded-lg border border-bor bg-sur p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h1 className="text-xl font-semibold">{stream.name}</h1>
                <p className="text-sm text-text-sec">
                  {creatorName}
                  {username ? ` · @${username}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={
                    isLive
                      ? "rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium"
                      : "rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium text-text-sec"
                  }
                >
                  {isLive ? "Live" : "VOD"}
                </span>
                {isLive && (
                  <span className="flex items-center gap-1.5 rounded-md border border-bor bg-bg px-3 py-1.5 text-sm">
                    <FaEye className="size-3.5" />
                    {stream.viewers}
                  </span>
                )}
              </div>
            </div>

            {stream.description && (
              <p className="whitespace-pre-line text-sm text-text-sec">
                {stream.description}
              </p>
            )}

            {(stream.category || stream.tags.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {stream.category && (
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs capitalize">
                    {stream.category}
                  </span>
                )}
                {stream.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-text-sec"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-bor pt-3 text-xs text-text-mute">
              {isLive ? (
                <span>Started {formatDate(stream.startedAt)}</span>
              ) : (
                <>
                  <span>Started {formatDate(stream.startedAt)}</span>
                  <span>Ended {formatDate(stream.endedAt)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <LiveChat />
      </div>
    </main>
  );
}
