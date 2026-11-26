import type { ChatMessage, MediaType, ParsedChat } from "../chat/types";
import { dayKey, parseDayKey, truncate } from "../format";
import { computeAwards } from "./awards";
import { REPLY_BUCKETS, REPLY_WINDOW_MS, SESSION_GAP_MS } from "./constants";

export { REPLY_BUCKETS, REPLY_WINDOW_MS, SESSION_GAP_MS };
import {
  extractEmojis,
  extractLinks,
  extractWords,
  isInterestingWord,
  isLaughter,
  isQuestion,
  isShouting,
  linkDomain,
  stripLinks,
} from "./text";
import type {
  AnalysisFilter,
  ChatStats,
  DailyBucket,
  PersonStats,
  ReplayMessage,
  SilenceGap,
  WordCount,
} from "./types";

const MINUTE = 60_000;

const LAUGH_WINDOW_MS = 10 * MINUTE;
const BURST_WINDOW_MS = 10 * MINUTE;
const DOUBLE_TEXT_MIN_GAP_MS = 15 * MINUTE;
const MAX_REPLAY_MESSAGES = 250;

const LENGTH_BUCKETS = [
  { label: "1", max: 1 },
  { label: "2–3", max: 3 },
  { label: "4–7", max: 7 },
  { label: "8–15", max: 15 },
  { label: "16–30", max: 30 },
  { label: "31–60", max: 60 },
  { label: "61+", max: Infinity },
];

interface PersonAccumulator {
  stats: PersonStats;
  wordCounts: Map<string, number>;
  emojiCounts: Map<string, number>;
  replySamples: number[];
  days: Set<string>;
}

interface ChatSummary {
  ranking: string[];
  first: number | null;
  last: number | null;
}

const summaryCache = new WeakMap<ParsedChat, ChatSummary>();

export function summarizeChat(chat: ParsedChat): ChatSummary {
  const cached = summaryCache.get(chat);
  if (cached) return cached;

  const counts = new Map<string, number>();
  let first: number | null = null;
  let last: number | null = null;

  for (const message of chat.messages) {
    if (!message.author || message.kind === "system") continue;
    counts.set(message.author, (counts.get(message.author) ?? 0) + 1);
    first = first === null ? message.ts : Math.min(first, message.ts);
    last = last === null ? message.ts : Math.max(last, message.ts);
  }

  const summary = {
    ranking: rankKeys(counts),
    first,
    last,
  };
  summaryCache.set(chat, summary);
  return summary;
}

