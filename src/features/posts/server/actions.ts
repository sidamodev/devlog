'use server';

import type {
  CreatePostFailure,
  CreatePostInput,
  CreatePostSuccess,
  TogglePostBookmarkResult,
  TogglePostLikeResult,
} from '@/features/posts/shared/post.contracts';
import { getCurrentUser } from '@/features/users/server/service';
import { CREATE_POST_MESSAGES } from '@/features/posts/shared/create-post.rules';
import { togglePostBookmarkRecord, togglePostLikeRecord } from '@/features/posts/server/repository';
import { createPost } from '@/features/posts/server/service';
import { revalidatePath, updateTag } from 'next/cache';

export type CreatePostActionResult = CreatePostSuccess | CreatePostFailure;

const toActionInput = (input: {
  title: string;
  body: unknown;
  description?: string;
  tags?: string[];
}): CreatePostInput => ({
  title: input.title,
  body: input.body,
  description: input.description,
  tags: input.tags,
});

const toActionFailure = (result: CreatePostFailure): Extract<CreatePostActionResult, { ok: false }> => result;

export const createPostAction = async (input: {
  title: string;
  body: unknown;
  description?: string;
  tags?: string[];
}): Promise<CreatePostActionResult> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: CREATE_POST_MESSAGES.authRequired,
      },
    };
  }

  if (!currentUser.username) {
    return {
      ok: false,
      error: {
        code: 'USERNAME_REQUIRED',
        message: CREATE_POST_MESSAGES.usernameRequired,
      },
    };
  }

  const result = await createPost(toActionInput(input), currentUser.id);

  if (!result.ok) {
    return toActionFailure(result);
  }

  updateTag('posts');
  revalidatePath('/');
  return result;
};

export const togglePostLikeAction = async (postId: number): Promise<TogglePostLikeResult> => {
  if (!Number.isInteger(postId) || postId <= 0) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: '게시글을 찾을 수 없습니다.',
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: '로그인 후 좋아요를 누를 수 있습니다.',
      },
    };
  }

  try {
    const toggled = await togglePostLikeRecord(postId, currentUser.id);
    if (!toggled) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: '게시글을 찾을 수 없습니다.',
        },
      };
    }

    updateTag('posts');
    updateTag(`post-${postId}`);

    return {
      ok: true,
      postId,
      liked: toggled.liked,
      likeCount: toggled.likeCount,
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '좋아요 처리 중 오류가 발생했습니다.',
      },
    };
  }
};

export const togglePostBookmarkAction = async (postId: number): Promise<TogglePostBookmarkResult> => {
  if (!Number.isInteger(postId) || postId <= 0) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: '게시글을 찾을 수 없습니다.',
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: '로그인 후 북마크할 수 있습니다.',
      },
    };
  }

  try {
    const toggled = await togglePostBookmarkRecord(postId, currentUser.id);
    if (!toggled) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: '게시글을 찾을 수 없습니다.',
        },
      };
    }

    updateTag('posts');
    updateTag(`post-${postId}`);

    return {
      ok: true,
      postId,
      bookmarked: toggled.bookmarked,
      bookmarkCount: toggled.bookmarkCount,
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '북마크 처리 중 오류가 발생했습니다.',
      },
    };
  }
};
