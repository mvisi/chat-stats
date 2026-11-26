"use client";

import { useMemo, useState } from "react";
import type { DailyBucket } from "@/lib/analysis/types";
import { dayKey, formatDate, formatHour, formatInteger, formatPercent, WEEKDAYS_SHORT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, PersonLabel } from "../ui/people";
import { Segmented } from "../ui/segmented";
import { EmptyState, HeatLegend, heatColor, quantileLevels, useHoverTip } from "./primitives";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function CalendarHeatmap({
  daily,
  first,
  last,
  onSelectDay,
}: {
  daily: DailyBucket[];
  first: number | null;
  last: number | null;
  onSelectDay?: (key: string) => void;
}) {
  const counts = useMemo(() => new Map(daily.map((bucket) => [bucket.key, bucket.total])), [daily]);
  const level = useMemo(() => quantileLevels(daily.map((bucket) => bucket.total)), [daily]);
  const years = useMemo(() => {
    if (first === null || last === null) return [];
    const list: number[] = [];
    for (let year = new Date(last).getFullYear(); year >= new Date(first).getFullYear(); year -= 1) list.push(year);
    return list;
  }, [first, last]);
  const [pickedYear, setPickedYear] = useState<number | null>(null);
  const { attach: tipAttach, show: tipShow, hide: tipHide, node: tipNode } = useHoverTip();

  if (years.length === 0 || first === null || last === null) {
    return <EmptyState>No activity in this range.</EmptyState>;
  }

  const collapse = years.length > 3;
  const activeYear = pickedYear !== null && years.includes(pickedYear) ? pickedYear : years[0];
  const shown = collapse ? [activeYear] : years;
  const firstKey = dayKey(first);
  const lastKey = dayKey(last);

  return (
    <div className="space-y-4">
      {collapse ? (
        <div className="scrollbar-none -mx-1 overflow-x-auto px-1">
          <Segmented
            label="Year"
            value={String(activeYear)}
            onChange={(value) => setPickedYear(Number(value))}
            options={years.map((year) => ({ value: String(year), label: String(year) }))}
          />
        </div>
      ) : null}
      <div
        ref={tipAttach}
        className="relative -mx-1 overflow-x-auto px-1 pb-2"
        onMouseOver={(event) => {
          const target = (event.target as HTMLElement).closest<HTMLElement>("[data-day]");
          if (!target) return tipHide();
          const key = target.dataset.day!;
          const count = counts.get(key) ?? 0;
          const [y, m, d] = key.split("-").map(Number);
          tipShow(
            target,
            <>
              <span className="font-semibold">{formatInteger(count)} messages</span>
              <br />
              {formatDate(new Date(y, m - 1, d))}
            </>,
          );
        }}
        onMouseLeave={tipHide}
      >
        <div className="flex w-max flex-col gap-6">
          {shown.map((year) => (
            <YearGrid
              key={year}
              year={year}
              counts={counts}
              level={level}
              firstKey={firstKey}
              lastKey={lastKey}
              showYear={!collapse && years.length > 1}
              onSelectDay={onSelectDay}
            />
          ))}
        </div>
        {tipNode}
      </div>
      <HeatLegend />
    </div>
  );
}

