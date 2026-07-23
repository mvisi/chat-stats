import type { ChatStats, ParticipantStats } from "@/lib/parseStats";
import { ReactNode } from "react";
import {
  CalendarRange,
  Flame,
  Gauge,
  ImageIcon,
  Link2,
  MessageCircleMore,
  MoonStar,
  Rabbit,
  TimerReset,
} from "lucide-react";
import InfoCard from "./charts/InfoCard";
import SectionCard from "./charts/SectionCard";
import ProfileIcon from "./common/ProfileIcon";
import { cn } from "@/lib/utils";
import {
  ActivityHeatmapCard,
  DailyMessagesCard,
  EmojiUsageByPersonCard,
  MessageLengthCard,
  MonthlyMessagesCard,
  TopEmojiCard,
} from "./charts/GraphCards";

export interface StatsCategory {
  id: string;
  title: string;
  description: string;
  stats: {
    id: string;
    className?: string;
    render: (data: ChatStats, key: string) => ReactNode;
  }[];
}

export const STATS_CATEGORIES: StatsCategory[] = [
  {
    id: "visual-breakdowns",
    title: "Visual Breakdowns",
    description: "Charts for pace, density, emoji habits, and the people driving the timeline.",
    stats: [
      {
        id: "activity-heatmap",
        className: "col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-6",
        render: (data, key) => <ActivityHeatmapCard key={key} data={data} />,
      },
      {
        id: "daily-messages-chart",
        className: "col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-6",
        render: (data, key) => <DailyMessagesCard key={key} data={data} />,
      },
      {
        id: "monthly-messages",
        className: "col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-6",
        render: (data, key) => <MonthlyMessagesCard key={key} data={data} />,
      },
      {
        id: "message-length-chart",
        className: "col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-3",
        render: (data, key) => <MessageLengthCard key={key} data={data} />,
      },
      {
        id: "emoji-usage-chart",
        className: "col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-3",
        render: (data, key) => <EmojiUsageByPersonCard key={key} data={data} />,
      },
      {
        id: "top-emojis-chart",
        className: "col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-6",
        render: (data, key) => <TopEmojiCard key={key} data={data} />,
      },
    ],
  },
  {
    id: "standout-people",
    title: "Standout People",
    description: "The people who shaped the chat's tone, tempo, and rhythm the most.",
    stats: [
      {
        id: "group-yapper",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Group Yapper",
            participant: data.insights.groupYapper.participant,
            extraBuilder: (participant) =>
              `${formatInteger(participant.messageCount)} messages, ${formatPercent(participant.shareOfVoice)} of the conversation`,
          }),
      },
      {
        id: "the-quiet-one",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "The Quiet One",
            participant: data.insights.quietOne.participant,
            extraBuilder: (participant) =>
              `${formatInteger(participant.messageCount)} messages, ${formatPercent(participant.shareOfVoice)} share of voice`,
          }),
      },
      {
        id: "essayist",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Essayist",
            participant: data.insights.essayist.participant,
            fallbackMain: "No long-form texter yet",
            fallbackExtra:
              "This chat does not have enough text-heavy messages to crown an essayist.",
            extraBuilder: (participant) =>
              `Averages ${formatDecimal(participant.averageWords)} words per text across ${formatInteger(participant.textMessageCount)} text messages`,
          }),
      },
      {
        id: "media-machine",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Media Machine",
            participant: data.insights.mediaMachine.participant,
            fallbackMain: "No media shared yet",
            fallbackExtra:
              "Once photos, videos, or files show up, this spot will fill in.",
            extraBuilder: (participant) =>
              `${formatInteger(participant.mediaCount)} media shares, ${formatPercent(participant.mediaCount / participant.messageCount)} of their own messages`,
          }),
      },
      {
        id: "link-curator",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Link Curator",
            participant: data.insights.linkCurator.participant,
            fallbackMain: "No links shared yet",
            fallbackExtra: "There are no URLs in this export so far.",
            extraBuilder: (participant) =>
              `${formatInteger(participant.linkCount)} links shared with the group`,
          }),
      },
      {
        id: "emoji-energy",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Emoji Energy",
            participant: data.insights.emojiEnergy.participant,
            fallbackMain: "Emoji-free zone",
            fallbackExtra: "Nobody has leaned on emoji in this export yet.",
            extraBuilder: (participant) =>
              `${formatInteger(participant.emojiCount)} emoji moments across ${formatInteger(participant.messageCount)} messages`,
          }),
      },
    ],
  },
  {
    id: "conversation-pulse",
    title: "Conversation Pulse",
    description: "A few signals that describe how the chat moves when everyone starts talking.",
    stats: [
      {
        id: "conversation-starter",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Conversation Starter",
            participant: data.insights.conversationStarter.participant,
            fallbackMain: "No starter yet",
            fallbackExtra:
              "This needs at least one real message to identify who usually kicks things off.",
            extraBuilder: (participant) =>
              `Opened ${formatInteger(participant.startedSessions)} distinct chat sessions after long pauses`,
          }),
      },
      {
        id: "quick-draw",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) =>
          renderParticipantCard({
            key,
            topic: "Quick Draw",
            participant: data.insights.quickDraw.participant,
            fallbackMain: "Not enough back-and-forth",
            fallbackExtra:
              "This metric needs several reply handoffs between different people.",
            extraBuilder: (participant) =>
              `Median reply time of ${formatDuration(participant.medianResponseMs)} across ${formatInteger(participant.responseCount)} replies`,
          }),
      },
      {
        id: "longest-monologue",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-2",
        render: (data, key) => {
          if (!data.longestMonologue.author || data.longestMonologue.count <= 0) {
            return (
              <InfoCard
                key={key}
                topic="Longest Monologue"
                icon={createStatIcon(<MessageCircleMore className="size-6" />)}
                main="No monologue yet"
                extra="A longer back-and-forth is needed before someone can hold the floor."
              />
            );
          }

          return (
            <InfoCard
              key={key}
              topic="Longest Monologue"
              icon={<ProfileIcon profileName={data.longestMonologue.author} />}
              main={data.longestMonologue.author}
              extra={`Held the floor for ${formatInteger(data.longestMonologue.count)} consecutive messages`}
            />
          );
        },
      },
      {
        id: "peak-day",
        className: "col-span-1 md:col-span-1 lg:col-span-2 xl:col-span-3",
        render: (data, key) => (
          <InfoCard
            key={key}
            topic="Peak Day"
            icon={createStatIcon(<CalendarRange className="size-6" />)}
            main={
              data.busiestDay.dayKey
                ? formatDayLabel(data.busiestDay.dayKey)
                : "No activity yet"
            }
            extra={
              data.busiestDay.dayKey
                ? `${formatInteger(data.busiestDay.count)} messages landed on that day`
                : "Upload a chat export to see the busiest day."
            }
          />
        ),
      },
      {
        id: "dry-spell",
        className: "col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-3",
        render: (data, key) => (
          <InfoCard
            key={key}
            topic="Dry Spell"
            icon={createStatIcon(<TimerReset className="size-6" />)}
            main={
              data.longestSilence.durationMs > 0
                ? formatDuration(data.longestSilence.durationMs)
                : "No gap yet"
            }
            extra={
              data.longestSilence.from && data.longestSilence.to
                ? `Between ${formatDateTime(data.longestSilence.from)} and ${formatDateTime(data.longestSilence.to)}`
                : "This needs at least two real messages to measure the biggest pause."
            }
          />
        ),
      },
    ],
  },
];

