"use client";

import type { ReplayMessage } from "@/lib/analysis/types";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, usePersonColor } from "../ui/people";

const MEDIA_TEXT: Record<string, string> = {
  image: "📷 Photo",
  video: "🎬 Video",
  audio: "🎙️ Voice message",
  sticker: "🃏 Sticker",
  gif: "🎞️ GIF",
  document: "📄 Document",
  other: "📎 Media",
};

function bodyFor(message: ReplayMessage) {
  switch (message.kind) {
    case "media":
      return message.text
        ? `${MEDIA_TEXT[message.media ?? "other"]} · ${message.text}`
        : MEDIA_TEXT[message.media ?? "other"];
    case "deleted":
      return "🚫 This message was deleted";
    case "call":
      return "📞 Call";
    case "location":
      return "📍 Location";
    case "contact":
      return "👤 Contact card";
    case "poll":
      return `📊 Poll: ${message.text}`;
    default:
      return message.text;
  }
}

export default function ChatBubble({
  message,
  showHeader,
  highlight = false,
  animate = false,
}: {
  message: ReplayMessage;
  showHeader: boolean;
  highlight?: boolean;
  animate?: boolean;
}) {
  const colorFor = usePersonColor();

  if (message.kind === "system" || !message.author) {
    return (
      <div
        className={cn("flex justify-center py-1", animate && "animate-bubble")}
      >
        <span className="bg-secondary text-muted-foreground max-w-[85%] rounded-md px-2.5 py-1 text-center text-xs">
          {message.text}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-end gap-2",
        showHeader ? "mt-3" : "mt-0.5",
        animate && "animate-bubble",
      )}
    >
      <div className="w-7 shrink-0">
        {showHeader ? <Avatar name={message.author} size="sm" /> : null}
      </div>
      <div
        className={cn(
          "bg-card max-w-[85%] rounded-2xl border px-3.5 py-2.5 sm:max-w-[80%]",
          showHeader && "rounded-tl-sm",
          highlight &&
            "ring-primary ring-2 ring-offset-2 ring-offset-[var(--inset)]",
        )}
        style={{
          backgroundColor: `color-mix(in srgb, ${colorFor(message.author)} 8%, var(--card))`,
        }}
      >
        {showHeader ? (
          <p className="mb-0.5 flex items-center gap-1.5 text-xs font-medium">
            <span
              className="size-2 rounded-full"
              style={{ background: colorFor(message.author) }}
            />
            {message.author}
          </p>
        ) : null}
        <p
          className={cn(
            "text-[14px] leading-snug break-words whitespace-pre-wrap",
            message.kind !== "text" && "text-muted-foreground italic",
          )}
        >
          {bodyFor(message)}
          <span className="text-muted-foreground tabular float-right mt-1.5 ml-3 font-mono text-[10px] not-italic">
            {formatTime(message.ts)}
          </span>
        </p>
      </div>
    </div>
  );
}
