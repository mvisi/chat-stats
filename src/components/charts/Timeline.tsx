"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyBucket } from "@/lib/analysis/types";
import { dayKey, formatCompact, formatDate, formatHour, formatMonth, parseDayKey, WEEKDAYS_SHORT } from "@/lib/format";
import { usePersonColor } from "../ui/people";
import { ChartTooltip, EmptyState, Legend } from "./primitives";

export type Granularity = "day" | "week" | "month";

const AXIS = { axisLine: false, tickLine: false, tick: { fontSize: 11 } } as const;
// Avoids Recharts' "width(-1)" warning on the first, pre-measure render.
const INITIAL = { width: 600, height: 240 };
const MAX_SERIES = 7;

function periodStart(date: Date, granularity: Granularity) {
  if (granularity === "month") return new Date(date.getFullYear(), date.getMonth(), 1);
  if (granularity === "week") {
    const offset = (date.getDay() + 6) % 7; // Monday-based weeks
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset);
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function nextPeriod(date: Date, granularity: Granularity) {
  if (granularity === "month") return new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + (granularity === "week" ? 7 : 1));
}

function formatPeriod(ts: number, granularity: Granularity) {
  if (granularity === "month") return formatMonth(ts);
  if (granularity === "week") return `Week of ${formatDate(ts)}`;
  return formatDate(ts);
}

