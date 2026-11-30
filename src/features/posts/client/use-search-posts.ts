'use client';

import { postKeys } from '@/features/posts/shared/post-query-keys';
import type { PostSearchResponse, SearchMode } from '@/features/posts/shared/post.types';
import { fetchJson } from '@/lib/http/api-client';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

const MIN_SEMANTIC_QUERY_LENGTH = 2;

type UseSearchPostsOptions = {
  query: string;
  initialPage?: PostSearchResponse;
};

const fetchSearchPosts = async (query: string, page: number, mode: SearchMode): Promise<PostSearchResponse> => {
  const params = new URLSearchParams({ q: query, page: String(page), mode });
  return fetchJson<PostSearchResponse>(`/api/posts/search?${params.toString()}`);
};

export const useSearchPosts = ({ query, initialPage }: UseSearchPostsOptions) => {
  const normalized = query.trim();
  const hasQuery = normalized.length > 0;
  const shouldRunHybrid = normalized.length >= MIN_SEMANTIC_QUERY_LENGTH;

  // 1단계: 빠른 pg_trgm 키워드 검색 (~15ms)
  const keywordQuery = useQuery({
    queryKey: [...postKeys.search(normalized), 'keyword'] as const,
    queryFn: () => fetchSearchPosts(normalized, 1, 'keyword'),
    enabled: hasQuery,
    ...(initialPage && initialPage.query === normalized && initialPage.mode === 'keyword'
      ? { initialData: initialPage }
      : {}),
  });

  // 2단계: 2글자 이상일 때 백그라운드 하이브리드 RRF 검색 + 무한 스크롤
  const hybridQuery = useInfiniteQuery({
    queryKey: [...postKeys.search(normalized), 'hybrid'] as const,
    queryFn: ({ pageParam }) => fetchSearchPosts(normalized, pageParam, 'hybrid'),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.page + 1 : undefined),
    enabled: shouldRunHybrid,
  });

  const hybridPages = hybridQuery.data?.pages;
  const keywordPage = keywordQuery.data;

  const refetch = () => {
    void keywordQuery.refetch();
    if (shouldRunHybrid) {
      void hybridQuery.refetch();
    }
  };

  // 2단계 하이브리드 결과가 도착했으면 하이브리드 결과 사용
  if (shouldRunHybrid && hybridPages) {
    return {
      posts: hybridPages.flatMap((page) => page.data),
      hasNextPage: hybridQuery.hasNextPage,
      fetchNextPage: hybridQuery.fetchNextPage,
      isFetchingNextPage: hybridQuery.isFetchingNextPage,
      isFetchNextPageError: hybridQuery.isFetchNextPageError,
      isLoading: false,
      isSearching: hybridQuery.isFetching && !hybridQuery.isFetchingNextPage,
      isError: false,
      refetch,
    };
  }

  // 아직 하이브리드 응답 대기 중이거나 1글자 검색: 키워드 결과가 있으면 즉시 표시
  const keywordPosts = keywordPage?.data ?? [];
  const waitingForSemanticOnEmpty =
    shouldRunHybrid && keywordPosts.length === 0 && (hybridQuery.isLoading || hybridQuery.isFetching);

  return {
    posts: keywordPosts,
    hasNextPage: !shouldRunHybrid ? Boolean(keywordPage?.pageInfo.hasNextPage) : false,
    fetchNextPage: hybridQuery.fetchNextPage,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    isLoading: (hasQuery && keywordQuery.isLoading) || waitingForSemanticOnEmpty,
    isSearching: hasQuery && (keywordQuery.isFetching || (shouldRunHybrid && hybridQuery.isFetching)),
    isError: keywordQuery.isError && (!shouldRunHybrid || hybridQuery.isError),
    refetch,
  };
};
