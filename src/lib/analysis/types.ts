import type { ChatSource, MediaType, MessageKind } from "../chat/types";

export interface AnalysisFilter {
  /** Inclusive epoch ms. */
  from?: number | null;
  /** Inclusive epoch ms. */
  to?: number | null;
  /** Restrict to these people. Empty or null means everyone. */
  people?: string[] | null;
}

export interface Counted<T extends string = string> {
  key: T;
  count: number;
}

export interface WordCount {
  word: string;
  count: number;
}

export interface EmojiCount {
  emoji: string;
  count: number;
}

export interface PersonStats {
  name: string;
  messages: number;
  share: number;
  textMessages: number;
  words: number;
  characters: number;
  avgWords: number;
  avgChars: number;
  media: number;
  links: number;
  emojis: number;
  deleted: number;
  edited: number;
  polls: number;
  calls: number;
  questions: number;
  shouts: number;
  laughs: number;
  laughsCaused: number;
  vocabulary: number;
  longestMessage: { words: number; preview: string; ts: number } | null;
  longestRun: number;
  doubleTexts: number;
  sessionsStarted: number;
  sessionsEnded: number;
  replies: number;
  medianReplyMs: number | null;
  /** Counts per REPLY_BUCKETS bin. */
  replyBuckets: number[];
  hourly: number[];
  weekday: number[];
  activeDays: number;
  firstTs: number | null;
  lastTs: number | null;
  nightShare: number;
  morningShare: number;
  peakHour: number | null;
  topEmojis: EmojiCount[];
  topWords: WordCount[];
  signatureWords: WordCount[];
  favoritePartner: { name: string; count: number } | null;
}

export interface DailyBucket {
  key: string;
  ts: number;
  total: number;
  by: Record<string, number>;
}

export interface SilenceGap {
  ms: number;
  from: number;
  to: number;
  lastBy: string | null;
  brokenBy: string | null;
}

export interface ReplayMessage {
  index: number;
  ts: number;
  author: string | null;
  text: string;
  kind: MessageKind;
  media?: MediaType;
}

export interface Award {
  id: string;
  title: string;
  emoji: string;
  winner: string;
  detail: string;
  blurb: string;
}

export interface ChatStats {
  title: string;
  source: ChatSource;
  /** Everyone in the chat, ranked by all-time message count. Stable across filters. */
  allPeople: string[];
  /** People included by the current filter, ranked by filtered message count. */
  people: string[];
  chatRange: { first: number | null; last: number | null };
  range: { first: number | null; last: number | null };
  isFiltered: boolean;
  totals: {
    messages: number;
    textMessages: number;
    words: number;
    characters: number;
    media: number;
    links: number;
    emojis: number;
    uniqueEmojis: number;
    uniqueWords: number;
    deleted: number;
    edited: number;
    polls: number;
    calls: number;
    locations: number;
    contacts: number;
    systemEvents: number;
    activeDays: number;
    spanDays: number;
    perActiveDay: number;
    questions: number;
    laughs: number;
  };
  persons: PersonStats[];
  daily: DailyBucket[];
  hourly: number[];
  weekday: number[];
  /** weekday * 24 + hour */
  punchcard: number[];
  lengthHistogram: { label: string; count: number }[];
  streak: { days: number; from: number; to: number } | null;
  silences: SilenceGap[];
  peakDay: { key: string; ts: number; count: number } | null;
  burst: {
    start: number;
    end: number;
    count: number;
    windowMs: number;
    messages: ReplayMessage[];
  } | null;
  replyMatrix: { people: string[]; counts: number[][] };
  duos: { a: string; b: string; count: number }[];
  topWords: WordCount[];
  topEmojis: (EmojiCount & { by: Record<string, number> })[];
  mediaByType: Counted<MediaType>[];
  domains: Counted[];
  membership: {
    joined: number;
    left: number;
    added: number;
    removed: number;
    events: { ts: number; action: string; subject: string }[];
  };
  conversations: {
    count: number;
    avgMessages: number;
    longest: { count: number; start: number; end: number } | null;
  };
  firstMessage: ReplayMessage | null;
  awards: Award[];
}

export interface SearchOptions {
  query: string;
  caseSensitive?: boolean;
  wholeWord?: boolean;
  limit?: number;
}

export interface SearchHit extends ReplayMessage {
  /** [start, end) character ranges in `text` that matched. */
  ranges: [number, number][];
}

export interface SearchResult {
  query: string;
  total: number;
  messagesWithHits: number;
  byPerson: Counted[];
  monthly: { key: string; ts: number; count: number }[];
  hits: SearchHit[];
  truncated: boolean;
}

export interface TermTrend {
  terms: string[];
  months: { key: string; ts: number; counts: number[] }[];
  totals: number[];
  byPerson: { name: string; counts: number[] }[];
}
