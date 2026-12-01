'use client';

import { LoginModal } from '@/components/auth/login-modal';
import { EmptyState } from '@/components/empty-state';
import { useCreateComment, usePostComments } from '@/features/comments/client/use-post-comments';
import type { PostCommentsResponse } from '@/features/comments/shared/comment.contracts';
import { CommentForm } from '@/features/comments/ui/comment-form';
import { CommentItem } from '@/features/comments/ui/comment-item';
import { useViewerReactions } from '@/features/posts/client/use-post-reactions';
import { MessageCircle } from 'lucide-react';

type PostCommentSectionProps = {
  postId: number;
  postAuthorId: string;
  initialCommentCount: number;
  initialComments?: PostCommentsResponse | null;
  composerInputId?: string;
};

export function PostCommentSection({
  postId,
  postAuthorId,
  initialCommentCount,
  initialComments,
  composerInputId,
}: PostCommentSectionProps) {
  const { data: reactions, isPending: isAuthPending } = useViewerReactions();
  const { data: commentsData, isLoading } = usePostComments(postId, initialComments ?? undefined);
  const createCommentMutation = useCreateComment(postId);

  const isAuthLoading = isAuthPending && reactions === undefined;
  const isAuthenticated = reactions?.authenticated ?? false;
  const viewerId = reactions?.viewer?.id ?? null;

  const comments = commentsData?.comments ?? [];
  const commentCount = commentsData?.commentCount ?? initialCommentCount;

  const handleCreateComment = async (content: string) => {
    try {
      await createCommentMutation.mutateAsync({ content });
      return true;
    } catch {
      return false;
    }
  };

  return (
    <section aria-label="댓글">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">댓글</h2>
        <span className="text-sm font-medium text-muted-foreground tabular-nums">{commentCount}</span>
      </div>

      {isAuthLoading ? (
        <div
          aria-hidden="true"
          className="h-[48px] w-full rounded-lg border border-border/60 bg-muted/40 animate-pulse"
        />
      ) : isAuthenticated ? (
        <CommentForm
          id={composerInputId}
          placeholder="글에 대한 생각이나 질문을 남겨보세요..."
          submitLabel="댓글 작성"
          pendingLabel="등록 중..."
          isPending={createCommentMutation.isPending}
          collapsible
          onSubmit={handleCreateComment}
        />
      ) : (
        <LoginModal
          hash="comments"
          title="댓글을 남기려면 로그인하세요"
          description="로그인하고 글에 대한 생각이나 질문을 공유해보세요."
          trigger={
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/90 px-4 py-3 text-left shadow-2xs transition-colors hover:border-foreground/25 hover:bg-background dark:bg-card/80 dark:hover:bg-card"
            >
              <span className="text-sm text-muted-foreground">로그인하고 댓글을 남겨보세요.</span>
              <span className="inline-flex h-8 shrink-0 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">
                로그인
              </span>
            </button>
          }
        />
      )}

      <div className="mt-6">
        {isLoading && !commentsData ? (
          <div aria-hidden="true" className="space-y-5 py-2">
            {[0, 1].map((item) => (
              <div key={item} className="flex items-start gap-3">
                <div className="size-8 shrink-0 rounded-full bg-muted animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-28 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-4/5 rounded bg-muted animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <EmptyState
            variant="plain"
            icon={MessageCircle}
            title="아직 댓글이 없습니다."
            description="첫 번째 댓글을 남겨 대화를 시작해보세요."
            className="min-h-40 py-10"
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {comments.map((thread) => (
              <CommentItem
                key={thread.id}
                postId={postId}
                postAuthorId={postAuthorId}
                thread={thread}
                viewerId={viewerId}
                isAuthenticated={isAuthenticated}
                isAuthLoading={isAuthLoading}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
