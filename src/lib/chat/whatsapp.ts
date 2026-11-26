import { parseString } from "whatsapp-chat-parser";
import type {
  ChatMessage,
  MediaType,
  MembershipAction,
  ParsedChat,
} from "./types";

// Invisible direction marks iOS sprinkles into exports.
const BIDI_MARKS = /[‎‏‪-‮⁦-⁩]/g;

const OMITTED_MEDIA =
  /^(?:<\s*)?(image|photo|video|audio|sticker|gif|document|contact card|voice message|view once (?:photo|video|voice message))\s+omitted(?:\s*>)?$/i;
// Any short placeholder wrapped in angle brackets, e.g. "<Media omitted>",
// "<Medien ausgelassen>", "<Multimedia omitido>". Language-agnostic.
const BRACKET_PLACEHOLDER = /^<[^<>\n]{2,60}>$/;
const DELETED =
  /^(?:this message was deleted|you deleted this message|this message was deleted by admin.*|se eliminó este mensaje|eliminaste este mensaje|este mensaje fue eliminado|diese nachricht wurde gelöscht|du hast diese nachricht gelöscht|ce message a été supprimé|vous avez supprimé ce message|questo messaggio è stato eliminato|hai eliminato questo messaggio|mensagem apagada|você apagou esta mensagem|dit bericht is verwijderd|je hebt dit bericht verwijderd|bu mesaj silindi)\.?$/i;
const EDITED_SUFFIX =
  /\s*<(?:this message was edited|se editó este mensaje\.?|diese nachricht wurde bearbeitet|ce message a été modifié|messaggio modificato|mensagem editada|dit bericht is bewerkt)>$/i;
const CALL =
  /^(?:missed (?:group )?(?:voice|video) call|(?:voice|video) call|silenced (?:voice|video) call)\b/i;
const LOCATION = /^(?:location|live location shared|ubicación|standort|position|posizione|localização|locatie):?\s*(?:https?:\/\/\S+)?$/i;
const POLL_PREFIX = /^POLL:\s*/;

