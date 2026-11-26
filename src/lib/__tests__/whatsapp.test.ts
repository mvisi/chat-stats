import { describe, expect, it } from "vitest";
import { parseChat } from "../chat/parse";
import { titleFromWhatsAppFilename } from "../chat/whatsapp";

const ANDROID = `12/01/2024, 09:00 - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.
12/01/2024, 09:00 - Ana created group "Trip"
12/01/2024, 09:01 - Ana added Ben
12/01/2024, 09:02 - Ana: Hello everyone!
this is a second line
12/01/2024, 09:03 - Ben: <Media omitted>
12/01/2024, 09:04 - Ben: This message was deleted
12/01/2024, 09:05 - ~ Cleo: Fixed typo <This message was edited>
12/01/2024, 09:06 - Ana: IMG-20240112-WA0001.jpg (file attached)
12/01/2024, 09:07 - Ben: POLL:
Where to?
OPTION: Rome (2 votes)
OPTION: Oslo (1 vote)
12/01/2024, 09:08 - Ben: <Medien ausgelassen>
13/01/2024, 10:00 - Cleo joined using this group's invite link
13/01/2024, 10:01 - Ben left`;

const IOS = `[1/2/24, 10:00:00 AM] Trip: ‎Messages and calls are end-to-end encrypted.
[1/2/24, 10:00:05 AM] Trip: ‎Ana added Ben
[1/2/24, 10:01:00 AM] Ana: Morning ☀️
[1/2/24, 10:02:00 AM] Ben: ‎image omitted
[1/2/24, 10:03:00 AM] Ben: ‎<attached: 00000012-PHOTO-2024-01-02-10-03-00.jpg>
[1/2/24, 10:04:00 AM] Ana: ‎This message was deleted.
[1/2/24, 10:05:00 AM] Ben: ‎Missed voice call
[1/2/24, 10:06:00 AM] Ana: ‎sticker omitted`;

describe("WhatsApp parser", () => {
  it("normalizes Android exports", () => {
    const chat = parseChat({ name: "WhatsApp Chat with Trip.txt", content: ANDROID });
    const kinds = chat.messages.map((m) => [m.author, m.kind, m.media ?? null]);

    expect(chat.title).toBe("Trip");
    expect(kinds).toEqual([
      [null, "system", null],
      [null, "system", null],
      [null, "system", null],
      ["Ana", "text", null],
      ["Ben", "media", "other"],
      ["Ben", "deleted", null],
      ["Cleo", "text", null],
      ["Ana", "media", "image"],
      ["Ben", "poll", null],
      ["Ben", "media", "other"],
      [null, "system", null],
      [null, "system", null],
    ]);
    expect(chat.messages[3].text).toBe("Hello everyone!\nthis is a second line");
    expect(chat.messages[6]).toMatchObject({ text: "Fixed typo", edited: true });
    expect(chat.messages[8].text).toBe("Where to?");
    expect(chat.messages[2].membership).toEqual({ action: "added", subject: "Ben" });
    expect(chat.messages[10].membership).toEqual({ action: "joined", subject: "Cleo" });
    expect(chat.messages[11].membership).toEqual({ action: "left", subject: "Ben" });
    // Day-first dates are detected (13/01 can't be month-first).
    expect(new Date(chat.messages[10].ts).getUTCMonth()).toBe(0);
  });

  it("treats iOS group-name system notices as system messages", () => {
    const chat = parseChat({ name: "_chat.txt", content: IOS }, "WhatsApp Chat - Trip.zip");
    const authors = new Set(chat.messages.filter((m) => m.kind !== "system").map((m) => m.author));

    expect(chat.title).toBe("Trip");
    expect(authors).toEqual(new Set(["Ana", "Ben"]));
    expect(chat.messages.map((m) => m.kind)).toEqual([
      "system",
      "system",
      "text",
      "media",
      "media",
      "deleted",
      "call",
      "media",
    ]);
    expect(chat.messages[3].media).toBe("image");
    expect(chat.messages[4].media).toBe("image");
    expect(chat.messages[7].media).toBe("sticker");
  });

  it("rejects files without messages", () => {
    expect(() => parseChat({ name: "notes.txt", content: "just some notes\nnothing here" })).toThrow(/couldn't find any messages/);
  });

  it("derives titles from export filenames", () => {
    expect(titleFromWhatsAppFilename("WhatsApp Chat with Mom.txt")).toBe("Mom");
    expect(titleFromWhatsAppFilename("WhatsApp Chat - Book Club.zip")).toBe("Book Club");
    expect(titleFromWhatsAppFilename("_chat.txt")).toBe("WhatsApp chat");
  });
});
