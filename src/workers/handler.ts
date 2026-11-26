import { analyze } from "@/lib/analysis/analyze";
import { messageContext, searchChat, trackTerms } from "@/lib/analysis/search";
import { DEMO_TITLE, generateDemoChat } from "@/lib/chat/demo";
import { parseChat } from "@/lib/chat/parse";
import type { ParsedChat } from "@/lib/chat/types";
import type { LoadSummary, WorkerRequest } from "./protocol";

/**
 * All heavy lifting lives here. The worker keeps the parsed chat in memory so
 * the UI thread only ever receives compact, pre-aggregated results.
 */
export function createHandler() {
  let chat: ParsedChat | null = null;

  const summarize = (parsed: ParsedChat): LoadSummary => ({
    title: parsed.title,
    source: parsed.source,
    messageCount: parsed.messages.length,
    skipped: parsed.skipped,
  });

  const requireChat = () => {
    if (!chat) throw new Error("No chat loaded.");
    return chat;
  };

  return (request: WorkerRequest): unknown => {
    switch (request.type) {
      case "load":
        chat = parseChat(request.file, request.containerName);
        return summarize(chat);
      case "demo": {
        chat = parseChat({ name: "demo.txt", content: generateDemoChat(request.seed ?? 7) });
        chat = { ...chat, title: DEMO_TITLE, source: "demo" };
        return summarize(chat);
      }
      case "analyze":
        return analyze(requireChat(), request.filter);
      case "search":
        return searchChat(requireChat(), request.options, request.filter);
      case "trend":
        return trackTerms(requireChat(), request.terms, request.filter);
      case "context":
        return messageContext(requireChat(), request.index, request.radius);
    }
  };
}
