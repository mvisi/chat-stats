"use client";

import { CaseSensitive, Loader2, Search, TrendingUp, WholeWord, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AnalysisFilter, SearchHit, SearchResult, TermTrend } from "@/lib/analysis/types";
import { formatDateTime, formatInteger } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAnalyzer } from "../../App";
import { BarList } from "../../charts/Bars";
import { EmptyState } from "../../charts/primitives";
import { MiniMonthly, termColor, TrendChart } from "../../charts/Timeline";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { PersonLabel, usePersonColor } from "../../ui/people";
import { useDashboard } from "../Dashboard";

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function SearchSection({ filter }: { filter: AnalysisFilter }) {
  const { stats, pendingSearch, consumePendingSearch } = useDashboard();
  const [query, setQuery] = useState(() => pendingSearch ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pendingSearch !== null) {
      consumePendingSearch();
    } else if (typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches) {
      // Only auto-focus on pointer/desktop devices so mobile keyboards don't pop up unexpectedly.
      inputRef.current?.focus();
    }
  }, [pendingSearch, consumePendingSearch]);

  const suggestions = stats.topWords.slice(0, 6).map((word) => word.word);

  return (
    <div className="space-y-5 sm:space-y-6">
      <SearchPanel query={query} setQuery={setQuery} filter={filter} inputRef={inputRef} suggestions={suggestions} />
      <TrendPanel filter={filter} defaults={stats.topWords.slice(0, 3).map((word) => word.word)} />
    </div>
  );
}

