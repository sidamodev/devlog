type PostListSkeletonProps = {
  count?: number;
};

export function PostListSkeleton({ count = 4 }: PostListSkeletonProps) {
  return (
    <div aria-hidden="true" className="flex flex-col divide-y divide-border/50 px-0 sm:px-6">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="pt-5 pb-3.5 first:pt-1 sm:pt-6 sm:pb-4">
          <div className="mb-2.5 flex items-center gap-2">
            <div className="size-5 rounded-full bg-muted animate-pulse sm:size-6" />
            <div className="h-3.5 w-20 rounded bg-muted animate-pulse" />
            <div className="h-3 w-12 rounded bg-muted animate-pulse" />
          </div>

          <div className="flex items-start gap-4 sm:gap-6">
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="h-5 w-4/5 rounded bg-muted animate-pulse sm:h-6" />
              <div className="space-y-1.5">
                <div className="h-4 w-full rounded bg-muted animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
              </div>
            </div>

            {index % 2 === 0 && (
              <div className="h-20 w-24 shrink-0 rounded-lg bg-muted animate-pulse sm:h-28 sm:w-40" />
            )}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-5 w-11 rounded-full bg-muted animate-pulse" />
              <div className="h-5 w-11 rounded-full bg-muted animate-pulse" />
            </div>
            <div className="size-6 rounded-full bg-muted animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
