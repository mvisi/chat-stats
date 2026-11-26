import type { ParsedChat } from "../chat/types";
import { toReplay } from "./analyze";
import type {
  AnalysisFilter,
  ReplayMessage,
  SearchHit,
  SearchOptions,
  SearchResult,
  TermTrend,
} from "./types";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildMatcher(query: string, { caseSensitive = false, wholeWord = false } = {}) {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const source = escapeRegex(trimmed);
  // \b is ASCII-only, so build Unicode-aware word boundaries by hand.
  const pattern = wholeWord ? `(?<![\\p{L}\\p{N}_])${source}(?![\\p{L}\\p{N}_])` : source;
  return new RegExp(pattern, `gu${caseSensitive ? "" : "i"}`);
}

function inFilter(filter: AnalysisFilter) {
  const from = filter.from ?? -Infinity;
  const to = filter.to ?? Infinity;
  const people = filter.people?.length ? new Set(filter.people) : null;
  return (ts: number, author: string | null) =>
    author !== null && ts >= from && ts <= to && (!people || people.has(author));
}

function monthKey(ts: number) {
  const date = new Date(ts);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthStart(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).getTime();
}

/** Every month between the first and last key, so charts show real gaps. */
function fillMonths(first: number, last: number) {
  const keys: string[] = [];
  const cursor = new Date(first);
  cursor.setDate(1);
  const end = new Date(last);
  while (cursor.getFullYear() < end.getFullYear() || (cursor.getFullYear() === end.getFullYear() && cursor.getMonth() <= end.getMonth())) {
    keys.push(monthKey(cursor.getTime()));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return keys;
}

export function searchChat(
  chat: ParsedChat,
  options: SearchOptions,
  filter: AnalysisFilter = {},
): SearchResult {
  const limit = options.limit ?? 300;
  const matcher = buildMatcher(options.query, options);
  const empty: SearchResult = {
    query: options.query,
    total: 0,
    messagesWithHits: 0,
    byPerson: [],
    monthly: [],
    hits: [],
    truncated: false,
  };
  if (!matcher) return empty;

  const accept = inFilter(filter);
  const byPerson = new Map<string, number>();
  const monthly = new Map<string, number>();
  const hitRefs: { index: number; ranges: [number, number][] }[] = [];
  let total = 0;
  let messagesWithHits = 0;
  let first: number | null = null;
  let last: number | null = null;

  chat.messages.forEach((message, index) => {
    if (!message.text || message.kind === "system" || !accept(message.ts, message.author)) return;
    matcher.lastIndex = 0;
    const ranges: [number, number][] = [];
    for (const match of message.text.matchAll(matcher)) {
      ranges.push([match.index, match.index + match[0].length]);
    }
    if (ranges.length === 0) return;

    total += ranges.length;
    messagesWithHits += 1;
    first ??= message.ts;
    last = message.ts;
    byPerson.set(message.author!, (byPerson.get(message.author!) ?? 0) + ranges.length);
    const key = monthKey(message.ts);
    monthly.set(key, (monthly.get(key) ?? 0) + ranges.length);

    hitRefs.push({ index, ranges });
  });

  // Newest first reads better in a results list. Full text is kept so the
  // ranges index into it correctly.
  const hits: SearchHit[] = hitRefs
    .slice(-limit)
    .reverse()
    .map(({ index, ranges }) => ({
      ...toReplay(chat.messages[index], index),
      text: chat.messages[index].text,
      ranges,
    }));

  return {
    query: options.query,
    total,
    messagesWithHits,
    byPerson: Array.from(byPerson.entries())
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count),
    monthly:
      first !== null && last !== null
        ? fillMonths(first, last).map((key) => ({ key, ts: monthStart(key), count: monthly.get(key) ?? 0 }))
        : [],
    hits,
    truncated: messagesWithHits > hits.length,
  };
}

export function trackTerms(
  chat: ParsedChat,
  rawTerms: string[],
  filter: AnalysisFilter = {},
): TermTrend {
  const terms = Array.from(new Set(rawTerms.map((term) => term.trim()).filter(Boolean))).slice(0, 6);
  const matchers = terms.map((term) => buildMatcher(term, { wholeWord: true })!);
  const accept = inFilter(filter);
  const months = new Map<string, number[]>();
  const persons = new Map<string, number[]>();
  const totals = terms.map(() => 0);
  let first: number | null = null;
  let last: number | null = null;

  for (const message of chat.messages) {
    if (!message.text || message.kind === "system" || !accept(message.ts, message.author)) continue;
    first ??= message.ts;
    last = message.ts;

    matchers.forEach((matcher, termIndex) => {
      matcher.lastIndex = 0;
      let count = 0;
      while (matcher.exec(message.text)) count += 1;
      if (count === 0) return;
      totals[termIndex] += count;
      const key = monthKey(message.ts);
      const month = months.get(key) ?? terms.map(() => 0);
      month[termIndex] += count;
      months.set(key, month);
      const person = persons.get(message.author!) ?? terms.map(() => 0);
      person[termIndex] += count;
      persons.set(message.author!, person);
    });
  }

  return {
    terms,
    totals,
    months:
      first !== null && last !== null
        ? fillMonths(first, last).map((key) => ({ key, ts: monthStart(key), counts: months.get(key) ?? terms.map(() => 0) }))
        : [],
    byPerson: Array.from(persons.entries())
      .map(([name, counts]) => ({ name, counts }))
      .sort((a, b) => b.counts.reduce((x, y) => x + y, 0) - a.counts.reduce((x, y) => x + y, 0)),
  };
}

export function messageContext(chat: ParsedChat, index: number, radius = 25): ReplayMessage[] {
  const start = Math.max(0, index - radius);
  const end = Math.min(chat.messages.length, index + radius + 1);
  const result: ReplayMessage[] = [];
  for (let cursor = start; cursor < end; cursor += 1) {
    result.push({ ...toReplay(chat.messages[cursor], cursor), text: chat.messages[cursor].text });
  }
  return result;
}
