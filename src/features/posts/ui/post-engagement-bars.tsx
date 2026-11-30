'use client';

import { PostActionBar } from '@/features/posts/ui/post-action-bar';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

export const POST_TOP_ACTIONS_ID = 'post-top-actions';
export const POST_COMMENTS_SECTION_ID = 'comments';
export const COMMENT_COMPOSER_INPUT_ID = 'comment-composer-input';

export const scrollToPostComments = () => {
  const section = document.getElementById(POST_COMMENTS_SECTION_ID);
  if (!section) return;

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  window.setTimeout(() => {
    const composer = document.getElementById(COMMENT_COMPOSER_INPUT_ID) as HTMLTextAreaElement | null;
    composer?.focus({ preventScroll: true });
  }, 350);
};

type PostEngagementBarProps = {
  postId: number;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
};

export function PostHeaderActionBar({
  postId,
  likeCount,
  commentCount,
  bookmarkCount,
}: PostEngagementBarProps) {
  return (
    <div id={POST_TOP_ACTIONS_ID} className="mb-8 border-y border-border/70 py-1.5">
      <PostActionBar
        postId={postId}
        likeCount={likeCount}
        commentCount={commentCount}
        bookmarkCount={bookmarkCount}
        onCommentClick={scrollToPostComments}
        size="md"
      />
    </div>
  );
}

const FIXED_HEADER_HEIGHT = 64;

export function PostFloatingActionBar({
  postId,
  likeCount,
  commentCount,
  bookmarkCount,
}: PostEngagementBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId: number | null = null;

    const updateVisibility = () => {
      rafId = null;
      const topEl = document.getElementById(POST_TOP_ACTIONS_ID);
      const footerEl = document.getElementById(POST_COMMENTS_SECTION_ID);

      if (!topEl || !footerEl) {
        setVisible(false);
        return;
      }

      const topRect = topEl.getBoundingClientRect();
      const footerRect = footerEl.getBoundingClientRect();

      const passedTopBar = topRect.bottom < FIXED_HEADER_HEIGHT;
      const footerNotYetVisible = footerRect.top > window.innerHeight - 48;

      setVisible(passedTopBar && footerNotYetVisible);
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

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        'fixed left-1/2 z-30 -translate-x-1/2 sm:left-[calc(50%+2.5rem)]',
        'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] sm:bottom-6',
        'transition-all duration-200 ease-out',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <div className="rounded-full border border-border/80 bg-background/90 px-2 py-1 shadow-lg shadow-black/5 backdrop-blur-md dark:bg-card/90 dark:shadow-black/30">
        <PostActionBar
          postId={postId}
          likeCount={likeCount}
          commentCount={commentCount}
          bookmarkCount={bookmarkCount}
          onCommentClick={scrollToPostComments}
          size="sm"
          variant="pill"
        />
      </div>
    </div>
  );
}
