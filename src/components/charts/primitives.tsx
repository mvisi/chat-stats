"use client";

import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import { formatInteger } from "@/lib/format";
import { PersonLabel } from "../ui/people";

/** Quantile thresholds over non-zero values → levels 1-4 (0 = no activity). */
export function quantileLevels(values: number[]) {
  const sorted = values.filter((value) => value > 0).sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const thresholds = [at(0.25), at(0.5), at(0.75)];
  return (value: number): 0 | 1 | 2 | 3 | 4 => {
    if (value <= 0) return 0;
    if (value <= thresholds[0]) return 1;
    if (value <= thresholds[1]) return 2;
    if (value <= thresholds[2]) return 3;
    return 4;
  };
}

export const heatColor = (level: number) => `var(--heat-${level})`;

export function HeatLegend({ className, low = "Less", high = "More" }: { className?: string; low?: string; high?: string }) {
  return (
    <div className={cn("text-muted-foreground flex items-center gap-1.5 text-xs", className)} aria-hidden>
      <span>{low}</span>
      {[0, 1, 2, 3, 4].map((level) => (
        <span key={level} className="size-3 rounded-[2px]" style={{ background: heatColor(level) }} />
      ))}
      <span>{high}</span>
    </div>
  );
}

interface TipState {
  x: number;
  y: number;
  align: "left" | "center" | "right";
  content: React.ReactNode;
}

/**
 * Lightweight hover & tap tooltip for HTML/SVG charts. Clamps horizontal
 * alignment near container edges so tooltips never clip off mobile viewports.
 */
export function useHoverTip() {
  const [container, attach] = useState<HTMLDivElement | null>(null);
  const [tip, setTip] = useState<TipState | null>(null);

  const show = useCallback(
    (target: Element, content: React.ReactNode) => {
      if (!container) return;
      const box = container.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const rawX = rect.left - box.left + rect.width / 2;
      const align: TipState["align"] = rawX < 96 ? "left" : box.width - rawX < 96 ? "right" : "center";
      const x =
        align === "left"
          ? Math.max(4, rect.left - box.left) + container.scrollLeft
          : align === "right"
            ? Math.min(box.width - 4, rect.right - box.left) + container.scrollLeft
            : rawX + container.scrollLeft;
      const y = rect.top - box.top + container.scrollTop;
      setTip({ x, y, align, content });
    },
    [container],
  );

  const bind = useCallback(
    (content: React.ReactNode) => ({
      onMouseEnter: (event: React.MouseEvent) => show(event.currentTarget, content),
      onFocus: (event: React.FocusEvent) => show(event.currentTarget, content),
      onMouseLeave: () => setTip(null),
      onBlur: () => setTip(null),
    }),
    [show],
  );

  const node = tip ? (
    <div
      role="tooltip"
      className={cn(
        "bg-foreground text-background pointer-events-none absolute z-20 w-max max-w-[min(14rem,calc(100vw-2rem))] -translate-y-full rounded-lg px-2.5 py-1.5 text-xs shadow-md",
        tip.align === "center" && "-translate-x-1/2",
        tip.align === "right" && "-translate-x-full",
      )}
      style={{ left: tip.x, top: Math.max(28, tip.y - 6) }}
    >
      {tip.content}
    </div>
  ) : null;

  const hide = useCallback(() => setTip(null), []);
  return { attach, bind, show, node, hide };
}

/** Recharts tooltip body in our visual language. */
export function ChartTooltip({
  active,
  label,
  payload,
  labelFormatter,
  valueSuffix = "messages",
  personSeries = false,
}: {
  active?: boolean;
  label?: string | number;
  payload?: { name?: string; value?: number; color?: string; dataKey?: string | number }[];
  labelFormatter?: (label: string | number) => React.ReactNode;
  valueSuffix?: string;
  personSeries?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((entry) => (entry.value ?? 0) > 0).slice().reverse();
  const total = rows.reduce((sum, entry) => sum + (entry.value ?? 0), 0);

  return (
    <div className="bg-card max-w-[min(15rem,calc(100vw-2rem))] min-w-36 rounded-lg border p-2.5 text-xs shadow-md">
      <p className="mb-1.5 font-medium">{labelFormatter && label !== undefined ? labelFormatter(label) : label}</p>
      {rows.length > 1 ? (
        <ul className="space-y-1">
          {rows.slice(0, 9).map((entry) => (
            <li key={String(entry.dataKey ?? entry.name)} className="flex items-center justify-between gap-3">
              {personSeries ? (
                <PersonLabel name={String(entry.name)} />
              ) : (
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: entry.color }} />
                  <span className="truncate">{entry.name}</span>
                </span>
              )}
              <span className="tabular shrink-0 font-medium">{formatInteger(entry.value ?? 0)}</span>
            </li>
          ))}
          <li className="text-muted-foreground flex justify-between gap-3 border-t pt-1">
            <span>Total</span>
            <span className="tabular">{formatInteger(total)}</span>
          </li>
        </ul>
      ) : (
        <p className="text-muted-foreground">
          <span className="text-foreground tabular font-medium">{formatInteger(total)}</span> {valueSuffix}
        </p>
      )}
    </div>
  );
}

export function EmptyState({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "text-muted-foreground bg-inset flex min-h-28 items-center justify-center rounded-lg px-5 py-7 text-center text-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Legend({ items, className }: { items: { key: string; label: React.ReactNode; color: string }[]; className?: string }) {
  return (
    <ul className={cn("text-muted-foreground flex flex-wrap gap-x-4 gap-y-1.5 text-xs", className)}>
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: item.color }} aria-hidden />
          <span className="text-foreground">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
