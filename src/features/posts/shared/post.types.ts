import type { Block } from '@blocknote/core';
import type { PaginatedResponse } from '@/types/pagination';

export type Author = {
  id: string;
  username: string;
  name: string;
  image: string | null;
};

export type PostSummary = {
  id: number;
  title: string;
  slug: string;
  authorId: string;
  author: Author;
  createdAt: string;
  updatedAt: string;
  thumbnail: string | null;
  description: string;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
};

export type PostListResponse = PaginatedResponse<PostSummary>;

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

export type PostDetail = PostSummary & {
  isGeneratedDescription: boolean;
  body: Block[];
  tags: string[];
  readingTime: number;
  relatedPosts?: PostSummary[];
};
