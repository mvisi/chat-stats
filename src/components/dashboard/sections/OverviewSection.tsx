"use client";

import {
  CalendarDays,
  Flame,
  Hourglass,
  MessagesSquare,
  Play,
  Quote,
  TimerReset,
} from "lucide-react";
import { Chorus } from "../../Chorus";
import { useMemo } from "react";
import type { ChatStats } from "@/lib/analysis/types";
import {
  formatCompact,
  formatDate,
  formatDateTime,
  formatDecimal,
  formatDuration,
  formatInteger,
  formatPercent,
  formatTime,
  pluralize,
} from "@/lib/format";
import { CalendarHeatmap } from "../../charts/Heatmaps";
import { ShareBar, Sparkline } from "../../charts/Bars";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Avatar } from "../../ui/people";
import { SectionTitle, useDashboard } from "../Dashboard";

export function monthlyTotals(stats: ChatStats) {
  const months = new Map<string, number>();
  for (const day of stats.daily) {
    const key = day.key.slice(0, 7);
    months.set(key, (months.get(key) ?? 0) + day.total);
  }
  return Array.from(months.values());
}

function headline(stats: ChatStats) {
  const people = stats.persons.length;
  const who =
    people === 1
      ? stats.persons[0].name
      : people === 2
        ? `${stats.persons[0].name.split(" ")[0]} and ${stats.persons[1].name.split(" ")[0]}`
        : `${people} people`;
  const span = stats.totals.spanDays;
  const spanText =
    span >= 730
      ? `${formatDecimal(span / 365)} years`
      : span >= 60
        ? `${Math.round(span / 30.4)} months`
        : pluralize(span, "day");
  return { who, spanText };
}

