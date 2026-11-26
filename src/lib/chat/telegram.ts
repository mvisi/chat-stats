import type { ChatMessage, MediaType, ParsedChat } from "./types";

type TelegramText = string | { type?: string; text?: string };

interface TelegramMessage {
  id: number;
  type: "message" | "service" | string;
  date: string;
  date_unixtime?: string;
  from?: string | null;
  actor?: string | null;
  text?: string | TelegramText[];
  edited?: string;
  reply_to_message_id?: number;
  media_type?: string;
  photo?: string;
  file?: string;
  mime_type?: string;
  sticker_emoji?: string;
  poll?: { question?: string };
  location_information?: unknown;
  contact_information?: unknown;
  action?: string;
  members?: (string | null)[];
}

interface TelegramExport {
  name?: string;
  type?: string;
  messages?: TelegramMessage[];
  chats?: { list?: unknown[] };
}

export function isTelegramExport(value: unknown): value is TelegramExport {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as TelegramExport).messages)
  );
}

export function parseTelegram(json: unknown, fallbackTitle: string): ParsedChat {
  if (!isTelegramExport(json)) {
    if (
      typeof json === "object" &&
      json !== null &&
      "chats" in (json as TelegramExport)
    ) {
      throw new Error(
        "This looks like a full Telegram account export. Export a single chat instead (open the chat → ⋮ → Export chat history → JSON).",
      );
    }
    throw new Error("This JSON file isn't a Telegram chat export.");
  }

  const messages: ChatMessage[] = [];
  const idToIndex = new Map<number, number>();
  const pendingReplies: [number, number][] = [];
  let skipped = 0;

  for (const entry of json.messages ?? []) {
    const ts = entry.date_unixtime
      ? Number(entry.date_unixtime) * 1000
      : new Date(entry.date).getTime();

    if (!Number.isFinite(ts)) {
      skipped += 1;
      continue;
    }

    if (entry.type === "service") {
      const actor = entry.actor ?? "Someone";
      const subject = (entry.members ?? []).filter(Boolean).join(", ") || actor;
      const message: ChatMessage = {
        ts,
        author: null,
        text: `${actor} ${entry.action ?? "did something"}`,
        kind: entry.action === "phone_call" || entry.action === "group_call" ? "call" : "system",
      };

      if (entry.action === "join_group_by_link") {
        message.membership = { action: "joined", subject: actor };
      } else if (entry.action === "invite_members") {
        message.membership = { action: "added", subject };
      } else if (entry.action === "remove_members") {
        message.membership =
          subject === actor
            ? { action: "left", subject: actor }
            : { action: "removed", subject };
      }

      if (message.kind === "call" && entry.actor) {
        message.author = entry.actor;
        message.text = "";
      }

      idToIndex.set(entry.id, messages.length);
      messages.push(message);
      continue;
    }

    if (entry.type !== "message") {
      skipped += 1;
      continue;
    }

    const author = (entry.from ?? "").trim() || "Deleted account";
    const text = flattenText(entry.text).trim();
    const base = {
      ts,
      author,
      edited: entry.edited ? true : undefined,
    };
    let message: ChatMessage;

    if (entry.poll) {
      message = { ...base, text: entry.poll.question ?? "Poll", kind: "poll" };
    } else if (entry.location_information) {
      message = { ...base, text: "", kind: "location" };
    } else if (entry.contact_information) {
      message = { ...base, text: "", kind: "contact" };
    } else if (entry.photo || entry.media_type || entry.file) {
      message = {
        ...base,
        // Captions count as text so their words/emoji are still analysed.
        text,
        kind: "media",
        media: classifyTelegramMedia(entry),
      };
    } else if (text.length > 0) {
      message = { ...base, text, kind: "text" };
    } else {
      skipped += 1;
      continue;
    }

    if (entry.reply_to_message_id !== undefined) {
      pendingReplies.push([messages.length, entry.reply_to_message_id]);
    }

    idToIndex.set(entry.id, messages.length);
    messages.push(message);
  }

  for (const [index, targetId] of pendingReplies) {
    const target = idToIndex.get(targetId);

    if (target !== undefined && target < index) {
      messages[index].replyTo = target;
    }
  }

  return {
    title: json.name?.trim() || fallbackTitle,
    source: "telegram",
    messages,
    skipped,
  };
}

function flattenText(text: TelegramMessage["text"]): string {
  if (!text) return "";
  if (typeof text === "string") return text;
  return text.map((part) => (typeof part === "string" ? part : (part.text ?? ""))).join("");
}

function classifyTelegramMedia(entry: TelegramMessage): MediaType {
  if (entry.photo) return "image";

  switch (entry.media_type) {
    case "sticker":
      return "sticker";
    case "animation":
      return "gif";
    case "video_file":
    case "video_message":
      return "video";
    case "voice_message":
    case "audio_file":
      return "audio";
  }

  if (entry.mime_type?.startsWith("image/")) return "image";
  if (entry.mime_type?.startsWith("video/")) return "video";
  if (entry.mime_type?.startsWith("audio/")) return "audio";
  if (entry.file) return "document";
  return "other";
}
