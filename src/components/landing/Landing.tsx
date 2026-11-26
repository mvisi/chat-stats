"use client";

import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  Clapperboard,
  Github,
  Lock,
  MessagesSquare,
  Network,
  Search,
  Sparkles,
  Trophy,
  UploadCloud,
  WifiOff,
  Zap,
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
    <div className="relative min-h-dvh overflow-x-clip">
      <BackgroundGlow />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1">
          <a href="#how" className="text-muted-foreground hover:text-foreground hidden rounded-full px-3 py-2 text-sm sm:inline">
            How to export
          </a>
          <a href="#privacy" className="text-muted-foreground hover:text-foreground hidden rounded-full px-3 py-2 text-sm sm:inline">
            Privacy
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Source code on GitHub"
            className="text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex size-9 items-center justify-center rounded-full"
          >
            <Github className="size-[18px]" />
          </a>
          <ThemeToggle />
        </nav>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-8 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div className="animate-rise">
            <p className="bg-card text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
              <Lock className="text-primary size-3.5" />
              100% on-device · nothing is uploaded
            </p>
            <h1 className="mt-6 text-[clamp(2.6rem,6vw,4.4rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance">
              Your group chat,{" "}
              <span className="font-display text-primary font-normal tracking-[-0.01em] italic">decoded.</span>
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-lg leading-relaxed text-pretty">
              Drop in a WhatsApp or Telegram export and get the whole story: who carries the conversation, who
              replies fastest, the inside jokes, the 3am spirals — plus a shareable Wrapped.
            </p>

            <div className="mt-8 max-w-xl">
              <Dropzone ready={ready} error={error} onFile={onFile} />
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button variant="ink" onClick={onDemo} disabled={!ready}>
                  <Sparkles />
                  Explore a demo chat
                </Button>
                <span className="text-muted-foreground text-xs">WhatsApp .txt / .zip (iPhone &amp; Android) · Telegram .json</span>
              </div>
            </div>
          </div>

          <HeroPreview />
        </section>

        <Features />
        <HowToExport />
        <Privacy />
      </main>

      <footer className="text-muted-foreground relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t px-4 py-8 text-sm sm:px-6">
        <Logo />
        <p>Open source. No accounts, no tracking, no servers.</p>
      </footer>
    </div>
  );
}

function BackgroundGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px] overflow-hidden">
      <div className="bg-primary/15 absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage: "radial-gradient(var(--border-strong) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom, black, transparent 85%)",
        }}
      />
    </div>
  );
}

function Dropzone({ ready, error, onFile }: { ready: boolean; error?: string; onFile: (file: File) => void }) {
  const [rejection, setRejection] = useState<string | null>(null);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    multiple: false,
    noClick: true,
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
    onDropRejected: () => setRejection("That file type isn't supported. Use a .txt, .zip or .json export."),
  });

  const message = rejection ?? error;

  return (
    <div
      {...getRootProps()}
      className={cn(
        "bg-card group relative overflow-hidden rounded-2xl border-2 border-dashed p-6 transition-all sm:p-7",
        isDragActive ? "border-primary bg-primary-soft scale-[1.01]" : "border-border-strong hover:border-primary/60",
        message && !isDragActive && "border-destructive/60",
      )}
    >
      <input {...getInputProps()} aria-label="Chat export file" />
      <div className="flex items-center gap-5">
        <div
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-2xl transition-colors",
            message && !isDragActive ? "bg-destructive/10 text-destructive" : "bg-primary-soft text-primary",
          )}
        >
          {message && !isDragActive ? <AlertCircle className="size-6" /> : <UploadCloud className="size-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold tracking-tight">{isDragActive ? "Drop it like it's hot" : "Drop your chat export here"}</p>
          <p className={cn("mt-0.5 text-sm", message && !isDragActive ? "text-destructive" : "text-muted-foreground")} role={message ? "alert" : undefined}>
            {message && !isDragActive ? message : "Your file is read locally and never leaves this tab."}
          </p>
        </div>
        <Button onClick={open} disabled={!ready} className="hidden sm:inline-flex">
          Choose file
        </Button>
      </div>
      <Button onClick={open} disabled={!ready} className="mt-4 w-full sm:hidden">
        Choose file
      </Button>
    </div>
  );
}

