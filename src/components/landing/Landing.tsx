"use client";

import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Github,
  Lock,
  Sparkles,
  Upload,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import Logo from "../Logo";
import ThemeToggle from "../ThemeToggle";
import { Button } from "../ui/button";
import { Segmented } from "../ui/segmented";

const REPO_URL = "https://github.com/mvisi/chat-stats";

export default function Landing({
  ready,
  error,
  onFile,
  onDemo,
}: {
  ready: boolean;
  error?: string;
  onFile: (file: File) => void;
  onDemo: () => void;
}) {
  return (
    <div className="min-h-dvh">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <a
              href="#how"
              className="text-muted-foreground hover:text-foreground hidden rounded-lg px-3 py-2 text-sm transition-colors sm:inline-flex"
            >
              How to export
            </a>
            <a
              href="#privacy"
              className="text-muted-foreground hover:text-foreground hidden rounded-lg px-3 py-2 text-sm transition-colors sm:inline-flex"
            >
              Privacy
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Source code on GitHub"
              className="text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex size-9 items-center justify-center rounded-lg transition-colors"
            >
              <Github className="size-[18px]" />
            </a>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16 sm:pb-20 lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14 lg:pt-20">
          <div className="animate-rise">
            <p className="text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase">
              On-device analytics · Nothing uploaded
            </p>
            <h1 className="font-display mt-4 text-[clamp(2.25rem,8vw,3.75rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-balance">
              Your group chat, <span className="text-primary">decoded.</span>
            </h1>
            <p className="text-muted-foreground mt-4 max-w-lg text-[15px] leading-relaxed text-pretty sm:text-base">
              Open a WhatsApp or Telegram export to see who carries the conversation, who replies fastest,
              the inside jokes, the 3am spirals — plus a shareable Wrapped story.
            </p>

            <div className="mt-7 max-w-lg space-y-3">
              <Dropzone ready={ready} error={error} onFile={onFile} />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button variant="ink" onClick={onDemo} disabled={!ready} className="w-full sm:w-auto">
                  <Sparkles />
                  Explore a demo chat
                </Button>
                <span className="text-muted-foreground text-center text-xs sm:text-left">
                  WhatsApp .txt / .zip · Telegram .json
                </span>
              </div>
            </div>
          </div>

          <HeroSpecimen />
        </section>

        <Features />
        <HowToExport />
        <Privacy />
      </main>

      <footer className="border-t">
        <div className="text-muted-foreground mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 px-4 py-8 text-xs sm:flex-row sm:items-center sm:px-6 sm:text-sm">
          <Logo />
          <p>Open source. No accounts, no tracking, no servers.</p>
        </div>
      </footer>
    </div>
  );
}

function Dropzone({ ready, error, onFile }: { ready: boolean; error?: string; onFile: (file: File) => void }) {
  const [rejection, setRejection] = useState<string | null>(null);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    multiple: false,
    noClick: false,
    disabled: !ready,
    accept: {
      "text/plain": [".txt"],
      "application/json": [".json"],
      "application/zip": [".zip"],
      "application/x-zip-compressed": [".zip"],
    },
    onDropAccepted: (files) => {
      setRejection(null);
      if (files[0]) onFile(files[0]);
    },
    onDropRejected: () => setRejection("Unsupported file type. Choose a .txt, .zip or .json export."),
  });

  const message = rejection ?? error;

  return (
    <div
      {...getRootProps()}
      className={cn(
        "bg-card group relative cursor-pointer rounded-xl border border-dashed p-5 transition-colors sm:p-6",
        isDragActive
          ? "border-primary bg-primary-soft"
          : "border-border-strong hover:border-foreground/40",
        message && !isDragActive && "border-destructive",
      )}
    >
      <input {...getInputProps()} aria-label="Chat export file" />
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-lg border transition-colors",
            message && !isDragActive
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "bg-inset text-foreground",
          )}
        >
          {message && !isDragActive ? <AlertCircle className="size-5" /> : <Upload className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium tracking-[-0.01em]">
            {isDragActive ? "Release to analyse" : "Select or drop a chat export"}
          </p>
          <p
            className={cn("mt-0.5 text-[13px] leading-snug", message && !isDragActive ? "text-destructive" : "text-muted-foreground")}
            role={message ? "alert" : undefined}
          >
            {message && !isDragActive ? message : "Processed locally in your browser. Never uploaded."}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!ready}
          onClick={(event) => {
            event.stopPropagation();
            open();
          }}
          className="hidden sm:inline-flex"
        >
          Browse
        </Button>
      </div>
    </div>
  );
}

