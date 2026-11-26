import type { WorkerEnvelope, WorkerRequest, WorkerResponses } from "./protocol";

type Pending = { request: WorkerRequest; resolve: (value: unknown) => void; reject: (error: Error) => void };

const WORKER_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/analyzer.worker.js?v=${process.env.NEXT_PUBLIC_BUILD_ID ?? "dev"}`;

/**
 * Promise-based RPC to the analysis worker. If workers are unavailable, or
 * the worker fails to boot, it transparently runs on the main thread instead.
 */
export class AnalyzerClient {
  private worker: Worker | null = null;
  private fallback: ((request: WorkerRequest) => unknown) | null = null;
  private pending = new Map<number, Pending>();
  private nextId = 1;
  private booted = false;

  constructor() {
    if (typeof Worker === "undefined") return;

    try {
      this.worker = new Worker(WORKER_URL, { name: "chat-analyzer" });
    } catch {
      this.worker = null;
      return;
    }

    this.worker.addEventListener("message", (event: MessageEvent<WorkerEnvelope>) => {
      this.booted = true;
      const entry = this.pending.get(event.data.id);
      if (!entry) return;
      this.pending.delete(event.data.id);
      if (event.data.ok) entry.resolve(event.data.result);
      else entry.reject(new Error(event.data.error));
    });

    this.worker.addEventListener("error", (event) => {
      event.preventDefault();
      const stranded = Array.from(this.pending.values());
      this.pending.clear();

      if (!this.booted) {
        // Script missing or blocked: retry everything on the main thread.
        this.worker?.terminate();
        this.worker = null;
        for (const entry of stranded) this.runLocally(entry.request).then(entry.resolve, entry.reject);
        return;
      }

      const error = new Error(event.message || "The analysis worker crashed.");
      for (const entry of stranded) entry.reject(error);
    });
  }

  private async runLocally(request: WorkerRequest) {
    if (!this.fallback) {
      const { createHandler } = await import("./handler");
      this.fallback = createHandler();
    }
    return this.fallback(request);
  }

  async request<T extends WorkerRequest>(request: T): Promise<WorkerResponses[T["type"]]> {
    if (!this.worker) return (await this.runLocally(request)) as WorkerResponses[T["type"]];

    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { request, resolve: resolve as (value: unknown) => void, reject });
      this.worker!.postMessage({ id, request });
    });
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }
}
