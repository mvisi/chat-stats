"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Thin wrapper over the native <dialog>: focus trapping and Esc for free. */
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
        "text-foreground m-auto max-h-[min(92dvh,900px)] w-[min(100vw-1.5rem,40rem)] overflow-hidden p-0 backdrop:bg-black/50",
        bare ? "bg-transparent" : "bg-card rounded-2xl border shadow-2xl",
        className,
      )}
    >
      {open ? (
        bare ? (
          children
        ) : (
          <div className="flex max-h-[min(92dvh,900px)] flex-col">
            <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
              <div className="min-w-0">
                {title ? <h2 className="text-base font-semibold tracking-tight">{title}</h2> : null}
                {description ? <p className="text-muted-foreground mt-0.5 text-sm">{description}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="text-muted-foreground hover:bg-secondary hover:text-foreground -mr-1 rounded-full p-1.5"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </div>
        )
      ) : null}
    </dialog>
  );
}