export function analyze(chat: ParsedChat, filter: AnalysisFilter = {}): ChatStats {
  const summary = summarizeChat(chat);
  const from = filter.from ?? -Infinity;
  const to = filter.to ?? Infinity;
  const peopleFilter = filter.people?.length ? new Set(filter.people) : null;
  const includes = (name: string | null): name is string =>
    name !== null && (!peopleFilter || peopleFilter.has(name));

  const persons = new Map<string, PersonAccumulator>();
  const getPerson = (name: string) => {
    let person = persons.get(name);
    if (!person) {
      person = createPerson(name);
      persons.set(name, person);
    }
    return person;
  };

  const daily = new Map<string, DailyBucket>();
  const hourly = new Array<number>(24).fill(0);
  const weekday = new Array<number>(7).fill(0);
  const punchcard = new Array<number>(168).fill(0);
  const lengthHistogram = LENGTH_BUCKETS.map((bucket) => ({ label: bucket.label, count: 0 }));
  const emojiTotals = new Map<string, { count: number; by: Map<string, number> }>();
  const mediaByType = new Map<MediaType, number>();
  const domains = new Map<string, number>();
  const matrix = new Map<string, Map<string, number>>();
  const silences: SilenceGap[] = [];
  const membershipEvents: ChatStats["membership"]["events"] = [];
  const membership = { joined: 0, left: 0, added: 0, removed: 0 };

  const totals = {
    messages: 0,
    textMessages: 0,
    words: 0,
    characters: 0,
    media: 0,
    links: 0,
    emojis: 0,
    deleted: 0,
    edited: 0,
    polls: 0,
    calls: 0,
    locations: 0,
    contacts: 0,
    systemEvents: 0,
    questions: 0,
    laughs: 0,
  };

  // Conversation-sequence state (covers everyone in range, so replies and
  // silences stay truthful even when only some people are selected).
  let prev: ChatMessage | null = null;
  let runLength = 0;
  let sessionCount = 0;
  let sessionMessages = 0;
  let sessionStart = 0;
  let sessionEnd = 0;
  let longestSession: ChatStats["conversations"]["longest"] = null;
  let totalSessionMessages = 0;
  const seqTs: number[] = [];
  const seqIndex: number[] = [];
  let burstStart = 0;
  let bestBurst = { count: 0, startPtr: 0, endPtr: 0 };
  let firstMessage: ReplayMessage | null = null;
  let rangeFirst: number | null = null;
  let rangeLast: number | null = null;

  const closeSession = () => {
    if (sessionMessages === 0) return;
    totalSessionMessages += sessionMessages;
    if (!longestSession || sessionMessages > longestSession.count) {
      longestSession = { count: sessionMessages, start: sessionStart, end: sessionEnd };
    }
  };

  for (let index = 0; index < chat.messages.length; index += 1) {
    const message = chat.messages[index];
    if (message.ts < from || message.ts > to) continue;

    if (message.kind === "system" || !message.author) {
      totals.systemEvents += 1;
      if (message.membership) {
        membership[message.membership.action] += 1;
        membershipEvents.push({ ts: message.ts, ...message.membership });
      }
      continue;
    }

    const author = message.author;
    const included = includes(author);
    const gap = prev ? Math.max(0, message.ts - prev.ts) : Infinity;

    // --- Sequence-level signals -------------------------------------------
    if (gap >= SESSION_GAP_MS) {
      closeSession();
      if (prev && includes(prev.author)) getPerson(prev.author!).stats.sessionsEnded += 1;
      if (included) getPerson(author).stats.sessionsStarted += 1;
      sessionCount += 1;
      sessionMessages = 0;
      sessionStart = message.ts;
    }
    sessionMessages += 1;
    sessionEnd = message.ts;

    if (prev && gap > 0) insertSilence(silences, { ms: gap, from: prev.ts, to: message.ts, lastBy: prev.author, brokenBy: author });

    const explicitTarget =
      message.replyTo !== undefined ? chat.messages[message.replyTo]?.author ?? null : null;
    const isTurn = prev !== null && prev.author !== author && gap <= REPLY_WINDOW_MS;
    const replyTarget =
      explicitTarget && explicitTarget !== author ? explicitTarget : isTurn ? prev!.author : null;

    if (replyTarget && included && includes(replyTarget)) {
      const row = matrix.get(author) ?? new Map<string, number>();
      row.set(replyTarget, (row.get(replyTarget) ?? 0) + 1);
      matrix.set(author, row);
      const person = getPerson(author);
      person.stats.replies += 1;
      if (isTurn) {
        person.replySamples.push(gap);
        const bucket = REPLY_BUCKETS.findIndex((entry) => gap < entry.max);
        person.stats.replyBuckets[bucket === -1 ? REPLY_BUCKETS.length - 1 : bucket] += 1;
      }
    }

    if (prev && prev.author === author) {
      runLength += 1;
      if (included && gap >= DOUBLE_TEXT_MIN_GAP_MS && gap < SESSION_GAP_MS) {
        getPerson(author).stats.doubleTexts += 1;
      }
    } else {
      runLength = 1;
    }

    const laughing = message.text.length > 0 && isLaughter(message.text);
    if (laughing && prev && prev.author !== author && gap <= LAUGH_WINDOW_MS && includes(prev.author)) {
      getPerson(prev.author!).stats.laughsCaused += 1;
    }

    seqTs.push(message.ts);
    seqIndex.push(index);
    const pointer = seqTs.length - 1;
    while (message.ts - seqTs[burstStart] > BURST_WINDOW_MS) burstStart += 1;
    if (pointer - burstStart + 1 > bestBurst.count) {
      bestBurst = { count: pointer - burstStart + 1, startPtr: burstStart, endPtr: pointer };
    }

    prev = message;

    if (!included) continue;

    // --- Per-message counting for included people --------------------------
    const person = getPerson(author);
    const stats = person.stats;
    const date = new Date(message.ts);
    const hour = date.getHours();
    const day = date.getDay();
    const key = dayKey(date);

    rangeFirst ??= message.ts;
    rangeLast = message.ts;
    totals.messages += 1;
    stats.messages += 1;
    stats.firstTs ??= message.ts;
    stats.lastTs = message.ts;
    stats.longestRun = Math.max(stats.longestRun, runLength);
    stats.hourly[hour] += 1;
    stats.weekday[day] += 1;
    person.days.add(key);
    hourly[hour] += 1;
    weekday[day] += 1;
    punchcard[day * 24 + hour] += 1;

    let bucket = daily.get(key);
    if (!bucket) {
      bucket = { key, ts: parseDayKey(key).getTime(), total: 0, by: {} };
      daily.set(key, bucket);
    }
    bucket.total += 1;
    bucket.by[author] = (bucket.by[author] ?? 0) + 1;

    if (message.edited) {
      totals.edited += 1;
      stats.edited += 1;
    }

    switch (message.kind) {
      case "media": {
        const type = message.media ?? "other";
        totals.media += 1;
        stats.media += 1;
        mediaByType.set(type, (mediaByType.get(type) ?? 0) + 1);
        break;
      }
      case "deleted":
        totals.deleted += 1;
        stats.deleted += 1;
        break;
      case "poll":
        totals.polls += 1;
        stats.polls += 1;
        break;
      case "call":
        totals.calls += 1;
        stats.calls += 1;
        break;
      case "location":
        totals.locations += 1;
        break;
      case "contact":
        totals.contacts += 1;
        break;
    }

    if (!message.text) continue;

    if (!firstMessage && message.kind === "text") firstMessage = toReplay(message, index);

    const links = extractLinks(message.text);
    if (links.length > 0) {
      totals.links += links.length;
      stats.links += links.length;
      for (const link of links) {
        const domain = linkDomain(link);
        if (domain) domains.set(domain, (domains.get(domain) ?? 0) + 1);
      }
    }

    const prose = links.length > 0 ? stripLinks(message.text) : message.text;
    const words = extractWords(prose);
    const emojis = extractEmojis(prose);

    for (const raw of words) {
      const word = raw.toLowerCase();
      person.wordCounts.set(word, (person.wordCounts.get(word) ?? 0) + 1);
    }

    for (const emoji of emojis) {
      person.emojiCounts.set(emoji, (person.emojiCounts.get(emoji) ?? 0) + 1);
      const entry = emojiTotals.get(emoji) ?? { count: 0, by: new Map<string, number>() };
      entry.count += 1;
      entry.by.set(author, (entry.by.get(author) ?? 0) + 1);
      emojiTotals.set(emoji, entry);
    }

    const characters = prose.replace(/\s+/g, "").length;
    totals.words += words.length;
    totals.characters += characters;
    totals.emojis += emojis.length;
    stats.words += words.length;
    stats.characters += characters;
    stats.emojis += emojis.length;

    if (message.kind === "text") {
      totals.textMessages += 1;
      stats.textMessages += 1;
      if (words.length > 0) {
        const lengthBucket = LENGTH_BUCKETS.findIndex((entry) => words.length <= entry.max);
        lengthHistogram[lengthBucket].count += 1;
      }
      if (!stats.longestMessage || words.length > stats.longestMessage.words) {
        stats.longestMessage = { words: words.length, preview: truncate(message.text, 280), ts: message.ts };
      }
    }

    if (isQuestion(message.text)) {
      totals.questions += 1;
      stats.questions += 1;
    }
    if (laughing) {
      totals.laughs += 1;
      stats.laughs += 1;
    }
    if (isShouting(prose)) stats.shouts += 1;
  }

  closeSession();

  // --- Finalize people --------------------------------------------------------
  const globalWords = new Map<string, number>();
  for (const person of persons.values()) {
    for (const [word, count] of person.wordCounts) {
      globalWords.set(word, (globalWords.get(word) ?? 0) + count);
    }
  }

  const totalInterestingWords = sumInteresting(globalWords);
  const personList = Array.from(persons.values()).filter((person) => person.stats.messages > 0);
  const multiplePeople = personList.length > 1;

  for (const person of personList) {
    const { stats } = person;
    stats.share = totals.messages > 0 ? stats.messages / totals.messages : 0;
    stats.avgWords = stats.textMessages > 0 ? stats.words / stats.textMessages : 0;
    stats.avgChars = stats.textMessages > 0 ? stats.characters / stats.textMessages : 0;
    stats.vocabulary = person.wordCounts.size;
    stats.activeDays = person.days.size;
    stats.nightShare = sumRange(stats.hourly, 0, 5) / stats.messages;
    stats.morningShare = sumRange(stats.hourly, 5, 9) / stats.messages;
    stats.peakHour = argMax(stats.hourly);
    stats.medianReplyMs = median(person.replySamples);
    stats.topEmojis = topEntries(person.emojiCounts, 8).map(([emoji, count]) => ({ emoji, count }));
    stats.topWords = topInteresting(person.wordCounts, 12);
    stats.signatureWords = multiplePeople
      ? signatureWords(person.wordCounts, globalWords, totalInterestingWords)
      : [];

    const row = matrix.get(stats.name);
    if (row && row.size > 0) {
      const [name, count] = topEntries(row, 1)[0];
      stats.favoritePartner = { name, count };
    }
  }

  personList.sort((a, b) => b.stats.messages - a.stats.messages || a.stats.name.localeCompare(b.stats.name));
  const personStats = personList.map((person) => person.stats);
  const people = personStats.map((person) => person.name);

  // --- Days, streaks, peaks ---------------------------------------------------
  const dailyList = Array.from(daily.values()).sort((a, b) => a.ts - b.ts);
  let streak: ChatStats["streak"] = null;
  let run = 0;
  let runStart = 0;
  let previousDay: Date | null = null;

  for (const bucket of dailyList) {
    const current = parseDayKey(bucket.key);
    const expected = previousDay ? new Date(previousDay.getFullYear(), previousDay.getMonth(), previousDay.getDate() + 1) : null;
    if (expected && dayKey(expected) === bucket.key) {
      run += 1;
    } else {
      run = 1;
      runStart = bucket.ts;
    }
    if (!streak || run > streak.days) streak = { days: run, from: runStart, to: bucket.ts };
    previousDay = current;
  }

  const peakBucket = dailyList.reduce<DailyBucket | null>(
    (best, bucket) => (!best || bucket.total > best.total ? bucket : best),
    null,
  );

  const spanDays =
    rangeFirst !== null && rangeLast !== null
      ? Math.max(1, Math.round((parseDayKey(dayKey(rangeLast)).getTime() - parseDayKey(dayKey(rangeFirst)).getTime()) / 86_400_000) + 1)
      : 0;

  // --- Interactions -----------------------------------------------------------
  const matrixPeople = people.slice(0, 12);
  const counts = matrixPeople.map((row) =>
    matrixPeople.map((column) => matrix.get(row)?.get(column) ?? 0),
  );
  const duos: ChatStats["duos"] = [];
  for (let a = 0; a < people.length; a += 1) {
    for (let b = a + 1; b < people.length; b += 1) {
      const count =
        (matrix.get(people[a])?.get(people[b]) ?? 0) + (matrix.get(people[b])?.get(people[a]) ?? 0);
      if (count > 0) duos.push({ a: people[a], b: people[b], count });
    }
  }
  duos.sort((x, y) => y.count - x.count);

  // --- Burst replay -----------------------------------------------------------
  let burst: ChatStats["burst"] = null;
  if (bestBurst.count >= 5) {
    const startIndex = bestBurst.startPtr;
    const endIndex = Math.min(bestBurst.endPtr, startIndex + MAX_REPLAY_MESSAGES - 1);
    const replay: ReplayMessage[] = [];
    for (let pointer = startIndex; pointer <= endIndex; pointer += 1) {
      const index = seqIndex[pointer];
      replay.push(toReplay(chat.messages[index], index));
    }
    burst = {
      start: seqTs[bestBurst.startPtr],
      end: seqTs[bestBurst.endPtr],
      count: bestBurst.count,
      windowMs: BURST_WINDOW_MS,
      messages: replay,
    };
  }

  const topEmojis = Array.from(emojiTotals.entries())
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .slice(0, 40)
    .map(([emoji, entry]) => ({ emoji, count: entry.count, by: Object.fromEntries(entry.by) }));

  const result: ChatStats = {
    title: chat.title,
    source: chat.source,
    allPeople: summary.ranking,
    people,
    chatRange: { first: summary.first, last: summary.last },
    range: { first: rangeFirst, last: rangeLast },
    isFiltered: Boolean(peopleFilter) || from !== -Infinity || to !== Infinity,
    totals: {
      ...totals,
      uniqueEmojis: emojiTotals.size,
      uniqueWords: globalWords.size,
      activeDays: daily.size,
      spanDays,
      perActiveDay: daily.size > 0 ? totals.messages / daily.size : 0,
    },
    persons: personStats,
    daily: dailyList,
    hourly,
    weekday,
    punchcard,
    lengthHistogram,
    streak,
    silences,
    peakDay: peakBucket ? { key: peakBucket.key, ts: peakBucket.ts, count: peakBucket.total } : null,
    burst,
    replyMatrix: { people: matrixPeople, counts },
    duos: duos.slice(0, 10),
    topWords: topInteresting(globalWords, 60),
    topEmojis,
    mediaByType: topEntries(mediaByType, 10).map(([key, count]) => ({ key, count })),
    domains: topEntries(domains, 12).map(([key, count]) => ({ key, count })),
    membership: { ...membership, events: membershipEvents.slice(-100) },
    conversations: {
      count: sessionCount,
      avgMessages: sessionCount > 0 ? totalSessionMessages / sessionCount : 0,
      longest: longestSession,
    },
    firstMessage,
    awards: [],
  };

  result.awards = computeAwards(result);
  return result;
}

