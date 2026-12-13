import { Loader2 } from "lucide-react";
import { Chorus } from "../Chorus";

export default function LoadingScreen({
  stage,
  label,
}: {
  stage: string;
  label: string;
}) {
  return (
    <main
      className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center"
      aria-live="polite"
      aria-busy
    >
      <div className="w-44">
        <Chorus compact />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-center gap-2">
          <Loader2 className="text-primary size-4 animate-spin" />
          <p className="text-base font-medium tracking-[-0.01em]">{stage}</p>
        </div>
        <p className="text-muted-foreground max-w-xs truncate text-sm">
          {label}
        </p>
      </div>
      <p className="text-muted-foreground text-xs">
        Processing locally on this device.
      </p>
    </main>
  );
}
