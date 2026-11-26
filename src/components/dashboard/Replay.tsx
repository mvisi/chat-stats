"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChatStats } from "@/lib/analysis/types";
import { formatDate, formatInteger, formatTime } from "@/lib/format";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Segmented } from "../ui/segmented";
import ChatBubble from "./ChatBubble";

const SPEEDS = { "1": 1, "4": 4, "16": 16 } as const;
type Speed = keyof typeof SPEEDS;

/**
 * Plays the busiest 10-minute window back at (scaled) real-time pace, so you
 * can feel how fast the chat was actually moving.
 */
export default function Replay({ onClose, burst }: { onClose: () => void; burst: NonNullable<ChatStats["burst"]> }) {
  const [shown, setShown] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<Speed>("4");
  const scroller = useRef<HTMLDivElement>(null);
  const messages = burst.messages;

  useEffect(() => {
    if (!playing || shown >= messages.length) return;
    const realGap = messages[shown].ts - messages[shown - 1].ts;
    // Exports have minute precision, so spread same-minute messages evenly.
    const delay = Math.min(2500, Math.max(220, (realGap || 15_000) / SPEEDS[speed] / 6));
    const timer = setTimeout(() => setShown((value) => value + 1), delay);
    return () => clearTimeout(timer);
  }, [playing, shown, speed, messages]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [shown]);

  const current = messages[Math.max(0, shown - 1)];
  const done = shown >= messages.length;

  return (
    <Dialog
      open
      onClose={onClose}
      title="Replay: the most chaotic 10 minutes"
      description={`${formatInteger(burst.count)} messages · ${formatDate(burst.start)}, ${formatTime(burst.start)}–${formatTime(burst.end)}`}
    >
      <div className="flex h-[min(70dvh,640px)] flex-col">
        <div ref={scroller} className="bg-inset min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5">
          {messages.slice(0, shown).map((message, position) => {
            const previous = messages[position - 1];
            return <ChatBubble key={message.index} message={message} animate showHeader={!previous || previous.author !== message.author} />;
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
          <div className="flex items-center gap-2">
            {done ? (
              <Button size="sm" onClick={() => { setShown(1); setPlaying(true); }}>
                <RotateCcw />
                Replay
              </Button>
            ) : (
              <Button size="sm" onClick={() => setPlaying((value) => !value)}>
                {playing ? <Pause /> : <Play />}
                {playing ? "Pause" : "Play"}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setShown(messages.length)} disabled={done}>
              Skip to end
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground tabular text-xs">
              {current ? formatTime(current.ts) : ""} · {shown}/{messages.length}
            </span>
            <Segmented
              label="Playback speed"
              value={speed}
              onChange={setSpeed}
              options={Object.keys(SPEEDS).map((key) => ({ value: key as Speed, label: `${key}×` }))}
            />
          </div>
        </div>
        <div className="bg-secondary h-1">
          <div className="bg-primary h-full transition-[width]" style={{ width: `${(shown / Math.max(1, messages.length)) * 100}%` }} />
        </div>
      </div>
    </Dialog>
  );
}