function createPerson(name: string): PersonAccumulator {
  return {
    wordCounts: new Map(),
    emojiCounts: new Map(),
    replySamples: [],
    days: new Set(),
    stats: {
      name,
      messages: 0,
      share: 0,
      textMessages: 0,
      words: 0,
      characters: 0,
      avgWords: 0,
      avgChars: 0,
      media: 0,
      links: 0,
      emojis: 0,
      deleted: 0,
      edited: 0,
      polls: 0,
      calls: 0,
      questions: 0,
      shouts: 0,
      laughs: 0,
      laughsCaused: 0,
      vocabulary: 0,
      longestMessage: null,
      longestRun: 0,
      doubleTexts: 0,
      sessionsStarted: 0,
      sessionsEnded: 0,
      replies: 0,
      medianReplyMs: null,
      replyBuckets: REPLY_BUCKETS.map(() => 0),
      hourly: new Array(24).fill(0),
      weekday: new Array(7).fill(0),
      activeDays: 0,
      firstTs: null,
      lastTs: null,
      nightShare: 0,
      morningShare: 0,
      peakHour: null,
      topEmojis: [],
      topWords: [],
      signatureWords: [],
      favoritePartner: null,
    },
  };
}

export function toReplay(message: ChatMessage, index: number): ReplayMessage {
  return {
    index,
    ts: message.ts,
    author: message.author,
    text: truncate(message.text, 400),
    kind: message.kind,
    ...(message.media ? { media: message.media } : {}),
  };
}

