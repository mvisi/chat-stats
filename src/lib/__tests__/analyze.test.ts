import { describe, expect, it } from "vitest";
import { analyze } from "../analysis/analyze";
import { searchChat, trackTerms, messageContext } from "../analysis/search";
import { extractEmojis, isLaughter } from "../analysis/text";
import { generateDemoChat } from "../chat/demo";
import { parseChat } from "../chat/parse";
import type { ChatMessage, ParsedChat } from "../chat/types";

const MIN = 60_000;
const T0 = Date.UTC(2024, 0, 1, 9, 0); // Monday 09:00 UTC

function chat(messages: [number, string | null, string, Partial<ChatMessage>?][]): ParsedChat {
  return {
    title: "Test",
    source: "whatsapp",
    skipped: 0,
    messages: messages.map(([offset, author, text, extra]) => ({
      ts: T0 + offset * MIN,
      author,
      text,
      kind: author ? "text" : "system",
      ...extra,
    })),
  };
}

describe("text helpers", () => {
  it("counts composite emoji as one", () => {
    expect(extractEmojis("hi 👨‍👩‍👧 👍🏽 🇧🇷 ❤️❤")).toEqual(["👨‍👩‍👧", "👍🏽", "🇧🇷", "❤", "❤"]);
  });

  it("detects laughter in several languages", () => {
    for (const text of ["hahaha", "LMAO", "jajaja", "kkkk", "lol ok", "😂", "mdrrr"]) {
      expect(isLaughter(text), text).toBe(true);
    }
    for (const text of ["hello", "the hat", "local", "schedule"]) {
      expect(isLaughter(text), text).toBe(false);
    }
  });
});

describe("analyze", () => {
  const sample = chat([
    [0, "Ana", "Morning! Who wants pizza?"],
    [2, "Ben", "me 🍕🍕"],
    [3, "Ana", "great"],
    [4, "Ana", "I'll order"],
    [5, "Cleo", "haha classic Ana"],
    [6, null, "Cleo left", { membership: { action: "left", subject: "Cleo" } }],
    // 3 days of silence
    [3 * 24 * 60, "Ben", "anyone alive? https://www.youtube.com/watch?v=1"],
    [3 * 24 * 60 + 1, "Ben", "", { kind: "media", media: "image" }],
    [3 * 24 * 60 + 30, "Ana", "yes"],
  ]);

  it("computes totals and per-person stats", () => {
    const stats = analyze(sample);

    expect(stats.totals.messages).toBe(8);
    expect(stats.totals.media).toBe(1);
    expect(stats.totals.links).toBe(1);
    expect(stats.totals.systemEvents).toBe(1);
    expect(stats.membership.left).toBe(1);
    expect(stats.people).toEqual(["Ana", "Ben", "Cleo"]);

    const ana = stats.persons.find((p) => p.name === "Ana")!;
    expect(ana.messages).toBe(4);
    expect(ana.longestRun).toBe(2);
    expect(ana.questions).toBe(1);
    expect(ana.laughsCaused).toBe(1);
    expect(stats.domains).toEqual([{ key: "youtube.com", count: 1 }]);
    expect(stats.topEmojis[0]).toEqual({ emoji: "🍕", count: 2, by: { Ben: 2 } });
  });

  it("finds silences, sessions, streaks and replies", () => {
    const stats = analyze(sample);

    expect(stats.silences[0].ms).toBe((3 * 24 * 60 - 5) * MIN);
    expect(stats.silences[0]).toMatchObject({ lastBy: "Cleo", brokenBy: "Ben" });
    expect(stats.conversations.count).toBe(2);
    expect(stats.persons.find((p) => p.name === "Ben")!.sessionsStarted).toBe(1);
    expect(stats.persons.find((p) => p.name === "Cleo")!.sessionsEnded).toBe(1);
    expect(stats.streak).toMatchObject({ days: 1 });
    expect(stats.totals.activeDays).toBe(2);
    expect(stats.totals.spanDays).toBe(4);

    const index = (name: string) => stats.replyMatrix.people.indexOf(name);
    // Ben replied to Ana, Cleo replied to Ana, Ana replied to Ben (x2).
    expect(stats.replyMatrix.counts[index("Ben")][index("Ana")]).toBe(1);
    expect(stats.replyMatrix.counts[index("Ana")][index("Ben")]).toBe(2);
    expect(stats.duos[0]).toEqual({ a: "Ana", b: "Ben", count: 3 });
  });

  it("applies people and date filters without breaking reply detection", () => {
    const onlyAna = analyze(sample, { people: ["Ana"] });
    expect(onlyAna.totals.messages).toBe(4);
    expect(onlyAna.people).toEqual(["Ana"]);
    expect(onlyAna.allPeople).toEqual(["Ana", "Ben", "Cleo"]);
    expect(onlyAna.isFiltered).toBe(true);

    const firstDay = analyze(sample, { from: T0, to: T0 + 60 * MIN });
    expect(firstDay.totals.messages).toBe(5);
  });

  it("uses explicit reply links when present", () => {
    const stats = analyze(
      chat([
        [0, "Ana", "question"],
        [1, "Ben", "unrelated"],
        [2, "Cleo", "answer", { replyTo: 0 }],
      ]),
    );
    const index = (name: string) => stats.replyMatrix.people.indexOf(name);
    expect(stats.replyMatrix.counts[index("Cleo")][index("Ana")]).toBe(1);
    expect(stats.replyMatrix.counts[index("Cleo")][index("Ben")]).toBe(0);
  });

  it("handles an empty filter result", () => {
    const stats = analyze(sample, { from: T0 + 1e12 });
    expect(stats.totals.messages).toBe(0);
    expect(stats.persons).toEqual([]);
    expect(stats.awards).toEqual([]);
    expect(stats.burst).toBeNull();
  });
});

