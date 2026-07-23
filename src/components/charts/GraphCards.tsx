"use client";

import type { ChatStats, EmojiUsageStat } from "@/lib/parseStats";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--primary)",
  "var(--accent-foreground)",
  "var(--muted-foreground)",
  "var(--secondary-foreground)",
];

const HEATMAP_LEVEL_CLASSES = [
  "bg-muted/35",
  "bg-primary/15",
  "bg-primary/30",
  "bg-primary/55",
  "bg-primary",
];

interface ChartTooltipItem {
  color?: string;
  name?: string;
  value?: number | string;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: ChartTooltipItem[];
}

export function ActivityHeatmapCard({ data }: { data: ChatStats }) {
  const weeks = chunk(data.activityHeatmap, 7);

  return (
    <ChartCard
      title="Active Days Heatmap"
      description="A GitHub-style read of the conversation. Darker squares mark days where the chat was especially busy."
    >
      {data.activityHeatmap.length === 0 ? (
        <EmptyChartState message="Upload a chat export to map daily activity." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto pb-1">
            <div className="border-border/70 bg-muted/15 inline-flex gap-1 rounded-[1.75rem] border p-4 shadow-inner">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-1">
                  {week.map((cell) => (
                    <div
                      key={cell.dayKey}
                      title={`${cell.label}: ${formatInteger(cell.count)} messages`}
                      className={cn(
                        "size-3.5 rounded-[0.35rem] border border-white/30 transition-transform duration-150 hover:scale-125",
                        HEATMAP_LEVEL_CLASSES[cell.level],
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm">
              {formatInteger(data.activeDayCount)} active days across{" "}
              {formatDateRange(data.firstMessageAt, data.lastMessageAt)}.
            </p>
            <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase">
              <span>Low</span>
              {HEATMAP_LEVEL_CLASSES.map((className, index) => (
                <span
                  key={index}
                  className={cn(
                    "border-border/60 size-3 rounded-[0.3rem] border",
                    className,
                  )}
                />
              ))}
              <span>High</span>
            </div>
          </div>
        </div>
      )}
    </ChartCard>
  );
}

export function DailyMessagesCard({ data }: { data: ChatStats }) {
  const chartData = data.dailyTimeline.map((bucket) => ({
    label: bucket.label,
    total: bucket.total,
  }));

  return (
    <ChartCard
      title="Daily Message Tempo"
      description="A rolling timeline of how message volume rises and falls across the life of the chat."
    >
      {chartData.length === 0 ? (
        <EmptyChartState message="There is no daily activity to chart yet." />
      ) : (
        <div className="space-y-4">
          <ChartFrame className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="daily-messages-fill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.04}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Messages"
                  stroke="var(--chart-1)"
                  strokeWidth={2.5}
                  fill="url(#daily-messages-fill)"
                  isAnimationActive
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartFrame>
          <p className="text-muted-foreground text-sm">
            Peak activity landed on {data.busiestDay.dayKey ?? "N/A"} with{" "}
            {formatInteger(data.busiestDay.count)} messages.
          </p>
        </div>
      )}
    </ChartCard>
  );
}

export function MonthlyMessagesCard({ data }: { data: ChatStats }) {
  const featuredParticipants = data.participantStats.slice(0, 4);
  const chartData = data.monthlyTimeline.map((bucket) => {
    const chartPoint: Record<string, number | string> = {
      label: bucket.label,
      total: bucket.total,
    };

    let featuredCount = 0;

    for (const participant of featuredParticipants) {
      const count = bucket.participants[participant.name] ?? 0;
      chartPoint[participant.name] = count;
      featuredCount += count;
    }

    chartPoint.Others = Math.max(bucket.total - featuredCount, 0);
    return chartPoint;
  });

  return (
    <ChartCard
      title="Messages By Month"
      description="Monthly volume split by the loudest voices in the chat, with everyone else stacked into a quieter background band."
    >
      {chartData.length === 0 ? (
        <EmptyChartState message="There is no monthly history to chart yet." />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            {featuredParticipants.map((participant, index) => (
              <LegendPill
                key={participant.name}
                color={SERIES_COLORS[index % SERIES_COLORS.length]}
                label={participant.name}
              />
            ))}
            <LegendPill color="var(--muted-foreground)" label="Others" muted />
          </div>
          <ChartFrame className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip content={<ChartTooltip />} />
                {featuredParticipants.map((participant, index) => (
                  <Bar
                    key={participant.name}
                    dataKey={participant.name}
                    stackId="messages"
                    fill={SERIES_COLORS[index % SERIES_COLORS.length]}
                    radius={
                      index === featuredParticipants.length - 1
                        ? [8, 8, 0, 0]
                        : undefined
                    }
                    isAnimationActive
                  />
                ))}
                <Bar
                  dataKey="Others"
                  stackId="messages"
                  fill="var(--muted-foreground)"
                  fillOpacity={0.25}
                  radius={[8, 8, 0, 0]}
                  isAnimationActive
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        </div>
      )}
    </ChartCard>
  );
}

export function MessageLengthCard({ data }: { data: ChatStats }) {
  const chartData = data.participantStats
    .filter((participant) => participant.textMessageCount > 0)
    .sort((a, b) => b.averageCharacters - a.averageCharacters)
    .slice(0, 8)
    .map((participant) => ({
      name: participant.name,
      averageCharacters: Number(participant.averageCharacters.toFixed(1)),
      textMessages: participant.textMessageCount,
    }));

  return (
    <ChartCard
      title="Message Length By Person"
      description="Average characters per text message. This surfaces who tends to send quick taps versus proper paragraphs."
    >
      {chartData.length === 0 ? (
        <EmptyChartState message="This chat does not include text messages yet." />
      ) : (
        <ChartFrame className="h-[22rem]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 8, right: 18, left: 18, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--border)"
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatCompact}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: "var(--foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={110}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="averageCharacters"
                name="Avg. characters"
                fill="var(--chart-2)"
                radius={[0, 10, 10, 0]}
                isAnimationActive
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}
    </ChartCard>
  );
}

export function EmojiUsageByPersonCard({ data }: { data: ChatStats }) {
  const chartData = data.participantStats
    .filter((participant) => participant.emojiCount > 0)
    .sort(
      (a, b) =>
        b.emojiCount / Math.max(b.messageCount, 1) -
        a.emojiCount / Math.max(a.messageCount, 1),
    )
    .slice(0, 8)
    .map((participant) => ({
      name: participant.name,
      emojiDensity: Number(
        (
          (participant.emojiCount / Math.max(participant.messageCount, 1)) *
          100
        ).toFixed(1),
      ),
      emojiCount: participant.emojiCount,
    }));

  return (
    <ChartCard
      title="Emoji Density By Person"
      description="Emoji count normalized per 100 messages, so heavy senders do not drown out everyone else."
    >
      {chartData.length === 0 ? (
        <EmptyChartState message="Nobody used emoji in this export." />
      ) : (
        <ChartFrame className="h-[22rem]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 8, right: 18, left: 18, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--border)"
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: "var(--foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={110}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="emojiDensity"
                name="Emoji per 100 messages"
                fill="var(--chart-3)"
                radius={[0, 10, 10, 0]}
                isAnimationActive
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}
    </ChartCard>
  );
}

export function TopEmojiCard({ data }: { data: ChatStats }) {
  const chartData = data.emojiStats.topEmojis.slice(0, 8).map((emoji) => ({
    emoji: emoji.emoji,
    count: emoji.count,
    leader: buildEmojiLeaderLabel(emoji),
  }));

  return (
    <ChartCard
      title="Top Emojis"
      description={`The ${formatInteger(data.emojiStats.totalUnique)} unique emojis in the chat condensed into the symbols that show up the most.`}
    >
      {chartData.length === 0 ? (
        <EmptyChartState message="No emoji were found in this export." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <ChartFrame className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="count"
                  nameKey="emoji"
                  innerRadius={72}
                  outerRadius={104}
                  paddingAngle={2}
                  stroke="transparent"
                  isAnimationActive
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.emoji}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartFrame>
          <div className="space-y-3">
            {chartData.map((emoji, index) => (
              <div
                key={emoji.emoji}
                className="border-border/70 bg-muted/10 flex items-center justify-between rounded-2xl border px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[index % PIE_COLORS.length],
                      }}
                    />
                    <span className="text-2xl leading-none">{emoji.emoji}</span>
                  </div>
                  <div className="text-muted-foreground mt-2 text-xs leading-5">
                    {emoji.leader}
                  </div>
                </div>
                <div className="text-muted-foreground font-mono text-sm">
                  {formatInteger(emoji.count)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
}

function ChartCard({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card
      className={cn(
        "border-border/70 bg-card/95 overflow-hidden shadow-sm flex flex-col h-full",
        className,
      )}
    >
      <CardHeader className="border-border/60 from-primary/10 to-accent/40 gap-1 border-b bg-linear-to-r via-transparent">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription className="max-w-3xl text-sm leading-6">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-5 pt-5 pb-5 grow">{children}</CardContent>
    </Card>
  );
}

function ChartFrame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "border-border/70 bg-muted/10 rounded-[1.75rem] border p-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

function ChartTooltip({ active, label, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="border-border/70 bg-card/95 min-w-36 rounded-2xl border px-3 py-2 shadow-lg backdrop-blur">
      {label ? (
        <div className="text-muted-foreground mb-2 text-xs font-semibold tracking-[0.18em] uppercase">
          {label}
        </div>
      ) : null}
      <div className="space-y-1.5">
        {payload.map((item, index) => (
          <div
            key={`${item.name}-${index}`}
            className="flex items-center gap-2 text-sm"
          >
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: item.color ?? "var(--primary)" }}
            />
            <span className="text-muted-foreground">{item.name}</span>
            <span className="text-foreground ml-auto font-mono">
              {formatTooltipValue(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="border-border/70 bg-muted/15 text-muted-foreground rounded-3xl border border-dashed px-5 py-8 text-sm">
      {message}
    </div>
  );
}

function LegendPill({
  color,
  label,
  muted = false,
}: {
  color: string;
  label: string;
  muted?: boolean;
}) {
  return (
    <div className="border-border/70 bg-muted/15 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm">
      <span
        className={cn("size-2.5 rounded-full", muted && "opacity-50")}
        style={{ backgroundColor: color }}
      />
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}

function buildEmojiLeaderLabel(emoji: EmojiUsageStat) {
  const leader = Object.entries(emoji.participants).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0];

  if (!leader) {
    return "No standout sender";
  }

  return `Mostly ${leader[0]} (${formatInteger(leader[1])})`;
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

function formatInteger(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatTooltipValue(value: number | string | undefined) {
  if (typeof value === "number") {
    return value >= 100
      ? formatInteger(value)
      : value.toFixed(1).replace(/\.0$/, "");
  }

  return value ?? "0";
}

function formatDateRange(start: Date | null, end: Date | null) {
  if (!start || !end) {
    return "the available date range";
  }

  return `${formatDate(start)} to ${formatDate(end)}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
}