function YearGrid({
  year,
  counts,
  level,
  firstKey,
  lastKey,
  showYear,
  onSelectDay,
}: {
  year: number;
  counts: Map<string, number>;
  level: (value: number) => number;
  firstKey: string;
  lastKey: string;
  showYear: boolean;
  onSelectDay?: (key: string) => void;
}) {
  const jan1 = new Date(year, 0, 1);
  const offset = jan1.getDay();
  const daysInYear = Math.round((new Date(year + 1, 0, 1).getTime() - jan1.getTime()) / 86_400_000);
  const weeks = Math.ceil((offset + daysInYear) / 7);
  const cells: React.ReactNode[] = [];
  const monthLabels: { week: number; label: string }[] = [];

  for (let index = 0; index < weeks * 7; index += 1) {
    const dayOfYear = index - offset;
    const date = new Date(year, 0, 1 + dayOfYear);
    const week = Math.floor(index / 7);

    if (date.getFullYear() !== year) {
      cells.push(<span key={index} />);
      continue;
    }

    if (date.getDate() === 1) monthLabels.push({ week, label: MONTHS[date.getMonth()] });
    const key = dayKey(date);
    const count = counts.get(key) ?? 0;
    const outside = key < firstKey || key > lastKey;
    cells.push(
      <button
        key={index}
        type="button"
        data-day={key}
        aria-label={`${formatDate(date)}: ${count} messages`}
        tabIndex={count > 0 ? 0 : -1}
        disabled={!onSelectDay || count === 0}
        onClick={() => onSelectDay?.(key)}
        className={cn("size-[11px] rounded-[3px] transition-transform hover:scale-125 disabled:cursor-default", outside && "opacity-40")}
        style={{ background: heatColor(level(count)) }}
      />,
    );
  }

  return (
    <div className="flex gap-2">
      <div className="text-muted-foreground grid shrink-0 grid-rows-[14px_repeat(7,11px)] gap-[3px] pr-1 text-[10px] leading-[11px]">
        <span className="text-foreground text-[11px] font-semibold">{showYear ? year : ""}</span>
        {WEEKDAYS_SHORT.map((day, index) => (
          <span key={day}>{index % 2 === 1 ? day : ""}</span>
        ))}
      </div>
      <div>
        <div className="text-muted-foreground relative h-[17px] text-[10px]">
          {monthLabels.map(({ week, label }) => (
            <span key={label} className="absolute top-0" style={{ left: week * 14 }}>
              {label}
            </span>
          ))}
        </div>
        <div className="grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, 11px)", gridTemplateColumns: `repeat(${weeks}, 11px)` }}>
          {cells}
        </div>
      </div>
    </div>
  );
}

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Punchcard({ punchcard }: { punchcard: number[] }) {
  const level = useMemo(() => quantileLevels(punchcard), [punchcard]);
  const total = punchcard.reduce((sum, value) => sum + value, 0);
  const { attach: tipAttach, bind: tipBind, hide: tipHide, node: tipNode } = useHoverTip();

  if (total === 0) return <EmptyState>No activity in this range.</EmptyState>;

  return (
    <div className="space-y-3">
      <div ref={tipAttach} className="relative overflow-x-auto pb-1" onMouseLeave={tipHide}>
        <div className="grid min-w-[560px] grid-cols-[2.25rem_repeat(24,minmax(0,1fr))] gap-[3px]">
          <span />
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour} className="text-muted-foreground text-center text-[10px]">
              {hour % 3 === 0 ? formatHour(hour) : ""}
            </span>
          ))}
          {WEEK_ORDER.map((day) => (
            <Row key={day}>
              <span className="text-muted-foreground self-center text-[11px]">{WEEKDAYS_SHORT[day]}</span>
              {Array.from({ length: 24 }, (_, hour) => {
                const value = punchcard[day * 24 + hour];
                return (
                  <span
                    key={hour}
                    tabIndex={0}
                    aria-label={`${WEEKDAYS_SHORT[day]} ${formatHour(hour)}: ${value} messages`}
                    className="aspect-square rounded-[4px] transition-transform hover:scale-110"
                    style={{ background: heatColor(level(value)) }}
                    {...tipBind(
                      <>
                        <span className="font-semibold">{formatInteger(value)} messages</span>
                        <br />
                        {WEEKDAYS_SHORT[day]} {formatHour(hour)}–{formatHour((hour + 1) % 24)} · {formatPercent(value / total)}
                      </>,
                    )}
                  />
                );
              })}
            </Row>
          ))}
        </div>
        {tipNode}
      </div>
      <HeatLegend />
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function ReplyMatrix({ people, counts }: { people: string[]; counts: number[][] }) {
  const [mode, setMode] = useState<"count" | "share">("share");
  const rowTotals = counts.map((row) => row.reduce((sum, value) => sum + value, 0));
  const values = counts.map((row, rowIndex) =>
    row.map((value) => (mode === "share" ? (rowTotals[rowIndex] > 0 ? value / rowTotals[rowIndex] : 0) : value)),
  );
  const level = quantileLevels(values.flat());
  const { attach: tipAttach, bind: tipBind, hide: tipHide, node: tipNode } = useHoverTip();

  if (people.length < 2 || rowTotals.every((total) => total === 0)) {
    return <EmptyState>Needs at least two people replying to each other.</EmptyState>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-xs">Rows reply to columns.</p>
        <Segmented
          label="Matrix values"
          value={mode}
          onChange={setMode}
          options={[
            { value: "share", label: "% of their replies" },
            { value: "count", label: "Count" },
          ]}
        />
      </div>
      <div ref={tipAttach} className="relative overflow-x-auto" onMouseLeave={tipHide}>
        <table className="w-full border-separate border-spacing-[3px] text-xs">
          <thead>
            <tr>
              <th className="w-32" />
              {people.map((name) => (
                <th key={name} className="pb-1 font-normal" title={name}>
                  <Avatar name={name} size="sm" />
                  <span className="sr-only">{name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((row, rowIndex) => (
              <tr key={row}>
                <th scope="row" className="max-w-32 pr-2 text-left font-normal">
                  <PersonLabel name={row} />
                </th>
                {people.map((column, columnIndex) => {
                  const value = values[rowIndex][columnIndex];
                  const raw = counts[rowIndex][columnIndex];
                  if (rowIndex === columnIndex) {
                    return <td key={column} className="bg-inset h-9 min-w-9 rounded-md" aria-hidden />;
                  }
                  const lvl = level(value);
                  return (
                    <td
                      key={column}
                      tabIndex={0}
                      className="tabular h-9 min-w-9 rounded-md text-center font-medium"
                      style={{ background: heatColor(lvl), color: lvl >= 3 ? "var(--heat-ink)" : undefined }}
                      {...tipBind(
                        <>
                          <span className="font-semibold">{row}</span> → {column}
                          <br />
                          {formatInteger(raw)} replies · {formatPercent(rowTotals[rowIndex] ? raw / rowTotals[rowIndex] : 0)} of {row.split(" ")[0]}&apos;s
                        </>,
                      )}
                    >
                      {mode === "share" ? (value >= 0.005 ? `${Math.round(value * 100)}` : "") : raw > 0 ? formatInteger(raw) : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {tipNode}
      </div>
    </div>
  );
}
