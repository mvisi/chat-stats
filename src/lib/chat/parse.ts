import { parseTelegram } from "./telegram";
import type { ParsedChat, RawChatFile } from "./types";
import { parseWhatsApp, titleFromWhatsAppFilename } from "./whatsapp";

/**
 * Turns a raw file (already unzipped) into a normalized chat. Pure and
 * synchronous so it can run inside the analysis worker.
 */
export function parseChat(file: RawChatFile, containerName?: string): ParsedChat {
  const content = file.content.replace(/^﻿/, "");
  const trimmed = content.trimStart();
  const titleSource = containerName ?? file.name;

  if (file.name.toLowerCase().endsWith(".json") || trimmed.startsWith("{")) {
    let json: unknown;

    try {
      json = JSON.parse(content);
    } catch {
      throw new Error("That JSON file couldn't be read — is it a complete Telegram export?");
    }

    return parseTelegram(json, titleSource.replace(/\.json$/i, ""));
  }

  const chat = parseWhatsApp(content, titleFromWhatsAppFilename(titleSource));

  if (chat.messages.filter((message) => message.author).length === 0) {
    throw new Error(
      "We couldn't find any messages in that file. Make sure it's a WhatsApp “Export chat” .txt (or the .zip it came in).",
    );
  }

  return chat;
}
