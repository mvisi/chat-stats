"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Thin wrapper over the native <dialog>: bottom sheet on mobile, centered modal on desktop. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
  bare = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bare?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        "text-foreground overflow-hidden p-0 backdrop:bg-black/55",
        bare
          ? "m-auto max-h-[100dvh] w-full bg-transparent"
          : "bg-card animate-sheet mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-none rounded-t-2xl border-t sm:m-auto sm:max-h-[min(88dvh,860px)] sm:w-[min(100vw-2rem,42rem)] sm:rounded-2xl sm:border",
        className,
      )}
    >
      {open ? (
        bare ? (
          children
        ) : (
          <div className="flex max-h-[90dvh] flex-col sm:max-h-[min(88dvh,860px)]">
            <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden>
              <span className="bg-border-strong h-1 w-9 rounded-full" />
            </div>
            <div className="flex items-start justify-between gap-4 border-b px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="min-w-0">
                {title ? <h2 className="text-[15px] font-medium tracking-[-0.01em]">{title}</h2> : null}
                {description ? <p className="text-muted-foreground mt-0.5 text-[13px]">{description}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="text-muted-foreground hover:bg-secondary hover:text-foreground -mt-1 -mr-1.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-safe">{children}</div>
          </div>
        )
      ) : null}
    </dialog>
  );
}
