import { UserProfileImg } from "@/features/user/components";

type CommentProps = {
  username: string | null;
  profilePicture?: string | null;
  commentText: string;
  createdAt?: string | Date | null;
};

function formatTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Comment({
  username,
  profilePicture,
  commentText,
  createdAt,
}: CommentProps) {
  const time = createdAt ? formatTime(createdAt) : "";

  return (
    <div className="inline leading-[1]">
      <div className="inline-flex items-center gap-1 bg-white/10 w-fit py-0.5 px-1 rounded-[4px]">
        <UserProfileImg
          name={username}
          profilePicture={profilePicture}
          className="size-3 text-[8px]"
        />
        <p className="text-xs text-text-pri inline-block font-medium">
          {username}
        </p>
      </div>
      <div className="inline text-wrap text-xs"> {commentText}</div>
      {time && (
        <span className="ml-1 text-[10px] text-text-mute">{time}</span>
      )}
    </div>
  );
}
