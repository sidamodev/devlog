export function StatsPageSkeleton() {
  return (
    <div aria-hidden="true" className="w-full space-y-4 pb-10 sm:max-w-3xl sm:space-y-5">
      <div className="flex items-end justify-between gap-3 pt-2 sm:pt-4">
        <div className="space-y-2">
          <div className="h-7 w-24 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-52 rounded bg-muted animate-pulse" />
        </div>
        <div className="h-9 w-48 rounded-full bg-muted animate-pulse" />
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/80 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="h-3.5 w-12 rounded bg-muted animate-pulse" />
            <div className="h-9 w-28 rounded-md bg-muted animate-pulse" />
            <div className="h-3 w-36 rounded bg-muted animate-pulse" />
          </div>
          <div className="h-8 w-64 rounded-xl bg-muted animate-pulse" />
        </div>
        <div className="mt-6 h-44 w-full rounded-xl bg-muted/60 animate-pulse sm:h-48" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        <div className="h-60 rounded-2xl border border-border/60 bg-card/80 p-5 animate-pulse" />
        <div className="h-60 rounded-2xl border border-border/60 bg-card/80 p-5 animate-pulse" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        <div className="h-56 rounded-2xl border border-border/60 bg-card/80 p-5 animate-pulse" />
        <div className="h-56 rounded-2xl border border-border/60 bg-card/80 p-5 animate-pulse" />
      </div>

      <div className="h-64 rounded-2xl border border-border/60 bg-card/80 p-5 animate-pulse" />
    </div>
  );
}
