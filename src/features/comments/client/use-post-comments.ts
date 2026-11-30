'use client';

import {
  createCommentAction,
  deleteCommentAction,
  updateCommentAction,
} from '@/features/comments/server/actions';
import { commentKeys } from '@/features/comments/shared/comment-query-keys';
import type {
  CommentReplyItem,
  CommentThreadItem,
  PostCommentsResponse,
} from '@/features/comments/shared/comment.contracts';
import { COMMENT_MESSAGES } from '@/features/comments/shared/comment.rules';
import { patchPostCounts } from '@/features/posts/client/use-post-reactions';
import { fetchJson } from '@/lib/http/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const isReplyItem = (comment: CommentThreadItem | CommentReplyItem): comment is CommentReplyItem =>
  comment.parentId !== null;

export const usePostComments = (postId: number, initialData?: PostCommentsResponse) => {
  return useQuery({
    queryKey: commentKeys.byPost(postId),
    queryFn: () => fetchJson<PostCommentsResponse>(`/api/posts/${postId}/comments`),
    initialData,
    staleTime: 1000 * 60,
  });
};

export const useCreateComment = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: { content: string; parentId?: number | null }) => {
      const result = await createCommentAction({
        postId,
        content: variables.content,
        parentId: variables.parentId ?? null,
      });

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      return result;
    },
    onSuccess: (result) => {
      queryClient.setQueryData<PostCommentsResponse>(commentKeys.byPost(postId), (prev) => {
        if (!prev) {
          if (isReplyItem(result.comment)) {
            return prev;
          }
          return {
            postId,
            commentCount: result.commentCount,
            comments: [result.comment],
          };
        }

        if (isReplyItem(result.comment)) {
          const reply = result.comment;
          return {
            ...prev,
            commentCount: result.commentCount,
            comments: prev.comments.map((thread) =>
              thread.id === reply.parentId
                ? {
                    ...thread,
                    replies: [...thread.replies, reply],
                  }
                : thread,
            ),
          };
        }

        return {
          ...prev,
          commentCount: result.commentCount,
          comments: [...prev.comments, result.comment],
        };
      });

      patchPostCounts(queryClient, postId, { commentCount: result.commentCount });
      void queryClient.invalidateQueries({ queryKey: commentKeys.byPost(postId) });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : COMMENT_MESSAGES.createError);
    },
  });
};

export const useUpdateComment = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: { commentId: number; content: string }) => {
      const result = await updateCommentAction(variables);
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      return result;
    },
    onSuccess: (result) => {
      const updated = result.comment;

      queryClient.setQueryData<PostCommentsResponse>(commentKeys.byPost(postId), (prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          comments: prev.comments.map((thread) => {
            if (updated.parentId === null && thread.id === updated.id) {
              return {
                ...thread,
                content: updated.content,
                updatedAt: updated.updatedAt,
                isEdited: updated.isEdited,
              };
            }

            if (updated.parentId === thread.id) {
              return {
                ...thread,
                replies: thread.replies.map((reply) =>
                  reply.id === updated.id
                    ? {
                        ...reply,
                        content: updated.content,
                        updatedAt: updated.updatedAt,
                        isEdited: updated.isEdited,
                      }
                    : reply,
                ),
              };
            }

            return thread;
          }),
        };
      });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : COMMENT_MESSAGES.updateError);
    },
  });
};

export const useDeleteComment = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (commentId: number) => {
      const result = await deleteCommentAction(commentId);
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      return result;
    },
    onSuccess: (result) => {
      queryClient.setQueryData<PostCommentsResponse>(commentKeys.byPost(postId), (prev) => {
        if (!prev) return prev;

        if (result.softDeleted) {
          return {
            ...prev,
            commentCount: result.commentCount,
            comments: prev.comments.map((thread) =>
              thread.id === result.commentId
                ? {
                    ...thread,
                    content: '',
                    authorId: '',
                    author: { id: '', username: '', name: '', image: null },
                    isEdited: false,
                    isDeleted: true,
                  }
                : thread,
            ),
          };
        }

        if (result.parentId === null) {
          return {
            ...prev,
            commentCount: result.commentCount,
            comments: prev.comments.filter((thread) => thread.id !== result.commentId),
          };
        }

        return {
          ...prev,
          commentCount: result.commentCount,
          comments: prev.comments
            .filter((thread) => thread.id !== result.removedParentId)
            .map((thread) =>
              thread.id === result.parentId
                ? {
                    ...thread,
                    replies: thread.replies.filter((reply) => reply.id !== result.commentId),
                  }
                : thread,
            ),
        };
      });

      patchPostCounts(queryClient, postId, { commentCount: result.commentCount });
      toast.success('댓글이 삭제되었습니다.');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : COMMENT_MESSAGES.deleteError);
    },
  });
};
