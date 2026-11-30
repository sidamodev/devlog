import type { Author } from '@/features/posts/shared/post.types';

export type CommentReplyItem = {
  id: number;
  postId: number;
  parentId: number;
  content: string;
  authorId: string;
  author: Author;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
};

export type CommentThreadItem = {
  id: number;
  postId: number;
  parentId: null;
  content: string;
  authorId: string;
  author: Author;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  isDeleted: boolean;
  replies: CommentReplyItem[];
};

export type PostCommentsResponse = {
  postId: number;
  commentCount: number;
  comments: CommentThreadItem[];
};

export type CommentErrorCode = 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'INTERNAL_ERROR';

export type CommentActionError = {
  ok: false;
  error: {
    code: CommentErrorCode;
    message: string;
  };
};

export type CreateCommentInput = {
  postId: number;
  content: string;
  parentId?: number | null;
};

export type CreateCommentResult =
  | {
      ok: true;
      comment: CommentThreadItem | CommentReplyItem;
      commentCount: number;
    }
  | CommentActionError;

export type UpdateCommentInput = {
  commentId: number;
  content: string;
};

export type UpdateCommentResult =
  | {
      ok: true;
      comment: {
        id: number;
        postId: number;
        parentId: number | null;
        content: string;
        updatedAt: string;
        isEdited: boolean;
      };
    }
  | CommentActionError;

export type DeleteCommentResult =
  | {
      ok: true;
      postId: number;
      commentId: number;
      parentId: number | null;
      softDeleted: boolean;
      removedParentId?: number;
      commentCount: number;
    }
  | CommentActionError;
