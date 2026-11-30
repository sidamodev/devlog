'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useViewerReactions } from '@/features/posts/client/use-post-reactions';
import { PostActionBar } from '@/features/posts/ui/post-action-bar';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { LuCheck, LuEllipsis, LuLink2, LuPencil, LuTrash2 } from 'react-icons/lu';
import { toast } from 'sonner';

export const APP_HEADER_ID = 'app-header';
export const APP_HEADER_CONTEXT_SLOT_ID = 'app-header-context-slot';
export const POST_TOP_ACTIONS_ID = 'post-top-actions';
export const POST_COMMENTS_SECTION_ID = 'comments';
export const COMMENT_COMPOSER_INPUT_ID = 'comment-composer-input';

const emptySubscribe = () => () => {};

export const scrollToPostComments = () => {
  const section = document.getElementById(POST_COMMENTS_SECTION_ID);
  if (!section) return;

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  window.setTimeout(() => {
    const composer = document.getElementById(COMMENT_COMPOSER_INPUT_ID) as HTMLTextAreaElement | null;
    composer?.focus({ preventScroll: true });
  }, 350);
};

function PostShareButton({ tooltipSide = 'top' }: { tooltipSide?: 'top' | 'bottom' }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('링크가 복사되었습니다.');

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      toast.error('링크 복사에 실패했습니다.');
    }
  };

  const label = copied ? '링크 복사됨' : '링크 복사';

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={() => void handleCopyLink()}
            className={cn(
              'size-8 rounded-full active:scale-90 transition-all',
              copied ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {copied ? (
              <LuCheck className="size-4" aria-hidden="true" />
            ) : (
              <LuLink2 className="size-4" aria-hidden="true" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side={tooltipSide}>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function PostAuthorMoreMenu({ postAuthorId }: { postAuthorId: string }) {
  const { data: reactions } = useViewerReactions();
  const isAuthor = reactions?.authenticated && reactions.viewer?.id === postAuthorId;

  if (!isAuthor) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="게시글 관리 메뉴"
          className="size-8 rounded-full text-muted-foreground hover:text-foreground transition-colors"
        >
          <LuEllipsis className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem disabled className="justify-between">
          <span className="flex items-center gap-2">
            <LuPencil className="size-3.5" />
            수정
          </span>
          <span className="text-[11px] text-muted-foreground">준비중</span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled className="justify-between text-destructive focus:text-destructive">
          <span className="flex items-center gap-2">
            <LuTrash2 className="size-3.5" />
            삭제
          </span>
          <span className="text-[11px] text-muted-foreground">준비중</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type PostHeaderActionBarProps = {
  postId: number;
  postAuthorId: string;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
};

export function PostHeaderActionBar({
  postId,
  postAuthorId,
  likeCount,
  commentCount,
  bookmarkCount,
}: PostHeaderActionBarProps) {
  return (
    <div id={POST_TOP_ACTIONS_ID} className="w-full sm:w-auto">
      <PostActionBar
        postId={postId}
        likeCount={likeCount}
        commentCount={commentCount}
        bookmarkCount={bookmarkCount}
        onCommentClick={scrollToPostComments}
        size="sm"
        variant="inline"
        extraActions={
          <>
            <PostShareButton />
            <PostAuthorMoreMenu postAuthorId={postAuthorId} />
          </>
        }
      />
    </div>
  );
}

type PostStickyHeaderBarProps = {
  postId: number;
  title: string;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
};

const FIXED_HEADER_HEIGHT = 64;

export function PostStickyHeaderBar({
  postId,
  title,
  likeCount,
  commentCount,
  bookmarkCount,
}: PostStickyHeaderBarProps) {
  const [visible, setVisible] = useState(false);

  const portalTarget = useSyncExternalStore(
    emptySubscribe,
    () => document.getElementById(APP_HEADER_CONTEXT_SLOT_ID),
    () => null,
  );

  useEffect(() => {
    let rafId: number | null = null;

    const updateVisibility = () => {
      rafId = null;
      const topEl = document.getElementById(POST_TOP_ACTIONS_ID);

      if (!topEl) {
        setVisible(false);
        return;
      }

      const topRect = topEl.getBoundingClientRect();
      setVisible(topRect.bottom < FIXED_HEADER_HEIGHT);
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateVisibility);
    };

    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  useEffect(() => {
    const header = document.getElementById(APP_HEADER_ID);
    if (!header) return;

    if (visible) {
      header.dataset.postBarActive = 'true';
    } else {
      delete header.dataset.postBarActive;
    }

    return () => {
      delete header.dataset.postBarActive;
    };
  }, [visible]);

  if (!portalTarget) {
    return null;
  }

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return createPortal(
    <div
      aria-hidden={!visible}
      className={cn(
        'flex w-full max-w-3xl items-center justify-end gap-4 transition-all duration-200 ease-out sm:justify-center md:justify-between',
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none -translate-y-1.5 opacity-0 max-sm:hidden',
      )}
    >
      <button
        type="button"
        onClick={handleScrollToTop}
        title={title}
        tabIndex={visible ? 0 : -1}
        className="hidden min-w-0 flex-1 truncate text-left text-sm font-semibold text-foreground/90 transition-colors hover:text-foreground md:block"
      >
        {title}
      </button>

      <div className="shrink-0">
        <PostActionBar
          postId={postId}
          likeCount={likeCount}
          commentCount={commentCount}
          bookmarkCount={bookmarkCount}
          onCommentClick={scrollToPostComments}
          size="sm"
          variant="pill"
          tooltipSide="bottom"
          extraActions={<PostShareButton tooltipSide="bottom" />}
        />
      </div>
    </div>,
    portalTarget,
  );
}
