const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** A pause this long means the next message starts a new conversation. */
export const SESSION_GAP_MS = 2 * HOUR;
/** Speaker changes within this window count as a reply. */
export const REPLY_WINDOW_MS = 3 * HOUR;
export const REPLY_BUCKETS = [
  { label: "< 1 min", max: MINUTE },
  { label: "1–5 min", max: 5 * MINUTE },
  { label: "5–15 min", max: 15 * MINUTE },
  { label: "15–60 min", max: HOUR },
  { label: "1–3 hrs", max: REPLY_WINDOW_MS },
];
