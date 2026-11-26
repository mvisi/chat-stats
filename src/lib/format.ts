const integerFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const compactFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const percentFormat = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0,
});
const preciseDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });
const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long" });

export const formatInteger = (value: number) => integerFormat.format(value);
export const formatDecimal = (value: number) => decimalFormat.format(value);
export const formatPercent = (value: number) => percentFormat.format(value);

/** 1,284 / 12.9K / 4.2M — full numbers under 10k, compact above. */
export function formatCompact(value: number) {
  return Math.abs(value) < 10_000 ? integerFormat.format(value) : compactFormat.format(value);
}

export const formatDate = (ts: number | Date) => preciseDate.format(ts);
export const formatDateTime = (ts: number | Date) => dateTimeFormat.format(ts);
export const formatTime = (ts: number | Date) => timeFormat.format(ts);
export const formatMonth = (ts: number | Date) => monthFormat.format(ts);

export function formatDateRange(from: number, to: number) {
  return `${formatDate(from)} – ${formatDate(to)}`;
}

export function formatDuration(ms: number | null | undefined, { precise = false } = {}) {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "—";
  if (ms < 1000 * 60) {
    const seconds = Math.max(1, Math.round(ms / 1000));
    return `${seconds}s`;
  }

  const totalMinutes = Math.round(ms / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days >= 365 && !precise) {
    const years = days / 365;
    return `${decimalFormat.format(years)} ${years >= 1.05 ? "years" : "year"}`;
  }
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${minutes}m`;
}

export function formatHour(hour: number) {
  const suffix = hour < 12 ? "am" : "pm";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}${suffix}`;
}

export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function weekdayName(index: number) {
  // Jan 4 2026 is a Sunday.
  return weekdayLong.format(new Date(2026, 0, 4 + index));
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${formatInteger(count)} ${count === 1 ? singular : plural}`;
}

export function initials(name: string) {
  const parts = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return name.slice(0, 1) || "?";
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join("").toUpperCase();
  return (Array.from(parts[0])[0] + Array.from(parts.at(-1)!)[0]).toUpperCase();
}

export function truncate(value: string, max: number) {
  const chars = Array.from(value);
  return chars.length <= max ? value : `${chars.slice(0, max - 1).join("").trimEnd()}…`;
}

export function dayKey(ts: number | Date) {
  const date = new Date(ts);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseDayKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}