function SearchPanel({
  query,
  setQuery,
  filter,
  inputRef,
  suggestions,
}: {
  query: string;
  setQuery: (value: string) => void;
  filter: AnalysisFilter;
  inputRef: React.RefObject<HTMLInputElement | null>;
  suggestions: string[];
}) {
  const analyzer = useAnalyzer();
  const { openContext } = useDashboard();
  const colorFor = usePersonColor();
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; result: SearchResult } | null>(null);
  const [visible, setVisible] = useState(40);
  const debounced = useDebounced(query, 220);
  const active = debounced.trim().length > 0;
  const requestKey = JSON.stringify([debounced, caseSensitive, wholeWord, filter]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    analyzer.request({ type: "search", options: { query: debounced, caseSensitive, wholeWord }, filter }).then((next) => {
      if (cancelled) return;
      setLoaded({ key: requestKey, result: next });
      setVisible(40);
    });
    return () => {
      cancelled = true;
    };
  }, [analyzer, active, debounced, caseSensitive, wholeWord, filter, requestKey]);

  const result = active && loaded ? loaded.result : null;
  const loading = query.trim().length > 0 && (query !== debounced || loaded?.key !== requestKey);

  return (
    <Card>
      <div className="px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="bg-inset focus-within:border-primary flex items-center gap-2 rounded-xl border px-3 transition-colors sm:px-3.5">
          {loading ? (
            <Loader2 className="text-muted-foreground size-4 shrink-0 animate-spin" />
          ) : (
            <Search className="text-muted-foreground size-4 shrink-0" />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search every message…"
            aria-label="Search messages"
            className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="text-muted-foreground hover:text-foreground inline-flex size-8 items-center justify-center rounded-md"
            >
              <X className="size-4" />
            </button>
          ) : null}
          <Toggle pressed={caseSensitive} onChange={setCaseSensitive} label="Match case">
            <CaseSensitive className="size-4" />
          </Toggle>
          <Toggle pressed={wholeWord} onChange={setWholeWord} label="Whole word">
            <WholeWord className="size-4" />
          </Toggle>
        </div>
        {!query ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground mr-0.5">Try:</span>
            {suggestions.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => setQuery(word)}
                className="bg-inset hover:bg-secondary rounded-md border px-2.5 py-1 transition-colors"
              >
                {word}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <CardBody>
        {!result ? (
          <EmptyState>Search runs locally across every message in the current filter.</EmptyState>
        ) : result.total === 0 ? (
          <EmptyState>No messages mention “{result.query}”.</EmptyState>
        ) : (
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-[1fr_1.5fr]">
            <div className="space-y-5">
              <div>
                <p className="tabular text-2xl font-medium tracking-tight sm:text-3xl">{formatInteger(result.total)}</p>
                <p className="text-muted-foreground text-sm">
                  mentions of “{result.query}” in {formatInteger(result.messagesWithHits)} messages
                </p>
              </div>
              <MiniMonthly monthly={result.monthly} />
              <BarList
                items={result.byPerson.slice(0, 8).map((entry) => ({
                  key: entry.key,
                  label: <PersonLabel name={entry.key} />,
                  value: entry.count,
                  color: colorFor(entry.key),
                }))}
              />
            </div>
            <div>
              <p className="text-muted-foreground mb-3 text-xs">
                Newest first{result.truncated ? ` · latest ${formatInteger(result.hits.length)}` : ""}. Tap a message for context.
              </p>
              <ul className="space-y-2">
                {result.hits.slice(0, visible).map((hit) => (
                  <li key={hit.index}>
                    <button
                      type="button"
                      onClick={() => openContext(hit.index)}
                      className="bg-inset hover:bg-secondary w-full rounded-xl rounded-tl-sm p-3.5 text-left transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
                        <PersonLabel name={hit.author ?? "System"} className="font-medium" />
                        <span className="text-muted-foreground tabular shrink-0 text-[11px]">{formatDateTime(hit.ts)}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-4 text-sm leading-relaxed break-words whitespace-pre-wrap">
                        <Highlighted hit={hit} />
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
              {result.hits.length > visible ? (
                <Button variant="outline" size="sm" className="mt-4 w-full sm:w-auto" onClick={() => setVisible((value) => value + 40)}>
                  Show more
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export function Highlighted({ hit }: { hit: Pick<SearchHit, "text" | "ranges"> }) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  const start = hit.ranges[0] && hit.ranges[0][0] > 160 ? hit.ranges[0][0] - 80 : 0;
  if (start > 0) parts.push("…");
  cursor = start;
  hit.ranges.forEach(([from, to], index) => {
    if (from < cursor) return;
    parts.push(hit.text.slice(cursor, from));
    parts.push(
      <mark key={index} className="bg-primary/20 text-foreground rounded px-0.5">
        {hit.text.slice(from, to)}
      </mark>,
    );
    cursor = to;
  });
  parts.push(hit.text.slice(cursor));
  return <>{parts}</>;
}

function Toggle({
  pressed,
  onChange,
  label,
  children,
}: {
  pressed: boolean;
  onChange: (value: boolean) => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      onClick={() => onChange(!pressed)}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors",
        pressed ? "bg-foreground text-background" : "text-muted-foreground hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

function TrendPanel({ filter, defaults }: { filter: AnalysisFilter; defaults: string[] }) {
  const analyzer = useAnalyzer();
  const [input, setInput] = useState(defaults.join(", "));
  const [loaded, setLoaded] = useState<TermTrend | null>(null);
  const terms = useDebounced(input, 350);
  const list = useMemo(() => terms.split(",").map((term) => term.trim()).filter(Boolean), [terms]);

  useEffect(() => {
    if (list.length === 0) return;
    let cancelled = false;
    analyzer.request({ type: "trend", terms: list, filter }).then((next) => !cancelled && setLoaded(next));
    return () => {
      cancelled = true;
    };
  }, [analyzer, list, filter]);

  const trend = list.length > 0 ? loaded : null;

  return (
    <Card>
      <CardHeader
        title="Word trends"
        description="Compare how often words come up over time. Separate up to 6 terms with commas."
        action={<TrendingUp className="text-muted-foreground hidden size-4 sm:block" />}
      />
      <CardBody>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="pizza, gym, work"
          aria-label="Words to compare"
          className="bg-inset focus:border-primary h-11 w-full rounded-xl border px-3.5 text-base outline-none sm:h-10 sm:text-sm"
        />
        <div className="mt-5">
          {trend && trend.terms.length > 0 ? (
            <div className="grid gap-6 lg:grid-cols-[1fr_15rem]">
              <TrendChart months={trend.months} terms={trend.terms} />
              <div>
                <p className="mb-2 text-sm font-medium">Totals</p>
                <ul className="space-y-1.5 text-sm">
                  {trend.terms.map((term, index) => (
                    <li key={term} className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: termColor(index) }} />
                        <span className="truncate">“{term}”</span>
                      </span>
                      <span className="tabular font-medium">{formatInteger(trend.totals[index])}</span>
                    </li>
                  ))}
                </ul>
                {trend.byPerson.length > 0 ? (
                  <>
                    <p className="mt-5 mb-2 text-sm font-medium">Biggest fan of each</p>
                    <ul className="text-muted-foreground space-y-1.5 text-xs">
                      {trend.terms.map((term, index) => {
                        const fan = trend.byPerson.slice().sort((a, b) => b.counts[index] - a.counts[index])[0];
                        return fan && fan.counts[index] > 0 ? (
                          <li key={term}>
                            “{term}” → <span className="text-foreground font-medium">{fan.name}</span> ({formatInteger(fan.counts[index])})
                          </li>
                        ) : null;
                      })}
                    </ul>
                  </>
                ) : null}
              </div>
            </div>
          ) : (
            <EmptyState>Type a few words to compare them.</EmptyState>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
