import { parseChatFile } from "@/lib/utils";

const SYSTEM_PARTICIPANTS = new Set(["SYSTEM", "ERROR", "Meta AI"]);
const SESSION_BREAK_MS = 1000 * 60 * 60 * 6;
const REPLY_WINDOW_MS = 1000 * 60 * 60 * 6;
const MEDIA_PLACEHOLDER_REGEX = /^<Media omitted>$/i;
const LINK_REGEX = /(?:https?:\/\/|www\.)\S+/gi;
const WORD_REGEX = /[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu;
const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;

type ParsedMessage = ReturnType<typeof parseChatFile>[number];

interface ParticipantAccumulator {
  name: string;
  messageCount: number;
  textMessageCount: number;
  mediaCount: number;
  linkCount: number;
  emojiCount: number;
  wordCount: number;
  characterCount: number;
  longestMessageLength: number;
  longestMessagePreview: string;
  startedSessions: number;
  longestStreak: number;
  responseSamples: number[];
}

export interface ParticipantStats {
  name: string;
  messageCount: number;
  shareOfVoice: number;
  textMessageCount: number;
  mediaCount: number;
  linkCount: number;
  emojiCount: number;
  wordCount: number;
  averageWords: number;
  averageCharacters: number;
  longestMessageLength: number;
  longestMessagePreview: string;
  startedSessions: number;
  longestStreak: number;
  responseCount: number;
  medianResponseMs: number | null;
}

interface PersonInsight {
  participant: ParticipantStats | null;
}

export interface TimelineBucket {
  key: string;
  label: string;
  total: number;
  participants: Record<string, number>;
}

export interface ActivityHeatmapCell {
  dayKey: string;
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface EmojiUsageStat {
  emoji: string;
  count: number;
  participants: Record<string, number>;
}

export interface ChatStats {
  messages: ParsedMessage[];
  realParticipants: Set<string>;
  allParticipants: Set<string>;
  topSenders: Record<string, number>;
  topSender: string;
  bottomSender: string;
  participantStats: ParticipantStats[];
  totalRealMessages: number;
  totalWords: number;
  totalMediaMessages: number;
  totalLinks: number;
  systemMessageCount: number;
  activeDayCount: number;
  dailyTimeline: TimelineBucket[];
  monthlyTimeline: TimelineBucket[];
  activityHeatmap: ActivityHeatmapCell[];
  emojiStats: {
    totalUnique: number;
    topEmojis: EmojiUsageStat[];
  };
  firstMessageAt: Date | null;
  lastMessageAt: Date | null;
  busiestDay: {
    dayKey: string | null;
    count: number;
  };
  longestSilence: {
    durationMs: number;
    from: Date | null;
    to: Date | null;
  };
  longestMonologue: {
    author: string | null;
    count: number;
  };
  insights: {
    groupYapper: PersonInsight;
    quietOne: PersonInsight;
    essayist: PersonInsight;
    mediaMachine: PersonInsight;
    linkCurator: PersonInsight;
    emojiEnergy: PersonInsight;
    conversationStarter: PersonInsight;
    quickDraw: PersonInsight;
  };
}

export default function parseStats(fileContents: {
  content: string;
  filename: string;
}): ChatStats {
  const messages = parseChatFile(fileContents.content);
  const { systemParticipants, allParticipants, realParticipants } =
    getBasics(messages);

  const participantMap = new Map<string, ParticipantAccumulator>();
  const dayMessageCounts = new Map<string, number>();
  const dayTimelineMap = new Map<string, TimelineAccumulator>();
  const monthTimelineMap = new Map<string, TimelineAccumulator>();
  const emojiUsageMap = new Map<string, EmojiAccumulator>();

  let totalRealMessages = 0;
  let totalWords = 0;
  let totalMediaMessages = 0;
  let totalLinks = 0;
  let firstRealMessageAt: Date | null = null;
  let lastRealMessageAt: Date | null = null;
  let busiestDay = { dayKey: null as string | null, count: 0 };
  let longestSilence = {
    durationMs: 0,
    from: null as Date | null,
    to: null as Date | null,
  };
  let longestMonologue = { author: null as string | null, count: 0 };

  let previousRealMessage: ParsedMessage | null = null;
  let currentStreakAuthor: string | null = null;
  let currentStreakCount = 0;

  for (const msg of messages) {
    if (!msg.author || systemParticipants.has(msg.author)) {
      continue;
    }

    const participant = getOrCreateParticipant(participantMap, msg.author);
    const content = msg.message.trim();
    const isMediaMessage = isMedia(content, msg);
    const wordCount = isMediaMessage ? 0 : countWords(content);
    const linkCount = countMatches(content, LINK_REGEX);
    const emojis = isMediaMessage ? [] : extractEmojis(content);
    const emojiCount = emojis.length;
    const characterCount = isMediaMessage
      ? 0
      : Array.from(content.replace(/\s+/g, "")).length;

    if (!firstRealMessageAt) {
      firstRealMessageAt = msg.date;
    }

    lastRealMessageAt = msg.date;
    totalRealMessages += 1;
    totalWords += wordCount;
    totalLinks += linkCount;
    totalMediaMessages += Number(isMediaMessage);

    participant.messageCount += 1;
    participant.linkCount += linkCount;
    participant.emojiCount += emojiCount;
    participant.wordCount += wordCount;
    participant.characterCount += characterCount;

    if (isMediaMessage) {
      participant.mediaCount += 1;
    }

    if (characterCount > 0) {
      participant.textMessageCount += 1;

      if (characterCount > participant.longestMessageLength) {
        participant.longestMessageLength = characterCount;
        participant.longestMessagePreview = truncate(content, 72);
      }
    }

    const dayKey = formatDayKey(msg.date);
    const monthKey = formatMonthKey(msg.date);
    const nextDayCount = (dayMessageCounts.get(dayKey) ?? 0) + 1;
    dayMessageCounts.set(dayKey, nextDayCount);
    updateTimelineBucket(dayTimelineMap, dayKey, msg.author);
    updateTimelineBucket(monthTimelineMap, monthKey, msg.author);

    if (nextDayCount > busiestDay.count) {
      busiestDay = { dayKey, count: nextDayCount };
    }

    for (const emoji of emojis) {
      updateEmojiUsage(emojiUsageMap, emoji, msg.author);
    }

    if (
      !previousRealMessage ||
      msg.date.getTime() - previousRealMessage.date.getTime() >=
        SESSION_BREAK_MS
    ) {
      participant.startedSessions += 1;
    }

    if (previousRealMessage) {
      const gapMs = msg.date.getTime() - previousRealMessage.date.getTime();

      if (gapMs > longestSilence.durationMs) {
        longestSilence = {
          durationMs: gapMs,
          from: previousRealMessage.date,
          to: msg.date,
        };
      }

      if (
        previousRealMessage.author !== msg.author &&
        gapMs > 0 &&
        gapMs <= REPLY_WINDOW_MS
      ) {
        participant.responseSamples.push(gapMs);
      }
    }

    if (currentStreakAuthor === msg.author) {
      currentStreakCount += 1;
    } else {
      currentStreakAuthor = msg.author;
      currentStreakCount = 1;
    }

    if (currentStreakCount > participant.longestStreak) {
      participant.longestStreak = currentStreakCount;
    }

    if (currentStreakCount > longestMonologue.count) {
      longestMonologue = {
        author: msg.author,
        count: currentStreakCount,
      };
    }

    previousRealMessage = msg;
  }

  const participantStats = Array.from(realParticipants)
    .map((name) => {
      const participant =
        participantMap.get(name) ?? createParticipantAccumulator(name);
      const responseSamples = participant.responseSamples
        .slice()
        .sort((a, b) => a - b);

      return {
        name,
        messageCount: participant.messageCount,
        shareOfVoice:
          totalRealMessages > 0
            ? participant.messageCount / totalRealMessages
            : 0,
        textMessageCount: participant.textMessageCount,
        mediaCount: participant.mediaCount,
        linkCount: participant.linkCount,
        emojiCount: participant.emojiCount,
        wordCount: participant.wordCount,
        averageWords:
          participant.textMessageCount > 0
            ? participant.wordCount / participant.textMessageCount
            : 0,
        averageCharacters:
          participant.textMessageCount > 0
            ? participant.characterCount / participant.textMessageCount
            : 0,
        longestMessageLength: participant.longestMessageLength,
        longestMessagePreview: participant.longestMessagePreview,
        startedSessions: participant.startedSessions,
        longestStreak: participant.longestStreak,
        responseCount: responseSamples.length,
        medianResponseMs:
          responseSamples.length > 0 ? getMedian(responseSamples) : null,
      };
    })
    .sort(
      (a, b) => b.messageCount - a.messageCount || a.name.localeCompare(b.name),
    );

  const topSenders = Object.fromEntries(
    participantStats.map((participant) => [
      participant.name,
      participant.messageCount,
    ]),
  );
  const groupYapper = participantStats[0] ?? null;
  const quietOne = participantStats.at(-1) ?? null;
  const dailyTimeline = createTimeline(dayTimelineMap, formatDayLabel);
  const monthlyTimeline = createTimeline(monthTimelineMap, formatMonthLabel);
  const activityHeatmap = createActivityHeatmap(
    dayMessageCounts,
    firstRealMessageAt,
    lastRealMessageAt,
  );
  const topEmojis = Array.from(emojiUsageMap.entries())
    .map(([emoji, usage]) => ({
      emoji,
      count: usage.count,
      participants: Object.fromEntries(
        Array.from(usage.participants.entries()).sort((a, b) =>
          a[0].localeCompare(b[0]),
        ),
      ),
    }))
    .sort((a, b) => b.count - a.count || a.emoji.localeCompare(b.emoji))
    .slice(0, 10);

  return {
    messages,
    realParticipants,
    allParticipants,
    topSenders,
    topSender: groupYapper?.name ?? "N/A",
    bottomSender: quietOne?.name ?? "N/A",
    participantStats,
    totalRealMessages,
    totalWords,
    totalMediaMessages,
    totalLinks,
    systemMessageCount: messages.length - totalRealMessages,
    activeDayCount: dayMessageCounts.size,
    dailyTimeline,
    monthlyTimeline,
    activityHeatmap,
    emojiStats: {
      totalUnique: emojiUsageMap.size,
      topEmojis,
    },
    firstMessageAt: firstRealMessageAt,
    lastMessageAt: lastRealMessageAt,
    busiestDay,
    longestSilence,
    longestMonologue,
    insights: {
      groupYapper: { participant: groupYapper },
      quietOne: { participant: quietOne },
      essayist: {
        participant: pickHighestParticipant(
          participantStats,
          (participant) => participant.averageWords,
          (participant) => participant.textMessageCount >= 5,
        ),
      },
      mediaMachine: {
        participant: pickHighestParticipant(
          participantStats,
          (participant) => participant.mediaCount,
        ),
      },
      linkCurator: {
        participant: pickHighestParticipant(
          participantStats,
          (participant) => participant.linkCount,
        ),
      },
      emojiEnergy: {
        participant: pickHighestParticipant(
          participantStats,
          (participant) => participant.emojiCount,
        ),
      },
      conversationStarter: {
        participant: pickHighestParticipant(
          participantStats,
          (participant) => participant.startedSessions,
        ),
      },
      quickDraw: {
        participant: pickLowestParticipant(
          participantStats,
          (participant) => participant.medianResponseMs,
          (participant) =>
            participant.medianResponseMs !== null &&
            participant.responseCount >= 5,
        ),
      },
    },
  };
}

interface TimelineAccumulator {
  total: number;
  participants: Map<string, number>;
}

interface EmojiAccumulator {
  count: number;
  participants: Map<string, number>;
}

function getBasics(messages: ParsedMessage[]) {
  const allParticipants = new Set(
    messages.map((msg) => msg.author ?? "SYSTEM"),
  );
  const realParticipants = new Set(
    Array.from(allParticipants).filter(
      (participant) => !SYSTEM_PARTICIPANTS.has(participant),
    ),
  );

  return {
    systemParticipants: SYSTEM_PARTICIPANTS,
    allParticipants,
    realParticipants,
  };
}

function createParticipantAccumulator(name: string): ParticipantAccumulator {
  return {
    name,
    messageCount: 0,
    textMessageCount: 0,
    mediaCount: 0,
    linkCount: 0,
    emojiCount: 0,
    wordCount: 0,
    characterCount: 0,
    longestMessageLength: 0,
    longestMessagePreview: "",
    startedSessions: 0,
    longestStreak: 0,
    responseSamples: [],
  };
}

function getOrCreateParticipant(
  participantMap: Map<string, ParticipantAccumulator>,
  author: string,
) {
  const existingParticipant = participantMap.get(author);

  if (existingParticipant) {
    return existingParticipant;
  }

  const nextParticipant = createParticipantAccumulator(author);
  participantMap.set(author, nextParticipant);
  return nextParticipant;
}

function pickHighestParticipant(
  participants: ParticipantStats[],
  valueSelector: (participant: ParticipantStats) => number,
  filter: (participant: ParticipantStats) => boolean = () => true,
) {
  let bestParticipant: ParticipantStats | null = null;
  let bestValue = 0;

  for (const participant of participants) {
    if (!filter(participant)) {
      continue;
    }

    const nextValue = valueSelector(participant);

    if (nextValue <= 0) {
      continue;
    }

    if (
      !bestParticipant ||
      nextValue > bestValue ||
      (nextValue === bestValue &&
        participant.messageCount > bestParticipant.messageCount)
    ) {
      bestParticipant = participant;
      bestValue = nextValue;
    }
  }

  return bestParticipant;
}

function pickLowestParticipant(
  participants: ParticipantStats[],
  valueSelector: (participant: ParticipantStats) => number | null,
  filter: (participant: ParticipantStats) => boolean = () => true,
) {
  let bestParticipant: ParticipantStats | null = null;
  let bestValue = Number.POSITIVE_INFINITY;

  for (const participant of participants) {
    if (!filter(participant)) {
      continue;
    }

    const nextValue = valueSelector(participant);

    if (nextValue === null) {
      continue;
    }

    if (
      !bestParticipant ||
      nextValue < bestValue ||
      (nextValue === bestValue &&
        participant.messageCount > bestParticipant.messageCount)
    ) {
      bestParticipant = participant;
      bestValue = nextValue;
    }
  }

  return bestParticipant;
}

function isMedia(message: string, parsedMessage: ParsedMessage) {
  return (
    Boolean(parsedMessage.attachment) || MEDIA_PLACEHOLDER_REGEX.test(message)
  );
}

function countWords(message: string) {
  return message.match(WORD_REGEX)?.length ?? 0;
}

function countMatches(message: string, regex: RegExp) {
  return message.match(regex)?.length ?? 0;
}

function extractEmojis(message: string) {
  return message.match(EMOJI_REGEX) ?? [];
}

function formatDayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatMonthKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

function getMedian(sortedValues: number[]) {
  const middleIndex = Math.floor(sortedValues.length / 2);

  if (sortedValues.length % 2 === 1) {
    return sortedValues[middleIndex];
  }

  return (sortedValues[middleIndex - 1] + sortedValues[middleIndex]) / 2;
}

function truncate(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1).trimEnd()}...`;
}

function updateTimelineBucket(
  timelineMap: Map<string, TimelineAccumulator>,
  key: string,
  author: string,
) {
  const existingBucket = timelineMap.get(key) ?? {
    total: 0,
    participants: new Map<string, number>(),
  };

  existingBucket.total += 1;
  existingBucket.participants.set(
    author,
    (existingBucket.participants.get(author) ?? 0) + 1,
  );
  timelineMap.set(key, existingBucket);
}

function createTimeline(
  timelineMap: Map<string, TimelineAccumulator>,
  labelFormatter: (key: string) => string,
) {
  return Array.from(timelineMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, bucket]) => ({
      key,
      label: labelFormatter(key),
      total: bucket.total,
      participants: Object.fromEntries(
        Array.from(bucket.participants.entries()).sort((a, b) =>
          a[0].localeCompare(b[0]),
        ),
      ),
    }));
}

function updateEmojiUsage(
  emojiUsageMap: Map<string, EmojiAccumulator>,
  emoji: string,
  author: string,
) {
  const usage = emojiUsageMap.get(emoji) ?? {
    count: 0,
    participants: new Map<string, number>(),
  };

  usage.count += 1;
  usage.participants.set(author, (usage.participants.get(author) ?? 0) + 1);
  emojiUsageMap.set(emoji, usage);
}

function createActivityHeatmap(
  dayMessageCounts: Map<string, number>,
  firstMessageAt: Date | null,
  lastMessageAt: Date | null,
) {
  if (!firstMessageAt || !lastMessageAt) {
    return [];
  }

  const heatmapStart = startOfWeek(startOfDay(firstMessageAt));
  const end = startOfDay(lastMessageAt);
  const cells: ActivityHeatmapCell[] = [];
  const maxDailyCount = Math.max(...dayMessageCounts.values(), 0);

  for (
    let cursor = new Date(heatmapStart);
    cursor.getTime() <= end.getTime();
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const dayKey = formatDayKey(cursor);
    const count = dayMessageCounts.get(dayKey) ?? 0;

    cells.push({
      dayKey,
      label: formatHeatmapLabel(cursor),
      count,
      level: getHeatmapLevel(count, maxDailyCount),
    });
  }

  while (cells.length % 7 !== 0) {
    const lastCell = cells.at(-1);

    if (!lastCell) {
      break;
    }

    const nextDate = parseDayKey(lastCell.dayKey);
    nextDate.setDate(nextDate.getDate() + 1);
    cells.push({
      dayKey: formatDayKey(nextDate),
      label: formatHeatmapLabel(nextDate),
      count: 0,
      level: 0,
    });
  }

  return cells;
}

function getHeatmapLevel(
  count: number,
  maxDailyCount: number,
): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || maxDailyCount <= 0) {
    return 0;
  }

  const ratio = count / maxDailyCount;

  if (ratio >= 0.75) {
    return 4;
  }

  if (ratio >= 0.5) {
    return 3;
  }

  if (ratio >= 0.25) {
    return 2;
  }

  return 1;
}

function formatDayLabel(dayKey: string) {
  const date = parseDayKey(dayKey);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1, 1);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

function formatHeatmapLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function parseDayKey(dayKey: string) {
  const [year, month, day] = dayKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date) {
  const start = new Date(date);
  start.setDate(start.getDate() - start.getDay());
  return start;
}