describe("search", () => {
  const sample = chat([
    [0, "Ana", "Pizza tonight? pizza!"],
    [1, "Ben", "pizzas are great"],
    [40 * 24 * 60, "Ben", "more PIZZA"],
  ]);

  it("finds and highlights matches", () => {
    const result = searchChat(sample, { query: "pizza" });
    expect(result.total).toBe(4);
    expect(result.messagesWithHits).toBe(3);
    expect(result.hits[0].text).toBe("more PIZZA");
    expect(result.hits.at(-1)!.ranges).toEqual([[0, 5], [15, 20]]);
    expect(result.byPerson).toEqual([{ key: "Ana", count: 2 }, { key: "Ben", count: 2 }]);
    expect(result.monthly.map((m) => m.count)).toEqual([3, 1]);
  });

  it("supports whole-word and case-sensitive matching", () => {
    expect(searchChat(sample, { query: "pizza", wholeWord: true }).total).toBe(3);
    expect(searchChat(sample, { query: "PIZZA", caseSensitive: true }).total).toBe(1);
    expect(searchChat(sample, { query: "  " }).total).toBe(0);
  });

  it("tracks term trends and returns context", () => {
    const trend = trackTerms(sample, ["pizza", "great", "pizza"]);
    expect(trend.terms).toEqual(["pizza", "great"]);
    expect(trend.totals).toEqual([3, 1]);
    expect(messageContext(sample, 1, 1).map((m) => m.index)).toEqual([0, 1, 2]);
  });
});

describe("demo chat", () => {
  it("is deterministic and produces a rich dataset", () => {
    const end = new Date(2026, 5, 1);
    const text = generateDemoChat(7, end);
    expect(generateDemoChat(7, end)).toBe(text);

    const parsed = parseChat({ name: "WhatsApp Chat - Weekend Crew.txt", content: text });
    const stats = analyze(parsed);

    expect(stats.people).toHaveLength(6);
    expect(stats.totals.messages).toBeGreaterThan(3000);
    expect(stats.totals.media).toBeGreaterThan(50);
    expect(stats.totals.polls).toBe(1);
    expect(stats.membership.left).toBe(1);
    expect(stats.silences[0].ms).toBeGreaterThan(10 * 24 * 60 * MIN);
    expect(stats.burst!.count).toBeGreaterThan(50);
    expect(stats.awards.length).toBeGreaterThan(10);
    expect(stats.persons.every((p) => p.signatureWords.length > 0)).toBe(true);
  });
});
