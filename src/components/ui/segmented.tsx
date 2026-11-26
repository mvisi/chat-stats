"use client";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  size = "sm",
  fullWidth = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  label: string;
  className?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "bg-inset items-center gap-0.5 rounded-lg border p-0.5",
        fullWidth ? "grid w-full auto-cols-fr grid-flow-col" : "inline-flex max-w-full",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center justify-center rounded-[6px] font-medium whitespace-nowrap transition-colors",
              size === "sm" ? "h-8 px-2.5 text-xs sm:h-7 sm:px-3" : "h-9 px-3 text-[13px]",
              selected
                ? "bg-card text-foreground border-border border"
                : "text-muted-foreground hover:text-foreground border border-transparent",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
