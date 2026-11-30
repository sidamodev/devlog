import type { PostFieldErrors } from '@/features/posts/shared/post.rules';
import type { Author } from '@/features/posts/shared/post.types';

export type CreatePostInput = {
  title: string;
  body: unknown;
  description?: string;
  tags?: unknown;
};

export type CreatePostErrors = PostFieldErrors;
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

export type UpdatePostInput = CreatePostInput;
export type UpdatePostErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export type UpdatePostSuccess = {
  ok: true;
  post: {
    id: number;
    slug: string;
    title: string;
    updatedAt: string;
    author: Author;
  };
};

export type UpdatePostFailure = {
  ok: false;
  error: {
    code: UpdatePostErrorCode;
    message: string;
    fieldErrors?: PostFieldErrors;
  };
};

export type UpdatePostResult = UpdatePostSuccess | UpdatePostFailure;

export type DeletePostErrorCode = 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'INTERNAL_ERROR';

export type DeletePostResult =
  | {
      ok: true;
      postId: number;
      authorUsername: string;
    }
  | {
      ok: false;
      error: {
        code: DeletePostErrorCode;
        message: string;
      };
    };

export type ViewerInfo = {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
};

export type ViewerReactionsResponse = {
  authenticated: boolean;
  viewer: ViewerInfo | null;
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
