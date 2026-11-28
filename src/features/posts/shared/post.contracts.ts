import type { CreatePostFieldErrors } from '@/features/posts/shared/create-post.rules';
import type { Author } from '@/features/posts/shared/post.types';

export type CreatePostInput = {
  title: string;
  body: unknown;
  description?: string;
  tags?: unknown;
};

export type CreatePostErrors = CreatePostFieldErrors;
export type CreatePostErrorCode = 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'USERNAME_REQUIRED' | 'INTERNAL_ERROR';

export type CreatePostSuccess = {
  ok: true;
  post: {
    id: number;
    slug: string;
    title: string;
    createdAt: string;
    author: Author;
  };
};

export type CreatePostFailure = {
  ok: false;
  error: {
    code: CreatePostErrorCode;
    message: string;
    fieldErrors?: CreatePostErrors;
  };
};

export type CreatePostResult = CreatePostSuccess | CreatePostFailure;

export type ViewerReactionsResponse = {
  authenticated: boolean;
  likedPostIds: number[];
  bookmarkedPostIds: number[];
};

export type ToggleReactionErrorCode = 'UNAUTHORIZED' | 'NOT_FOUND' | 'INTERNAL_ERROR';

export type TogglePostLikeResult =
  | {
      ok: true;
      postId: number;
      liked: boolean;
      likeCount: number;
    }
  | {
      ok: false;
      error: {
        code: ToggleReactionErrorCode;
        message: string;
      };
    };

export type TogglePostBookmarkResult =
  | {
      ok: true;
      postId: number;
      bookmarked: boolean;
      bookmarkCount: number;
    }
  | {
      ok: false;
      error: {
        code: ToggleReactionErrorCode;
        message: string;
      };
    };
