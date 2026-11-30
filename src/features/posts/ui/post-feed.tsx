'use client';

import { Button } from '@/components/ui/button';
import type { PostSummary } from '@/features/posts/shared/post.types';
import PostListItem from '@/features/posts/ui/post-list-item';
import { PostListSkeleton } from '@/features/posts/ui/post-list-skeleton';
import useIntersectionObserver from '@/hooks/useIntersectionObserver';
import type { ReactNode } from 'react';
import { LuCircleAlert, LuLoader, LuRefreshCw } from 'react-icons/lu';

const INFINITE_SCROLL_OPTIONS: IntersectionObserverInit = {
  rootMargin: '300px 0px',
};

const END_OF_FEED_MIN_POSTS = 5;

type PostFeedProps = {
  posts: PostSummary[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  isFetchNextPageError?: boolean;
  canFetchNextPage?: boolean;
  onFetchNextPage?: () => void;
  hideAuthor?: boolean;
  renderItemActions?: (post: PostSummary) => ReactNode;
  onItemClick?: (post: PostSummary) => void;
  emptyState: ReactNode;
};

export function PostFeed({
  posts,
  isLoading = false,
  isError = false,
  errorMessage = '게시글 목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.',
  onRetry,
  hasNextPage = false,
  isFetchingNextPage = false,
  isFetchNextPageError = false,
  canFetchNextPage = true,
  onFetchNextPage,
  hideAuthor = false,
  renderItemActions,
  onItemClick,
  emptyState,
}: PostFeedProps) {
  const sentinelRef = useIntersectionObserver<HTMLDivElement>(() => {
    if (canFetchNextPage && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
      onFetchNextPage?.();
    }
  }, INFINITE_SCROLL_OPTIONS);

  if (isLoading) {
    return <PostListSkeleton />;
  }

  if (isError) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-4 py-12 text-center">
        <LuCircleAlert className="size-6 text-muted-foreground/70" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{errorMessage}</p>
        {onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-1 gap-1.5 rounded-full">
            <LuRefreshCw className="size-3.5" aria-hidden="true" />
            다시 시도
          </Button>
        ) : null}
      </div>
    );
  }

  if (posts.length === 0) {
    return <>{emptyState}</>;
  }

  return (
    <div>
      <ul className="flex flex-col divide-y divide-border/50 px-0 sm:px-6">
        {posts.map((post) => (
          <li
            key={post.id}
            className="pt-5 pb-3.5 first:pt-1 sm:pt-6 sm:pb-4"
            onClick={onItemClick ? () => onItemClick(post) : undefined}
          >
            <PostListItem
              post={post}
              hideAuthor={hideAuthor}
              extraActions={renderItemActions?.(post)}
            />
          </li>
        ))}
      </ul>

      <div ref={sentinelRef} className="flex min-h-4 items-center justify-center px-4 py-4">
        {isFetchingNextPage ? (
          <div role="status" className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
            <LuLoader className="size-4 animate-spin" aria-hidden="true" />
            <span>불러오는 중...</span>
          </div>
        ) : isFetchNextPageError ? (
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            <p className="text-xs text-muted-foreground">추가 게시글을 불러오지 못했습니다.</p>
            {onFetchNextPage ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onFetchNextPage}
                className="h-8 gap-1.5 rounded-full text-xs"
              >
                <LuRefreshCw className="size-3.5" aria-hidden="true" />
                다시 시도
              </Button>
            ) : null}
          </div>
        ) : !hasNextPage && posts.length >= END_OF_FEED_MIN_POSTS ? (
          <p className="py-2 text-xs text-muted-foreground/70">모든 글을 확인했습니다.</p>
        ) : null}
      </div>
    </div>
  );
}
