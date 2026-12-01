'use client';

import { LoginModal } from '@/components/auth/login-modal';
import { RelativeTime } from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCreateComment, useDeleteComment, useUpdateComment } from '@/features/comments/client/use-post-comments';
import type { CommentReplyItem, CommentThreadItem } from '@/features/comments/shared/comment.contracts';
import { CommentForm } from '@/features/comments/ui/comment-form';
import type { Author } from '@/features/posts/shared/post.types';
import { cn } from '@/lib/utils';
import { ChevronDown, CornerDownRight, Ellipsis, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type CommentEntryCardProps = {
  postId: number;
  postAuthorId: string;
  comment: {
    id: number;
    content: string;
    authorId: string;
    author: Author;
    createdAt: string;
    isEdited: boolean;
  };
  viewerId: string | null;
  isAuthenticated: boolean;
  isAuthLoading?: boolean;
  isReply?: boolean;
  hasReplies?: boolean;
  replyCount?: number;
  isReplyFormOpen?: boolean;
  isRepliesExpanded?: boolean;
  repliesListId?: string;
  onToggleReplyForm?: () => void;
  onToggleReplies?: () => void;
};

function ReplyTriggerButton({
  isAuthenticated,
  isAuthLoading = false,
  isActive = false,
  onClick,
}: {
  isAuthenticated: boolean;
  isAuthLoading?: boolean;
  isActive?: boolean;
  onClick?: () => void;
}) {
  const button = (
    <button
      type="button"
      disabled={isAuthLoading}
      onClick={isAuthenticated ? onClick : undefined}
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60',
        isActive ? 'bg-muted/70 text-foreground' : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
      )}
    >
      <CornerDownRight className="size-3.5" aria-hidden="true" />
      <span>답글 달기</span>
    </button>
  );

  if (isAuthLoading || isAuthenticated) {
    return button;
  }

  return (
    <LoginModal
      hash="comments"
      title="답글을 남기려면 로그인하세요"
      description="로그인하고 대화에 참여해보세요."
      trigger={button}
    />
  );
}

function RepliesToggleButton({
  replyCount,
  isExpanded,
  controlsId,
  onToggle,
}: {
  replyCount: number;
  isExpanded: boolean;
  controlsId: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={isExpanded}
      aria-controls={controlsId}
      aria-label={isExpanded ? `답글 ${replyCount}개 접기` : `답글 ${replyCount}개 보기`}
      onClick={onToggle}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-all hover:bg-muted/70 hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <ChevronDown
        className={cn('size-3.5 transition-transform duration-200', isExpanded && 'rotate-180')}
        aria-hidden="true"
      />
      <span>{isExpanded ? `답글 ${replyCount}개` : `답글 ${replyCount}개 보기`}</span>
    </button>
  );
}

function CommentAuthorAvatar({ author, size }: { author: Author; size: 'sm' | 'md' }) {
  const sizeClass = size === 'md' ? 'size-8' : 'size-7';
  const fallbackChar = author.name.charAt(0).toUpperCase() || '?';
  const avatar = (
    <Avatar className={cn(sizeClass, 'border border-border/50')}>
      <AvatarImage src={author.image ?? undefined} alt={author.name} />
      <AvatarFallback className="text-xs font-medium">{fallbackChar}</AvatarFallback>
    </Avatar>
  );

  if (!author.username) {
    return avatar;
  }

  return (
    <Link href={`/@${author.username}`} className="shrink-0 rounded-full transition hover:brightness-90">
      {avatar}
    </Link>
  );
}