function HeroSpecimen() {
  const heat = Array.from({ length: 7 * 16 }, (_, index) => {
    const day = index % 7;
    const wave = Math.sin(index * 0.37) + Math.cos(index * 1.7) + (day >= 5 ? 1.2 : 0);
    return Math.max(0, Math.min(4, Math.round(wave + 1.6)));
  });

  return (
    <div aria-hidden className="hidden select-none lg:block">
      <div className="bg-card overflow-hidden rounded-xl border">
        <div className="flex items-center justify-between border-b px-5 py-3.5">
          <div>
            <p className="text-sm font-medium">Weekend Crew</p>
            <p className="text-muted-foreground text-xs">6 people · 4,182 messages</p>
          </div>
          <span className="bg-inset text-muted-foreground rounded-md px-2 py-0.5 font-mono text-[11px]">
            2024–2026
          </span>
        </div>

        <div className="grid grid-cols-3 divide-x border-b">
          {[
            ["Peak hour", "10pm"],
            ["Median reply", "48s"],
            ["Longest streak", "29d"],
          ].map(([label, value]) => (
            <div key={label} className="px-4 py-3.5">
              <p className="text-muted-foreground text-[11px]">{label}</p>
              <p className="tabular mt-0.5 text-lg font-medium tracking-tight">{value}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4 p-5">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-xs font-medium">Daily activity</p>
              <p className="text-muted-foreground text-[11px]">Sat evenings peak</p>
            </div>
            <div className="grid auto-cols-max grid-flow-col grid-rows-7 gap-[3px]">
              {heat.map((level, index) => (
                <span key={index} className="size-[14px] rounded-[2px]" style={{ background: `var(--heat-${level})` }} />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-xs font-medium">Share of voice</p>
              <p className="text-muted-foreground text-[11px]">6 members</p>
            </div>
            <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-sm">
              {[32, 22, 18, 13, 9, 6].map((share, index) => (
                <span key={index} style={{ width: `${share}%`, background: `var(--series-${index + 1})` }} className="h-full" />
              ))}
            </div>
          </div>

          <div className="bg-inset flex items-center justify-between rounded-lg px-3.5 py-2.5 text-xs">
            <span>
              <span className="text-muted-foreground">Class Clown · </span>
              <span className="font-medium">Leo Brandt</span>
            </span>
            <span className="text-muted-foreground tabular">412 laughs</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  { num: "01", title: "18 superlatives", text: "Class Clown, Night Owl, Conversation Killer, The Lurker — derived from real behaviour." },
  { num: "02", title: "Chat Wrapped", text: "A tap-through editorial story of your chat, with slides you can save or share as PNGs." },
  { num: "03", title: "Who talks to whom", text: "Reply matrix, interactive network graph and best duos across the entire conversation." },
  { num: "04", title: "Reply speed", text: "Median response times and speed distributions per person, sorted fastest first." },
  { num: "05", title: "Replay the chaos", text: "Relive the busiest 10-minute burst in the chat's history, message by message." },
  { num: "06", title: "Search & word trends", text: "Full-text local search with message context, plus multi-term trend comparisons over time." },
];

function Features() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">
            Everything your chat has been hiding.
          </h2>
          <p className="text-muted-foreground mt-2.5 text-[15px] leading-relaxed sm:text-base">
            Over 60 metrics, filterable by date range and people, computed in milliseconds on your device.
          </p>
        </div>
        <div className="mt-8 grid gap-px overflow-hidden rounded-xl border bg-[var(--border)] sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ num, title, text }) => (
            <div key={title} className="bg-card p-5 sm:p-6">
              <span className="text-muted-foreground font-mono text-[11px]">{num}</span>
              <h3 className="mt-2.5 text-[15px] font-medium tracking-[-0.01em]">{title}</h3>
              <p className="text-muted-foreground mt-1.5 text-[13px] leading-relaxed sm:text-sm">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const EXPORT_STEPS = {
  iphone: [
    "Open the chat in WhatsApp and tap the chat name at the top.",
    "Scroll down and tap Export Chat.",
    "Choose Without Media — faster and stats don't need photos.",
    "Save the .zip to Files (or AirDrop it), then open it above.",
  ],
  android: [
    "Open the chat in WhatsApp and tap ⋮ in the top-right corner.",
    "Tap More → Export chat.",
    "Choose Without media.",
    "Save the .txt or .zip to your device or Drive, then open it above.",
  ],
  telegram: [
    "Open Telegram Desktop (chat export isn't available on mobile).",
    "Open the chat, then click ⋮ → Export chat history.",
    "Uncheck photos/videos and set Format to Machine-readable JSON.",
    "Select the exported result.json file above.",
  ],
} as const;

function HowToExport() {
  const [platform, setPlatform] = useState<keyof typeof EXPORT_STEPS>("iphone");
  return (
    <section id="how" className="border-t">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <div>
            <p className="text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase">Export guide</p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              How to export a chat
            </h2>
            <p className="text-muted-foreground mt-2.5 text-[15px] leading-relaxed">
              Takes about 20 seconds. Choose your platform:
            </p>
            <Segmented
              className="mt-5"
              size="md"
              fullWidth
              label="Platform"
              value={platform}
              onChange={setPlatform}
              options={[
                { value: "iphone", label: "iPhone" },
                { value: "android", label: "Android" },
                { value: "telegram", label: "Telegram" },
              ]}
            />
          </div>
          <ol className="divide-y overflow-hidden rounded-xl border bg-card">
            {EXPORT_STEPS[platform].map((step, index) => (
              <li key={step} className="flex gap-4 px-4 py-4 sm:px-5">
                <span className="text-muted-foreground font-mono text-xs pt-0.5 shrink-0">
                  0{index + 1}
                </span>
                <span className="text-sm leading-relaxed sm:text-[15px]">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Privacy() {
  const points = [
    {
      icon: Lock,
      title: "Never uploaded",
      text: "Your file is read by your browser and analysed in a local Web Worker. There is no backend.",
    },
    {
      icon: WifiOff,
      title: "Enforced by browser CSP",
      text: "A strict Content-Security-Policy blocks outbound network requests to other origins.",
    },
    {
      icon: Github,
      title: "Open source & ephemeral",
      text: "No analytics, no cookies, no accounts. Close the tab and every message is discarded.",
    },
  ];
  return (
    <section id="privacy" className="border-t">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase">Privacy</p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Private by architecture.
            </h2>
          </div>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm transition-colors"
          >
            Inspect source on GitHub
            <ArrowUpRight className="size-4" />
          </a>
        </div>
        <div className="mt-8 grid gap-6 sm:mt-10 md:grid-cols-3">
          {points.map(({ icon: Icon, title, text }) => (
            <div key={title} className="space-y-2 border-t pt-4">
              <Icon className="text-primary size-4" />
              <h3 className="text-[15px] font-medium">{title}</h3>
              <p className="text-muted-foreground text-[13px] leading-relaxed sm:text-sm">{text}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="text-primary mt-8 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        >
          Analyse a chat <ArrowRight className="size-4" />
        </button>
      </div>
    </section>
  );
}
