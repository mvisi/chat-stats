"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReplayMessage } from "@/lib/analysis/types";
import { dayKey, formatDate } from "@/lib/format";
import { useAnalyzer } from "../App";
import { Dialog } from "../ui/dialog";
import ChatBubble from "./ChatBubble";

export default function MessageContext({ index, onClose }: { index: number | null; onClose: () => void }) {
  const analyzer = useAnalyzer();
  const [loaded, setLoaded] = useState<{ index: number; messages: ReplayMessage[] } | null>(null);
  const messages = loaded && loaded.index === index ? loaded.messages : null;
  const targetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (index === null) return;
    let cancelled = false;
    analyzer.request({ type: "context", index, radius: 30 }).then((result) => !cancelled && setLoaded({ index, messages: result }));
    return () => {
      cancelled = true;
    };
  }, [analyzer, index]);

  useEffect(() => {
    if (messages) targetRef.current?.scrollIntoView({ block: "center" });
  }, [messages]);

  const target = messages?.find((message) => message.index === index);

  return (
    <Dialog open={index !== null} onClose={onClose} title="In context" description={target ? formatDate(target.ts) : undefined}>
      <div className="bg-inset min-h-64 px-3 py-4 sm:px-5">
        {!messages ? (
          <div className="text-muted-foreground flex h-64 items-center justify-center">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : (
          messages.map((message, position) => {
            const previous = messages[position - 1];
            const newDay = !previous || dayKey(previous.ts) !== dayKey(message.ts);
            return (
              <div key={message.index} ref={message.index === index ? targetRef : undefined}>
                {newDay ? (
                  <div className="text-muted-foreground my-3 text-center text-[11px] font-medium">{formatDate(message.ts)}</div>
                ) : null}
                <ChatBubble message={message} highlight={message.index === index} showHeader={newDay || previous?.author !== message.author || message.ts - previous.ts > 600_000} />
              </div>
            );
          })
        )}
      </div>
    </Dialog>
  );
}
