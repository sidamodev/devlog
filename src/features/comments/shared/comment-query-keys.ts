import { postKeys } from '@/features/posts/shared/post-query-keys';

export const commentKeys = {
  byPost: (postId: number) => [...postKeys.detail(postId), 'comments'] as const,
};