const SYSTEM_PHRASES = [
  /messages (?:and calls )?are end-to-end encrypted/i,
  /created (?:this )?group/i,
  /changed (?:the subject|this group's|the group|their phone number|to)/i,
  /\b(?:added|removed|left|joined)\b/i,
  /security code (?:with|changed)/i,
  /disappearing messages/i,
  /pinned a message/i,
  /is a contact/i,
  /now an admin/i,
  /deleted this group's icon/i,
  /turned (?:on|off)/i,
];

export function parseWhatsApp(content: string, title: string): ParsedChat {
  const raw = parseString(content, { parseAttachments: true });
  const messages: ChatMessage[] = [];
  let skipped = 0;

  for (const entry of raw) {
    const ts = entry.date.getTime();

    if (Number.isNaN(ts)) {
      skipped += 1;
      continue;
    }

    const original = entry.message ?? "";
    const startsWithMark = /^[‎‏]/.test(original);
    let text = original.replace(BIDI_MARKS, "").trim();
    // Newer exports prefix people who aren't saved contacts with "~ ".
    const author = entry.author
      ? entry.author.replace(BIDI_MARKS, "").replace(/^~\s*/, "").trim() || null
      : null;

    if (!author) {
      messages.push(createSystemMessage(ts, text));
      continue;
    }

    let edited = false;

    if (EDITED_SUFFIX.test(text)) {
      edited = true;
      text = text.replace(EDITED_SUFFIX, "").trim();
    }

    const attachmentName = entry.attachment?.fileName;

    if (attachmentName) {
      const media = classifyAttachment(attachmentName);
      messages.push({
        ts,
        author,
        text: "",
        kind: media === "contact" ? "contact" : "media",
        media: media === "contact" ? undefined : media,
        edited,
      });
      continue;
    }

    const omitted = text.match(OMITTED_MEDIA);

    if (omitted) {
      const label = omitted[1].toLowerCase();
      messages.push(
        label === "contact card"
          ? { ts, author, text: "", kind: "contact" }
          : { ts, author, text: "", kind: "media", media: classifyLabel(label) },
      );
      continue;
    }

    if (DELETED.test(text)) {
      messages.push({ ts, author, text: "", kind: "deleted" });
      continue;
    }

    if (text === "null" || BRACKET_PLACEHOLDER.test(text)) {
      messages.push({ ts, author, text: "", kind: "media", media: "other" });
      continue;
    }

    if (CALL.test(text)) {
      messages.push({ ts, author, text: "", kind: "call" });
      continue;
    }

    if (LOCATION.test(text)) {
      messages.push({ ts, author, text: "", kind: "location" });
      continue;
    }

    if (POLL_PREFIX.test(text)) {
      const question =
        text.replace(POLL_PREFIX, "").split("\n")[0]?.trim() || "Poll";
      messages.push({ ts, author, text: question, kind: "poll" });
      continue;
    }

    // iOS writes system notices as if the group itself sent them, prefixed
    // with an invisible direction mark.
    if (startsWithMark && SYSTEM_PHRASES.some((regex) => regex.test(text))) {
      messages.push(createSystemMessage(ts, text));
      continue;
    }

    if (text.length === 0) {
      skipped += 1;
      continue;
    }

    messages.push({ ts, author, text, kind: "text", edited: edited || undefined });
  }

  return { title, source: "whatsapp", messages, skipped };
}

function createSystemMessage(ts: number, text: string): ChatMessage {
  const membership = parseMembership(text);
  return {
    ts,
    author: null,
    text,
    kind: "system",
    ...(membership ? { membership } : {}),
  };
}

const MEMBERSHIP_PATTERNS: [RegExp, MembershipAction, "actor" | "subject"][] = [
  [/^(.+?) joined using (?:this group's invite link|a group link|an invite link)/i, "joined", "actor"],
  [/^(.+?) joined from the community/i, "joined", "actor"],
  [/^(.+?) joined$/i, "joined", "actor"],
  [/^(.+?) left$/i, "left", "actor"],
  [/^.+? added (.+)$/i, "added", "subject"],
  [/^.+? removed (.+)$/i, "removed", "subject"],
];

export function parseMembership(
  text: string,
): ChatMessage["membership"] | undefined {
  const clean = text.replace(/\.$/, "").trim();

  for (const [pattern, action] of MEMBERSHIP_PATTERNS) {
    const match = clean.match(pattern);

    if (match) {
      // "X added Y, Z and W" counts once per person; we keep the first for
      // the event but expose the whole subject string.
      return { action, subject: match[1].trim() };
    }
  }

  return undefined;
}

function classifyAttachment(fileName: string): MediaType | "contact" {
  const name = fileName.toLowerCase();
  const extension = name.split(".").pop() ?? "";

  if (extension === "vcf") return "contact";
  if (name.includes("-stk-") || extension === "webp" || name.includes("sticker")) return "sticker";
  if (extension === "gif" || name.includes("-gif-")) return "gif";
  if (["jpg", "jpeg", "png", "heic", "heif"].includes(extension) || name.includes("-photo-") || name.startsWith("img-")) return "image";
  if (["mp4", "mov", "3gp", "mkv", "avi", "webm"].includes(extension) || name.includes("-video-") || name.startsWith("vid-")) return "video";
  if (["opus", "ogg", "m4a", "mp3", "aac", "wav", "amr"].includes(extension) || name.startsWith("ptt-") || name.includes("-audio-") || name.startsWith("aud-")) return "audio";
  if (["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "zip", "rar"].includes(extension)) return "document";
  return "other";
}

function classifyLabel(label: string): MediaType {
  if (label === "image" || label === "photo" || label === "view once photo") return "image";
  if (label === "video" || label === "view once video") return "video";
  if (label === "audio" || label.includes("voice message")) return "audio";
  if (label === "sticker") return "sticker";
  if (label === "gif") return "gif";
  if (label === "document") return "document";
  return "other";
}

export function titleFromWhatsAppFilename(filename: string): string {
  const base = filename
    .split(/[\\/]/)
    .pop()!
    .replace(/\.(txt|zip)$/i, "")
    .replace(/^_chat$/i, "")
    .trim();
  const match = base.match(/^WhatsApp Chat (?:with|-)\s*(.+)$/i);
  return (match ? match[1] : base).trim() || "WhatsApp chat";
}
