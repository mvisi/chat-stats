import { cn } from "@/lib/utils";

export default function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 64 64"
        aria-hidden
        className="size-7 shrink-0 sm:size-8"
      >
        <rect width="64" height="64" rx="14" fill="var(--primary)" />
        <path
          d="M18 20h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H30l-8 6v-6h-4a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4z"
          fill="var(--primary-foreground)"
        />
        <rect x="22" y="32" width="4" height="5" rx="1" fill="var(--primary)" />
        <rect x="29" y="28" width="4" height="9" rx="1" fill="var(--primary)" />
        <rect
          x="36"
          y="25"
          width="4"
          height="12"
          rx="1"
          fill="var(--primary)"
        />
      </svg>
      {compact ? null : (
        <span className="font-display text-[22px] font-extrabold tracking-[-0.06em]">
          Chat Stats
        </span>
      )}
    </span>
  );
}
