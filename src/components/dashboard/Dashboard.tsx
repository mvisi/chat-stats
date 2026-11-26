"use client";

import {
  Activity,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  Network,
  Plus,
  Printer,
  Search,
  Smile,
  Sparkles,
  Users,
} from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import type { AnalysisFilter, ChatStats } from "@/lib/analysis/types";
import { exportCsv, exportJson } from "@/lib/export";
import { formatDateRange, formatInteger, parseDayKey, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LoadSummary } from "@/workers/protocol";
import Logo from "../Logo";
import ThemeToggle from "../ThemeToggle";
import { Button } from "../ui/button";
import { Popover } from "../ui/popover";
import FilterBar from "./FilterBar";
import MessageContext from "./MessageContext";
import Replay from "./Replay";
import ActivitySection from "./sections/ActivitySection";
import InteractionsSection from "./sections/InteractionsSection";
import LanguageSection from "./sections/LanguageSection";
import OverviewSection from "./sections/OverviewSection";
import PeopleSection from "./sections/PeopleSection";
import SearchSection from "./sections/SearchSection";
import Wrapped from "./Wrapped";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "people", label: "People", icon: Users },
  { id: "language", label: "Words & emoji", icon: Smile },
  { id: "interactions", label: "Interactions", icon: Network },
  { id: "search", label: "Search", icon: Search },
] as const;

type TabId = (typeof TABS)[number]["id"];

interface DashboardActions {
  stats: ChatStats;
  openPerson: (name: string) => void;
  openReplay: () => void;
  openContext: (index: number) => void;
  focusDay: (key: string) => void;
  searchFor: (query: string) => void;
  selectedPerson: string | null;
  setSelectedPerson: (name: string | null) => void;
  pendingSearch: string | null;
  consumePendingSearch: () => void;
}

const DashboardContext = createContext<DashboardActions | null>(null);

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) throw new Error("useDashboard must be used inside <Dashboard>");
  return context;
}

function readHashTab(): TabId {
  if (typeof window === "undefined") return "overview";
  const hash = window.location.hash.replace("#", "");
  return (TABS.find((tab) => tab.id === hash)?.id ?? "overview") as TabId;
}

