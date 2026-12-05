import { Link } from "react-router-dom";
import { FaEye, FaPlay } from "react-icons/fa";
import type { PublicStreamSchemaType } from "../schemas";

type StreamCardProps = {
  stream: PublicStreamSchemaType;
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatViewers(viewers: number): string {
  if (viewers >= 1_000_000) return `${(viewers / 1_000_000).toFixed(1)}m`;
  if (viewers >= 1_000) return `${(viewers / 1_000).toFixed(1)}k`;
  return String(viewers);
}

export default function StreamCard({ stream }: StreamCardProps) {
  const creatorName = stream.creator?.name || "Unknown creator";
  const username = stream.creator?.username;

  return (
    <Link
      to={`/watch/${stream.playbackId}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-bor bg-sur transition-colors hover:border-pri"
    >
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-gradient-to-br from-pri/20 via-sur to-sec/10">
        <span className="text-5xl font-semibold text-white/10">
          {getInitials(creatorName)}
        </span>

        <span
          className={
            stream.isLive
              ? "absolute left-2 top-2 rounded-md bg-red-600 px-2 py-1 text-xs font-medium"
              : "absolute left-2 top-2 rounded-md bg-white/10 px-2 py-1 text-xs font-medium text-text-sec"
          }
        >
          {stream.isLive ? "Live" : "VOD"}
        </span>

        <span className="absolute bottom-2 right-2 flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-xs">
          <FaEye className="size-3" />
          {formatViewers(stream.viewers)}
        </span>

        <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="flex size-12 items-center justify-center rounded-full bg-pri text-bg">
            <FaPlay className="ml-0.5 size-5" />
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-1 p-3">
        <h3 className="line-clamp-2 font-medium">{stream.name}</h3>
        <p className="truncate text-xs text-text-mute">
          {creatorName}
          {username ? ` · @${username}` : ""}
        </p>
        {(stream.category || stream.tags.length > 0) && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {stream.category && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] capitalize">
                {stream.category}
              </span>
            )}
            {stream.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-white/5 px-2 py-0.5 text-[0.65rem] text-text-sec"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
