"use client";

import { REPLY_BUCKETS } from "@/lib/analysis/constants";
import type { PersonStats } from "@/lib/analysis/types";
import { formatCompact, formatDuration, formatHour, formatInteger, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PersonLabel, usePersonColor } from "../ui/people";
import { EmptyState, Legend, useHoverTip } from "./primitives";

export interface BarItem {
  key: string;
  label: React.ReactNode;
  value: number;
  color?: string;
  hint?: React.ReactNode;
  display?: React.ReactNode;
}

/** Horizontal bars: label on the left, value on the right. */
export function BarList({
  items,
  className,
  empty = "Nothing to show yet.",
  onSelect,
}: {
  items: BarItem[];
  className?: string;
  empty?: React.ReactNode;
  onSelect?: (key: string) => void;
}) {
  const max = Math.max(...items.map((item) => item.value), 0);
  if (items.length === 0 || max === 0) return <EmptyState>{empty}</EmptyState>;

  return (
    <ul className={cn("space-y-2", className)}>
      {items.map((item) => {
        const content = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{item.label}</span>
              <span className="tabular text-muted-foreground shrink-0 text-xs">{item.display ?? formatInteger(item.value)}</span>
            </div>
            <div className="bg-inset mt-1.5 h-1.5 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full transition-[width] duration-400"
                style={{ width: `${Math.max(1.5, (item.value / max) * 100)}%`, background: item.color ?? "var(--primary)" }}
              />
            </div>
            {item.hint ? <p className="text-muted-foreground mt-1 text-xs">{item.hint}</p> : null}
          </>
        );
        return (
          <li key={item.key}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(item.key)}
                className="hover:bg-secondary -mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left transition-colors"
              >
                {content}
              </button>
            ) : (
              <div className="py-0.5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** One whole split into people — top 8 by color, the rest folded into "Others". */
export function ShareBar({ persons, onSelect }: { persons: PersonStats[]; onSelect?: (name: string) => void }) {
  const colorFor = usePersonColor();
  const { attach: tipAttach, bind: tipBind, hide: tipHide, node: tipNode } = useHoverTip();
  const total = persons.reduce((sum, person) => sum + person.messages, 0);
  if (total === 0) return <EmptyState>No messages in this range.</EmptyState>;

  const top = persons.slice(0, 8);
  const rest = persons.slice(8);
  const restCount = rest.reduce((sum, person) => sum + person.messages, 0);
  const segments = [
    ...top.map((person) => ({ key: person.name, label: person.name, value: person.messages, color: colorFor(person.name) })),
    ...(restCount > 0 ? [{ key: "__others", label: `${rest.length} others`, value: restCount, color: "var(--series-other)" }] : []),
  ];

  return (
    <div className="space-y-4">
      <div ref={tipAttach} className="relative" onMouseLeave={tipHide}>
        <div className="flex h-8 gap-[2px] overflow-hidden rounded-lg sm:h-9">
          {segments.map((segment) => (
            <button
              key={segment.key}
              type="button"
              aria-label={`${segment.label}: ${formatPercent(segment.value / total)}`}
              onClick={() => segment.key !== "__others" && onSelect?.(segment.key)}
              className="h-full min-w-[3px] transition-opacity hover:opacity-85"
              style={{ width: `${(segment.value / total) * 100}%`, background: segment.color }}
              {...tipBind(
                <>
                  <span className="font-medium">{segment.label}</span>
                  <br />
                  {formatInteger(segment.value)} messages · {formatPercent(segment.value / total)}
                </>,
              )}
            />
          ))}
        </div>
        {tipNode}
      </div>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-3 py-1 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: segment.color }} />
              {segment.key !== "__others" && onSelect ? (
                <button type="button" onClick={() => onSelect(segment.key)} className="truncate text-left hover:underline">
                  {segment.label}
                </button>
              ) : (
                <span className="truncate">{segment.label}</span>
              )}
            </span>
            <span className="tabular text-muted-foreground shrink-0 text-[13px]">
              <span className="text-foreground font-medium">{formatPercent(segment.value / total)}</span> · {formatCompact(segment.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ values, className, color = "var(--primary)" }: { values: number[]; className?: string; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const width = 100;
  const height = 24;
  const points = values.map((value, index) => [(index / (values.length - 1)) * width, height - 2 - (value / max) * (height - 4)]);
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={cn("h-6 w-full overflow-visible", className)} aria-hidden>
      <path d={line} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Tiny 24-column hour profile used in person cards and small multiples. */
export function HourStrip({ hourly, color, className }: { hourly: number[]; color: string; className?: string }) {
  const max = Math.max(...hourly, 1);
  const peak = hourly.indexOf(max);
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex h-11 items-end gap-[2px]" aria-hidden>
        {hourly.map((value, hour) => (
          <span
            key={hour}
            title={`${formatHour(hour)}: ${formatInteger(value)}`}
            className="flex-1 rounded-t-[2px]"
            style={{ height: `${Math.max(4, (value / max) * 100)}%`, background: color, opacity: hour === peak ? 1 : 0.4 }}
          />
        ))}
      </div>
      <div className="text-muted-foreground flex justify-between font-mono text-[10px]">
        <span>12a</span>
        <span>6a</span>
        <span>12p</span>
        <span>6p</span>
        <span>11p</span>
      </div>
    </div>
  );
}

// Ordinal ramp: fastest replies are the darkest step of the single terracotta hue.
const BUCKET_COLORS = ["var(--heat-4)", "var(--heat-3)", "var(--heat-2)", "var(--heat-1)", "var(--heat-0)"];

export function ReplySpeedBars({ persons, onSelect }: { persons: PersonStats[]; onSelect?: (name: string) => void }) {
  const { attach: tipAttach, bind: tipBind, hide: tipHide, node: tipNode } = useHoverTip();
  const rows = persons
    .map((person) => ({ person, total: person.replyBuckets.reduce((sum, value) => sum + value, 0) }))
    .filter((row) => row.total >= 5 && row.person.medianReplyMs !== null)
    .sort((a, b) => a.person.medianReplyMs! - b.person.medianReplyMs!)
    .slice(0, 12);

  if (rows.length === 0) return <EmptyState>Not enough back-and-forth to measure reply speed.</EmptyState>;

  return (
    <div className="space-y-4">
      <div ref={tipAttach} className="relative space-y-3.5 sm:space-y-3" onMouseLeave={tipHide}>
        {rows.map(({ person, total }) => (
          <div
            key={person.name}
            className="flex flex-col gap-1.5 text-sm sm:grid sm:grid-cols-[minmax(0,9.5rem)_1fr_4.75rem] sm:items-center sm:gap-3"
          >
            <div className="flex items-center justify-between gap-2 sm:contents">
              <button type="button" onClick={() => onSelect?.(person.name)} className="min-w-0 text-left hover:underline">
                <PersonLabel name={person.name} />
              </button>
              <span className="tabular shrink-0 text-right text-xs sm:order-3">
                <span className="font-medium">{formatDuration(person.medianReplyMs)}</span>
                <span className="text-muted-foreground ml-1 text-[11px] sm:ml-0 sm:block sm:text-[10px]">median</span>
              </span>
            </div>
            <div className="flex h-4 gap-[2px] overflow-hidden rounded-sm sm:order-2 sm:h-5">
              {person.replyBuckets.map((value, index) =>
                value > 0 ? (
                  <span
                    key={index}
                    tabIndex={0}
                    className="h-full"
                    style={{
                      width: `${(value / total) * 100}%`,
                      background: BUCKET_COLORS[index],
                      outline: index === 4 ? "1px solid var(--border-strong)" : undefined,
                      outlineOffset: -1,
                    }}
                    {...tipBind(
                      <>
                        <span className="font-medium">{person.name}</span> · {REPLY_BUCKETS[index].label}
                        <br />
                        {formatInteger(value)} replies · {formatPercent(value / total)}
                      </>,
                    )}
                  />
                ) : null,
              )}
            </div>
          </div>
        ))}
        {tipNode}
      </div>
      <Legend items={REPLY_BUCKETS.map((bucket, index) => ({ key: bucket.label, label: bucket.label, color: BUCKET_COLORS[index] }))} />
    </div>
  );
}
