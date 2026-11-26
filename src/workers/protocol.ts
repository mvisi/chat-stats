import type {
  AnalysisFilter,
  ChatStats,
  ReplayMessage,
  SearchOptions,
  SearchResult,
  TermTrend,
} from "@/lib/analysis/types";
import type { RawChatFile } from "@/lib/chat/types";

export interface LoadSummary {
  title: string;
  source: string;
  messageCount: number;
  skipped: number;
}

export type WorkerRequest =
  | { type: "load"; file: RawChatFile; containerName?: string }
  | { type: "demo"; seed?: number }
  | { type: "analyze"; filter: AnalysisFilter }
  | { type: "search"; options: SearchOptions; filter: AnalysisFilter }
  | { type: "trend"; terms: string[]; filter: AnalysisFilter }
  | { type: "context"; index: number; radius?: number };

export interface WorkerResponses {
  load: LoadSummary;
  demo: LoadSummary;
  analyze: ChatStats;
  search: SearchResult;
  trend: TermTrend;
  context: ReplayMessage[];
}

export type WorkerEnvelope =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string };
