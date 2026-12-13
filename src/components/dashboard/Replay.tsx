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
export default function Replay({
  onClose,
  burst,
}: {
  onClose: () => void;
  burst: NonNullable<ChatStats["burst"]>;
}) {
  const [shown, setShown] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<Speed>("4");
  const scroller = useRef<HTMLDivElement>(null);
  const messages = burst.messages;

  useEffect(() => {
    if (!playing || shown >= messages.length) return;
    const realGap = messages[shown].ts - messages[shown - 1].ts;
    const delay = Math.min(
      2500,
      Math.max(220, (realGap || 15_000) / SPEEDS[speed] / 6),
    );
    const timer = setTimeout(() => setShown((value) => value + 1), delay);
    return () => clearTimeout(timer);
  }, [playing, shown, speed, messages]);

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [shown]);

  const current = messages[Math.max(0, shown - 1)];
  const done = shown >= messages.length;

  return (
    <Dialog
      open
      onClose={onClose}
      title="The busiest 10 minutes"
      description={`${formatInteger(burst.count)} messages · ${formatDate(burst.start)}, ${formatTime(burst.start)}–${formatTime(burst.end)}`}
    >
      <div className="flex h-[min(68dvh,600px)] flex-col">
        <div
          ref={scroller}
          className="bg-inset min-h-0 flex-1 overflow-y-auto px-3.5 py-4 sm:px-5"
        >
          {messages.slice(0, shown).map((message, position) => {
            const previous = messages[position - 1];
            return (
              <ChatBubble
                key={message.index}
                message={message}
                animate
                showHeader={!previous || previous.author !== message.author}
              />
            );
          })}
        </div>
        <input
          type="range"
          className="accent-primary mx-4 min-h-9 cursor-pointer"
          min={1}
          max={messages.length}
          value={shown}
          aria-label="Replay position"
          aria-valuetext={`Message ${shown} of ${messages.length}`}
          onChange={(event) => {
            setPlaying(false);
            setShown(event.target.valueAsNumber);
          }}
        />
        <div className="flex flex-col gap-2.5 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <div className="flex items-center gap-1.5">
              {done ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setShown(1);
                    setPlaying(true);
                  }}
                >
                  <RotateCcw />
                  Replay
                </Button>
              ) : (
                <Button size="sm" onClick={() => setPlaying((value) => !value)}>
                  {playing ? <Pause /> : <Play />}
                  {playing ? "Pause" : "Play"}
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShown(messages.length)}
                disabled={done}
              >
                Skip
              </Button>
            </div>
            <span className="text-muted-foreground tabular font-mono text-xs sm:hidden">
              {current ? formatTime(current.ts) : ""} · {shown}/
              {messages.length}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-muted-foreground tabular hidden font-mono text-xs sm:inline">
              {current ? formatTime(current.ts) : ""} · {shown}/
              {messages.length}
            </span>
            <Segmented
              label="Playback speed"
              value={speed}
              onChange={setSpeed}
              options={Object.keys(SPEEDS).map((key) => ({
                value: key as Speed,
                label: `${key}×`,
              }))}
            />
          </div>
        </div>
      </div>
    </Dialog>
  );
}