export default function OverviewSection() {
  const { stats, openPerson, openReplay, openContext, focusDay } =
    useDashboard();
  const { totals } = stats;
  const sparkline = useMemo(() => monthlyTotals(stats), [stats]);
  const { who, spanText } = headline(stats);
  const novels = totals.words / 90_000;

  return (
    <div>
      <Card className="overflow-hidden">
        <div className="headline">
          <div>
            <p>
              {stats.range.first ? formatDate(stats.range.first) : ""} →{" "}
              {stats.range.last ? formatDate(stats.range.last) : ""}
            </p>
            <h2>
              {formatInteger(totals.messages)}{" "}
              <em>{totals.messages === 1 ? "message" : "messages"}</em>
            </h2>
            <div>
              {who} · {spanText} ·{" "}
              {formatInteger(
                Math.round(totals.messages / Math.max(1, totals.spanDays)),
              )}{" "}
              per day
              {novels >= 0.5 && (
                <span className="hidden md:inline">
                  {" "}
                  · {formatDecimal(novels)} novels worth of words
                </span>
              )}
            </div>
          </div>
          <Chorus compact />
        </div>
        <div className="metrics grid grid-cols-2 gap-px border-t bg-[var(--border)] sm:grid-cols-3 xl:grid-cols-6">
          <Tile
            label="Messages"
            value={formatCompact(totals.messages)}
            sub={`${formatDecimal(totals.perActiveDay)} / active day`}
          >
            <Sparkline values={sparkline} className="mt-2" />
          </Tile>
          <Tile
            label="Words"
            value={formatCompact(totals.words)}
            sub={`${formatCompact(totals.uniqueWords)} unique`}
          />
          <Tile
            label="Media"
            value={formatCompact(totals.media)}
            sub={`${pluralize(totals.links, "link")} · ${pluralize(totals.polls, "poll")}`}
          />
          <Tile
            label="Active days"
            value={formatCompact(totals.activeDays)}
            sub={`${formatPercent(totals.activeDays / Math.max(1, totals.spanDays))} of ${formatCompact(totals.spanDays)}d`}
          />
          <Tile
            label="Emoji"
            value={formatCompact(totals.emojis)}
            sub={`${formatInteger(totals.uniqueEmojis)} unique`}
          />
          <Tile
            label="Conversations"
            value={formatCompact(stats.conversations.count)}
            sub={`${formatDecimal(stats.conversations.avgMessages)} msgs avg`}
          />
        </div>
      </Card>

      <div className="mt-5 grid gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader
            title="Share of voice"
            description="Who's doing the talking. Tap a name for their profile."
          />
          <CardBody>
            <ShareBar persons={stats.persons} onSelect={openPerson} />
          </CardBody>
        </Card>

        <div className="highlights grid grid-cols-2 gap-3 sm:gap-4">
          <Highlight
            icon={<CalendarDays />}
            label="Busiest day"
            value={stats.peakDay ? formatDate(stats.peakDay.ts) : "—"}
            sub={
              stats.peakDay
                ? `${formatInteger(stats.peakDay.count)} messages`
                : ""
            }
            action={
              stats.peakDay
                ? {
                    label: "Zoom in",
                    onClick: () => focusDay(stats.peakDay!.key),
                  }
                : undefined
            }
          />
          <Highlight
            icon={<Flame />}
            label="Longest streak"
            value={stats.streak ? pluralize(stats.streak.days, "day") : "—"}
            sub={
              stats.streak
                ? `${formatDate(stats.streak.from)} – ${formatDate(stats.streak.to)}`
                : ""
            }
          />
          <Highlight
            icon={<TimerReset />}
            label="Longest silence"
            value={
              stats.silences[0] ? formatDuration(stats.silences[0].ms) : "—"
            }
            sub={
              stats.silences[0]
                ? `Broken by ${stats.silences[0].brokenBy ?? "someone"} on ${formatDate(stats.silences[0].to)}`
                : ""
            }
          />
          <Highlight
            icon={<Hourglass />}
            label="Busiest 10 mins"
            value={
              stats.burst ? `${formatInteger(stats.burst.count)} msgs` : "—"
            }
            sub={
              stats.burst
                ? `${formatDate(stats.burst.start)}, ${formatTime(stats.burst.start)}`
                : "Not enough activity"
            }
            action={
              stats.burst
                ? {
                    label: "Replay",
                    icon: <Play className="size-3.5" />,
                    onClick: openReplay,
                  }
                : undefined
            }
          />
        </div>
      </div>

      <Card className="mt-5 sm:mt-6">
        <CardHeader
          title="Every day of the chat"
          description={`${formatInteger(totals.activeDays)} active days. Tap a day to zoom into it.`}
        />
        <CardBody>
          <CalendarHeatmap
            daily={stats.daily}
            first={stats.range.first}
            last={stats.range.last}
            onSelectDay={focusDay}
          />
        </CardBody>
      </Card>

      <SectionTitle
        title="Superlatives"
        description="Awarded from real behaviour across the chat."
      />
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {stats.awards.map((award) => (
          <button
            key={award.id}
            type="button"
            onClick={() => openPerson(award.winner)}
            className="bg-card hover:border-border-strong group rounded-xl border p-4 text-left transition-colors sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-medium tracking-[-0.01em]">
                  {award.title}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs leading-snug">
                  {award.blurb}
                </p>
              </div>
              <span className="shrink-0 text-xl" aria-hidden>
                {award.emoji}
              </span>
            </div>
            <div className="mt-3.5 flex items-center gap-2.5 border-t pt-3">
              <Avatar name={award.winner} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{award.winner}</p>
                <p className="text-muted-foreground truncate text-xs">
                  {award.detail}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-2">
        {stats.firstMessage ? (
          <Card>
            <CardHeader
              title="How it started"
              description={formatDateTime(stats.firstMessage.ts)}
              action={<Quote className="text-muted-foreground size-4" />}
            />
            <CardBody>
              <button
                type="button"
                onClick={() => openContext(stats.firstMessage!.index)}
                className="bg-inset hover:bg-secondary w-full rounded-xl rounded-tl-sm p-3.5 text-left transition-colors sm:p-4"
              >
                <p className="text-muted-foreground text-xs font-medium">
                  {stats.firstMessage.author}
                </p>
                <p className="mt-1 line-clamp-4 text-sm leading-relaxed sm:text-[15px]">
                  {stats.firstMessage.text}
                </p>
              </button>
            </CardBody>
          </Card>
        ) : null}
        <Card>
          <CardHeader
            title="The marathon"
            description="Longest conversation without a 2-hour break."
            action={<MessagesSquare className="text-muted-foreground size-4" />}
          />
          <CardBody>
            {stats.conversations.longest ? (
              <div>
                <p className="tabular text-2xl font-medium tracking-tight sm:text-3xl">
                  {formatInteger(stats.conversations.longest.count)} messages
                </p>
                <p className="text-muted-foreground mt-1 text-[13px] sm:text-sm">
                  {formatDateTime(stats.conversations.longest.start)} · lasted{" "}
                  {formatDuration(
                    stats.conversations.longest.end -
                      stats.conversations.longest.start,
                  )}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">—</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Tile({
  label,
  value,
  sub,
  children,
}: {
  label: string;
  value: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-card px-4 py-3.5 sm:px-5 sm:py-4">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="tabular mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        {value}
      </p>
      {sub ? (
        <p className="text-muted-foreground mt-0.5 truncate text-[11px] sm:text-xs">
          {sub}
        </p>
      ) : null}
      {children}
    </div>
  );
}

function Highlight({
  icon,
  label,
  value,
  sub,
  action,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  action?: { label: string; onClick: () => void; icon?: React.ReactNode };
}) {
  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <div className="text-muted-foreground flex items-center gap-1.5 text-xs [&>svg]:size-3.5 [&>svg]:shrink-0">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="tabular mt-2.5 text-lg font-medium tracking-tight sm:text-xl">
        {value}
      </p>
      <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs leading-snug">
        {sub}
      </p>
      {action ? (
        <div className="mt-auto pt-3.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={action.onClick}
            className="h-8 px-2.5 text-xs"
          >
            {action.icon}
            {action.label}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
