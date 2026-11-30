'use client';

import { LoginModal } from '@/components/auth/login-modal';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  usePostCounts,
  useTogglePostBookmark,
  useTogglePostLike,
  useViewerReactions,
} from '@/features/posts/client/use-post-reactions';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AiFillLike, AiOutlineLike } from 'react-icons/ai';
import { IoBookmark, IoBookmarkOutline, IoChatbubbleOutline } from 'react-icons/io5';

type PostActionBarProps = {
  postId: number;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
  commentHref?: string;
  onCommentClick?: () => void;
  size?: 'sm' | 'md';
  variant?: 'bar' | 'inline' | 'pill';
  tooltipSide?: 'top' | 'bottom';
  extraActions?: ReactNode;
  className?: string;
};

export function PostActionBar({
  postId,
  likeCount,
  commentCount,
  bookmarkCount,
  commentHref,
  onCommentClick,
  size = 'sm',
  variant = 'bar',
  tooltipSide = 'top',
  extraActions,
  className,
}: PostActionBarProps) {
  const { data: reactions, isPending: isAuthPending } = useViewerReactions();
  const { data: syncedCounts } = usePostCounts(postId);
  const likeMutation = useTogglePostLike(postId);
  const bookmarkMutation = useTogglePostBookmark(postId);

  const isAuthLoading = isAuthPending && reactions === undefined;
  const isAuthenticated = reactions?.authenticated ?? false;
  const isLiked = reactions?.likedPostIds.includes(postId) ?? false;
  const isBookmarked = reactions?.bookmarkedPostIds.includes(postId) ?? false;

  const displayedLikeCount = syncedCounts?.likeCount ?? likeCount;
  const displayedCommentCount = syncedCounts?.commentCount ?? commentCount;
  const displayedBookmarkCount = syncedCounts?.bookmarkCount ?? bookmarkCount;

  const buttonHeightClass = size === 'md' ? 'h-9' : 'h-8';
  const iconButtonSizeClass = size === 'md' ? 'size-9' : 'size-8';
  const iconSizeClass = size === 'md' ? 'size-[18px]' : 'size-4';
  const countTextClass =
    size === 'md' ? 'text-sm font-medium tabular-nums' : 'text-[13px] font-medium tabular-nums';

  const handleToggleLike = () => {
    if (likeMutation.isPending) return;
    const nextLiked = !isLiked;
    const nextCount = Math.max(0, displayedLikeCount + (nextLiked ? 1 : -1));
    likeMutation.mutate({ nextLiked, nextCount });
  };

  const handleToggleBookmark = () => {
    if (bookmarkMutation.isPending) return;
    const nextBookmarked = !isBookmarked;
    const nextCount = Math.max(0, displayedBookmarkCount + (nextBookmarked ? 1 : -1));
    bookmarkMutation.mutate({ nextBookmarked, nextCount });
  };

  const likeButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={isLiked ? '좋아요 취소' : '좋아요'}
      aria-pressed={isLiked}
      disabled={isAuthLoading || likeMutation.isPending}
      onClick={isAuthenticated ? handleToggleLike : undefined}
      className={cn(
        buttonHeightClass,
        'rounded-full px-2.5 gap-1.5 active:scale-95 transition-all',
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

  const likeControl =
    isAuthLoading || isAuthenticated ? (
      likeButton
    ) : (
      <LoginModal
        title="좋아요를 남기려면 로그인하세요"
        description="로그인하고 마음에 드는 글에 공감을 남겨보세요."
        trigger={likeButton}
      />
    );

  const commentContent = (
    <>
      <IoChatbubbleOutline className={iconSizeClass} aria-hidden="true" />
      <span className={countTextClass}>{displayedCommentCount}</span>
    </>
  );

  const commentButton = commentHref ? (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className={cn(
        buttonHeightClass,
        'rounded-full px-2.5 gap-1.5 text-muted-foreground hover:text-foreground transition-colors',
      )}
    >
      <Link href={commentHref} aria-label={`댓글 ${displayedCommentCount}개 보기`}>
        {commentContent}
      </Link>
    </Button>
  ) : (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onCommentClick}
      aria-label={`댓글 ${displayedCommentCount}개`}
      className={cn(
        buttonHeightClass,
        'rounded-full px-2.5 gap-1.5 text-muted-foreground hover:text-foreground transition-colors',
      )}
    >
      {commentContent}
    </Button>
  );

  const bookmarkLabel = isBookmarked ? '북마크 해제' : '북마크 저장';

  const bookmarkButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={bookmarkLabel}
      aria-pressed={isBookmarked}
      disabled={isAuthLoading || bookmarkMutation.isPending}
      onClick={isAuthenticated ? handleToggleBookmark : undefined}
      className={cn(
        iconButtonSizeClass,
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

  const bookmarkControl = isAuthLoading ? (
    bookmarkButton
  ) : isAuthenticated ? (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{bookmarkButton}</TooltipTrigger>
        <TooltipContent side={tooltipSide}>{bookmarkLabel}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ) : (
    <LoginModal
      title="글을 저장하려면 로그인하세요"
      description="로그인하고 나중에 다시 읽고 싶은 글을 북마크해보세요."
      trigger={bookmarkButton}
    />
  );

  if (variant === 'pill') {
    return (
      <div className={cn('flex items-center gap-0.5', className)}>
        {likeControl}
        {commentButton}
        <div className="mx-1 h-3.5 w-px bg-border/80" aria-hidden="true" />
        {bookmarkControl}
        {extraActions}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        className={cn(
          'flex w-full items-center justify-between sm:w-auto sm:justify-end sm:gap-1',
          className,
        )}
      >
        <div className="-ml-2.5 flex items-center gap-0.5 sm:ml-0">
          {likeControl}
          {commentButton}
        </div>

        <div className="mx-1 hidden h-3.5 w-px bg-border/80 sm:block" aria-hidden="true" />

        <div className="-mr-1.5 flex items-center gap-0.5">
          {bookmarkControl}
          {extraActions}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex w-full items-center justify-between', className)}>
      <div className="-ml-2.5 flex items-center gap-0.5">
        {likeControl}
        {commentButton}
      </div>

      <div className="-mr-2 flex items-center gap-0.5">
        {bookmarkControl}
        {extraActions}
      </div>
    </div>
  );
}