function HeroPreview() {
  const heat = Array.from({ length: 7 * 17 }, (_, index) => {
    const day = index % 7;
    const wave = Math.sin(index * 0.37) + Math.cos(index * 1.7) + (day >= 5 ? 1.2 : 0);
    return Math.max(0, Math.min(4, Math.round(wave + 1.6)));
  });
  return (
    <div aria-hidden className="relative mx-auto hidden w-full max-w-md select-none lg:block">
      <div className="bg-card animate-rise absolute top-0 right-6 left-0 rotate-[-3deg] rounded-2xl border p-5 shadow-xl [animation-delay:120ms]">
        <p className="text-muted-foreground text-xs font-medium">Class Clown 🤡</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ background: "var(--series-2)" }}>
            LB
          </span>
          <div>
            <p className="font-semibold">Leo Brandt</p>
            <p className="text-muted-foreground text-sm">Made people laugh 412 times</p>
          </div>
        </div>
      </div>

      <div className="bg-card animate-rise relative mt-28 ml-10 rotate-[2deg] rounded-2xl border p-5 shadow-xl [animation-delay:220ms]">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-semibold">Activity</p>
          <p className="text-muted-foreground text-xs">peak: Sat 10pm</p>
        </div>
        <div className="mt-3 grid auto-cols-max grid-flow-col grid-rows-7 gap-[3px]">
          {heat.map((level, index) => (
            <span key={index} className="size-[15px] rounded-[3px]" style={{ background: `var(--heat-${level})` }} />
          ))}
        </div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full">
          {[34, 22, 18, 12, 9, 5].map((share, index) => (
            <span key={index} style={{ width: `${share}%`, background: `var(--series-${index + 1})` }} className="border-card h-full border-r-2 last:border-r-0" />
          ))}
        </div>
      </div>

      <div className="animate-rise relative mt-6 mr-8 space-y-2 [animation-delay:320ms]">
        <div className="bg-card w-fit max-w-[80%] rounded-2xl rounded-bl-md border px-4 py-2.5 text-sm shadow-lg">
          who replies fastest in here? 👀
        </div>
        <div className="bg-primary text-primary-foreground ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm shadow-lg">
          Maya. median reply: 48 seconds ⚡
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: Trophy, title: "18 superlatives", text: "Class Clown, Night Owl, Conversation Killer, The Lurker — awarded from real behaviour, not vibes." },
  { icon: Clapperboard, title: "Wrapped, for your chat", text: "A tap-through story of your chat's year, with slides you can save as images and share." },
  { icon: Network, title: "Who talks to whom", text: "Reply matrix, network graph and best duos. Find out who really carries the group." },
  { icon: Zap, title: "Reply speed", text: "Median reply times and distributions per person. The receipts you always wanted." },
  { icon: AudioLines, title: "Replay the chaos", text: "Relive the busiest 10 minutes in the chat's history, message by message." },
  { icon: Search, title: "Search & word trends", text: "Full-text search with context, and compare how often words show up over time." },
];

function Features() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Everything your chat has been hiding.</h2>
        <p className="text-muted-foreground mt-3 text-lg">Over 60 stats, filterable by date range and people, computed in milliseconds.</p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-card rounded-2xl border p-6">
            <div className="bg-primary-soft text-primary flex size-10 items-center justify-center rounded-xl">
              <Icon className="size-5" />
            </div>
            <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
            <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const EXPORT_STEPS = {
  iphone: [
    "Open the chat in WhatsApp and tap the name at the top.",
    "Scroll down and tap Export Chat.",
    "Choose Without Media — it's faster and stats don't need photos.",
    "Save the .zip to Files (or AirDrop it to your computer), then drop it here.",
  ],
  android: [
    "Open the chat in WhatsApp and tap ⋮ in the top-right corner.",
    "Tap More → Export chat.",
    "Choose Without media.",
    "Save the .txt (or .zip) to your device or Drive, then drop it here.",
  ],
  telegram: [
    "Open Telegram Desktop (exports aren't available on mobile).",
    "Open the chat, click ⋮ → Export chat history.",
    "Untick photos/videos, and set Format to Machine-readable JSON.",
    "Drop the exported result.json here.",
  ],
} as const;

function HowToExport() {
  const [platform, setPlatform] = useState<keyof typeof EXPORT_STEPS>("iphone");
  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="bg-card grid gap-10 rounded-3xl border p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <MessagesSquare className="text-primary size-8" />
          <h2 className="mt-4 text-3xl font-semibold tracking-tight">How to export a chat</h2>
          <p className="text-muted-foreground mt-3">Takes about 20 seconds. Pick your app:</p>
          <Segmented
            className="mt-5"
            size="md"
            label="Platform"
            value={platform}
            onChange={setPlatform}
            options={[
              { value: "iphone", label: "WhatsApp · iPhone" },
              { value: "android", label: "WhatsApp · Android" },
              { value: "telegram", label: "Telegram" },
            ]}
          />
        </div>
        <ol className="space-y-3">
          {EXPORT_STEPS[platform].map((step, index) => (
            <li key={step} className="bg-inset flex gap-4 rounded-2xl p-4">
              <span className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                {index + 1}
              </span>
              <span className="pt-0.5 text-[15px] leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Privacy() {
  const points = [
    { icon: Lock, title: "Never uploaded", text: "Your file is read by your browser and analysed in a background thread. There is no server to send it to." },
    { icon: WifiOff, title: "Enforced, not promised", text: "A strict Content-Security-Policy blocks the page from contacting any other website. Even if we wanted to, we couldn't." },
    { icon: Github, title: "Open source", text: "Every line is public. No analytics, no cookies, no accounts. Close the tab and it's gone." },
  ];
  return (
    <section id="privacy" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h2 className="text-3xl font-semibold tracking-tight">Private by architecture.</h2>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {points.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4">
            <Icon className="text-primary mt-0.5 size-5 shrink-0" />
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <a href="#" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="text-primary mt-10 inline-flex items-center gap-1.5 text-sm font-medium hover:underline">
        Analyse a chat <ArrowRight className="size-4" />
      </a>
    </section>
  );
}
