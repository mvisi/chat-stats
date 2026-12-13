"use client";

import {
  Activity,
  Download,
  Ellipsis,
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
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useDropzone } from "react-dropzone";
import type { AnalysisFilter, ChatStats } from "@/lib/analysis/types";
import { exportCsv, exportJson } from "@/lib/export";
import {
  formatDateRange,
  formatInteger,
  parseDayKey,
  pluralize,
} from "@/lib/format";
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
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Overview",
    icon: LayoutGrid,
  },
  { id: "activity", label: "Activity", shortLabel: "Activity", icon: Activity },
  { id: "people", label: "People", shortLabel: "People", icon: Users },
  { id: "language", label: "Words & emoji", shortLabel: "Words", icon: Smile },
  {
    id: "interactions",
    label: "Interactions",
    shortLabel: "Network",
    icon: Network,
  },
  { id: "search", label: "Search", shortLabel: "Search", icon: Search },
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
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}#${next}`,
    );
    const top = document.getElementById("dashboard-top");
    if (top && window.scrollY > top.offsetTop)
      window.scrollTo({ top: top.offsetTop });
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
          to: new Date(
            start.getFullYear(),
            start.getMonth(),
            start.getDate(),
            23,
            59,
            59,
            999,
          ).getTime(),
        });
      },
      searchFor: (query) => {
        setPendingSearch(query);
        setTab("search");
      },
    }),
    [stats, selectedPerson, pendingSearch, setTab, onFilterChange, filter],
  );

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    open: openPicker,
  } = useDropzone({
    noClick: true,
    noKeyboard: true,
    multiple: false,
    accept: {
      "text/plain": [".txt"],
      "application/json": [".json"],
      "application/zip": [".zip"],
      "application/x-zip-compressed": [".zip"],
    },
    onDropAccepted: (files) => files[0] && onOpenFile(files[0]),
  });

  const sourceLabel =
    summary.source === "telegram"
      ? "Telegram"
      : summary.source === "demo"
        ? "Demo"
        : "WhatsApp";
  const range =
    stats.chatRange.first !== null && stats.chatRange.last !== null
      ? formatDateRange(stats.chatRange.first, stats.chatRange.last)
      : "";

  const exportItems = [
    {
      icon: FileText,
      label: "Export stats as JSON",
      run: () => exportJson(stats),
    },
    {
      icon: FileSpreadsheet,
      label: "Export people as CSV",
      run: () => exportCsv(stats),
    },
    { icon: Printer, label: "Print / save as PDF", run: () => window.print() },
  ];

  return (
    <DashboardContext.Provider value={actions}>
      <div {...getRootProps({ className: "report relative min-h-dvh" })}>
        <input {...getInputProps()} aria-label="Open another chat export" />
        {isDragActive ? (
          <div className="bg-background/90 fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="border-primary bg-card rounded-2xl border border-dashed px-8 py-8 text-center">
              <p className="text-base font-medium">
                Drop to analyse a different chat
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                The current chat will be closed.
              </p>
            </div>
          </div>
        ) : null}

        <header className="no-print border-b">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onReset}
                aria-label="Back to start"
                className="shrink-0 rounded-lg focus-visible:outline"
              >
                <Logo compact />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[15px] font-medium tracking-[-0.015em] sm:text-lg">
                  {stats.title}
                </h1>
                <p className="text-muted-foreground truncate text-xs">
                  <span>{sourceLabel}</span>
                  {" · "}
                  <span>
                    {pluralize(stats.allPeople.length, "person", "people")}
                  </span>
                  <span className="hidden sm:inline">
                    {" · "}
                    {formatInteger(summary.messageCount)} entries
                    {range ? ` · ${range}` : ""}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <Button
                size="sm"
                onClick={() => setWrappedOpen(true)}
                disabled={stats.totals.messages === 0}
                className="h-8 px-2.5 text-xs sm:h-9 sm:px-3.5 sm:text-[13px]"
              >
                <Sparkles className="size-3.5" />
                <span>Wrapped</span>
              </Button>

              {/* Desktop actions */}
              <div className="hidden items-center gap-1.5 sm:flex">
                <Popover
                  align="end"
                  title="Export"
                  className="sm:w-60"
                  trigger={({ toggle, open }) => (
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={toggle}
                      aria-expanded={open}
                      aria-label="Export"
                      title="Export"
                    >
                      <Download />
                    </Button>
                  )}
                >
                  {(close) => (
                    <ul className="text-sm">
                      {exportItems.map(({ icon: Icon, label, run }) => (
                        <li key={label}>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              run();
                            }}
                            className="hover:bg-secondary flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left"
                          >
                            <Icon className="text-muted-foreground size-4" />
                            <Icon size={16} />
                            {label}
                          </button>
                        </li>
                      ))}
                      <li className="text-muted-foreground mt-1 border-t px-3 pt-2 pb-1 text-xs">
                        Exports reflect active filters.
                      </li>
                    </ul>
                  )}
                </Popover>
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={openPicker}
                  aria-label="Open another chat"
                  title="Open another chat"
                >
                  <Plus />
                </Button>
              </div>

              {/* Mobile consolidated actions sheet */}
              <div className="sm:hidden">
                <Popover
                  align="end"
                  title="Chat actions"
                  trigger={({ toggle, open }) => (
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={toggle}
                      aria-expanded={open}
                      aria-label="More actions"
                    >
                      <Ellipsis />
                    </Button>
                  )}
                >
                  {(close) => (
                    <ul className="space-y-1 text-sm">
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            openPicker();
                          }}
                          className="hover:bg-secondary flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-medium"
                        >
                          <Plus className="text-muted-foreground size-4" />
                          Open another chat
                        </button>
                      </li>
                      <li className="my-1 border-t" />
                      {exportItems.map(({ icon: Icon, label, run }) => (
                        <li key={label}>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              run();
                            }}
                            className="hover:bg-secondary flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left"
                          >
                            <Icon className="text-muted-foreground size-4" />
                            <Icon size={16} />
                            {label}
                          </button>
                        </li>
                      ))}
                      <li className="text-muted-foreground px-3 pt-2 text-xs">
                        Exports reflect active filters.
                      </li>
                    </ul>
                  )}
                </Popover>
              </div>

              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Sticky navigation (desktop) + filter bar (all viewports) */}
        <div
          id="dashboard-top"
          className="bg-background/95 no-print sticky top-0 z-30 border-b backdrop-blur-sm"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <nav aria-label="Sections" className="hidden md:block">
              <ul className="flex items-center gap-1">
                {TABS.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => setTab(id)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative inline-flex h-12 items-center px-3 text-sm font-medium whitespace-nowrap transition-colors",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Icon size={16} />
                        {label}
                        {active ? (
                          <span className="bg-primary absolute inset-x-2.5 bottom-0 h-[2px] rounded-full" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="w-full py-2 md:w-auto md:py-1.5">
              <FilterBar
                stats={stats}
                filter={filter}
                onChange={onFilterChange}
                analyzing={analyzing}
              />
            </div>
          </div>
        </div>

        <main
          className={cn(
            "mx-auto max-w-6xl px-4 pt-5 pb-24 transition-opacity sm:px-6 sm:pt-7 md:pb-16",
            analyzing && "opacity-60",
          )}
        >
          {stats.totals.messages === 0 ? (
            <div className="bg-card rounded-xl border px-6 py-16 text-center">
              <p className="text-base font-medium">
                No messages match these filters.
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                Try a wider date range or include more people.
              </p>
              <Button
                className="mt-5"
                variant="outline"
                onClick={() => onFilterChange({})}
              >
                Reset filters
              </Button>
            </div>
          ) : (
            <div key={tab} className="chapter animate-rise" data-section={tab}>
              {tab !== "overview" &&
                TABS.filter((item) => item.id === tab).map(
                  ({ label, icon: Icon }) => (
                    <div className="chapter-heading" key={tab}>
                      <Icon />
                      <h2>{label}</h2>
                    </div>
                  ),
                )}
              {tab === "overview" && <OverviewSection />}
              {tab === "activity" && <ActivitySection />}
              {tab === "people" && <PeopleSection />}
              {tab === "language" && <LanguageSection />}
              {tab === "interactions" && <InteractionsSection />}
              {tab === "search" && <SearchSection filter={filter} />}
            </div>
          )}
        </main>

        {/* Mobile fixed bottom tab bar */}
        <nav
          aria-label="Sections"
          className="no-print bg-card/95 pb-safe fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-sm md:hidden"
        >
          <ul
            className="relative grid grid-cols-6"
            style={
              {
                "--active": TABS.findIndex((item) => item.id === tab),
              } as React.CSSProperties
            }
          >
            {TABS.map(({ id, shortLabel, icon: Icon }) => {
              const active = tab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setTab(id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-14 w-full flex-col items-center justify-center gap-1 transition-colors",
                      active
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active ? (
                      <span className="bg-primary absolute top-0 h-[2px] w-7 rounded-full" />
                    ) : null}
                    <Icon
                      className="size-[18px]"
                      strokeWidth={active ? 2.1 : 1.75}
                    />
                    <span className="text-[10px] leading-none font-medium">
                      {shortLabel}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {wrappedOpen ? (
        <Wrapped onClose={() => setWrappedOpen(false)} stats={stats} />
      ) : null}
      {replayOpen && stats.burst ? (
        <Replay onClose={() => setReplayOpen(false)} burst={stats.burst} />
      ) : null}
      <MessageContext
        index={contextIndex}
        onClose={() => setContextIndex(null)}
      />
    </DashboardContext.Provider>
  );
}

export function SectionTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mt-8 mb-3.5 first:mt-0 sm:mt-10 sm:mb-4">
      <h2 className="font-display text-xl font-semibold tracking-[-0.025em] sm:text-2xl">
        {title}
      </h2>
      {description ? (
        <p className="text-muted-foreground mt-0.5 text-[13px] sm:text-sm">
          {description}
        </p>
      ) : null}
    </div>
  );
}