function renderParticipantCard({
  key,
  topic,
  participant,
  extraBuilder,
  fallbackMain = "No data yet",
  fallbackExtra = "Upload a chat export to fill in this insight.",
}: {
  key: string;
  topic: string;
  participant: ParticipantStats | null;
  extraBuilder: (participant: ParticipantStats) => string;
  fallbackMain?: string;
  fallbackExtra?: string;
}) {
  if (!participant) {
    return (
      <InfoCard
        key={key}
        topic={topic}
        icon={createStatIcon(getFallbackIcon(topic))}
        main={fallbackMain}
        extra={fallbackExtra}
      />
    );
  }

  return (
    <InfoCard
      key={key}
      topic={topic}
      icon={<ProfileIcon profileName={participant.name} />}
      main={participant.name}
      extra={extraBuilder(participant)}
    />
  );
}

function getFallbackIcon(topic: string) {
  switch (topic) {
    case "Essayist":
      return <Flame className="size-6" />;
    case "Media Machine":
      return <ImageIcon className="size-6" />;
    case "Link Curator":
      return <Link2 className="size-6" />;
    case "Emoji Energy":
      return <MoonStar className="size-6" />;
    case "Conversation Starter":
      return <Rabbit className="size-6" />;
    case "Quick Draw":
      return <Gauge className="size-6" />;
    default:
      return <MessageCircleMore className="size-6" />;
  }
}

function createStatIcon(icon: ReactNode) {
  return (
    <div
      className={cn(
        "bg-primary/10 text-primary border-primary/15 flex size-12 items-center justify-center rounded-full border",
      )}
    >
      {icon}
    </div>
  );
}

function formatInteger(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDecimal(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(value);
}

function formatPercent(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDayLabel(dayKey: string) {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDuration(value: number | null) {
  if (!value || value <= 0) {
    return "0m";
  }

  const totalMinutes = Math.round(value / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}
