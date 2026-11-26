"use client";

import { CalendarDays, Check, ChevronDown, Loader2, RotateCcw, Search, Users } from "lucide-react";
import { useMemo, useState } from "react";
import type { AnalysisFilter, ChatStats } from "@/lib/analysis/types";
import { dayKey, formatDate, parseDayKey } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { PersonLabel } from "../ui/people";
import { Popover } from "../ui/popover";

const DAY = 86_400_000;

interface RangePreset {
  id: string;
  label: string;
  from: number | null;
  to: number | null;
}

function endOfDay(ts: number) {
  const date = new Date(ts);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).getTime();
}

function startOfDay(ts: number) {
  const date = new Date(ts);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export default function FilterBar({
  stats,
  filter,
  onChange,
  analyzing,
}: {
  stats: ChatStats;
  filter: AnalysisFilter;
  onChange: (filter: AnalysisFilter) => void;
  analyzing: boolean;
}) {
  const { first, last } = stats.chatRange;

  const presets = useMemo<RangePreset[]>(() => {
    if (first === null || last === null) return [];
    const list: RangePreset[] = [{ id: "all", label: "All time", from: null, to: null }];
    const span = last - first;
    const relative: [string, string, number][] = [
      ["30d", "Last 30 days", 30],
      ["90d", "Last 90 days", 90],
      ["12m", "Last 12 months", 365],
    ];
    for (const [id, label, days] of relative) {
      if (span > days * DAY * 1.2) list.push({ id, label, from: startOfDay(last - (days - 1) * DAY), to: null });
    }
    const firstYear = new Date(first).getFullYear();
    const lastYear = new Date(last).getFullYear();
    if (lastYear > firstYear) {
      for (let year = lastYear; year >= firstYear; year -= 1) {
        list.push({ id: `y${year}`, label: String(year), from: new Date(year, 0, 1).getTime(), to: new Date(year, 11, 31, 23, 59, 59, 999).getTime() });
      }
    }
    return list;
  }, [first, last]);

  const activePreset = presets.find((preset) => (preset.from ?? null) === (filter.from ?? null) && (preset.to ?? null) === (filter.to ?? null));
  const rangeLabel = activePreset
    ? activePreset.label
    : `${formatDate(filter.from ?? first ?? 0)} – ${formatDate(filter.to ?? last ?? 0)}`;
  const selectedPeople = filter.people ?? [];
  const peopleLabel =
    selectedPeople.length === 0
      ? `Everyone (${stats.allPeople.length})`
      : selectedPeople.length === 1
        ? selectedPeople[0]
        : `${selectedPeople.length} people`;
  const filtered = Boolean(filter.from || filter.to || selectedPeople.length);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popover
        trigger={({ open, toggle }) => (
          <FilterButton active={!activePreset || activePreset.id !== "all"} open={open} onClick={toggle} icon={<CalendarDays />}>
            {rangeLabel}
          </FilterButton>
        )}
        className="w-72"
      >
        {(close) => (
          <div>
            <ul className="max-h-72 overflow-y-auto">
              {presets.map((preset) => (
                <li key={preset.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ ...filter, from: preset.from, to: preset.to });
                      close();
                    }}
                    className="hover:bg-secondary flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm"
                  >
                    {preset.label}
                    {activePreset?.id === preset.id ? <Check className="text-primary size-4" strokeWidth={3} /> : null}
                  </button>
                </li>
              ))}
            </ul>
            {first !== null && last !== null ? (
              <CustomRange
                min={dayKey(first)}
                max={dayKey(last)}
                from={dayKey(filter.from ?? first)}
                to={dayKey(filter.to ?? last)}
                onApply={(fromKey, toKey) => {
                  onChange({ ...filter, from: parseDayKey(fromKey).getTime(), to: endOfDay(parseDayKey(toKey).getTime()) });
                  close();
                }}
              />
            ) : null}
          </div>
        )}
      </Popover>

      <Popover
        trigger={({ open, toggle }) => (
          <FilterButton active={selectedPeople.length > 0} open={open} onClick={toggle} icon={<Users />}>
            {peopleLabel}
          </FilterButton>
        )}
        className="w-80"
      >
        {() => <PeoplePicker all={stats.allPeople} selected={selectedPeople} onChange={(people) => onChange({ ...filter, people })} />}
      </Popover>

      {filtered ? (
        <Button variant="ghost" size="sm" onClick={() => onChange({})}>
          <RotateCcw />
          Reset
        </Button>
      ) : null}

      <span className={cn("text-muted-foreground flex items-center gap-1.5 text-xs transition-opacity", analyzing ? "opacity-100" : "opacity-0")} aria-live="polite">
        <Loader2 className="size-3.5 animate-spin" />
        {analyzing ? "Updating…" : ""}
      </span>
    </div>
  );
}

