'use client';

import { LoginModal } from '@/components/auth/login-modal';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  useTogglePostBookmark,
  useTogglePostLike,
  useViewerReactions,
} from '@/features/posts/client/use-post-reactions';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useState } from 'react';
import { AiFillLike, AiOutlineLike } from 'react-icons/ai';
import { IoBookmark, IoBookmarkOutline, IoChatbubbleOutline } from 'react-icons/io5';

type PostActionBarProps = {
  postId: number;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
  commentHref?: string;
  size?: 'sm' | 'md';
  className?: string;
};

export function PostActionBar({
  postId,
  likeCount,
  commentCount,
  bookmarkCount,
  commentHref,
  size = 'sm',
  className,
}: PostActionBarProps) {
  const { data: reactions } = useViewerReactions();
  const likeMutation = useTogglePostLike(postId);
  const bookmarkMutation = useTogglePostBookmark(postId);

  const [overrideLikeCount, setOverrideLikeCount] = useState<number | null>(null);
  const [overrideBookmarkCount, setOverrideBookmarkCount] = useState<number | null>(null);

  const isAuthenticated = reactions?.authenticated ?? false;
  const isLiked = reactions?.likedPostIds.includes(postId) ?? false;
  const isBookmarked = reactions?.bookmarkedPostIds.includes(postId) ?? false;

  const displayedLikeCount = overrideLikeCount ?? likeCount;
  const displayedBookmarkCount = overrideBookmarkCount ?? bookmarkCount;

  const buttonHeightClass = size === 'md' ? 'h-9' : 'h-8';
  const iconSizeClass = size === 'md' ? 'size-[18px]' : 'size-4';
  const countTextClass = size === 'md' ? 'text-sm font-medium tabular-nums' : 'text-xs font-medium tabular-nums';

  const handleToggleLike = () => {
    if (likeMutation.isPending) return;
    const nextLiked = !isLiked;
    const nextCount = Math.max(0, displayedLikeCount + (nextLiked ? 1 : -1));
    setOverrideLikeCount(nextCount);
    likeMutation.mutate(
      { nextLiked, nextCount },
      {
        onSuccess: (result) => setOverrideLikeCount(result.likeCount),
        onError: () => setOverrideLikeCount(null),
      },
    );
  };

  const handleToggleBookmark = () => {
    if (bookmarkMutation.isPending) return;
    const nextBookmarked = !isBookmarked;
    const nextCount = Math.max(0, displayedBookmarkCount + (nextBookmarked ? 1 : -1));
    setOverrideBookmarkCount(nextCount);
    bookmarkMutation.mutate(
      { nextBookmarked, nextCount },
      {
        onSuccess: (result) => setOverrideBookmarkCount(result.bookmarkCount),
        onError: () => setOverrideBookmarkCount(null),
      },
    );
  };

  const likeButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={isLiked ? '좋아요 취소' : '좋아요'}
      aria-pressed={isLiked}
      disabled={likeMutation.isPending}
      onClick={isAuthenticated ? handleToggleLike : undefined}
      className={cn(
        buttonHeightClass,
        'rounded-full px-2.5 gap-0.5 active:scale-95 transition-all',
        isLiked ? 'text-foreground hover:text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {isLiked ? (
        <AiFillLike className={iconSizeClass} aria-hidden="true" />
      ) : (
        <AiOutlineLike className={iconSizeClass} aria-hidden="true" />
      )}
      <span className={countTextClass}>{displayedLikeCount}</span>
    </Button>
  );

  const commentContent = (
    <>
      <IoChatbubbleOutline className={iconSizeClass} aria-hidden="true" />
      <span className={countTextClass}>{commentCount}</span>
    </>
  );

  const bookmarkLabel = isBookmarked ? '북마크 해제' : '북마크 저장';

  const bookmarkButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={bookmarkLabel}
      aria-pressed={isBookmarked}
      disabled={bookmarkMutation.isPending}
      onClick={isAuthenticated ? handleToggleBookmark : undefined}
      className={cn(
        size === 'md' ? 'size-9' : 'size-8',
        'rounded-full active:scale-90 transition-all',
        isBookmarked ? 'text-foreground hover:text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {isBookmarked ? (
        <IoBookmark className={iconSizeClass} aria-hidden="true" />
      ) : (
        <IoBookmarkOutline className={iconSizeClass} aria-hidden="true" />
      )}
    </Button>
  );

  return (
    <div className={cn('flex w-full items-center justify-between', className)}>
      <div className="-ml-2.5 flex items-center gap-1">
        {isAuthenticated ? likeButton : <LoginModal trigger={likeButton} />}

        {commentHref ? (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={cn(
              buttonHeightClass,
              'rounded-full px-2.5 gap-0.5 text-muted-foreground hover:text-foreground transition-colors',
            )}
          >
            <Link href={commentHref} aria-label={`댓글 ${commentCount}개 보기`}>
              {commentContent}
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`댓글 ${commentCount}개`}
            className={cn(
              buttonHeightClass,
              'rounded-full px-2.5 gap-1.5 text-muted-foreground hover:text-foreground transition-colors',
            )}
          >
            {commentContent}
          </Button>
        )}
      </div>

      <div className="-mr-2 flex items-center">
        {isAuthenticated ? (
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>{bookmarkButton}</TooltipTrigger>
              <TooltipContent side="top">{bookmarkLabel}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <LoginModal trigger={bookmarkButton} />
        )}
      </div>
    </div>
  );
}
