"use client";

import { createContext, useContext, useMemo } from "react";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const SLOTS = 8;

type ColorMap = (name: string | null | undefined) => string;

const PeopleColorContext = createContext<ColorMap>(() => "var(--series-other)");

/**
 * Colors follow the person, never their rank in a filtered view: slots are
 * assigned once from the all-time ranking. Past eight people, everyone else
 * shares the neutral "other" color and is identified by name.
 */
export function PeopleColorProvider({ people, children }: { people: string[]; children: React.ReactNode }) {
  const colorFor = useMemo<ColorMap>(() => {
    const map = new Map(people.slice(0, SLOTS).map((name, index) => [name, `var(--series-${index + 1})`]));
    return (name) => (name && map.get(name)) || "var(--series-other)";
  }, [people]);

  return <PeopleColorContext.Provider value={colorFor}>{children}</PeopleColorContext.Provider>;
}

export function usePersonColor() {
  return useContext(PeopleColorContext);
}

export function Avatar({ name, size = "md", className }: { name: string; size?: "xs" | "sm" | "md" | "lg" | "xl"; className?: string }) {
  const colorFor = usePersonColor();
  const sizes = {
    xs: "size-5 text-[9px]",
    sm: "size-7 text-[11px]",
    md: "size-9 text-[13px]",
    lg: "size-12 text-base",
    xl: "size-16 text-xl",
  };

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-[var(--card)]",
        sizes[size],
        className,
      )}
      style={{
        background: colorFor(name),
        // Yellow needs dark ink for legible initials.
        color: colorFor(name) === "var(--series-4)" ? "var(--on-series-4)" : "#fff",
      }}
    >
      {initials(name)}
    </span>
  );
}

export function Swatch({ name, className }: { name: string; className?: string }) {
  const colorFor = usePersonColor();
  return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-full", className)} style={{ background: colorFor(name) }} />;
}

export function PersonLabel({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      <Swatch name={name} />
      <span className="truncate">{name}</span>
    </span>
  );
}
