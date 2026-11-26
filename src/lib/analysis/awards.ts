import { formatDecimal, formatDuration, formatHour, formatInteger, formatPercent } from "../format";
import type { Award, ChatStats, PersonStats } from "./types";

interface AwardSpec {
  id: string;
  title: string;
  emoji: string;
  blurb: string;
  /** Higher wins. Return null to make someone ineligible. */
  score: (person: PersonStats) => number | null;
  detail: (person: PersonStats) => string;
  minPeople?: number;
  needsActivity?: boolean;
}

const SPECS: AwardSpec[] = [
  {
    id: "yapper",
    title: "Main Character",
    emoji: "🎤",
    blurb: "Sent more messages than anyone else.",
    score: (p) => p.messages,
    detail: (p) => `${formatInteger(p.messages)} messages · ${formatPercent(p.share)} of the chat`,
    minPeople: 2,
  },
  {
    id: "comedian",
    title: "Class Clown",
    emoji: "🤡",
    blurb: "Got the most “haha”s, 😂s and lols right after speaking.",
    score: (p) => (p.laughsCaused >= 3 ? p.laughsCaused : null),
    detail: (p) => `Made people laugh ${formatInteger(p.laughsCaused)} times`,
    minPeople: 2,
  },
  {
    id: "speed",
    title: "Speed Demon",
    emoji: "⚡",
    blurb: "Fastest typical reply when someone else talks.",
    score: (p) => (p.medianReplyMs !== null && p.replyBuckets.reduce((a, b) => a + b, 0) >= 10 ? -p.medianReplyMs : null),
    detail: (p) => `Median reply in ${formatDuration(p.medianReplyMs)}`,
    minPeople: 2,
  },
  {
    id: "night-owl",
    title: "Night Owl",
    emoji: "🦉",
    blurb: "Most active between midnight and 5am.",
    score: (p) => (p.nightShare > 0.02 ? p.nightShare : null),
    detail: (p) => `${formatPercent(p.nightShare)} of their messages after midnight`,
    needsActivity: true,
  },
  {
    id: "early-bird",
    title: "Early Bird",
    emoji: "🐦",
    blurb: "Up and texting between 5am and 9am.",
    score: (p) => (p.morningShare > 0.03 ? p.morningShare : null),
    detail: (p) => `${formatPercent(p.morningShare)} of their messages before 9am`,
    needsActivity: true,
  },
  {
    id: "starter",
    title: "Ice Breaker",
    emoji: "🧊",
    blurb: "Revives the chat after it goes quiet.",
    score: (p) => p.sessionsStarted,
    detail: (p) => `Started ${formatInteger(p.sessionsStarted)} conversations`,
    minPeople: 2,
  },
  {
    id: "killer",
    title: "Conversation Killer",
    emoji: "🪦",
    blurb: "Most often the last word before hours of silence.",
    score: (p) => p.sessionsEnded,
    detail: (p) => `Ended ${formatInteger(p.sessionsEnded)} conversations`,
    minPeople: 2,
  },
  {
    id: "essayist",
    title: "Essayist",
    emoji: "📜",
    blurb: "Writes the longest messages on average.",
    score: (p) => (p.textMessages >= 20 ? p.avgWords : null),
    detail: (p) => `${formatDecimal(p.avgWords)} words per message`,
  },
  {
    id: "paparazzi",
    title: "Paparazzi",
    emoji: "📸",
    blurb: "Shares the most photos, videos and stickers.",
    score: (p) => (p.media >= 3 ? p.media : null),
    detail: (p) => `${formatInteger(p.media)} media shared`,
  },
  {
    id: "emoji",
    title: "Emoji Overlord",
    emoji: "🫠",
    blurb: "Highest emoji-per-message rate.",
    score: (p) => (p.emojis >= 10 ? p.emojis / p.messages : null),
    detail: (p) => `${formatDecimal(p.emojis / p.messages)} emoji per message${p.topEmojis[0] ? ` · fav ${p.topEmojis[0].emoji}` : ""}`,
    needsActivity: true,
  },
  {
    id: "interrogator",
    title: "Interrogator",
    emoji: "❓",
    blurb: "Asks the most questions.",
    score: (p) => (p.questions >= 5 ? p.questions / p.messages : null),
    detail: (p) => `${formatPercent(p.questions / p.messages)} of messages are questions`,
    needsActivity: true,
  },
  {
    id: "double-texter",
    title: "Double Texter",
    emoji: "📲",
    blurb: "Follows up when nobody answers.",
    score: (p) => (p.doubleTexts >= 3 ? p.doubleTexts : null),
    detail: (p) => `${formatInteger(p.doubleTexts)} unanswered follow-ups`,
    minPeople: 2,
  },
  {
    id: "link-dealer",
    title: "Link Dealer",
    emoji: "🔗",
    blurb: "Drops the most links.",
    score: (p) => (p.links >= 3 ? p.links : null),
    detail: (p) => `${formatInteger(p.links)} links shared`,
  },
  {
    id: "wordsmith",
    title: "Wordsmith",
    emoji: "📚",
    blurb: "Biggest vocabulary in the chat.",
    score: (p) => (p.vocabulary >= 50 ? p.vocabulary : null),
    detail: (p) => `${formatInteger(p.vocabulary)} unique words`,
    minPeople: 2,
  },
  {
    id: "monologue",
    title: "Monologuist",
    emoji: "🎭",
    blurb: "Longest uninterrupted run of messages.",
    score: (p) => (p.longestRun >= 5 ? p.longestRun : null),
    detail: (p) => `${formatInteger(p.longestRun)} messages in a row`,
    minPeople: 2,
  },
  {
    id: "shouter",
    title: "CAPS LOCK",
    emoji: "📢",
    blurb: "SAYS IT LOUDER THAN EVERYONE ELSE.",
    score: (p) => (p.shouts >= 3 ? p.shouts : null),
    detail: (p) => `${formatInteger(p.shouts)} all-caps messages`,
  },
  {
    id: "eraser",
    title: "The Eraser",
    emoji: "🧽",
    blurb: "Deletes the most messages. Suspicious.",
    score: (p) => (p.deleted >= 2 ? p.deleted : null),
    detail: (p) => `${formatInteger(p.deleted)} deleted messages`,
  },
  {
    id: "lurker",
    title: "The Lurker",
    emoji: "👀",
    blurb: "Reads everything, says almost nothing.",
    score: (p) => -p.messages,
    detail: (p) => `Only ${formatInteger(p.messages)} messages · ${formatPercent(p.share)}`,
    minPeople: 3,
  },
];

export function computeAwards(stats: ChatStats): Award[] {
  const people = stats.persons;
  if (people.length === 0) return [];

  // People with very few messages shouldn't win rate-based awards.
  const activityFloor = Math.min(30, Math.max(5, Math.round(stats.totals.messages / (people.length * 10))));
  const awards: Award[] = [];

  for (const spec of SPECS) {
    if (people.length < (spec.minPeople ?? 1)) continue;

    let winner: PersonStats | null = null;
    let best = -Infinity;

    for (const person of people) {
      if (spec.needsActivity && person.messages < activityFloor) continue;
      const score = spec.score(person);
      if (score === null || !Number.isFinite(score)) continue;
      if (score > best || (score === best && winner && person.messages > winner.messages)) {
        best = score;
        winner = person;
      }
    }

    if (winner && (best > 0 || spec.id === "speed" || spec.id === "lurker")) {
      awards.push({
        id: spec.id,
        title: spec.title,
        emoji: spec.emoji,
        winner: winner.name,
        detail: spec.detail(winner),
        blurb: spec.blurb,
      });
    }
  }

  return awards;
}

export function describePeakHour(hour: number | null) {
  if (hour === null) return "—";
  return `${formatHour(hour)}–${formatHour((hour + 1) % 24)}`;
}
