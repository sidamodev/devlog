'use server';

import type {
  CreatePostResult,
  DeletePostResult,
  TogglePostBookmarkResult,
  TogglePostLikeResult,
  UpdatePostResult,
} from '@/features/posts/shared/post.contracts';
import { getCurrentUser } from '@/features/users/server/service';
import { POST_MESSAGES } from '@/features/posts/shared/post.rules';
import { togglePostBookmarkRecord, togglePostLikeRecord } from '@/features/posts/server/repository';
import { createPost, deletePost, updatePost } from '@/features/posts/server/service';
import { isPositiveInt } from '@/lib/number';
import { revalidatePath, updateTag } from 'next/cache';

type PostMutationInput = {
  title: string;
  body: unknown;
  description?: string;
  tags?: string[];
};

export const createPostAction = async (input: PostMutationInput): Promise<CreatePostResult> => {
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

  const result = await createPost(input, currentUser.id);
  if (!result.ok) {
    return result;
  }

  updateTag('posts');
  revalidatePath('/');
  revalidatePath('/write');
  if (currentUser.username) {
    revalidatePath(`/profile/${currentUser.username}`);
  }
  return result;
};

export const updatePostAction = async (postId: number, input: PostMutationInput): Promise<UpdatePostResult> => {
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

  const result = await updatePost(postId, input, currentUser.id);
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
  if (!isPositiveInt(postId)) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: POST_MESSAGES.postNotFound,
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: POST_MESSAGES.likeAuthRequired,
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
          message: POST_MESSAGES.postNotFound,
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
        message: POST_MESSAGES.likeError,
      },
    };
  }
};

export const togglePostBookmarkAction = async (postId: number): Promise<TogglePostBookmarkResult> => {
  if (!isPositiveInt(postId)) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: POST_MESSAGES.postNotFound,
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: POST_MESSAGES.bookmarkAuthRequired,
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
          message: POST_MESSAGES.postNotFound,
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
        message: POST_MESSAGES.bookmarkError,
      },
    };
  }
};
