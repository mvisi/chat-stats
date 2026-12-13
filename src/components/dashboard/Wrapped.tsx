"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pause,
  Play,
  Share2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { describePeakHour } from "@/lib/analysis/awards";
import type { ChatStats } from "@/lib/analysis/types";
import {
  canShareFiles,
  downloadNodeAsPng,
  shareNodeAsPng,
  slugify,
} from "@/lib/export";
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
import { Chorus } from "../Chorus";
import Logo from "../Logo";
import { Avatar } from "../ui/people";

const SLIDE_MS = 6500;

interface SlideTheme {
  bg: string;
  ink: string;
  muted: string;
  surface: string;
  border: string;
  accent: string;
  track: string;
}

/** Flat editorial poster palettes — zero gradients. */
const THEMES: Record<string, SlideTheme> = {
  charcoal: {
    bg: "#1a1930",
    ink: "#f1f5f9",
    muted: "rgba(241, 245, 249, 0.64)",
    surface: "rgba(241, 245, 249, 0.08)",
    border: "rgba(241, 245, 249, 0.14)",
    accent: "#ffd452",
    track: "rgba(241, 245, 249, 0.22)",
  },
  terracotta: {
    bg: "#404fea",
    ink: "#ffffff",
    muted: "rgba(255, 255, 255, 0.78)",
    surface: "rgba(255, 255, 255, 0.12)",
    border: "rgba(255, 255, 255, 0.22)",
    accent: "#ffffff",
    track: "rgba(255, 255, 255, 0.28)",
  },
  ivory: {
    bg: "#fff1bf",
    ink: "#0f1419",
    muted: "rgba(15, 20, 25, 0.6)",
    surface: "rgba(15, 20, 25, 0.05)",
    border: "rgba(15, 20, 25, 0.12)",
    accent: "#404fea",
    track: "rgba(15, 20, 25, 0.18)",
  },
  forest: {
    bg: "#521f48",
    ink: "#ecfdf5",
    muted: "rgba(236, 253, 245, 0.7)",
    surface: "rgba(236, 253, 245, 0.09)",
    border: "rgba(236, 253, 245, 0.16)",
    accent: "#ffa4c8",
    track: "rgba(236, 253, 245, 0.24)",
  },
  slate: {
    bg: "#132238",
    ink: "#f1f5f9",
    muted: "rgba(241, 245, 249, 0.7)",
    surface: "rgba(241, 245, 249, 0.09)",
    border: "rgba(241, 245, 249, 0.16)",
    accent: "#60a5fa",
    track: "rgba(241, 245, 249, 0.24)",
  },
  plum: {
    bg: "#1e3a8a",
    ink: "#f8fafc",
    muted: "rgba(248, 250, 252, 0.74)",
    surface: "rgba(248, 250, 252, 0.1)",
    border: "rgba(248, 250, 252, 0.18)",
    accent: "#93c5fd",
    track: "rgba(248, 250, 252, 0.26)",
  },
  ochre: {
    bg: "#1b2430",
    ink: "#f8fafc",
    muted: "rgba(248, 250, 252, 0.7)",
    surface: "rgba(248, 250, 252, 0.09)",
    border: "rgba(248, 250, 252, 0.16)",
    accent: "#facc15",
    track: "rgba(248, 250, 252, 0.24)",
  },
};

