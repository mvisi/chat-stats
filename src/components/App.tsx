"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AnalysisFilter, ChatStats } from "@/lib/analysis/types";
import { loadChatFile } from "@/lib/chat/load";
import { AnalyzerClient } from "@/workers/client";
import type { LoadSummary } from "@/workers/protocol";
import Dashboard from "./dashboard/Dashboard";
import Landing from "./landing/Landing";
import LoadingScreen from "./landing/LoadingScreen";
import { PeopleColorProvider } from "./ui/people";

type Phase =
  | { kind: "idle"; error?: string }
  | { kind: "loading"; stage: string; label: string }
  | { kind: "ready"; summary: LoadSummary; stats: ChatStats };

const AnalyzerContext = createContext<AnalyzerClient | null>(null);

export function useAnalyzer() {
  const client = useContext(AnalyzerContext);
  if (!client) throw new Error("useAnalyzer must be used inside <App>");
  return client;
}

export default function App() {
  const clientRef = useRef<AnalyzerClient | null>(null);
  const [client, setClient] = useState<AnalyzerClient | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [filter, setFilterState] = useState<AnalysisFilter>({});
  const [analyzing, setAnalyzing] = useState(false);
  const requestSeq = useRef(0);

  useEffect(() => {
    const instance = new AnalyzerClient();
    clientRef.current = instance;
    setClient(instance);
    return () => instance.dispose();
  }, []);

  const run = useCallback(
    async (label: string, load: (client: AnalyzerClient) => Promise<LoadSummary>) => {
      const instance = clientRef.current;
      if (!instance) return;
      const seq = ++requestSeq.current;

      try {
        setPhase({ kind: "loading", stage: "Reading your chat…", label });
        const summary = await load(instance);
        if (seq !== requestSeq.current) return;
        setPhase({ kind: "loading", stage: `Crunching ${summary.messageCount.toLocaleString("en-US")} messages…`, label });
        const stats = await instance.request({ type: "analyze", filter: {} });
        if (seq !== requestSeq.current) return;
        setFilterState({});
        setPhase({ kind: "ready", summary, stats });
        window.scrollTo({ top: 0 });
      } catch (error) {
        if (seq !== requestSeq.current) return;
        setPhase({
          kind: "idle",
          error: error instanceof Error ? error.message : "Something went wrong while reading that file.",
        });
      }
    },
    [],
  );

  const openFile = useCallback(
    (file: File) =>
      run(file.name, async (instance) => {
        const loaded = await loadChatFile(file);
        return instance.request({ type: "load", file: loaded.file, containerName: loaded.containerName });
      }),
    [run],
  );

  const openDemo = useCallback(() => run("Demo chat", (instance) => instance.request({ type: "demo" })), [run]);

  // `?demo` deep-links straight into the sample chat.
  useEffect(() => {
    if (!client) return;
    if (new URLSearchParams(window.location.search).has("demo")) void openDemo();
  }, [client, openDemo]);

  const setFilter = useCallback(async (next: AnalysisFilter) => {
    const instance = clientRef.current;
    if (!instance) return;
    const seq = ++requestSeq.current;
    setFilterState(next);
    setAnalyzing(true);
    try {
      const stats = await instance.request({ type: "analyze", filter: next });
      if (seq !== requestSeq.current) return;
      setPhase((current) => (current.kind === "ready" ? { ...current, stats } : current));
    } finally {
      if (seq === requestSeq.current) setAnalyzing(false);
    }
  }, []);

  const reset = useCallback(() => {
    requestSeq.current += 1;
    setFilterState({});
    setAnalyzing(false);
    setPhase({ kind: "idle" });
    if (window.location.search.includes("demo")) window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0 });
  }, []);

  if (phase.kind === "loading") return <LoadingScreen stage={phase.stage} label={phase.label} />;

  if (phase.kind === "ready" && client) {
    return (
      <AnalyzerContext.Provider value={client}>
        <PeopleColorProvider people={phase.stats.allPeople}>
          <Dashboard
            stats={phase.stats}
            summary={phase.summary}
            filter={filter}
            onFilterChange={setFilter}
            analyzing={analyzing}
            onReset={reset}
            onOpenFile={openFile}
          />
        </PeopleColorProvider>
      </AnalyzerContext.Provider>
    );
  }

  return (
    <Landing
      ready={client !== null}
      error={phase.kind === "idle" ? phase.error : undefined}
      onFile={openFile}
      onDemo={openDemo}
    />
  );
}
