import Logo from "../Logo";

export default function LoadingScreen({ stage, label }: { stage: string; label: string }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6 text-center" aria-live="polite" aria-busy>
      <div className="relative">
        <span className="bg-primary/25 absolute inset-0 animate-ping rounded-2xl" />
        <Logo compact className="relative scale-150" />
      </div>
      <div className="space-y-2">
        <p className="text-lg font-semibold tracking-tight">{stage}</p>
        <p className="text-muted-foreground max-w-sm truncate text-sm">{label}</p>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="bg-primary size-2 animate-bounce rounded-full" style={{ animationDelay: `${dot * 120}ms` }} />
        ))}
      </div>
      <p className="text-muted-foreground text-xs">Processing happens in a background thread on this device.</p>
    </main>
  );
}