function FilterButton({
  children,
  active,
  open,
  onClick,
  icon,
}: {
  children: React.ReactNode;
  active: boolean;
  open: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className={cn(
        "inline-flex h-9 max-w-[16rem] items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors [&>svg]:size-4 [&>svg]:shrink-0",
        active ? "border-primary/40 bg-primary-soft text-foreground" : "bg-card hover:bg-secondary",
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
      <ChevronDown className={cn("text-muted-foreground transition-transform", open && "rotate-180")} />
    </button>
  );
}

function CustomRange({
  min,
  max,
  from,
  to,
  onApply,
}: {
  min: string;
  max: string;
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
}) {
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);
  const valid = start <= end && start >= min && end <= max;
  return (
    <form
      className="mt-2 space-y-2 border-t px-1 pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onApply(start, end);
      }}
    >
      <p className="text-muted-foreground px-2 text-xs font-medium">Custom range</p>
      <div className="grid grid-cols-2 gap-2">
        <input type="date" aria-label="From" value={start} min={min} max={max} onChange={(event) => setStart(event.target.value)} className="bg-inset h-9 rounded-lg border px-2 text-sm" />
        <input type="date" aria-label="To" value={end} min={min} max={max} onChange={(event) => setEnd(event.target.value)} className="bg-inset h-9 rounded-lg border px-2 text-sm" />
      </div>
      <Button type="submit" size="sm" className="w-full" disabled={!valid}>
        Apply range
      </Button>
    </form>
  );
}

function PeoplePicker({ all, selected, onChange }: { all: string[]; selected: string[]; onChange: (people: string[]) => void }) {
  const [query, setQuery] = useState("");
  const visible = all.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  const isSelected = (name: string) => selected.length === 0 || selected.includes(name);

  const toggle = (name: string) => {
    const base = selected.length === 0 ? all : selected;
    const next = base.includes(name) ? base.filter((entry) => entry !== name) : [...base, name];
    onChange(next.length === all.length || next.length === 0 ? [] : next);
  };

  return (
    <div>
      {all.length > 8 ? (
        <label className="bg-inset mb-2 flex items-center gap-2 rounded-lg border px-2.5">
          <Search className="text-muted-foreground size-4" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find someone…" className="h-9 w-full bg-transparent text-sm outline-none" />
        </label>
      ) : null}
      <ul className="max-h-80 overflow-y-auto">
        {visible.map((name) => (
          <li key={name} className="group flex items-center gap-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected(name)}
              onClick={() => toggle(name)}
              className="hover:bg-secondary flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm"
            >
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-[5px] border",
                  isSelected(name) ? "bg-primary border-primary text-primary-foreground" : "border-border-strong",
                )}
              >
                {isSelected(name) ? <Check className="size-3" strokeWidth={3.5} /> : null}
              </span>
              <PersonLabel name={name} />
            </button>
            <button
              type="button"
              onClick={() => onChange([name])}
              className="text-muted-foreground hover:bg-secondary hover:text-foreground rounded-md px-2 py-1 text-xs opacity-0 group-hover:opacity-100 focus:opacity-100"
            >
              Only
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between border-t px-1 pt-2">
        <Button variant="ghost" size="sm" onClick={() => onChange([])}>
          Select everyone
        </Button>
        <span className="text-muted-foreground self-center pr-2 text-xs">{selected.length === 0 ? all.length : selected.length} selected</span>
      </div>
    </div>
  );
}
