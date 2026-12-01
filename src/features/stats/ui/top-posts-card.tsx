'use client';

import type { StatsRange, TopPostBadge, TopPostItem, TopPostSortKey } from '@/features/stats/shared/stats.types';
import { formatStaticDate } from '@/lib/format-date';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AiOutlineLike } from 'react-icons/ai';
import { LuBookmark, LuEye, LuMessageCircle } from 'react-icons/lu';

type TopPostsCardProps = {
  posts: TopPostItem[];
  username: string;
  range: StatsRange;
};

const SORT_OPTIONS: Array<{ key: TopPostSortKey; label: string }> = [
  { key: 'views', label: '조회순' },
  { key: 'engagements', label: '반응순' },
  { key: 'likes', label: '좋아요' },
  { key: 'bookmarks', label: '북마크' },
  { key: 'comments', label: '댓글' },
];

const BADGE_LABEL: Record<Exclude<TopPostBadge, null>, string> = {
  saved: '저장 강세',
  discussion: '대화 활발',
  popular: '인기',
};

const getSortMetric = (post: TopPostItem, sortKey: TopPostSortKey): number => post[sortKey];

export function TopPostsCard({ posts, username, range }: TopPostsCardProps) {
  const [sortKey, setSortKey] = useState<TopPostSortKey>('views');

  const rankedPosts = useMemo(() => {
    return [...posts]
      .sort(
        (a, b) =>
          getSortMetric(b, sortKey) - getSortMetric(a, sortKey) ||
          b.engagements - a.engagements ||
          b.views - a.views ||
          b.id - a.id,
      )
      .slice(0, 5);
  }, [posts, sortKey]);

  const maxSortValue = Math.max(1, ...rankedPosts.map((post) => getSortMetric(post, sortKey)));

  return (
    <section
      aria-label="주목받은 게시글"
      className="rounded-2xl border border-border/60 bg-card/90 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">주목받은 게시글</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {range === 'all' ? '전체 누적 기준 상위 5편' : '선택한 기간 내 활동 기준 상위 5편'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="게시글 정렬 기준"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-muted/60 p-1"
        >
          {SORT_OPTIONS.map((option) => {
            const isSelected = option.key === sortKey;
            return (
              <button
                key={option.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSortKey(option.key)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-all',
                  isSelected
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {rankedPosts.length === 0 ? (
        <p className="mt-6 py-6 text-center text-xs text-muted-foreground">표시할 게시글이 아직 없어요.</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {rankedPosts.map((post, index) => {
            const metricVal = getSortMetric(post, sortKey);
            const barPercent = metricVal > 0 ? Math.max(6, Math.round((metricVal / maxSortValue) * 100)) : 0;

            return (
              <li key={post.id}>
                <Link
                  href={`/@${username}/${post.slug}`}
                  className="group relative flex flex-col gap-2 overflow-hidden rounded-xl border border-border/40 bg-background/40 px-3.5 py-3 transition-colors hover:border-border/80 hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  {/* 1위 대비 상대 비율 배경 바 */}
                  {barPercent > 0 ? (
                    <span
                      aria-hidden="true"
                      style={{ width: `${barPercent}%` }}
                      className="pointer-events-none absolute inset-y-0 left-0 bg-foreground/[0.035] transition-all duration-300 dark:bg-foreground/[0.05]"
                    />
                  ) : null}

                  <div className="relative flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-0.5 w-4 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-foreground/75">
                          {post.title}
                        </h3>
                        {post.badge ? (
                          <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {BADGE_LABEL[post.badge]}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                        {formatStaticDate(post.createdAt)} · {post.readingTime}분 읽기
                      </p>
                    </div>
                  </div>

                  {/* 수치 요약 */}
                  <div className="relative flex shrink-0 items-center gap-3 pl-7 text-xs tabular-nums text-muted-foreground sm:pl-0">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1',
                        sortKey === 'views' && 'font-semibold text-foreground',
                      )}
                      title="조회수"
                    >
                      <LuEye className="size-3.5" aria-hidden="true" />
                      {post.views.toLocaleString('ko-KR')}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1',
                        (sortKey === 'likes' || sortKey === 'engagements') && 'font-semibold text-foreground',
                      )}
                      title="좋아요"
                    >
                      <AiOutlineLike className="size-3.5" aria-hidden="true" />
                      {post.likes.toLocaleString('ko-KR')}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1',
                        sortKey === 'comments' && 'font-semibold text-foreground',
                      )}
                      title="댓글"
                    >
                      <LuMessageCircle className="size-3.5" aria-hidden="true" />
                      {post.comments.toLocaleString('ko-KR')}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1',
                        sortKey === 'bookmarks' && 'font-semibold text-foreground',
                      )}
                      title="북마크"
                    >
                      <LuBookmark className="size-3.5" aria-hidden="true" />
                      {post.bookmarks.toLocaleString('ko-KR')}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
