"use client";

import { CalendarDays, Flame, Hourglass, MessagesSquare, Play, Quote, TimerReset } from "lucide-react";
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
  const who = people === 1 ? stats.persons[0].name : people === 2 ? `${stats.persons[0].name.split(" ")[0]} and ${stats.persons[1].name.split(" ")[0]}` : `${people} people`;
  const span = stats.totals.spanDays;
  const spanText = span >= 730 ? `${formatDecimal(span / 365)} years` : span >= 60 ? `${Math.round(span / 30.4)} months` : pluralize(span, "day");
  return { who, spanText };
}

export default function OverviewSection() {
  const { stats, openPerson, openReplay, openContext, focusDay } = useDashboard();
  const { totals } = stats;
  const sparkline = useMemo(() => monthlyTotals(stats), [stats]);
  const { who, spanText } = headline(stats);
  const novels = totals.words / 90_000;

  return (
    <div>
      <Card className="overflow-hidden">
        <div className="from-primary-soft/80 bg-gradient-to-br to-transparent px-5 pt-6 pb-2 sm:px-8 sm:pt-8">
          <p className="text-muted-foreground text-sm font-medium">{stats.range.first ? formatDate(stats.range.first) : ""} → {stats.range.last ? formatDate(stats.range.last) : ""}</p>
          <p className="mt-2 max-w-4xl text-2xl leading-snug font-semibold tracking-tight text-balance sm:text-[2rem]">
            {who} sent <span className="text-primary">{formatInteger(totals.messages)}</span> messages over {spanText} — about{" "}
            {formatInteger(Math.round(totals.messages / Math.max(1, totals.spanDays)))} a day
            {novels >= 0.5 ? <>, or {novels >= 1.5 ? `${formatDecimal(novels)} novels` : "half a novel"} worth of words</> : null}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-px border-t bg-[var(--border)] sm:grid-cols-3 xl:grid-cols-6">
          <Tile label="Messages" value={formatCompact(totals.messages)} sub={`${formatDecimal(totals.perActiveDay)} per active day`}>
            <Sparkline values={sparkline} className="mt-2" />
          </Tile>
          <Tile label="Words" value={formatCompact(totals.words)} sub={`${formatCompact(totals.uniqueWords)} unique`} />
          <Tile label="Media" value={formatCompact(totals.media)} sub={`${pluralize(totals.links, "link")} · ${pluralize(totals.polls, "poll")}`} />
          <Tile label="Active days" value={formatCompact(totals.activeDays)} sub={`${formatPercent(totals.activeDays / Math.max(1, totals.spanDays))} of ${formatCompact(totals.spanDays)} days`} />
          <Tile label="Emoji" value={formatCompact(totals.emojis)} sub={`${formatInteger(totals.uniqueEmojis)} different`} />
          <Tile label="Conversations" value={formatCompact(stats.conversations.count)} sub={`${formatDecimal(stats.conversations.avgMessages)} messages each`} />
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader title="Share of voice" description="Who's doing the talking. Click a name for their profile." />
          <CardBody>
            <ShareBar persons={stats.persons} onSelect={openPerson} />
          </CardBody>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Highlight
            icon={<CalendarDays />}
            label="Busiest day"
            value={stats.peakDay ? formatDate(stats.peakDay.ts) : "—"}
            sub={stats.peakDay ? `${formatInteger(stats.peakDay.count)} messages` : ""}
            action={stats.peakDay ? { label: "Zoom in", onClick: () => focusDay(stats.peakDay!.key) } : undefined}
          />
          <Highlight
            icon={<Flame />}
            label="Longest streak"
            value={stats.streak ? pluralize(stats.streak.days, "day") : "—"}
            sub={stats.streak ? `${formatDate(stats.streak.from)} – ${formatDate(stats.streak.to)}` : ""}
          />
          <Highlight
            icon={<TimerReset />}
            label="Longest silence"
            value={stats.silences[0] ? formatDuration(stats.silences[0].ms) : "—"}
            sub={stats.silences[0] ? `Broken by ${stats.silences[0].brokenBy ?? "someone"} on ${formatDate(stats.silences[0].to)}` : ""}
          />
          <Highlight
            icon={<Hourglass />}
            label="Most chaotic 10 minutes"
            value={stats.burst ? `${formatInteger(stats.burst.count)} messages` : "—"}
            sub={stats.burst ? `${formatDate(stats.burst.start)}, ${formatTime(stats.burst.start)}` : "Not enough activity"}
            action={stats.burst ? { label: "Replay", icon: <Play />, onClick: openReplay } : undefined}
          />
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Every day of the chat"
          description={`${formatInteger(totals.activeDays)} active days. Click a day to zoom into it.`}
        />
        <CardBody>
          <CalendarHeatmap daily={stats.daily} first={stats.range.first} last={stats.range.last} onSelectDay={focusDay} />
        </CardBody>
      </Card>

      <SectionTitle title="Superlatives" description="Awarded from what people actually did — not who you'd expect." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {stats.awards.map((award) => (
          <button
            key={award.id}
            type="button"
            onClick={() => openPerson(award.winner)}
            className="bg-card group hover:border-border-strong rounded-2xl border p-5 text-left transition-[transform,border-color] hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[15px] font-semibold tracking-tight">{award.title}</p>
                <p className="text-muted-foreground mt-0.5 text-xs">{award.blurb}</p>
              </div>
              <span className="text-2xl transition-transform group-hover:scale-125" aria-hidden>
                {award.emoji}
              </span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={award.winner} />
              <div className="min-w-0">
                <p className="truncate font-medium">{award.winner}</p>
                <p className="text-muted-foreground truncate text-xs">{award.detail}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {stats.firstMessage ? (
          <Card>
            <CardHeader title="How it started" description={formatDateTime(stats.firstMessage.ts)} action={<Quote className="text-muted-foreground size-5" />} />
            <CardBody>
              <button type="button" onClick={() => openContext(stats.firstMessage!.index)} className="bg-inset hover:bg-secondary w-full rounded-2xl rounded-tl-md p-4 text-left">
                <p className="text-muted-foreground text-xs font-medium">{stats.firstMessage.author}</p>
                <p className="mt-1 line-clamp-4 text-[15px]">{stats.firstMessage.text}</p>
              </button>
            </CardBody>
          </Card>
        ) : null}
        <Card>
          <CardHeader title="The marathon" description="The longest conversation without a 2-hour break." action={<MessagesSquare className="text-muted-foreground size-5" />} />
          <CardBody>
            {stats.conversations.longest ? (
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-3xl font-semibold tracking-tight">{formatInteger(stats.conversations.longest.count)} messages</p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {formatDateTime(stats.conversations.longest.start)} · lasted {formatDuration(stats.conversations.longest.end - stats.conversations.longest.start)}
                  </p>
                </div>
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

function Tile({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="bg-card px-5 py-4 sm:px-6">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {sub ? <p className="text-muted-foreground mt-0.5 truncate text-xs">{sub}</p> : null}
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
    <Card className="flex flex-col p-5">
      <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium [&>svg]:size-4">
        {icon}
        {label}
      </div>
      <p className="mt-3 text-xl font-semibold tracking-tight">{value}</p>
      <p className="text-muted-foreground mt-0.5 text-xs">{sub}</p>
      {action ? (
        <div className="mt-auto pt-4">
          <Button variant="secondary" size="sm" onClick={action.onClick}>
            {action.icon}
            {action.label}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