function insertSilence(list: SilenceGap[], gap: SilenceGap) {
  if (list.length === 5 && gap.ms <= list[4].ms) return;
  list.push(gap);
  list.sort((a, b) => b.ms - a.ms);
  if (list.length > 5) list.pop();
}

function rankKeys(counts: Map<string, number>) {
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key]) => key);
}

function topEntries<K>(map: Map<K, number>, limit: number): [K, number][] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .slice(0, limit);
}

function topInteresting(map: Map<string, number>, limit: number): WordCount[] {
  const result: WordCount[] = [];
  for (const [word, count] of map) {
    if (count > 1 && isInterestingWord(word)) result.push({ word, count });
  }
  return result.sort((a, b) => b.count - a.count || a.word.localeCompare(b.word)).slice(0, limit);
}

function sumInteresting(map: Map<string, number>) {
  let total = 0;
  for (const [word, count] of map) if (isInterestingWord(word)) total += count;
  return total;
}

/**
 * Words a person uses disproportionately more than everyone else — a smoothed
 * frequency ratio, weighted by how often they use it.
 */
function signatureWords(
  own: Map<string, number>,
  global: Map<string, number>,
  globalTotal: number,
): WordCount[] {
  const ownTotal = sumInteresting(own);
  if (ownTotal === 0) return [];
  const othersTotal = Math.max(1, globalTotal - ownTotal);
  const scored: (WordCount & { score: number })[] = [];

  for (const [word, count] of own) {
    if (count < 3 || !isInterestingWord(word)) continue;
    const others = (global.get(word) ?? count) - count;
    const ratio = (count / ownTotal) / ((others + 1) / othersTotal);
    if (ratio < 2) continue;
    scored.push({ word, count, score: Math.log(ratio) * Math.log1p(count) });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ word, count }) => ({ word, count }));
}

function sumRange(values: number[], start: number, end: number) {
  let total = 0;
  for (let index = start; index < end; index += 1) total += values[index];
  return total;
}

function argMax(values: number[]) {
  let best = -1;
  let bestValue = 0;
  values.forEach((value, index) => {
    if (value > bestValue) {
      best = index;
      bestValue = value;
    }
  });
  return best === -1 ? null : best;
}

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