export default function Dashboard({
  stats,
  summary,
  filter,
  onFilterChange,
  analyzing,
  onReset,
  onOpenFile,
}: {
  stats: ChatStats;
  summary: LoadSummary;
  filter: AnalysisFilter;
  onFilterChange: (filter: AnalysisFilter) => void;
  analyzing: boolean;
  onReset: () => void;
  onOpenFile: (file: File) => void;
}) {
  // Only ever rendered client-side (after a file loads), so reading the hash
  // during the first render is safe.
  const [tab, setTabState] = useState<TabId>(readHashTab);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [contextIndex, setContextIndex] = useState<number | null>(null);
  const [pendingSearch, setPendingSearch] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setTabState(readHashTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const setTab = useCallback((next: TabId) => {
    setTabState(next);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${next}`);
    const top = document.getElementById("dashboard-top");
    if (top && window.scrollY > top.offsetTop) window.scrollTo({ top: top.offsetTop });
  }, []);

  const actions = useMemo<DashboardActions>(
    () => ({
      stats,
      selectedPerson,
      setSelectedPerson,
      pendingSearch,
      consumePendingSearch: () => setPendingSearch(null),
      openPerson: (name) => {
        setSelectedPerson(name);
        setTab("people");
      },
      openReplay: () => setReplayOpen(true),
      openContext: (index) => setContextIndex(index),
      focusDay: (key) => {
        const start = parseDayKey(key);
        onFilterChange({
          ...filter,
          from: start.getTime(),
          to: new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999).getTime(),
        });
      },
      searchFor: (query) => {
        setPendingSearch(query);
        setTab("search");
      },
    }),
    [stats, selectedPerson, pendingSearch, setTab, onFilterChange, filter],
  );

  // Drop a new export anywhere on the dashboard to swap chats.
  const { getRootProps, getInputProps, isDragActive, open: openPicker } = useDropzone({
    noClick: true,
    noKeyboard: true,
    multiple: false,
    accept: { "text/plain": [".txt"], "application/json": [".json"], "application/zip": [".zip"], "application/x-zip-compressed": [".zip"] },
    onDropAccepted: (files) => files[0] && onOpenFile(files[0]),
  });

  const sourceLabel = summary.source === "telegram" ? "Telegram" : summary.source === "demo" ? "Demo" : "WhatsApp";
  const range = stats.chatRange.first !== null && stats.chatRange.last !== null ? formatDateRange(stats.chatRange.first, stats.chatRange.last) : "";

  return (
    <DashboardContext.Provider value={actions}>
      <div {...getRootProps({ className: "relative min-h-dvh" })}>
        <input {...getInputProps()} aria-label="Open another chat export" />
        {isDragActive ? (
          <div className="bg-background/85 fixed inset-0 z-[60] flex items-center justify-center backdrop-blur-sm">
            <div className="border-primary bg-card rounded-3xl border-2 border-dashed px-10 py-8 text-center shadow-2xl">
              <p className="text-lg font-semibold">Drop to analyse a different chat</p>
              <p className="text-muted-foreground mt-1 text-sm">The current one will be closed.</p>
            </div>
          </div>
        ) : null}

        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={onReset} aria-label="Back to start" className="shrink-0">
                <Logo compact />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">{stats.title}</h1>
                <p className="text-muted-foreground truncate text-xs sm:text-sm">
                  <span className="bg-secondary text-foreground mr-2 rounded-full px-2 py-0.5 text-[11px] font-medium">{sourceLabel}</span>
                  {pluralize(stats.allPeople.length, "person", "people")} · {formatInteger(summary.messageCount)} entries · {range}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button onClick={() => setWrappedOpen(true)} disabled={stats.totals.messages === 0}>
                <Sparkles />
                Play Wrapped
              </Button>
              <Popover
                align="end"
                className="w-60"
                trigger={({ toggle, open }) => (
                  <Button variant="outline" size="icon" onClick={toggle} aria-expanded={open} aria-label="Export" title="Export">
                    <Download />
                  </Button>
                )}
              >
                {(close) => (
                  <ul className="text-sm">
                    {[
                      { icon: FileText, label: "Stats as JSON", run: () => exportJson(stats) },
                      { icon: FileSpreadsheet, label: "People table as CSV", run: () => exportCsv(stats) },
                      { icon: Printer, label: "Print / save as PDF", run: () => window.print() },
                    ].map(({ icon: Icon, label, run }) => (
                      <li key={label}>
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            run();
                          }}
                          className="hover:bg-secondary flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left"
                        >
                          <Icon className="text-muted-foreground size-4" />
                          {label}
                        </button>
                      </li>
                    ))}
                    <li className="text-muted-foreground border-t px-3 pt-2 pb-1 text-xs">Exports reflect the current filters.</li>
                  </ul>
                )}
              </Popover>
              <Button variant="outline" size="icon" onClick={openPicker} aria-label="Open another chat" title="Open another chat">
                <Plus />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>

        <div id="dashboard-top" className="bg-background/85 no-print sticky top-0 z-40 border-b backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <nav aria-label="Sections" className="scrollbar-none -mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
              <ul className="flex w-max gap-1">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setTab(id)}
                      aria-current={tab === id ? "page" : undefined}
                      className={cn(
                        "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors",
                        tab === id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <FilterBar stats={stats} filter={filter} onChange={onFilterChange} analyzing={analyzing} />
          </div>
        </div>

        <main className={cn("mx-auto max-w-7xl px-4 pt-6 pb-20 transition-opacity sm:px-6", analyzing && "opacity-60")}>
          {stats.totals.messages === 0 ? (
            <div className="bg-card rounded-2xl border px-6 py-16 text-center">
              <p className="text-lg font-semibold">No messages match these filters.</p>
              <p className="text-muted-foreground mt-1 text-sm">Try a wider date range or include more people.</p>
              <Button className="mt-5" variant="outline" onClick={() => onFilterChange({})}>
                Reset filters
              </Button>
            </div>
          ) : (
            <div key={tab} className="animate-rise">
              {tab === "overview" && <OverviewSection />}
              {tab === "activity" && <ActivitySection />}
              {tab === "people" && <PeopleSection />}
              {tab === "language" && <LanguageSection />}
              {tab === "interactions" && <InteractionsSection />}
              {tab === "search" && <SearchSection filter={filter} />}
            </div>
          )}
        </main>
      </div>

      {wrappedOpen ? <Wrapped onClose={() => setWrappedOpen(false)} stats={stats} /> : null}
      {replayOpen && stats.burst ? <Replay onClose={() => setReplayOpen(false)} burst={stats.burst} /> : null}
      <MessageContext index={contextIndex} onClose={() => setContextIndex(null)} />
    </DashboardContext.Provider>
  );
}

export function SectionTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-4 mt-10 first:mt-0">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
    </div>
  );
}
