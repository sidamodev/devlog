import { postKeys } from '@/features/posts/shared/post-query-keys';

export const searchKeys = {
  all: postKeys.searches,
  posts: (query: string) => [...postKeys.searches(), query] as const,
  keyword: (query: string) => [...postKeys.searches(), query, 'keyword'] as const,
  hybrid: (query: string) => [...postKeys.searches(), query, 'hybrid'] as const,
};
