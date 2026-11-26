"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/**
 * Responsive disclosure panel: anchored dropdown on desktop (sm+),
 * portaled full-width bottom sheet on mobile (< sm) so popovers never clip
 * off-screen or get trapped inside sticky backdrop-filter headers.
 */
export function Popover({
  trigger,
  children,
  align = "start",
  title,
  className,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "start" | "end";
  title?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, isMobile]);

  const close = () => setOpen(false);

  const mobileSheet =
    open && isMobile && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-[80] flex flex-col justify-end">
            <div aria-hidden onClick={close} className="fixed inset-0 bg-black/50" />
            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={title ?? "Options"}
              className="bg-card animate-sheet relative z-10 flex max-h-[82dvh] w-full flex-col rounded-t-2xl border-t pb-safe"
            >
              <div className="flex justify-center pt-2.5" aria-hidden>
                <span className="bg-border-strong h-1 w-9 rounded-full" />
              </div>
              <div className="flex items-center justify-between border-b px-4 py-3">
                <span className="text-[15px] font-medium">{title ?? "Options"}</span>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="text-muted-foreground hover:bg-secondary hover:text-foreground -mr-1.5 inline-flex size-9 items-center justify-center rounded-lg"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">{children(close)}</div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={triggerRef} className="relative">
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      {open && !isMobile ? (
        <div
          ref={panelRef}
          className={cn(
            "bg-card animate-in fade-in zoom-in-95 absolute top-[calc(100%+6px)] z-50 rounded-xl border p-2 shadow-lg",
            align === "end" ? "right-0" : "left-0",
            className,
          )}
        >
          {children(close)}
        </div>
      ) : null}
      {mobileSheet}
    </div>
  );
}