export function TimelineChart({
  daily,
  people,
  granularity,
  byPerson,
  height = 300,
}: {
  daily: DailyBucket[];
  people: string[];
  granularity: Granularity;
  byPerson: boolean;
  height?: number;
}) {
  const colorFor = usePersonColor();
  const series = useMemo(() => {
    const top = people.slice(0, MAX_SERIES);
    return people.length > MAX_SERIES ? [...top, "Others"] : top;
  }, [people]);

  const data = useMemo(() => {
    if (daily.length === 0) return [];
    const buckets = new Map<string, Record<string, number>>();
    for (const day of daily) {
      const key = dayKey(periodStart(parseDayKey(day.key), granularity));
      const bucket = buckets.get(key) ?? { total: 0 };
      bucket.total += day.total;
      if (byPerson) {
        for (const [name, count] of Object.entries(day.by)) {
          const index = series.indexOf(name);
          const field = index === -1 || index >= MAX_SERIES ? "s_others" : `s_${index}`;
          bucket[field] = (bucket[field] ?? 0) + count;
        }
      }
      buckets.set(key, bucket);
    }
    const rows: Record<string, number>[] = [];
    const end = parseDayKey(daily.at(-1)!.key).getTime();
    // Every series gets an explicit 0 so quiet periods don't break the areas.
    const zeros = Object.fromEntries(series.map((_, index) => [index >= MAX_SERIES ? "s_others" : `s_${index}`, 0]));
    for (let cursor = periodStart(parseDayKey(daily[0].key), granularity); cursor.getTime() <= end; cursor = nextPeriod(cursor, granularity)) {
      rows.push({ ts: cursor.getTime(), total: 0, ...zeros, ...buckets.get(dayKey(cursor)) });
    }
    return rows;
  }, [daily, granularity, byPerson, series]);

  if (data.length === 0) return <EmptyState>No messages in this range.</EmptyState>;

  const fields = series.map((name, index) => ({
    name,
    key: index >= MAX_SERIES ? "s_others" : `s_${index}`,
    color: index >= MAX_SERIES ? "var(--series-other)" : colorFor(name),
  }));

  return (
    <div className="space-y-4">
      <div style={{ height }} className="-ml-2">
        <ResponsiveContainer width="100%" height="100%" initialDimension={INITIAL}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="ts"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(ts: number) => formatMonth(ts)}
              minTickGap={40}
              {...AXIS}
            />
            <YAxis width={52} tickFormatter={formatCompact} allowDecimals={false} {...AXIS} />
            <Tooltip
              cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
              content={<ChartTooltip personSeries={byPerson} labelFormatter={(ts) => formatPeriod(Number(ts), granularity)} />}
            />
            {byPerson ? (
              fields.map((field) => (
                <Area
                  key={field.key}
                  dataKey={field.key}
                  name={field.name}
                  stackId="people"
                  type="monotone"
                  stroke="var(--card)"
                  strokeWidth={1}
                  fill={field.color}
                  fillOpacity={0.9}
                  isAnimationActive={false}
                />
              ))
            ) : (
              <Area
                dataKey="total"
                name="Messages"
                type="monotone"
                stroke="var(--primary)"
                strokeWidth={2}
                fill="var(--primary)"
                fillOpacity={0.12}
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {byPerson ? <Legend items={fields.map((field) => ({ key: field.key, label: field.name, color: field.color }))} /> : null}
    </div>
  );
}

export function ColumnChart({
  data,
  height = 220,
  highlightMax = true,
  valueSuffix = "messages",
}: {
  data: { label: string; value: number; tooltip?: string }[];
  height?: number;
  highlightMax?: boolean;
  valueSuffix?: string;
}) {
  const max = Math.max(...data.map((entry) => entry.value));
  if (max <= 0) return <EmptyState>No messages in this range.</EmptyState>;
  return (
    <div style={{ height }} className="-ml-2">
      <ResponsiveContainer width="100%" height="100%" initialDimension={INITIAL}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" interval={data.length > 12 ? 2 : 0} {...AXIS} />
          <YAxis width={52} tickFormatter={formatCompact} allowDecimals={false} {...AXIS} />
          <Tooltip
            cursor={{ fill: "var(--secondary)" }}
            content={
              <ChartTooltip
                valueSuffix={valueSuffix}
                labelFormatter={(label) => data.find((entry) => entry.label === label)?.tooltip ?? label}
              />
            }
          />
          <Bar dataKey="value" name="Messages" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.label} fill="var(--primary)" fillOpacity={highlightMax && entry.value !== max ? 0.55 : 1} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function hourlyData(hourly: number[]) {
  return hourly.map((value, hour) => ({
    label: formatHour(hour),
    value,
    tooltip: `${formatHour(hour)} – ${formatHour((hour + 1) % 24)}`,
  }));
}

export function weekdayData(weekday: number[]) {
  return [1, 2, 3, 4, 5, 6, 0].map((day) => ({ label: WEEKDAYS_SHORT[day], value: weekday[day], tooltip: WEEKDAYS_SHORT[day] }));
}

const TERM_COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-7)", "var(--series-5)", "var(--series-6)"];

export function termColor(index: number) {
  return TERM_COLORS[index % TERM_COLORS.length];
}

export function TrendChart({
  months,
  terms,
  height = 280,
}: {
  months: { ts: number; counts: number[] }[];
  terms: string[];
  height?: number;
}) {
  const data = months.map((month) => ({ ts: month.ts, ...Object.fromEntries(month.counts.map((count, index) => [`t${index}`, count])) }));
  if (data.length === 0) return <EmptyState>No mentions in this range.</EmptyState>;
  return (
    <div className="space-y-4">
      <div style={{ height }} className="-ml-2">
        <ResponsiveContainer width="100%" height="100%" initialDimension={INITIAL}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="ts" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(ts: number) => formatMonth(ts)} minTickGap={40} {...AXIS} />
            <YAxis width={48} tickFormatter={formatCompact} allowDecimals={false} {...AXIS} />
            <Tooltip
              cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
              content={<ChartTooltip valueSuffix="mentions" labelFormatter={(ts) => formatMonth(Number(ts))} />}
            />
            {terms.map((term, index) => (
              <Line
                key={term}
                dataKey={`t${index}`}
                name={`“${term}”`}
                type="monotone"
                stroke={termColor(index)}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {terms.length > 1 ? <Legend items={terms.map((term, index) => ({ key: term, label: `“${term}”`, color: termColor(index) }))} /> : null}
    </div>
  );
}

export function MiniMonthly({ monthly, height = 120 }: { monthly: { ts: number; count: number }[]; height?: number }) {
  if (monthly.length === 0) return null;
  return (
    <div style={{ height }} className="-ml-2">
      <ResponsiveContainer width="100%" height="100%" initialDimension={INITIAL}>
        <BarChart data={monthly} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <XAxis dataKey="ts" tickFormatter={(ts: number) => formatMonth(ts)} minTickGap={40} {...AXIS} />
          <YAxis width={40} tickFormatter={formatCompact} allowDecimals={false} {...AXIS} />
          <Tooltip cursor={{ fill: "var(--secondary)" }} content={<ChartTooltip valueSuffix="mentions" labelFormatter={(ts) => formatMonth(Number(ts))} />} />
          <Bar dataKey="count" name="Mentions" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

