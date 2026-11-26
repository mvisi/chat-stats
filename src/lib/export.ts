import type { ChatStats } from "./analysis/types";

function download(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase()
      .slice(0, 60) || "chat"
  );
}

export function exportJson(stats: ChatStats) {
  const payload = { generatedBy: "Chat Stats", generatedAt: new Date().toISOString(), ...stats };
  download(`${slugify(stats.title)}-stats.json`, new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
}

const CSV_COLUMNS: [string, (person: ChatStats["persons"][number]) => string | number][] = [
  ["name", (p) => p.name],
  ["messages", (p) => p.messages],
  ["share", (p) => p.share.toFixed(4)],
  ["words", (p) => p.words],
  ["avg_words_per_message", (p) => p.avgWords.toFixed(2)],
  ["media", (p) => p.media],
  ["links", (p) => p.links],
  ["emojis", (p) => p.emojis],
  ["questions", (p) => p.questions],
  ["deleted", (p) => p.deleted],
  ["edited", (p) => p.edited],
  ["laughs_caused", (p) => p.laughsCaused],
  ["conversations_started", (p) => p.sessionsStarted],
  ["conversations_ended", (p) => p.sessionsEnded],
  ["median_reply_seconds", (p) => (p.medianReplyMs === null ? "" : Math.round(p.medianReplyMs / 1000))],
  ["night_share", (p) => p.nightShare.toFixed(4)],
  ["active_days", (p) => p.activeDays],
  ["vocabulary", (p) => p.vocabulary],
  ["first_message", (p) => (p.firstTs ? new Date(p.firstTs).toISOString() : "")],
  ["last_message", (p) => (p.lastTs ? new Date(p.lastTs).toISOString() : "")],
];

function csvCell(value: string | number) {
  const text = String(value);
  // Quote, and defuse spreadsheet formula injection from names like "=cmd".
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function exportCsv(stats: ChatStats) {
  const rows = [CSV_COLUMNS.map(([name]) => name), ...stats.persons.map((person) => CSV_COLUMNS.map(([, get]) => get(person)))];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  download(`${slugify(stats.title)}-people.csv`, new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
}

const captureFilter = (node: HTMLElement) => !(node instanceof HTMLElement && node.dataset?.noCapture !== undefined);

async function renderPng(node: HTMLElement) {
  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(node, { pixelRatio: 2, cacheBust: true, filter: captureFilter });
  if (!blob) throw new Error("Couldn't render the image.");
  return blob;
}

/** Elements marked `data-no-capture` are left out of the image. */
export async function downloadNodeAsPng(node: HTMLElement, filename: string) {
  download(filename, await renderPng(node));
}

export function canShareFiles() {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([""], "probe.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

export async function shareNodeAsPng(node: HTMLElement, filename: string, title: string) {
  const file = new File([await renderPng(node)], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title });
    return "shared" as const;
  }
  download(filename, file);
  return "downloaded" as const;
}
