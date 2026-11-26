export type ChatSource = "whatsapp" | "telegram" | "demo";

export type MessageKind =
  | "text"
  | "media"
  | "deleted"
  | "system"
  | "poll"
  | "call"
  | "location"
  | "contact";

export type MediaType =
  | "image"
  | "video"
  | "audio"
  | "sticker"
  | "gif"
  | "document"
  | "other";

export type MembershipAction = "joined" | "left" | "added" | "removed";

/**
 * The normalized message model every importer produces. Analysis only ever
 * sees this shape, so adding a new chat platform is just a new importer.
 */
export interface ChatMessage {
  /** Epoch milliseconds, interpreted in the viewer's local time zone. */
  ts: number;
  /** `null` for system messages. */
  author: string | null;
  text: string;
  kind: MessageKind;
  media?: MediaType;
  edited?: boolean;
  /** Index (in the same array) of the message this one explicitly replies to. */
  replyTo?: number;
  /** For system messages that describe someone joining or leaving. */
  membership?: { action: MembershipAction; subject: string };
}

export interface ParsedChat {
  title: string;
  source: ChatSource;
  messages: ChatMessage[];
  /** Number of lines/entries we could not interpret. */
  skipped: number;
}

export interface RawChatFile {
  name: string;
  content: string;
}
