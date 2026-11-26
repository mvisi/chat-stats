import type { RawChatFile } from "./types";

export const MAX_FILE_BYTES = 512 * 1024 * 1024;

export interface LoadedFile {
  file: RawChatFile;
  /** Name of the archive the chat came out of, if any. Better for titles. */
  containerName?: string;
}

/**
 * Reads a dropped file in the browser. Handles plain .txt, Telegram .json and
 * .zip archives (WhatsApp's "export with media" produces these — we only pull
 * out the chat log and never touch the media).
 */
export async function loadChatFile(file: File): Promise<LoadedFile> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That file is over 512 MB — try exporting without media.");
  }

  const name = file.name.toLowerCase();

  if (name.endsWith(".zip") || file.type.includes("zip")) {
    const { default: JSZip } = await import("jszip");
    let zip: Awaited<ReturnType<typeof JSZip.loadAsync>>;

    try {
      zip = await JSZip.loadAsync(file);
    } catch {
      throw new Error("That .zip archive looks damaged or isn't a zip file.");
    }

    const candidates = Object.values(zip.files).filter(
      (entry) =>
        !entry.dir &&
        !entry.name.startsWith("__MACOSX") &&
        !entry.name.split("/").pop()!.startsWith(".") &&
        /\.(txt|json)$/i.test(entry.name),
    );

    if (candidates.length === 0) {
      throw new Error("No chat log (.txt or .json) was found inside that archive.");
    }

    // Prefer WhatsApp's canonical names, then the largest text file.
    const ranked = candidates.sort((a, b) => scoreEntry(b.name) - scoreEntry(a.name));
    const best = ranked[0];
    const content = await best.async("string");

    return { file: { name: best.name, content }, containerName: file.name };
  }

  if (name.endsWith(".txt") || name.endsWith(".json") || file.type.startsWith("text/")) {
    return { file: { name: file.name, content: await file.text() } };
  }

  throw new Error("Unsupported file. Drop a WhatsApp .txt/.zip or a Telegram result.json.");
}

function scoreEntry(name: string) {
  const base = name.split("/").pop()!.toLowerCase();
  if (base === "_chat.txt") return 3;
  if (base.startsWith("whatsapp chat")) return 2;
  if (base === "result.json") return 2;
  return 1;
}
