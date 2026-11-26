import { describe, expect, it } from "vitest";
import { parseChat } from "../chat/parse";

const EXPORT = {
  name: "Climbing Club",
  type: "private_group",
  messages: [
    { id: 1, type: "service", date: "2024-03-01T10:00:00", date_unixtime: "1709287200", actor: "Dana", action: "create_group" },
    { id: 2, type: "message", date: "2024-03-01T10:01:00", date_unixtime: "1709287260", from: "Dana", text: "Welcome! 🧗" },
    { id: 3, type: "message", date: "2024-03-01T10:02:00", date_unixtime: "1709287320", from: "Eli", text: ["Check ", { type: "link", text: "https://example.com" }], reply_to_message_id: 2 },
    { id: 4, type: "message", date: "2024-03-01T10:03:00", date_unixtime: "1709287380", from: "Eli", photo: "photos/1.jpg", text: "" },
    { id: 5, type: "message", date: "2024-03-01T10:04:00", date_unixtime: "1709287440", from: "Dana", media_type: "sticker", sticker_emoji: "👍", text: "" },
    { id: 6, type: "service", date: "2024-03-01T10:05:00", date_unixtime: "1709287500", actor: "Fay", action: "join_group_by_link" },
    { id: 7, type: "message", date: "2024-03-01T10:06:00", date_unixtime: "1709287560", from: "Fay", poll: { question: "Saturday?" }, text: "" },
  ],
};

describe("Telegram parser", () => {
  it("normalizes a single-chat JSON export", () => {
    const chat = parseChat({ name: "result.json", content: JSON.stringify(EXPORT) });

    expect(chat.title).toBe("Climbing Club");
    expect(chat.source).toBe("telegram");
    expect(chat.messages.map((m) => m.kind)).toEqual(["system", "text", "text", "media", "media", "system", "poll"]);
    expect(chat.messages[2]).toMatchObject({ text: "Check https://example.com", replyTo: 1 });
    expect(chat.messages[3].media).toBe("image");
    expect(chat.messages[4].media).toBe("sticker");
    expect(chat.messages[5].membership).toEqual({ action: "joined", subject: "Fay" });
    expect(chat.messages[1].ts).toBe(1709287260000);
  });

  it("explains full-account exports", () => {
    expect(() => parseChat({ name: "result.json", content: JSON.stringify({ chats: { list: [] } }) })).toThrow(/single chat/);
  });
});
