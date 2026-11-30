import type { PostSummary } from '@/features/posts/shared/post.types';

export type SearchMode = 'hybrid' | 'keyword';

export type PostSearchResponse = {
  query: string;
  mode: SearchMode;
  data: PostSummary[];
  pageInfo: {
    page: number;
    hasNextPage: boolean;
    count: number;
  };
};
