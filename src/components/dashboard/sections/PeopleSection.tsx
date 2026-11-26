"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { describePeakHour } from "@/lib/analysis/awards";
import type { PersonStats } from "@/lib/analysis/types";
import {
  formatCompact,
  formatDate,
  formatDecimal,
  formatDuration,
  formatInteger,
  formatPercent,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { HourStrip } from "../../charts/Bars";
import { Card, CardHeader } from "../../ui/card";
import { Avatar, PersonLabel, usePersonColor } from "../../ui/people";
import { useDashboard } from "../Dashboard";

type SortKey =
  | "messages"
  | "avgWords"
  | "media"
  | "emojis"
  | "links"
  | "questions"
  | "medianReplyMs"
  | "nightShare"
  | "activeDays"
  | "sessionsStarted"
  | "laughsCaused";

const COLUMNS: { key: SortKey; label: string; format: (person: PersonStats) => string; ascending?: boolean }[] = [
  { key: "messages", label: "Messages", format: (p) => formatInteger(p.messages) },
  { key: "avgWords", label: "Words/msg", format: (p) => formatDecimal(p.avgWords) },
  { key: "medianReplyMs", label: "Reply time", format: (p) => formatDuration(p.medianReplyMs), ascending: true },
  { key: "media", label: "Media", format: (p) => formatInteger(p.media) },
  { key: "emojis", label: "Emoji", format: (p) => formatInteger(p.emojis) },
  { key: "links", label: "Links", format: (p) => formatInteger(p.links) },
  { key: "questions", label: "Questions", format: (p) => formatInteger(p.questions) },
  { key: "laughsCaused", label: "Laughs caused", format: (p) => formatInteger(p.laughsCaused) },
  { key: "sessionsStarted", label: "Convos started", format: (p) => formatInteger(p.sessionsStarted) },
  { key: "nightShare", label: "After midnight", format: (p) => formatPercent(p.nightShare) },
  { key: "activeDays", label: "Active days", format: (p) => formatInteger(p.activeDays) },
];

export default function PeopleSection() {
  const { stats, selectedPerson, setSelectedPerson } = useDashboard();
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: "messages", descending: true });
  const profileRef = useRef<HTMLDivElement>(null);

  const person = stats.persons.find((entry) => entry.name === selectedPerson) ?? stats.persons[0];
  const index = stats.persons.indexOf(person);

  useEffect(() => {
    if (selectedPerson && profileRef.current && window.scrollY > profileRef.current.offsetTop) {
      profileRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedPerson]);

  const sorted = useMemo(() => {
    const value = (entry: PersonStats) => {
      const raw = entry[sort.key];
      return raw === null ? null : Number(raw);
    };
    return stats.persons.slice().sort((a, b) => {
      const x = value(a);
      const y = value(b);
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return sort.descending ? y - x : x - y;
    });
  }, [stats.persons, sort]);

  if (!person) return null;

  return (
    <div className="space-y-6">
      <div ref={profileRef} className="scroll-mt-32">
        <Profile
          person={person}
          onPrevious={index > 0 ? () => setSelectedPerson(stats.persons[index - 1].name) : undefined}
          onNext={index < stats.persons.length - 1 ? () => setSelectedPerson(stats.persons[index + 1].name) : undefined}
          rank={index + 1}
        />
      </div>

      <Card>
        <CardHeader title="Leaderboard" description="Click a column to sort, or a person to open their profile." />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="text-muted-foreground border-y text-xs">
                <th className="bg-card sticky left-0 z-10 py-2.5 pr-3 pl-5 text-left font-medium sm:pl-6">Person</th>
                {COLUMNS.map((column) => {
                  const active = sort.key === column.key;
                  return (
                    <th
                      key={column.key}
                      className="px-3 py-2.5 text-right font-medium whitespace-nowrap"
                      aria-sort={active ? (sort.descending ? "descending" : "ascending") : undefined}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSort((current) =>
                            current.key === column.key ? { key: column.key, descending: !current.descending } : { key: column.key, descending: !column.ascending },
                          )
                        }
                        className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")}
                      >
                        {column.label}
                        {active ? sort.descending ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" /> : null}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sorted.map((entry) => (
                <tr
                  key={entry.name}
                  onClick={() => setSelectedPerson(entry.name)}
                  className={cn("hover:bg-inset cursor-pointer border-b last:border-b-0", entry.name === person.name && "bg-primary-soft")}
                >
                  <td className={cn("sticky left-0 z-10 max-w-52 py-2.5 pr-3 pl-5 sm:pl-6", entry.name === person.name ? "bg-primary-soft" : "bg-card")}>
                    <button type="button" className="w-full text-left font-medium" onClick={() => setSelectedPerson(entry.name)}>
                      <PersonLabel name={entry.name} />
                    </button>
                  </td>
                  {COLUMNS.map((column) => (
                    <td key={column.key} className={cn("tabular px-3 py-2.5 text-right", sort.key === column.key ? "font-semibold" : "text-muted-foreground")}>
                      {column.format(entry)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Profile({ person, rank, onPrevious, onNext }: { person: PersonStats; rank: number; onPrevious?: () => void; onNext?: () => void }) {
  const { stats, openPerson, searchFor } = useDashboard();
  const colorFor = usePersonColor();
  const awards = stats.awards.filter((award) => award.winner === person.name);
  const questionsRate = person.messages > 0 ? person.questions / person.messages : 0;

  const metrics = [
    { label: "Messages", value: formatCompact(person.messages), sub: `#${rank} · ${formatPercent(person.share)} of chat` },
    { label: "Words per message", value: formatDecimal(person.avgWords), sub: `${formatCompact(person.words)} words total` },
    { label: "Median reply", value: formatDuration(person.medianReplyMs), sub: `${formatCompact(person.replies)} replies` },
    { label: "Active days", value: formatCompact(person.activeDays), sub: `${formatPercent(person.activeDays / Math.max(1, stats.totals.activeDays))} of chat days` },
    { label: "Media shared", value: formatCompact(person.media), sub: `${formatCompact(person.links)} links` },
    { label: "Emoji", value: formatCompact(person.emojis), sub: `${formatDecimal(person.messages ? person.emojis / person.messages : 0)} per message` },
    { label: "Questions", value: formatPercent(questionsRate), sub: `${formatCompact(person.questions)} asked` },
    { label: "Laughs caused", value: formatCompact(person.laughsCaused), sub: `laughed ${formatCompact(person.laughs)} times` },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="relative px-5 pt-6 pb-5 sm:px-8">
        <div className="absolute inset-x-0 top-0 h-24 opacity-20" style={{ background: `linear-gradient(to bottom, ${colorFor(person.name)}, transparent)` }} aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={person.name} size="xl" />
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-semibold tracking-tight">{person.name}</h2>
              <p className="text-muted-foreground text-sm">
                {person.firstTs ? `First message ${formatDate(person.firstTs)}` : ""}
                {person.lastTs ? ` · last ${formatDate(person.lastTs)}` : ""}
              </p>
              {awards.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {awards.map((award) => (
                    <span key={award.id} className="bg-card inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium" title={award.blurb}>
                      {award.emoji} {award.title}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex gap-1">
            <button type="button" disabled={!onPrevious} onClick={onPrevious} aria-label="Previous person" className="hover:bg-secondary rounded-full border p-2 disabled:opacity-30">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" disabled={!onNext} onClick={onNext} aria-label="Next person" className="hover:bg-secondary rounded-full border p-2 disabled:opacity-30">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-y bg-[var(--border)] md:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-card px-5 py-4 sm:px-6">
            <p className="text-muted-foreground text-xs font-medium">{metric.label}</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">{metric.value}</p>
            <p className="text-muted-foreground mt-0.5 truncate text-xs">{metric.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 px-5 py-6 sm:px-8 lg:grid-cols-3">
        <div>
          <p className="text-sm font-semibold">Daily rhythm</p>
          <p className="text-muted-foreground text-xs">Peaks at {describePeakHour(person.peakHour)}</p>
          <HourStrip hourly={person.hourly} color={colorFor(person.name)} className="mt-4" />
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold">Signature words</p>
            <p className="text-muted-foreground text-xs">Used far more by {person.name.split(" ")[0]} than anyone else</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(person.signatureWords.length ? person.signatureWords : person.topWords.slice(0, 8)).map((word) => (
                <button
                  key={word.word}
                  type="button"
                  onClick={() => searchFor(word.word)}
                  className="bg-inset hover:bg-secondary rounded-full border px-2.5 py-1 text-xs"
                  title={`Used ${word.count} times — click to search`}
                >
                  {word.word} <span className="text-muted-foreground tabular">{formatCompact(word.count)}</span>
                </button>
              ))}
              {person.signatureWords.length === 0 && person.topWords.length === 0 ? <span className="text-muted-foreground text-xs">Not enough text yet.</span> : null}
            </div>
          </div>
          {person.topEmojis.length > 0 ? (
            <div>
              <p className="text-sm font-semibold">Go-to emoji</p>
              <div className="mt-2 flex flex-wrap gap-3">
                {person.topEmojis.slice(0, 6).map((emoji) => (
                  <span key={emoji.emoji} className="flex flex-col items-center">
                    <span className="text-2xl">{emoji.emoji}</span>
                    <span className="text-muted-foreground tabular text-[11px]">{formatCompact(emoji.count)}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-5">
          {person.favoritePartner ? (
            <div>
              <p className="text-sm font-semibold">Talks to most</p>
              <button type="button" onClick={() => openPerson(person.favoritePartner!.name)} className="hover:bg-secondary -mx-2 mt-2 flex items-center gap-3 rounded-xl px-2 py-1.5">
                <Avatar name={person.favoritePartner.name} size="sm" />
                <span className="text-left text-sm">
                  <span className="font-medium">{person.favoritePartner.name}</span>
                  <span className="text-muted-foreground block text-xs">{formatInteger(person.favoritePartner.count)} replies</span>
                </span>
              </button>
            </div>
          ) : null}
          {person.longestMessage && person.longestMessage.words > 8 ? (
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Quote className="size-3.5" />
                Longest message · {formatInteger(person.longestMessage.words)} words
              </p>
              <p className="bg-inset text-muted-foreground mt-2 line-clamp-5 rounded-2xl rounded-tl-md p-3 text-sm">{person.longestMessage.preview}</p>
              <p className="text-muted-foreground mt-1 text-[11px]">{formatDate(person.longestMessage.ts)}</p>
            </div>
          ) : null}
          <ul className="text-muted-foreground space-y-1 text-xs">
            <li>Longest solo run: <span className="text-foreground font-medium">{formatInteger(person.longestRun)} messages</span></li>
            <li>Double texts: <span className="text-foreground font-medium">{formatInteger(person.doubleTexts)}</span></li>
            <li>Conversations started / ended: <span className="text-foreground font-medium">{formatInteger(person.sessionsStarted)} / {formatInteger(person.sessionsEnded)}</span></li>
            <li>Vocabulary: <span className="text-foreground font-medium">{formatInteger(person.vocabulary)} unique words</span></li>
            {person.deleted > 0 ? <li>Deleted messages: <span className="text-foreground font-medium">{formatInteger(person.deleted)}</span></li> : null}
          </ul>
        </div>
      </div>
    </Card>
  );
}
