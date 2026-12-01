export function StatsPageSkeleton() {
  return (
    <div aria-hidden="true" className="w-full pb-12 sm:max-w-3xl sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/60 pt-2 pb-5 sm:pt-4">
        <div className="space-y-2">
          <div className="h-7 w-24 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-52 rounded bg-muted animate-pulse" />
        </div>
        <div className="h-8 w-44 rounded-lg bg-muted animate-pulse" />
      </div>

      <div className="divide-y divide-border/60">
        <div className="py-6 sm:py-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="h-3.5 w-12 rounded bg-muted animate-pulse" />
              <div className="h-9 w-28 rounded-md bg-muted animate-pulse" />
              <div className="h-3 w-36 rounded bg-muted animate-pulse" />
            </div>
            <div className="h-8 w-64 rounded-lg bg-muted animate-pulse" />
          </div>
          <div className="mt-6 h-44 w-full rounded-lg bg-muted/50 animate-pulse sm:h-48" />
        </div>

        <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="space-y-4 py-6 sm:py-7 sm:pr-7">
            <div className="h-4 w-24 rounded bg-muted animate-pulse" />
            <div className="h-2.5 w-full rounded-sm bg-muted animate-pulse" />
            <div className="space-y-2.5 pt-1">
              <div className="h-4 w-full rounded bg-muted/80 animate-pulse" />
              <div className="h-4 w-full rounded bg-muted/80 animate-pulse" />
              <div className="h-4 w-full rounded bg-muted/80 animate-pulse" />
            </div>
          </div>
          <div className="space-y-4 py-6 sm:py-7 sm:pl-7">
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 rounded bg-muted animate-pulse" />
              <div className="h-6 w-20 rounded-lg bg-muted animate-pulse" />
            </div>
            <div className="h-28 w-full rounded-lg bg-muted/50 animate-pulse" />
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="space-y-3 py-6 sm:py-7 sm:pr-7">
            <div className="h-4 w-28 rounded bg-muted animate-pulse" />
            <div className="h-10 w-full rounded bg-muted/70 animate-pulse" />
            <div className="h-10 w-full rounded bg-muted/70 animate-pulse" />
          </div>
          <div className="space-y-3 py-6 sm:py-7 sm:pl-7">
            <div className="h-4 w-28 rounded bg-muted animate-pulse" />
            <div className="h-8 w-full rounded bg-muted/70 animate-pulse" />
            <div className="h-8 w-full rounded bg-muted/70 animate-pulse" />
          </div>
        </div>

        <div className="space-y-3 py-6 sm:py-7">
          <div className="h-4 w-32 rounded bg-muted animate-pulse" />
          <div className="h-12 w-full rounded bg-muted/70 animate-pulse" />
          <div className="h-12 w-full rounded bg-muted/70 animate-pulse" />
          <div className="h-12 w-full rounded bg-muted/70 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