function CommentEntryCard({
  postId,
  postAuthorId,
  comment,
  viewerId,
  isAuthenticated,
  isAuthLoading = false,
  isReply = false,
  hasReplies = false,
  replyCount = 0,
  isReplyFormOpen = false,
  isRepliesExpanded = true,
  repliesListId,
  onToggleReplyForm,
  onToggleReplies,
}: CommentEntryCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const updateMutation = useUpdateComment(postId);
  const deleteMutation = useDeleteComment(postId);

  const isOwner = viewerId !== null && viewerId === comment.authorId;
  const isPostAuthor = comment.authorId === postAuthorId;

  const handleUpdate = async (content: string) => {
    try {
      await updateMutation.mutateAsync({ commentId: comment.id, content });
      setIsEditing(false);
      return true;
    } catch {
      return false;
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(comment.id);
      setIsDeleteDialogOpen(false);
    } catch {
      // 에러 토스트는 mutation onError에서 처리
    }
  };

  return (
    <div className="flex items-start gap-2.5 sm:gap-3">
      <CommentAuthorAvatar author={comment.author} size={isReply ? 'sm' : 'md'} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {comment.author.username ? (
              <Link
                href={`/@${comment.author.username}`}
                className="truncate text-sm font-medium text-foreground hover:underline"
              >
                {comment.author.name}
              </Link>
            ) : (
              <span className="truncate text-sm font-medium text-foreground">{comment.author.name}</span>
            )}

            {isPostAuthor && (
              <Badge
                variant="secondary"
                className="h-4.5 rounded-sm px-1.5 text-[10px] font-medium leading-none"
              >
                작성자
              </Badge>
            )}

            <span className="text-xs text-muted-foreground" aria-hidden="true">
              ·
            </span>
            <RelativeTime date={comment.createdAt} className="text-xs text-muted-foreground" />
            {comment.isEdited && <span className="text-xs text-muted-foreground/80">(수정됨)</span>}
          </div>

          {isOwner && !isEditing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="댓글 메뉴"
                  className="-mr-1.5 size-7 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <Ellipsis className="size-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-28">
                <DropdownMenuItem className="cursor-pointer" onClick={() => setIsEditing(true)}>
                  <Pencil className="mr-2 size-3.5" aria-hidden="true" />
                  <span>수정</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2 className="mr-2 size-3.5" aria-hidden="true" />
                  <span>삭제</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {isEditing ? (
          <div className="mt-2">
            <CommentForm
              initialValue={comment.content}
              placeholder="댓글을 수정하세요..."
              submitLabel="저장"
              pendingLabel="저장 중..."
              isPending={updateMutation.isPending}
              autoFocus
              compact
              onSubmit={handleUpdate}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        ) : (
          <p className="mt-1.5 whitespace-pre-wrap wrap-break-word text-[14.5px] leading-relaxed text-foreground/90">
            {comment.content}
          </p>
        )}

        {!isReply && !isEditing && (
          <div className="-ml-2 mt-1.5 flex items-center">
            {replyCount > 0 && onToggleReplies && repliesListId ? (
              <RepliesToggleButton
                replyCount={replyCount}
                isExpanded={isRepliesExpanded}
                controlsId={repliesListId}
                onToggle={onToggleReplies}
              />
            ) : onToggleReplyForm ? (
              <ReplyTriggerButton
                isAuthenticated={isAuthenticated}
                isAuthLoading={isAuthLoading}
                isActive={isReplyFormOpen}
                onClick={onToggleReplyForm}
              />
            ) : null}
          </div>
        )}
      </div>

      <Dialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!deleteMutation.isPending) {
            setIsDeleteDialogOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>댓글을 삭제할까요?</DialogTitle>
            <DialogDescription>
              {hasReplies
                ? '답글이 있는 댓글은 내용만 삭제되며, 달린 답글은 그대로 유지됩니다.'
                : '삭제한 댓글은 복구할 수 없습니다.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteDialogOpen(false)}
              className="px-4"
            >
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => void handleDelete()}
              className="px-4"
            >
              {deleteMutation.isPending ? '삭제 중...' : '삭제'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type CommentItemProps = {
  postId: number;
  postAuthorId: string;
  thread: CommentThreadItem;
  viewerId: string | null;
  isAuthenticated: boolean;
  isAuthLoading?: boolean;
};

export function CommentItem({
  postId,
  postAuthorId,
  thread,
  viewerId,
  isAuthenticated,
  isAuthLoading = false,
}: CommentItemProps) {
  const [isReplyFormOpen, setIsReplyFormOpen] = useState(false);
  const [isRepliesExpanded, setIsRepliesExpanded] = useState(true);
  const createReplyMutation = useCreateComment(postId);

  const replyCount = thread.replies.length;
  const hasReplies = replyCount > 0;
  const repliesListId = `comment-replies-${thread.id}`;
  const showRepliesThread = hasReplies && isRepliesExpanded;
  const showStandaloneReplyForm = !hasReplies && isReplyFormOpen && !thread.isDeleted;

  const handleToggleReplies = () => {
    setIsRepliesExpanded((prev) => {
      const next = !prev;
      if (!next) {
        setIsReplyFormOpen(false);
      }
      return next;
    });
  };

  const handleCollapseReplies = () => {
    setIsRepliesExpanded(false);
    setIsReplyFormOpen(false);
  };

  const handleToggleReplyForm = () => {
    setIsReplyFormOpen((prev) => !prev);
  };

  const handleCreateReply = async (content: string) => {
    try {
      await createReplyMutation.mutateAsync({
        content,
        parentId: thread.id,
      });
      setIsRepliesExpanded(true);
      setIsReplyFormOpen(false);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <li className="py-5 first:pt-2">
      {thread.isDeleted ? (
        <div className="flex items-start gap-2.5 py-1 sm:gap-3">
          <div
            className="size-8 shrink-0 rounded-full border border-dashed border-border/80 bg-muted/40"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-sm text-muted-foreground/80">삭제된 댓글입니다.</p>
            {hasReplies ? (
              <div className="-ml-2 mt-1.5 flex items-center">
                <RepliesToggleButton
                  replyCount={replyCount}
                  isExpanded={isRepliesExpanded}
                  controlsId={repliesListId}
                  onToggle={handleToggleReplies}
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <CommentEntryCard
          postId={postId}
          postAuthorId={postAuthorId}
          comment={thread}
          viewerId={viewerId}
          isAuthenticated={isAuthenticated}
          isAuthLoading={isAuthLoading}
          hasReplies={hasReplies}
          replyCount={replyCount}
          isReplyFormOpen={isReplyFormOpen}
          isRepliesExpanded={isRepliesExpanded}
          repliesListId={repliesListId}
          onToggleReplyForm={handleToggleReplyForm}
          onToggleReplies={handleToggleReplies}
        />
      )}

      {showRepliesThread && (
        <div className="relative mt-2.5 ml-10.5 pl-3.5 sm:ml-11 sm:pl-4">
          <button
            type="button"
            onClick={handleCollapseReplies}
            aria-label={`답글 ${replyCount}개 접기`}
            title="답글 접기"
            className="group/rail absolute inset-y-0 -left-2.5 flex w-5 justify-center focus-visible:outline-none"
          >
            <span className="h-full w-px bg-border/80 transition-colors group-hover/rail:w-[1.5px] group-hover/rail:bg-foreground/45 group-focus-visible/rail:w-[1.5px] group-focus-visible/rail:bg-foreground/60" />
          </button>

          <div className="space-y-4">
            <ul id={repliesListId} className="space-y-4">
              {thread.replies.map((reply: CommentReplyItem) => (
                <li key={reply.id}>
                  <CommentEntryCard
                    postId={postId}
                    postAuthorId={postAuthorId}
                    comment={reply}
                    viewerId={viewerId}
                    isAuthenticated={isAuthenticated}
                    isReply
                  />
                </li>
              ))}
            </ul>

            {!thread.isDeleted &&
              (isReplyFormOpen ? (
                <CommentForm
                  placeholder={`${thread.author.name}님에게 답글 남기기...`}
                  submitLabel="답글 작성"
                  pendingLabel="등록 중..."
                  isPending={createReplyMutation.isPending}
                  autoFocus
                  compact
                  onSubmit={handleCreateReply}
                  onCancel={() => setIsReplyFormOpen(false)}
                />
              ) : (
                <div className="-ml-2 flex items-center">
                  <ReplyTriggerButton
                    isAuthenticated={isAuthenticated}
                    isAuthLoading={isAuthLoading}
                    onClick={() => setIsReplyFormOpen(true)}
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {showStandaloneReplyForm && (
        <div className="mt-2.5 ml-10.5 border-l border-border/80 pl-3.5 sm:ml-11 sm:pl-4">
          <CommentForm
            placeholder={`${thread.author.name}님에게 답글 남기기...`}
            submitLabel="답글 작성"
            pendingLabel="등록 중..."
            isPending={createReplyMutation.isPending}
            autoFocus
            compact
            onSubmit={handleCreateReply}
            onCancel={() => setIsReplyFormOpen(false)}
          />
        </div>
      )}
    </li>
  );
}
