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
        list.push({
          id: `y${year}`,
          label: String(year),
          from: new Date(year, 0, 1).getTime(),
          to: new Date(year, 11, 31, 23, 59, 59, 999).getTime(),
        });
      }
    }
    return list;
  }, [first, last]);

  const activePreset = presets.find(
    (preset) => (preset.from ?? null) === (filter.from ?? null) && (preset.to ?? null) === (filter.to ?? null),
  );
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
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1 sm:flex-initial">
        <Popover
          align="end"
          title="Date range"
          className="sm:w-72"
          trigger={({ open, toggle }) => (
            <FilterButton
              active={!activePreset || activePreset.id !== "all"}
              open={open}
              onClick={toggle}
              icon={<CalendarDays />}
              className="w-full justify-between sm:w-auto"
            >
              {rangeLabel}
            </FilterButton>
          )}
        >
          {(close) => (
            <div>
              <ul className="max-h-64 overflow-y-auto">
                {presets.map((preset) => (
                  <li key={preset.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange({ ...filter, from: preset.from, to: preset.to });
                        close();
                      }}
                      className="hover:bg-secondary flex h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm sm:h-9"
                    >
                      {preset.label}
                      {activePreset?.id === preset.id ? (
                        <Check className="text-primary size-4" strokeWidth={2.5} />
                      ) : null}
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
                    onChange({
                      ...filter,
                      from: parseDayKey(fromKey).getTime(),
                      to: endOfDay(parseDayKey(toKey).getTime()),
                    });
                    close();
                  }}
                />
              ) : null}
            </div>
          )}
        </Popover>
      </div>

      <div className="min-w-0 flex-1 sm:flex-initial">
        <Popover
          align="end"
          title="Filter people"
          className="sm:w-80"
          trigger={({ open, toggle }) => (
            <FilterButton
              active={selectedPeople.length > 0}
              open={open}
              onClick={toggle}
              icon={<Users />}
              className="w-full justify-between sm:w-auto"
            >
              {peopleLabel}
            </FilterButton>
          )}
        >
          {(close) => (
            <PeoplePicker
              all={stats.allPeople}
              selected={selectedPeople}
              onChange={(people) => onChange({ ...filter, people })}
              onDone={close}
            />
          )}
        </Popover>
      </div>

      {filtered ? (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onChange({})}
          aria-label="Reset filters"
          title="Reset filters"
          className="shrink-0 sm:w-auto sm:px-2.5"
        >
          <RotateCcw className="size-3.5" />
          <span className="hidden sm:inline text-xs">Reset</span>
        </Button>
      ) : null}

      {analyzing ? (
        <span className="text-muted-foreground flex shrink-0 items-center" aria-live="polite" aria-label="Updating">
          <Loader2 className="size-3.5 animate-spin" />
        </span>
      ) : null}
    </div>
  );
}

function FilterButton({
  children,
  active,
  open,
  onClick,
  icon,
  className,
}: {
  children: React.ReactNode;
  active: boolean;
  open: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className={cn(
        "inline-flex h-9 max-w-full items-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors sm:max-w-[14rem] [&>svg]:size-3.5 [&>svg]:shrink-0",
        active ? "border-primary/40 bg-primary-soft text-foreground" : "bg-card hover:bg-secondary",
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5 [&>svg]:size-3.5 [&>svg]:shrink-0">
        {icon}
        <span className="truncate">{children}</span>
      </span>
      <ChevronDown className={cn("text-muted-foreground ml-auto size-3.5 transition-transform", open && "rotate-180")} />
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
      className="mt-2 space-y-2.5 border-t px-1 pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onApply(start, end);
      }}
    >
      <p className="text-muted-foreground px-1 text-xs font-medium">Custom range</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-muted-foreground block px-1 text-[11px]">From</span>
          <input
            type="date"
            aria-label="From"
            value={start}
            min={min}
            max={max}
            onChange={(event) => setStart(event.target.value)}
            className="bg-inset h-10 w-full rounded-lg border px-2.5 text-base sm:h-9 sm:text-xs"
          />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground block px-1 text-[11px]">To</span>
          <input
            type="date"
            aria-label="To"
            value={end}
            min={min}
            max={max}
            onChange={(event) => setEnd(event.target.value)}
            className="bg-inset h-10 w-full rounded-lg border px-2.5 text-base sm:h-9 sm:text-xs"
          />
        </label>
      </div>
      <Button type="submit" size="sm" className="w-full" disabled={!valid}>
        Apply range
      </Button>
    </form>
  );
}

function PeoplePicker({
  all,
  selected,
  onChange,
  onDone,
}: {
  all: string[];
  selected: string[];
  onChange: (people: string[]) => void;
  onDone: () => void;
}) {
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
      {all.length > 6 ? (
        <label className="bg-inset mb-2 flex items-center gap-2 rounded-lg border px-3">
          <Search className="text-muted-foreground size-4 shrink-0" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find someone…"
            className="h-10 w-full bg-transparent text-base outline-none sm:h-9 sm:text-sm"
          />
        </label>
      ) : null}
      <ul className="max-h-72 overflow-y-auto">
        {visible.map((name) => (
          <li key={name} className="group flex items-center gap-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected(name)}
              onClick={() => toggle(name)}
              className="hover:bg-secondary flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm sm:min-h-9"
            >
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                  isSelected(name) ? "bg-primary border-primary text-primary-foreground" : "border-border-strong",
                )}
              >
                {isSelected(name) ? <Check className="size-3" strokeWidth={3} /> : null}
              </span>
              <PersonLabel name={name} />
            </button>
            <button
              type="button"
              onClick={() => onChange([name])}
              className="text-muted-foreground hover:bg-secondary hover:text-foreground shrink-0 rounded-md px-2.5 py-1.5 text-xs sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
            >
              Only
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between gap-2 border-t px-1 pt-2.5">
        <Button variant="ghost" size="sm" onClick={() => onChange([])}>
          Select all
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">
            {selected.length === 0 ? all.length : selected.length} selected
          </span>
          <Button size="sm" onClick={onDone} className="sm:hidden">
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