interface Slide {
  id: string;
  theme: SlideTheme;
  render: (active: boolean, theme: SlideTheme) => React.ReactNode;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function useCountUp(target: number, active: boolean, duration = 1200) {
  const [value, setValue] = useState(() =>
    active && !prefersReducedMotion() ? 0 : target,
  );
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

function CountUp({
  value,
  active,
  className,
}: {
  value: number;
  active: boolean;
  className?: string;
}) {
  const current = useCountUp(value, active);
  return (
    <span className={cn("tabular", className)}>{formatInteger(current)}</span>
  );
}

function Kicker({
  children,
  color,
}: {
  children: React.ReactNode;
  color: string;
}) {
  return (
    <p
      className="font-mono text-[11px] font-medium tracking-[0.16em] uppercase"
      style={{ color }}
    >
      {children}
    </p>
  );
}

function Stagger({
  children,
  delay = 0,
  active,
}: {
  children: React.ReactNode;
  delay?: number;
  active: boolean;
}) {
  return (
    <div
      className={cn(active && "animate-rise")}
      style={{ animationDelay: `${delay}ms` }}
    >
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
    theme: THEMES.charcoal,
    render: (active, theme) => (
      <div className="flex h-full flex-col justify-between">
        <Stagger active={active}>
          <Kicker color={theme.accent}>Chat Wrapped</Kicker>
        </Stagger>
        <div>
          <div className="mx-auto mb-5 w-[min(68%,28dvh)]">
            <Chorus compact />
          </div>
          <Stagger active={active} delay={100}>
            <h2 className="font-display text-[clamp(2.25rem,9vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-balance break-words">
              {stats.title}
            </h2>
          </Stagger>
          <Stagger active={active} delay={220}>
            <div
              className="mt-5 border-t pt-4"
              style={{ borderColor: theme.border }}
            >
              <p className="text-base" style={{ color: theme.ink }}>
                {formatDate(first)} — {formatDate(last)}
              </p>
              <p className="mt-1 text-sm" style={{ color: theme.muted }}>
                {persons.length} {persons.length === 1 ? "person" : "people"} ·{" "}
                {formatInteger(totals.activeDays)} active days
              </p>
            </div>
          </Stagger>
        </div>
        <Stagger active={active} delay={340}>
          <p className="text-sm" style={{ color: theme.muted }}>
            Tap right to continue →
          </p>
        </Stagger>
      </div>
    ),
  });

  slides.push({
    id: "messages",
    theme: THEMES.ivory,
    render: (active, theme) => (
      <div className="flex h-full flex-col justify-center">
        <Kicker color={theme.accent}>Together you sent</Kicker>
        <CountUp
          value={totals.messages}
          active={active}
          className="font-display mt-3 block text-[clamp(3rem,13vw,4.75rem)] leading-none font-bold tracking-[-0.04em]"
        />
        <p className="mt-1.5 text-xl font-medium">messages</p>
        <Stagger active={active} delay={550}>
          <div
            className="mt-8 space-y-2.5 border-t pt-5 text-base"
            style={{ borderColor: theme.border, color: theme.muted }}
          >
            <p>
              <strong style={{ color: theme.ink }}>
                {formatDecimal(perDay)}
              </strong>{" "}
              a day, every day.
            </p>
            <p>
              <strong style={{ color: theme.ink }}>
                {formatCompact(totals.words)}
              </strong>{" "}
              words —{" "}
              {totals.words >= 45_000
                ? `${formatDecimal(totals.words / 90_000)} novels`
                : "a short story"}{" "}
              worth.
            </p>
            {totals.media > 0 ? (
              <p>
                <strong style={{ color: theme.ink }}>
                  {formatCompact(totals.media)}
                </strong>{" "}
                photos, videos &amp; voice notes.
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
      theme: THEMES.terracotta,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-between">
          <div>
            <Kicker color={theme.muted}>The main character</Kicker>
            <Stagger active={active} delay={120}>
              <div className="mt-6 flex items-center gap-3.5">
                <Avatar name={top.name} size="lg" className="ring-white/30" />
                <div className="min-w-0">
                  <p className="font-display truncate text-2xl leading-tight font-semibold tracking-[-0.025em]">
                    {top.name}
                  </p>
                  <p className="text-sm" style={{ color: theme.muted }}>
                    {formatPercent(top.share)} of all messages
                  </p>
                </div>
              </div>
            </Stagger>
          </div>
          <Stagger active={active} delay={340}>
            <div className="flex h-48 items-end gap-2.5 sm:h-52">
              {[podium[1], podium[0], podium[2]].map((person, index) =>
                person ? (
                  <div
                    key={person.name}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <Avatar name={person.name} size="sm" />
                    <p
                      className="w-full truncate text-center text-xs"
                      style={{ color: theme.muted }}
                    >
                      {person.name.split(" ")[0]}
                    </p>
                    <div
                      className="flex w-full items-start justify-center rounded-t-xl border-x border-t pt-2 font-mono text-base font-medium"
                      style={{
                        height: `${[52, 74, 38][index]}%`,
                        background: theme.surface,
                        borderColor: theme.border,
                      }}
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
      theme: THEMES.plum,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker color={theme.accent}>Busiest day ever</Kicker>
          <Stagger active={active} delay={120}>
            <p className="font-display mt-4 text-[clamp(2.25rem,10vw,3.25rem)] leading-[1.06] font-semibold tracking-[-0.03em]">
              {weekdayName(new Date(peak.ts).getDay())},
            </p>
            <p
              className="font-display text-[clamp(2.25rem,10vw,3.25rem)] leading-[1.06] font-semibold tracking-[-0.03em]"
              style={{ color: theme.accent }}
            >
              {formatDate(peak.ts)}
            </p>
          </Stagger>
          <Stagger active={active} delay={380}>
            <div
              className="mt-8 border-t pt-5"
              style={{ borderColor: theme.border }}
            >
              <p className="text-2xl">
                <CountUp
                  value={peak.count}
                  active={active}
                  className="font-semibold"
                />{" "}
                messages
              </p>
              <p className="mt-1.5 text-base" style={{ color: theme.muted }}>
                {formatDecimal(peak.count / Math.max(1, avgActiveDay))}× an
                average day.
              </p>
            </div>
          </Stagger>
        </div>
      ),
    });
  }

  const peakHour = stats.hourly.indexOf(Math.max(...stats.hourly));
  const nightOwl = stats.awards.find((award) => award.id === "night-owl");
  slides.push({
    id: "clock",
    theme: THEMES.slate,
    render: (active, theme) => (
      <div className="flex h-full flex-col justify-between">
        <div>
          <Kicker color={theme.accent}>Peak activity</Kicker>
          <Stagger active={active} delay={120}>
            <p className="font-display mt-3 text-[clamp(3rem,13vw,4.75rem)] leading-none font-bold tracking-[-0.04em]">
              {formatHour(peakHour)}
            </p>
            <p className="mt-2 text-sm" style={{ color: theme.muted }}>
              {describePeakHour(peakHour)} is prime time.
            </p>
          </Stagger>
        </div>
        <Stagger active={active} delay={300}>
          <div className="flex h-32 items-end gap-[3px]">
            {stats.hourly.map((value, hour) => (
              <span
                key={hour}
                className="flex-1 rounded-t-[2px]"
                style={{
                  height: `${Math.max(4, (value / Math.max(...stats.hourly, 1)) * 100)}%`,
                  background: hour === peakHour ? theme.accent : theme.track,
                }}
              />
            ))}
          </div>
          <div
            className="mt-1.5 flex justify-between font-mono text-[10px]"
            style={{ color: theme.muted }}
          >
            <span>12am</span>
            <span>12pm</span>
            <span>11pm</span>
          </div>
          {nightOwl ? (
            <div
              className="mt-5 rounded-xl border p-3.5 text-sm"
              style={{ background: theme.surface, borderColor: theme.border }}
            >
              <p className="font-medium">🦉 Night owl · {nightOwl.winner}</p>
              <p className="mt-0.5 text-xs" style={{ color: theme.muted }}>
                {nightOwl.detail}
              </p>
            </div>
          ) : null}
        </Stagger>
      </div>
    ),
  });

  if (stats.topEmojis.length > 0) {
    const [favorite, ...rest] = stats.topEmojis;
    slides.push({
      id: "emoji",
      theme: THEMES.ochre,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-center text-center">
          <Kicker color={theme.accent}>Emoji of choice</Kicker>
          <Stagger active={active} delay={120}>
            <p className="mt-5 text-[clamp(5rem,22vw,7.5rem)] leading-none">
              {favorite.emoji}
            </p>
            <p className="mt-4 text-lg">
              used <strong>{formatInteger(favorite.count)}</strong> times
            </p>
          </Stagger>
          <Stagger active={active} delay={400}>
            <div className="mt-8 flex justify-center gap-4 sm:gap-5">
              {rest.slice(0, 4).map((emoji) => (
                <span key={emoji.emoji} className="flex flex-col items-center">
                  <span className="text-3xl sm:text-4xl">{emoji.emoji}</span>
                  <span
                    className="tabular mt-1 text-xs"
                    style={{ color: theme.muted }}
                  >
                    {formatCompact(emoji.count)}
                  </span>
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
      theme: THEMES.forest,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker color={theme.accent}>In your own words</Kicker>
          <ol className="mt-5 space-y-1.5">
            {stats.topWords.slice(0, 7).map((word, index) => (
              <li
                key={word.word}
                className={cn(
                  "flex items-baseline gap-3",
                  active && "animate-rise",
                )}
                style={{ animationDelay: `${120 + index * 75}ms` }}
              >
                <span
                  className="tabular w-5 font-mono text-xs"
                  style={{ color: theme.muted }}
                >
                  0{index + 1}
                </span>
                <span
                  className="font-display min-w-0 flex-1 truncate font-semibold tracking-[-0.02em]"
                  style={{
                    fontSize: `clamp(1.2rem, ${2.1 - index * 0.16}rem, ${2.15 - index * 0.16}rem)`,
                  }}
                >
                  {word.word}
                </span>
                <span
                  className="tabular font-mono text-xs"
                  style={{ color: theme.muted }}
                >
                  {formatCompact(word.count)}
                </span>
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
      theme: THEMES.ivory,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-center text-center">
          <Kicker color={theme.accent}>Dynamic duo</Kicker>
          <Stagger active={active} delay={120}>
            <div className="mt-7 flex justify-center -space-x-3">
              <Avatar name={duo.a} size="xl" />
              <Avatar name={duo.b} size="xl" />
            </div>
            <p className="font-display mt-5 text-[clamp(1.85rem,7.5vw,2.5rem)] leading-tight font-semibold tracking-[-0.03em] text-balance">
              {duo.a.split(" ")[0]} &amp; {duo.b.split(" ")[0]}
            </p>
          </Stagger>
          <Stagger active={active} delay={360}>
            <p className="mt-3 text-lg" style={{ color: theme.muted }}>
              <CountUp
                value={duo.count}
                active={active}
                className="font-medium text-current"
              />{" "}
              replies exchanged
            </p>
          </Stagger>
        </div>
      ),
    });
  }

  const candidates = [
    "comedian",
    "speed",
    "killer",
    "starter",
    "essayist",
    "lurker",
    "double-texter",
    "emoji",
    "paparazzi",
    "interrogator",
    "early-bird",
  ]
    .map((id) => stats.awards.find((award) => award.id === id))
    .filter((award): award is NonNullable<typeof award> => Boolean(award));
  const featured: typeof candidates = [];
  for (const award of candidates) {
    if (
      featured.length < 4 &&
      !featured.some((entry) => entry.winner === award.winner)
    )
      featured.push(award);
  }
  for (const award of candidates) {
    if (featured.length < 4 && !featured.includes(award)) featured.push(award);
  }
  if (featured.length >= 2) {
    slides.push({
      id: "awards",
      theme: THEMES.charcoal,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker color={theme.accent}>Superlatives</Kicker>
          <div className="mt-5 space-y-2.5">
            {featured.map((award, index) => (
              <div
                key={award.id}
                className={cn(
                  "flex items-center gap-3.5 rounded-xl border p-3.5",
                  active && "animate-rise",
                )}
                style={{
                  animationDelay: `${120 + index * 120}ms`,
                  background: theme.surface,
                  borderColor: theme.border,
                }}
              >
                <span className="shrink-0 text-3xl">{award.emoji}</span>
                <div className="min-w-0">
                  <p
                    className="font-mono text-[10px] tracking-[0.12em] uppercase"
                    style={{ color: theme.muted }}
                  >
                    {award.title}
                  </p>
                  <p className="truncate text-base font-medium">
                    {award.winner}
                  </p>
                  <p
                    className="truncate text-xs"
                    style={{ color: theme.muted }}
                  >
                    {award.detail}
                  </p>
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
      theme: THEMES.slate,
      render: (active, theme) => (
        <div className="flex h-full flex-col justify-center">
          <Kicker color={theme.accent}>The great silence</Kicker>
          <Stagger active={active} delay={120}>
            <p className="font-display mt-3 text-[clamp(2.75rem,12vw,4.25rem)] leading-none font-bold tracking-[-0.04em]">
              {formatDuration(silence.ms)}
            </p>
            <p className="mt-3 text-base" style={{ color: theme.muted }}>
              of quiet, from {formatDate(silence.from)} to{" "}
              {formatDate(silence.to)}.
            </p>
          </Stagger>
          {silence.brokenBy ? (
            <Stagger active={active} delay={400}>
              <p
                className="mt-8 border-t pt-4 text-lg"
                style={{ borderColor: theme.border }}
              >
                Broken by <strong>{silence.brokenBy}</strong>.
              </p>
            </Stagger>
          ) : null}
        </div>
      ),
    });
  }

  slides.push({
    id: "summary",
    theme: THEMES.charcoal,
    render: (_active, theme) => (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2">
          <Kicker color={theme.accent}>Wrapped</Kicker>
          <span
            className="font-mono text-[11px]"
            style={{ color: theme.muted }}
          >
            {formatDate(first)} – {formatDate(last)}
          </span>
        </div>
        <h2 className="font-display mt-2.5 text-2xl leading-tight font-semibold tracking-[-0.03em] break-words sm:text-3xl">
          {stats.title}
        </h2>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {[
            ["Messages", formatCompact(totals.messages)],
            ["Words", formatCompact(totals.words)],
            ["Active days", formatCompact(totals.activeDays)],
            ["Peak hour", formatHour(peakHour)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border p-3"
              style={{ background: theme.surface, borderColor: theme.border }}
            >
              <p
                className="font-mono text-[10px] tracking-[0.1em] uppercase"
                style={{ color: theme.muted }}
              >
                {label}
              </p>
              <p className="tabular mt-0.5 text-xl font-medium tracking-tight">
                {value}
              </p>
            </div>
          ))}
        </div>
        {top ? (
          <div
            className="mt-2.5 flex items-center gap-3 rounded-xl border p-3"
            style={{ background: theme.surface, borderColor: theme.border }}
          >
            <Avatar name={top.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p
                className="font-mono text-[10px] tracking-[0.1em] uppercase"
                style={{ color: theme.muted }}
              >
                Main character
              </p>
              <p className="truncate text-sm font-medium">{top.name}</p>
            </div>
            {stats.topEmojis[0] ? (
              <span className="text-3xl">{stats.topEmojis[0].emoji}</span>
            ) : null}
          </div>
        ) : null}
        <ul className="mt-3 space-y-1 text-xs sm:text-sm">
          {stats.awards.slice(1, 5).map((award) => (
            <li key={award.id} className="flex items-center gap-2 truncate">
              <span>{award.emoji}</span>
              <span style={{ color: theme.muted }}>{award.title}:</span>
              <span className="truncate font-medium">{award.winner}</span>
            </li>
          ))}
        </ul>
        <div
          className="mt-auto flex items-center justify-between border-t pt-3 text-[11px]"
          style={{ borderColor: theme.border, color: theme.muted }}
        >
          <span className="flex items-center gap-2">
            <Logo compact />
            Chat Stats
          </span>
          <span>on-device analytics</span>
        </div>
      </div>
    ),
  });

  return slides;
}

export default function Wrapped({
  onClose,
  stats,
}: {
  onClose: () => void;
  stats: ChatStats;
}) {
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const startX = useRef(0);
  const wasPaused = useRef(false);
  const [busy, setBusy] = useState(false);
  const [canShare] = useState(canShareFiles);
  const cardRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const next = useCallback(
    () => setIndex((value) => Math.min(slides.length - 1, value + 1)),
    [slides.length],
  );
  const previous = useCallback(
    () => setIndex((value) => Math.max(0, value - 1)),
    [],
  );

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
      if (mode === "share")
        await shareNodeAsPng(
          cardRef.current,
          filename,
          `${stats.title} — Wrapped`,
        );
      else await downloadNodeAsPng(cardRef.current, filename);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/92 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Chat Wrapped"
    >
      <div className="flex h-dvh w-full flex-col items-center justify-center sm:h-auto sm:w-auto sm:flex-row sm:gap-5">
        <button
          type="button"
          onClick={previous}
          disabled={index === 0}
          aria-label="Previous slide"
          className="hidden size-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-25 md:inline-flex"
        >
          <ChevronLeft className="size-5" />
        </button>

        {/* Story frame: full-bleed on mobile, crisp 9:16 editorial poster on desktop */}
        <div
          ref={cardRef}
          className="relative flex h-dvh w-full flex-col overflow-hidden select-none sm:aspect-[9/16] sm:h-[min(calc(100dvh-7.5rem),780px)] sm:w-auto sm:max-w-[calc(100vw-2rem)] sm:rounded-2xl sm:border sm:border-white/12"
          style={{ backgroundColor: slide.theme.bg, color: slide.theme.ink }}
        >
          {/* Progress segments */}
          <div
            data-no-capture
            className="flex gap-1 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4"
          >
            {slides.map((entry, position) => (
              <span
                key={entry.id}
                className="h-[2.5px] flex-1 overflow-hidden rounded-full"
                style={{ backgroundColor: slide.theme.track }}
              >
                <span
                  key={position === index ? `active-${index}` : entry.id}
                  className="story-progress block h-full"
                  style={
                    position < index
                      ? { width: "100%", backgroundColor: slide.theme.ink }
                      : position === index
                        ? {
                            width: "100%",
                            backgroundColor: slide.theme.ink,
                            transformOrigin: "left",
                            animation: last
                              ? undefined
                              : `wrapped-progress ${SLIDE_MS}ms linear forwards`,
                            animationPlayState: paused ? "paused" : "running",
                            transform: last ? "none" : undefined,
                          }
                        : { width: 0, backgroundColor: slide.theme.ink }
                  }
                  onAnimationEnd={position === index ? next : undefined}
                />
              </span>
            ))}
          </div>

          {/* Non-overlapping top controls */}
          <div
            data-no-capture
            className="flex items-center justify-between px-4 pt-3 pb-1"
          >
            <span
              className="font-mono text-[11px]"
              style={{ color: slide.theme.muted }}
            >
              {index + 1} / {slides.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Play" : "Pause"}
                className="inline-flex size-9 items-center justify-center rounded-lg transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: slide.theme.surface,
                  color: slide.theme.ink,
                }}
              >
                {paused ? (
                  <Play className="size-4" />
                ) : (
                  <Pause className="size-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Wrapped"
                className="inline-flex size-9 items-center justify-center rounded-lg transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: slide.theme.surface,
                  color: slide.theme.ink,
                }}
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Interactive slide canvas */}
          <div
            key={slide.id}
            className="min-h-0 flex-1 touch-pan-y overflow-auto px-6 pt-4 pb-6 sm:px-7 sm:pb-7"
            onPointerCancel={() => {
              if (holdTimer.current) clearTimeout(holdTimer.current);
              if (held.current) setPaused(wasPaused.current);
            }}
            onPointerDown={(event) => {
              startX.current = event.clientX;
              wasPaused.current = paused;
              event.currentTarget.setPointerCapture(event.pointerId);
              held.current = false;
              holdTimer.current = setTimeout(() => {
                held.current = true;
                setPaused(true);
              }, 240);
            }}
            onPointerUp={(event) => {
              if (holdTimer.current) clearTimeout(holdTimer.current);
              if (held.current) setPaused(wasPaused.current);
              const delta = event.clientX - startX.current;
              if (Math.abs(delta) > 38) {
                if (delta < 0) next();
                else previous();
                return;
              }
              if (held.current) return;
              const rect = event.currentTarget.getBoundingClientRect();
              if (event.clientX - rect.left < rect.width * 0.32) previous();
              else next();
            }}
          >
            {slide.render(true, slide.theme)}
          </div>

          {/* Mobile integrated bottom action bar */}
          <div
            data-no-capture
            className="flex items-center justify-between gap-2 border-t px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:hidden"
            style={{ borderColor: slide.theme.border }}
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={previous}
                disabled={index === 0}
                aria-label="Previous slide"
                className="inline-flex size-10 items-center justify-center rounded-lg disabled:opacity-30"
                style={{
                  backgroundColor: slide.theme.surface,
                  color: slide.theme.ink,
                }}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={next}
                disabled={last}
                aria-label="Next slide"
                className="inline-flex size-10 items-center justify-center rounded-lg disabled:opacity-30"
                style={{
                  backgroundColor: slide.theme.surface,
                  color: slide.theme.ink,
                }}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => capture("download")}
                disabled={busy}
                className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium disabled:opacity-60"
                style={{
                  backgroundColor: slide.theme.ink,
                  color: slide.theme.bg,
                }}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                Save
              </button>
              {canShare ? (
                <button
                  type="button"
                  onClick={() => capture("share")}
                  disabled={busy}
                  className="inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium disabled:opacity-60"
                  style={{
                    backgroundColor: slide.theme.surface,
                    color: slide.theme.ink,
                  }}
                >
                  <Share2 className="size-4" />
                  Share
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={next}
          disabled={last}
          aria-label="Next slide"
          className="hidden size-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-25 md:inline-flex"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {/* Desktop bottom action bar */}
      <div className="mt-4 hidden items-center gap-2 sm:flex">
        <button
          type="button"
          onClick={() => capture("download")}
          disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-[#0f1419] hover:opacity-90 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          Save slide
        </button>
        {canShare ? (
          <button
            type="button"
            onClick={() => capture("share")}
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 text-sm font-medium text-white hover:bg-white/20 disabled:opacity-60"
          >
            <Share2 className="size-4" />
            Share
          </button>
        ) : null}
      </div>

      <style>{`@keyframes wrapped-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }`}</style>
    </div>
  );
}
