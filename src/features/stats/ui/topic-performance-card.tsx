import type { TopicPerformanceItem } from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import { Hash } from 'lucide-react';
import Link from 'next/link';

type TopicPerformanceCardProps = {
  topics: TopicPerformanceItem[];
  className?: string;
};

export function TopicPerformanceCard({ topics, className }: TopicPerformanceCardProps) {
  const maxScore = Math.max(
    1,
    ...topics.map((topic) => (topic.avgReactions > 0 ? topic.avgReactions : topic.avgViews || topic.postCount)),
  );

  return (
    <section aria-label="반응 좋은 토픽" className={cn('flex flex-col', className)}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">반응 좋은 토픽</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">태그별 편당 평균 반응 · 조회</p>
        </div>
        <Hash className="size-4 text-muted-foreground/70" aria-hidden="true" />
      </div>

      {topics.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center py-6 text-center">
          <p className="text-xs text-muted-foreground">글에 태그를 달면 주제별 반응력이 집계됩니다.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {topics.map((topic) => {
            const score =
              topic.avgReactions > 0 ? topic.avgReactions : topic.avgViews || topic.postCount;
            const widthPercent = Math.max(10, Math.round((score / maxScore) * 100));

            return (
              <li key={topic.tag}>
                <Link
                  href={`/search?q=${encodeURIComponent(topic.tag)}`}
                  className="group block space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium text-foreground transition-colors group-hover:text-foreground/75">
                        #{topic.tag}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {topic.postCount}편
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      평균 반응{' '}
                      <strong className="font-semibold text-foreground">{topic.avgReactions}</strong>
                      {topic.avgViews > 0 ? (
                        <>
                          <span className="mx-1 text-muted-foreground/40">·</span>
                          조회 {topic.avgViews}
                        </>
                      ) : null}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/70">
                    <div
                      style={{ width: `${widthPercent}%` }}
                      className="h-full rounded-full bg-foreground/65 transition-all duration-300 group-hover:bg-foreground"
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
