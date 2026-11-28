'use client';

import { postKeys } from '@/features/posts/shared/post-query-keys';
import type { PostSearchResponse } from '@/features/posts/shared/post.types';
import { fetchJson } from '@/lib/http/api-client';
import { useInfiniteQuery } from '@tanstack/react-query';

type UseSearchPostsOptions = {
  query: string;
  initialPage?: PostSearchResponse;
};

const fetchSearchPosts = async (query: string, page: number): Promise<PostSearchResponse> => {
  const params = new URLSearchParams({ q: query, page: String(page) });
  return fetchJson<PostSearchResponse>(`/api/posts/search?${params.toString()}`);
};

export const useSearchPosts = ({ query, initialPage }: UseSearchPostsOptions) => {
  const normalized = query.trim();

  return useInfiniteQuery({
    queryKey: postKeys.search(normalized),
    queryFn: ({ pageParam }) => fetchSearchPosts(normalized, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.page + 1 : undefined),
    enabled: normalized.length > 0,
    ...(initialPage && initialPage.query === normalized
      ? {
          initialData: {
            pages: [initialPage],
            pageParams: [1],
          },
        }
      : {}),
  });
};
