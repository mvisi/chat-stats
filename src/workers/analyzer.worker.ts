/// <reference lib="webworker" />
import { createHandler } from "./handler";
import type { WorkerEnvelope, WorkerRequest } from "./protocol";

const handle = createHandler();

self.addEventListener("message", (event: MessageEvent<{ id: number; request: WorkerRequest }>) => {
  const { id, request } = event.data;
  let envelope: WorkerEnvelope;

  try {
    envelope = { id, ok: true, result: handle(request) };
  } catch (error) {
    envelope = { id, ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  self.postMessage(envelope);
});
