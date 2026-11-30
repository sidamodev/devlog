'use server';

import {
  createCommentRecord,
  deleteCommentRecord,
  updateCommentRecord,
} from '@/features/posts/server/comment.repository';
import { toCommentAuthor } from '@/features/posts/server/comment.service';
import type {
  CreateCommentInput,
  CreateCommentResult,
  DeleteCommentResult,
  UpdateCommentInput,
  UpdateCommentResult,
} from '@/features/posts/shared/comment.contracts';
import { COMMENT_MESSAGES } from '@/features/posts/shared/comment.rules';
import { validateCommentContent } from '@/features/posts/shared/comment.schema';
import { getCurrentUser } from '@/features/users/server/service';
import { updateTag } from 'next/cache';

const isPositiveInt = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0;

const invalidatePostCommentCaches = (postId: number) => {
  updateTag('posts');
  updateTag(`post-${postId}`);
  updateTag(`post-comments-${postId}`);
};

export const createCommentAction = async (input: CreateCommentInput): Promise<CreateCommentResult> => {
  if (!isPositiveInt(input.postId)) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: COMMENT_MESSAGES.postNotFound,
      },
    };
  }

  if (input.parentId !== undefined && input.parentId !== null && !isPositiveInt(input.parentId)) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: COMMENT_MESSAGES.parentNotFound,
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: COMMENT_MESSAGES.authRequired,
      },
    };
  }

  const validated = validateCommentContent(input.content);
  if (!validated.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: validated.message,
      },
    };
  }

  try {
    const result = await createCommentRecord({
      postId: input.postId,
      authorId: currentUser.id,
      content: validated.content,
      parentId: input.parentId ?? null,
    });

    if (result.status === 'POST_NOT_FOUND') {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: COMMENT_MESSAGES.postNotFound,
        },
      };
    }

    if (result.status === 'PARENT_NOT_FOUND') {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: COMMENT_MESSAGES.parentNotFound,
        },
      };
    }

    if (result.status === 'REPLY_DEPTH_EXCEEDED') {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: COMMENT_MESSAGES.replyDepthExceeded,
        },
      };
    }

    invalidatePostCommentCaches(input.postId);

    const created = result.comment;
    const author = toCommentAuthor(created.author);
    const createdAt = created.createdAt.toISOString();
    const updatedAt = created.updatedAt.toISOString();

    if (created.parentId !== null) {
      return {
        ok: true,
        comment: {
          id: created.id,
          postId: created.postId,
          parentId: created.parentId,
          content: created.content,
          authorId: created.authorId ?? currentUser.id,
          author,
          createdAt,
          updatedAt,
          isEdited: false,
        },
        commentCount: result.commentCount,
      };
    }

    return {
      ok: true,
      comment: {
        id: created.id,
        postId: created.postId,
        parentId: null,
        content: created.content,
        authorId: created.authorId ?? currentUser.id,
        author,
        createdAt,
        updatedAt,
        isEdited: false,
        isDeleted: false,
        replies: [],
      },
      commentCount: result.commentCount,
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: COMMENT_MESSAGES.createError,
      },
    };
  }
};

export const updateCommentAction = async (input: UpdateCommentInput): Promise<UpdateCommentResult> => {
  if (!isPositiveInt(input.commentId)) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: COMMENT_MESSAGES.commentNotFound,
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: COMMENT_MESSAGES.authRequired,
      },
    };
  }

  const validated = validateCommentContent(input.content);
  if (!validated.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: validated.message,
      },
    };
  }

  try {
    const result = await updateCommentRecord({
      commentId: input.commentId,
      authorId: currentUser.id,
      content: validated.content,
    });

    if (result.status === 'NOT_FOUND') {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: COMMENT_MESSAGES.commentNotFound,
        },
      };
    }

    if (result.status === 'ALREADY_DELETED') {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: COMMENT_MESSAGES.alreadyDeleted,
        },
      };
    }

    if (result.status === 'FORBIDDEN') {
      return {
        ok: false,
        error: {
          code: 'FORBIDDEN',
          message: COMMENT_MESSAGES.forbidden,
        },
      };
    }

    invalidatePostCommentCaches(result.comment.postId);

    return {
      ok: true,
      comment: {
        id: result.comment.id,
        postId: result.comment.postId,
        parentId: result.comment.parentId,
        content: result.comment.content,
        updatedAt: result.comment.updatedAt.toISOString(),
        isEdited: true,
      },
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: COMMENT_MESSAGES.updateError,
      },
    };
  }
};

export const deleteCommentAction = async (commentId: number): Promise<DeleteCommentResult> => {
  if (!isPositiveInt(commentId)) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: COMMENT_MESSAGES.commentNotFound,
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: COMMENT_MESSAGES.authRequired,
      },
    };
  }

  try {
    const result = await deleteCommentRecord({
      commentId,
      authorId: currentUser.id,
    });

    if (result.status === 'NOT_FOUND') {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: COMMENT_MESSAGES.commentNotFound,
        },
      };
    }

    if (result.status === 'ALREADY_DELETED') {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: COMMENT_MESSAGES.alreadyDeleted,
        },
      };
    }

    if (result.status === 'FORBIDDEN') {
      return {
        ok: false,
        error: {
          code: 'FORBIDDEN',
          message: COMMENT_MESSAGES.forbidden,
        },
      };
    }

    invalidatePostCommentCaches(result.postId);

    return {
      ok: true,
      postId: result.postId,
      commentId: result.commentId,
      parentId: result.parentId,
      softDeleted: result.softDeleted,
      removedParentId: result.removedParentId,
      commentCount: result.commentCount,
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: COMMENT_MESSAGES.deleteError,
      },
    };
  }
};
