'use server';

import type {
  CreatePostFailure,
  CreatePostInput,
  CreatePostSuccess,
  DeletePostResult,
  TogglePostBookmarkResult,
  TogglePostLikeResult,
  UpdatePostResult,
} from '@/features/posts/shared/post.contracts';
import { getCurrentUser } from '@/features/users/server/service';
import { POST_MESSAGES } from '@/features/posts/shared/post.rules';
import { togglePostBookmarkRecord, togglePostLikeRecord } from '@/features/posts/server/repository';
import { createPost, deletePost, updatePost } from '@/features/posts/server/service';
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
        message: POST_MESSAGES.authRequired,
      },
    };
  }

  if (!currentUser.username) {
    return {
      ok: false,
      error: {
        code: 'USERNAME_REQUIRED',
        message: POST_MESSAGES.usernameRequired,
      },
    };
  }

  const result = await createPost(toActionInput(input), currentUser.id);

  if (!result.ok) {
    return toActionFailure(result);
  }

  updateTag('posts');
  revalidatePath('/');
  if (currentUser.username) {
    revalidatePath(`/profile/${currentUser.username}`);
  }
  return result;
};

export const updatePostAction = async (
  postId: number,
  input: {
    title: string;
    body: unknown;
    description?: string;
    tags?: string[];
  },
): Promise<UpdatePostResult> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: POST_MESSAGES.updateAuthRequired,
      },
    };
  }

  const result = await updatePost(postId, toActionInput(input), currentUser.id);
  if (!result.ok) {
    return result;
  }

  updateTag('posts');
  updateTag(`post-${postId}`);
  revalidatePath('/');
  revalidatePath(`/write/${postId}`);
  if (currentUser.username) {
    revalidatePath(`/profile/${currentUser.username}`);
    revalidatePath(`/profile/${currentUser.username}/${result.post.slug}`);
  }
  return result;
};

export const deletePostAction = async (postId: number): Promise<DeletePostResult> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: POST_MESSAGES.deleteAuthRequired,
      },
    };
  }

  const result = await deletePost(postId, currentUser.id);
  if (!result.ok) {
    return result;
  }

  updateTag('posts');
  updateTag(`post-${postId}`);
  updateTag(`post-comments-${postId}`);
  revalidatePath('/');
  if (result.authorUsername) {
    revalidatePath(`/profile/${result.authorUsername}`);
  }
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
