'use client';

import type { StatsRange, TopPostBadge, TopPostItem, TopPostSortKey } from '@/features/stats/shared/stats.types';
import { formatStaticDate } from '@/lib/format-date';
import { cn } from '@/lib/utils';
import { Bookmark, Eye, MessageCircle, ThumbsUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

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

  return (
    <section aria-label="주목받은 게시글" className="py-6 sm:py-7">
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
          className="flex flex-wrap items-center gap-0.5 rounded-lg bg-muted/70 p-0.5"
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
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  isSelected
                    ? 'bg-background text-foreground shadow-2xs'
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
        <p className="mt-6 py-6 text-center text-xs text-muted-foreground">표시할 게시글이 아직 없습니다.</p>
      ) : (
        <ol className="mt-4 divide-y divide-border/40">
          {rankedPosts.map((post, index) => (
            <li key={post.id} className="py-3.5 first:pt-1.5 last:pb-1">
              <Link
                href={`/@${username}/${post.slug}`}
                className="group flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className="mt-0.5 w-6 shrink-0 font-mono text-sm font-semibold tabular-nums text-muted-foreground/50 transition-colors group-hover:text-foreground">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-foreground/75">
                        {post.title}
                      </h3>
                      {post.badge ? (
                        <span className="shrink-0 rounded-sm bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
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
                <div className="flex shrink-0 items-center gap-3 pl-9.5 text-xs tabular-nums text-muted-foreground sm:pl-0">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1',
                      sortKey === 'views' && 'font-semibold text-foreground',
                    )}
                    title="조회수"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    {post.views.toLocaleString('ko-KR')}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1',
                      (sortKey === 'likes' || sortKey === 'engagements') && 'font-semibold text-foreground',
                    )}
                    title="좋아요"
                  >
                    <ThumbsUp className="size-3.5" aria-hidden="true" />
                    {post.likes.toLocaleString('ko-KR')}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1',
                      sortKey === 'comments' && 'font-semibold text-foreground',
                    )}
                    title="댓글"
                  >
                    <MessageCircle className="size-3.5" aria-hidden="true" />
                    {post.comments.toLocaleString('ko-KR')}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1',
                      sortKey === 'bookmarks' && 'font-semibold text-foreground',
                    )}
                    title="북마크"
                  >
                    <Bookmark className="size-3.5" aria-hidden="true" />
                    {post.bookmarks.toLocaleString('ko-KR')}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
