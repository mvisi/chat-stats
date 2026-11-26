"use client";

import { ChevronLeft, ChevronRight, Download, Loader2, Pause, Play, Share2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { describePeakHour } from "@/lib/analysis/awards";
import type { ChatStats } from "@/lib/analysis/types";
import { canShareFiles, downloadNodeAsPng, shareNodeAsPng, slugify } from "@/lib/export";
import {
  formatCompact,
  formatDate,
  formatDecimal,
  formatDuration,
  formatHour,
  formatInteger,
  formatPercent,
  weekdayName,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import Logo from "../Logo";
import { Avatar } from "../ui/people";

const SLIDE_MS = 6500;

interface Slide {
  id: string;
  background: string;
  render: (active: boolean) => React.ReactNode;
}

const GRADIENTS = {
  emerald: "radial-gradient(120% 80% at 20% 0%, #1fd18f 0%, #0b7d52 45%, #052e20 100%)",
  indigo: "radial-gradient(120% 80% at 80% 0%, #7d6bff 0%, #3b2bb8 50%, #120c3d 100%)",
  sunset: "radial-gradient(120% 80% at 10% 10%, #ffb36b 0%, #f2622e 45%, #5a1408 100%)",
  rose: "radial-gradient(120% 80% at 90% 10%, #ff8fbf 0%, #d6337a 48%, #3d0820 100%)",
  ocean: "radial-gradient(120% 80% at 30% 0%, #4fc3ff 0%, #1767c9 48%, #061a3d 100%)",
  night: "radial-gradient(120% 80% at 50% 0%, #3b3b5c 0%, #15152b 55%, #050509 100%)",
  gold: "radial-gradient(120% 80% at 70% 0%, #ffd66b 0%, #d18b00 45%, #3d2600 100%)",
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useCountUp(target: number, active: boolean, duration = 1400) {
  const [value, setValue] = useState(() => (active && !prefersReducedMotion() ? 0 : target));
  useEffect(() => {
    if (!active || prefersReducedMotion()) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, duration]);
  return value;
}

function CountUp({ value, active, className }: { value: number; active: boolean; className?: string }) {
  const current = useCountUp(value, active);
  return <span className={cn("tabular", className)}>{formatInteger(current)}</span>;
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold tracking-[0.18em] text-white/70 uppercase">{children}</p>;
}

function Stagger({ children, delay = 0, active }: { children: React.ReactNode; delay?: number; active: boolean }) {
  return (
    <div className={cn(active && "animate-rise")} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function buildSlides(stats: ChatStats): Slide[] {
  const slides: Slide[] = [];
  const { totals, persons } = stats;
  const first = stats.range.first ?? 0;
  const last = stats.range.last ?? 0;
  const top = persons[0];
  const perDay = totals.messages / Math.max(1, totals.spanDays);
  const avgActiveDay = totals.perActiveDay;

  slides.push({
    id: "intro",
    background: GRADIENTS.emerald,
    render: (active) => (
      <div className="flex h-full flex-col justify-between">
        <Stagger active={active}>
          <Kicker>Chat Wrapped</Kicker>
        </Stagger>
        <div>
          <Stagger active={active} delay={120}>
            <h2 className="font-display text-[clamp(2.75rem,11vw,4.5rem)] leading-[0.95] tracking-tight text-balance break-words">{stats.title}</h2>
          </Stagger>
          <Stagger active={active} delay={260}>
            <p className="mt-5 text-lg text-white/80">
              {formatDate(first)} — {formatDate(last)}
            </p>
            <p className="mt-1 text-white/60">
              {persons.length} {persons.length === 1 ? "person" : "people"} · {formatInteger(totals.activeDays)} days of chatting
            </p>
          </Stagger>
        </div>
        <Stagger active={active} delay={400}>
          <p className="text-white/70">Tap to start →</p>
        </Stagger>
      </div>
    ),
  });

  slides.push({
    id: "messages",
    background: GRADIENTS.indigo,
    render: (active) => (
      <div className="flex h-full flex-col justify-center">
        <Kicker>Together you sent</Kicker>
        <CountUp value={totals.messages} active={active} className="mt-3 block text-[clamp(3.5rem,16vw,6rem)] leading-none font-semibold tracking-tighter" />
        <p className="mt-2 text-2xl font-medium">messages</p>
        <Stagger active={active} delay={700}>
          <div className="mt-10 space-y-3 text-lg text-white/80">
            <p>
              That&apos;s <b className="text-white">{formatDecimal(perDay)}</b> a day, every day.
            </p>
            <p>
              <b className="text-white">{formatCompact(totals.words)}</b> words —{" "}
              {totals.words >= 45_000 ? `${formatDecimal(totals.words / 90_000)} novels` : "a short story"} worth.
            </p>
            {totals.media > 0 ? (
              <p>
                <b className="text-white">{formatCompact(totals.media)}</b> photos, videos & voice notes.
              </p>
            ) : null}
          </div>
        </Stagger>
      </div>
    ),
  });

  if (top && persons.length > 1) {
    const podium = persons.slice(0, 3);
    slides.push({
      id: "main-character",
      background: GRADIENTS.sunset,
      render: (active) => (
        <div className="flex h-full flex-col justify-between">
          <div>
            <Kicker>The main character</Kicker>
            <Stagger active={active} delay={150}>
              <div className="mt-8 flex items-center gap-4">
                <Avatar name={top.name} size="xl" className="ring-white/40" />
                <div className="min-w-0">
                  <p className="truncate text-3xl font-semibold tracking-tight">{top.name}</p>
                  <p className="text-white/75">
                    {formatPercent(top.share)} of all messages
                  </p>
                </div>
              </div>
            </Stagger>
          </div>
          <Stagger active={active} delay={400}>
            <div className="flex h-56 items-end gap-3">
              {[podium[1], podium[0], podium[2]].map((person, index) =>
                person ? (
                  <div key={person.name} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <Avatar name={person.name} size="md" />
                    <p className="w-full truncate text-center text-xs text-white/80">{person.name.split(" ")[0]}</p>
                    <div
                      className="flex w-full items-start justify-center rounded-t-2xl bg-white/20 pt-2 text-lg font-semibold backdrop-blur"
                      style={{ height: `${[52, 72, 38][index]}%` }}
                    >
                      {[2, 1, 3][index]}
                    </div>
                  </div>
                ) : (
                  <div key={index} className="flex-1" />
                ),
              )}
            </div>
          </Stagger>
        </div>
      ),
    });
  }

  if (stats.peakDay) {
    const peak = stats.peakDay;
    slides.push({
      id: "peak-day",
      background: GRADIENTS.rose,
      render: (active) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker>Your busiest day ever</Kicker>
          <Stagger active={active} delay={150}>
            <p className="font-display mt-4 text-6xl leading-none">{weekdayName(new Date(peak.ts).getDay())},</p>
            <p className="font-display text-6xl leading-none italic">{formatDate(peak.ts)}</p>
          </Stagger>
          <Stagger active={active} delay={450}>
            <p className="mt-10 text-2xl">
              <CountUp value={peak.count} active={active} className="font-semibold" /> messages.
            </p>
            <p className="mt-2 text-lg text-white/75">
              {formatDecimal(peak.count / Math.max(1, avgActiveDay))}× a normal day. Something happened.
            </p>
          </Stagger>
        </div>
      ),
    });
  }

  const peakHour = stats.hourly.indexOf(Math.max(...stats.hourly));
  const nightOwl = stats.awards.find((award) => award.id === "night-owl");
  slides.push({
    id: "clock",
    background: GRADIENTS.night,
    render: (active) => (
      <div className="flex h-full flex-col justify-between">
        <div>
          <Kicker>The chat comes alive at</Kicker>
          <Stagger active={active} delay={150}>
            <p className="mt-4 text-[clamp(4rem,18vw,6.5rem)] leading-none font-semibold tracking-tighter">{formatHour(peakHour)}</p>
            <p className="mt-2 text-white/70">{describePeakHour(peakHour)} is prime time.</p>
          </Stagger>
        </div>
        <Stagger active={active} delay={350}>
          <div className="flex h-36 items-end gap-[3px]">
            {stats.hourly.map((value, hour) => (
              <span
                key={hour}
                className="flex-1 rounded-t-sm"
                style={{
                  height: `${Math.max(3, (value / Math.max(...stats.hourly)) * 100)}%`,
                  background: hour === peakHour ? "#fff" : hour < 5 ? "#8b7dff" : "rgba(255,255,255,0.35)",
                }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-white/60">
            <span>midnight</span>
            <span>noon</span>
            <span>11pm</span>
          </div>
          {nightOwl ? (
            <p className="mt-6 text-lg">
              🦉 Night owl: <b>{nightOwl.winner}</b>
              <span className="block text-sm text-white/70">{nightOwl.detail}</span>
            </p>
          ) : null}
        </Stagger>
      </div>
    ),
  });

  if (stats.topEmojis.length > 0) {
    const [favorite, ...rest] = stats.topEmojis;
    slides.push({
      id: "emoji",
      background: GRADIENTS.gold,
      render: (active) => (
        <div className="flex h-full flex-col justify-center text-center">
          <Kicker>Emoji of choice</Kicker>
          <Stagger active={active} delay={150}>
            <p className="mt-6 text-[9rem] leading-none drop-shadow-2xl">{favorite.emoji}</p>
            <p className="mt-4 text-xl">
              used <b>{formatInteger(favorite.count)}</b> times
            </p>
          </Stagger>
          <Stagger active={active} delay={500}>
            <div className="mt-10 flex justify-center gap-5">
              {rest.slice(0, 4).map((emoji) => (
                <span key={emoji.emoji} className="flex flex-col items-center">
                  <span className="text-5xl">{emoji.emoji}</span>
                  <span className="mt-1 text-xs text-white/70">{formatCompact(emoji.count)}</span>
                </span>
              ))}
            </div>
          </Stagger>
        </div>
      ),
    });
  }

  if (stats.topWords.length >= 5) {
    slides.push({
      id: "words",
      background: GRADIENTS.ocean,
      render: (active) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker>In your own words</Kicker>
          <ol className="mt-6 space-y-1">
            {stats.topWords.slice(0, 7).map((word, index) => (
              <li key={word.word} className={cn("flex items-baseline gap-4", active && "animate-rise")} style={{ animationDelay: `${150 + index * 90}ms` }}>
                <span className="tabular w-6 text-sm text-white/50">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold tracking-tight" style={{ fontSize: `${2.6 - index * 0.22}rem` }}>
                  {word.word}
                </span>
                <span className="tabular text-sm text-white/60">{formatCompact(word.count)}</span>
              </li>
            ))}
          </ol>
        </div>
      ),
    });
  }

  if (stats.duos[0]) {
    const duo = stats.duos[0];
    slides.push({
      id: "duo",
      background: GRADIENTS.indigo,
      render: (active) => (
        <div className="flex h-full flex-col justify-center text-center">
          <Kicker>Dynamic duo</Kicker>
          <Stagger active={active} delay={150}>
            <div className="mt-8 flex justify-center -space-x-4">
              <Avatar name={duo.a} size="xl" className="ring-4 ring-white/30" />
              <Avatar name={duo.b} size="xl" className="ring-4 ring-white/30" />
            </div>
            <p className="mt-6 text-3xl font-semibold tracking-tight text-balance">
              {duo.a.split(" ")[0]} & {duo.b.split(" ")[0]}
            </p>
          </Stagger>
          <Stagger active={active} delay={450}>
            <p className="mt-4 text-xl text-white/80">
              <CountUp value={duo.count} active={active} className="font-semibold text-white" /> replies to each other
            </p>
          </Stagger>
        </div>
      ),
    });
  }

  // Prefer a spread of winners so one person doesn't take every slot.
  const candidates = ["comedian", "speed", "killer", "starter", "essayist", "lurker", "double-texter", "emoji", "paparazzi", "interrogator", "early-bird"]
    .map((id) => stats.awards.find((award) => award.id === id))
    .filter((award): award is NonNullable<typeof award> => Boolean(award));
  const featured: typeof candidates = [];
  for (const award of candidates) {
    if (featured.length < 4 && !featured.some((entry) => entry.winner === award.winner)) featured.push(award);
  }
  for (const award of candidates) {
    if (featured.length < 4 && !featured.includes(award)) featured.push(award);
  }
  if (featured.length >= 2) {
    slides.push({
      id: "awards",
      background: GRADIENTS.sunset,
      render: (active) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker>And the awards go to</Kicker>
          <div className="mt-6 space-y-3">
            {featured.map((award, index) => (
              <div key={award.id} className={cn("flex items-center gap-4 rounded-2xl bg-white/12 p-4 backdrop-blur", active && "animate-rise")} style={{ animationDelay: `${150 + index * 160}ms` }}>
                <span className="text-4xl">{award.emoji}</span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold tracking-wider text-white/70 uppercase">{award.title}</p>
                  <p className="truncate text-lg font-semibold">{award.winner}</p>
                  <p className="truncate text-xs text-white/70">{award.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  if (stats.silences[0] && stats.silences[0].ms > 86_400_000) {
    const silence = stats.silences[0];
    slides.push({
      id: "silence",
      background: GRADIENTS.night,
      render: (active) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker>The great silence</Kicker>
          <Stagger active={active} delay={150}>
            <p className="font-display mt-4 text-7xl leading-none">{formatDuration(silence.ms)}</p>
            <p className="mt-4 text-lg text-white/75">
              of nothing, from {formatDate(silence.from)} to {formatDate(silence.to)}.
            </p>
          </Stagger>
          {silence.brokenBy ? (
            <Stagger active={active} delay={500}>
              <p className="mt-10 text-xl">
                Until <b>{silence.brokenBy}</b> broke it. 🫡
              </p>
            </Stagger>
          ) : null}
        </div>
      ),
    });
  }

  slides.push({
    id: "summary",
    background: GRADIENTS.emerald,
    render: () => (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between">
          <Kicker>Wrapped</Kicker>
          <span className="text-xs text-white/70">
            {formatDate(first)} – {formatDate(last)}
          </span>
        </div>
        <h2 className="font-display mt-3 text-4xl leading-tight break-words">{stats.title}</h2>
        <div className="mt-6 grid grid-cols-2 gap-3">
          {[
            ["Messages", formatCompact(totals.messages)],
            ["Words", formatCompact(totals.words)],
            ["Active days", formatCompact(totals.activeDays)],
            ["Peak hour", formatHour(peakHour)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white/12 p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-white/65 uppercase">{label}</p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight">{value}</p>
            </div>
          ))}
        </div>
        {top ? (
          <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/12 p-3.5">
            <Avatar name={top.name} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-wider text-white/65 uppercase">Main character</p>
              <p className="truncate font-semibold">{top.name}</p>
            </div>
            {stats.topEmojis[0] ? <span className="text-4xl">{stats.topEmojis[0].emoji}</span> : null}
          </div>
        ) : null}
        <ul className="mt-3 space-y-1.5 text-sm">
          {stats.awards.slice(1, 5).map((award) => (
            <li key={award.id} className="flex items-center gap-2 truncate">
              <span>{award.emoji}</span>
              <span className="text-white/70">{award.title}:</span>
              <span className="truncate font-semibold">{award.winner}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-white/70">
          <span className="flex items-center gap-2 [&_rect:first-child]:fill-white/20">
            <Logo compact />
            Chat Stats
          </span>
          <span>analysed privately, on-device</span>
        </div>
      </div>
    ),
  });

  return slides;
}

export default function Wrapped({ onClose, stats }: { onClose: () => void; stats: ChatStats }) {
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [canShare] = useState(canShareFiles);
  const cardRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const next = useCallback(() => setIndex((value) => Math.min(slides.length - 1, value + 1)), [slides.length]);
  const previous = useCallback(() => setIndex((value) => Math.max(0, value - 1)), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") previous();
      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, next, previous]);

  const slide = slides[index];
  const last = index === slides.length - 1;
  const filename = `${slugify(stats.title)}-wrapped-${slide.id}.png`;

  const capture = async (mode: "download" | "share") => {
    if (!cardRef.current) return;
    setBusy(true);
    setPaused(true);
    try {
      if (mode === "share") await shareNodeAsPng(cardRef.current, filename, `${stats.title} — Wrapped`);
      else await downloadNodeAsPng(cardRef.current, filename);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label="Chat Wrapped">
      <button type="button" onClick={onClose} aria-label="Close Wrapped" className="absolute top-4 right-4 z-20 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20">
        <X className="size-5" />
      </button>

      <div className="flex items-center gap-6">
        <button type="button" onClick={previous} disabled={index === 0} aria-label="Previous slide" className="hidden rounded-full bg-white/10 p-3 text-white hover:bg-white/20 disabled:opacity-30 md:block">
          <ChevronLeft className="size-5" />
        </button>

        <div
          ref={cardRef}
          className="relative aspect-[9/16] h-[min(calc(100dvh-7.5rem),820px)] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-[28px] text-white shadow-2xl select-none"
          style={{ background: slide.background }}
          onPointerDown={() => {
            held.current = false;
            holdTimer.current = setTimeout(() => {
              held.current = true;
              setPaused(true);
            }, 250);
          }}
          onPointerUp={(event) => {
            if (holdTimer.current) clearTimeout(holdTimer.current);
            if (held.current) {
              setPaused(false);
              return;
            }
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX - rect.left < rect.width * 0.3) previous();
            else next();
          }}
        >
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-white/10 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-black/20 blur-3xl" />

          <div data-no-capture className="absolute inset-x-4 top-4 z-10 flex gap-1.5">
            {slides.map((entry, position) => (
              <span key={entry.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  key={position === index ? `active-${index}` : entry.id}
                  className="block h-full bg-white"
                  style={
                    position < index
                      ? { width: "100%" }
                      : position === index
                        ? { width: "100%", transformOrigin: "left", animation: last ? undefined : `wrapped-progress ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running", transform: last ? "none" : undefined }
                        : { width: 0 }
                  }
                  onAnimationEnd={position === index ? next : undefined}
                />
              </span>
            ))}
          </div>

          <div key={slide.id} className="relative h-full px-7 pt-14 pb-8">
            {slide.render(true)}
          </div>
        </div>

        <button type="button" onClick={next} disabled={last} aria-label="Next slide" className="hidden rounded-full bg-white/10 p-3 text-white hover:bg-white/20 disabled:opacity-30 md:block">
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Play" : "Pause"} className="rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20">
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
        <button type="button" onClick={() => capture("download")} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          Save slide
        </button>
        {canShare ? (
          <button type="button" onClick={() => capture("share")} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold text-white hover:bg-white/25 disabled:opacity-60">
            <Share2 className="size-4" />
            Share
          </button>
        ) : null}
      </div>

      <style>{`@keyframes wrapped-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }`}</style>
    </div>
  );
}
