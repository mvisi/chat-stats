"use client";

import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Github,
  Lock,
  Play,
  Trophy,
  Layers,
  Network,
  Timer,
  Rewind,
  Search,
  Upload,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Chorus } from "../Chorus";
import Logo from "../Logo";
import ThemeToggle from "../ThemeToggle";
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
    <div className="studio min-h-dvh">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <a
              href="#how"
              className="text-muted-foreground hover:text-foreground inline-flex rounded-lg px-3 py-2 text-sm transition-colors sm:inline-flex"
            >
              Export guide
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
        <section className="cover animate-rise">
          <h1>
            Your chat,
            <br />
            <em>in numbers.</em>
          </h1>
          <p>
            See who replies fastest, spot inside jokes, and relive the busiest
            moments in your WhatsApp or Telegram chat.
          </p>
          <Chorus />
          <Dropzone
            ready={ready}
            error={error}
            onFile={onFile}
            onDemo={onDemo}
          />
        </section>
        <Features />
        <HowToExport />
        <Privacy />
      </main>

      <footer className="border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-8 text-xs sm:flex-row sm:items-center sm:px-6 sm:text-sm">
          <Logo />
          <p>Open source. No accounts, no tracking, no servers.</p>
        </div>
      </footer>
    </div>
  );
}

function Dropzone({
  ready,
  error,
  onFile,
  onDemo,
}: {
  onDemo: () => void;
  ready: boolean;
  error?: string;
  onFile: (file: File) => void;
}) {
  const [rejection, setRejection] = useState<string | null>(null);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    multiple: false,
    noClick: true,
    noKeyboard: true,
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
    onDropRejected: () =>
      setRejection(
        "Unsupported file type. Choose a .txt, .zip or .json export.",
      ),
  });

  const message = rejection ?? error;

  return (
    <div
      {...getRootProps()}
      className={cn("importer", isDragActive && "dragging")}
    >
      <input {...getInputProps()} aria-label="Chat export file" />
      <div className="choices">
        <button disabled={!ready} onClick={open}>
          <Upload size={19} />
          {isDragActive ? "Drop here" : "Open chat file"}
        </button>
        <button disabled={!ready} onClick={onDemo}>
          <Play size={17} fill="currentColor" />
          Try demo
        </button>
      </div>
      {message && (
        <p role="alert" className="text-destructive mt-3">
          <AlertCircle className="inline" size={17} /> {message}
        </p>
      )}
      <small>
        <Lock size={14} /> Your chats stay on this device.
      </small>
      <span className="formats">Drop a .txt, .zip or .json file here</span>
    </div>
  );
}
const FEATURES = [
  {
    num: "01",
    title: "18 superlatives",
    text: "Class Clown, Night Owl, Conversation Killer, The Lurker — derived from real behaviour.",
  },
  {
    num: "02",
    title: "Chat Wrapped",
    text: "A tap-through editorial story of your chat, with slides you can save or share as PNGs.",
  },
  {
    num: "03",
    title: "Who talks to whom",
    text: "Reply matrix, interactive network graph and best duos across the entire conversation.",
  },
  {
    num: "04",
    title: "Reply speed",
    text: "Median response times and speed distributions per person, sorted fastest first.",
  },
  {
    num: "05",
    title: "Replay the chaos",
    text: "Relive the busiest 10-minute burst in the chat's history, message by message.",
  },
  {
    num: "06",
    title: "Search & word trends",
    text: "Full-text local search with message context, plus multi-term trend comparisons over time.",
  },
];

function Features() {
  return (
    <section className="border-t">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">
            Inside your chat
          </h2>
          <p className="text-muted-foreground mt-2.5 text-[15px] leading-relaxed sm:text-base">
            Explore over 60 stats by person and date.
          </p>
        </div>
        <div className="gallery">
          {FEATURES.map(({ num, title, text }, i) => {
            const Icon = [Trophy, Layers, Network, Timer, Rewind, Search][i];
            return (
              <div key={title} className="bg-card p-5 sm:p-6">
                <Icon />
                <small>0{Number(num)}</small>
                <h3 className="mt-2.5 text-[15px] font-medium tracking-[-0.01em]">
                  {title}
                </h3>
                <p className="text-muted-foreground mt-1.5 text-[13px] leading-relaxed sm:text-sm">
                  {text}
                </p>
              </div>
            );
          })}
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
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <div>
            <p className="text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase">
              Export guide
            </p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              How to export a chat
            </h2>
            <p className="text-muted-foreground mt-2.5 text-[15px] leading-relaxed">
              Choose your platform to see the steps.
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
          <ol
            key={platform}
            className="animate-rise bg-card divide-y overflow-hidden rounded-xl border"
          >
            {EXPORT_STEPS[platform].map((step, index) => (
              <li key={step} className="flex gap-4 px-4 py-4 sm:px-5">
                <span className="text-muted-foreground shrink-0 pt-0.5 font-mono text-xs">
                  0{index + 1}
                </span>
                <span className="text-sm leading-relaxed sm:text-[15px]">
                  {step}
                </span>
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
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase">
              Privacy
            </p>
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
              <p className="text-muted-foreground text-[13px] leading-relaxed sm:text-sm">
                {text}
              </p>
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
