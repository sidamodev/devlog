'use client';

import { postKeys, type ProfileTab } from '@/features/posts/shared/post-query-keys';
import type { PostListResponse } from '@/features/posts/shared/post.types';
import { fetchJson } from '@/lib/http/api-client';
import { useInfiniteQuery } from '@tanstack/react-query';

type UseProfilePostListOptions = {
  username: string;
  tab: ProfileTab;
  enabled: boolean;
  initialPage?: PostListResponse;
};

const fetchProfilePostList = async (
  username: string,
  tab: ProfileTab,
  pageParam?: string,
): Promise<PostListResponse> => {
  const params = new URLSearchParams({ tab });
  if (pageParam) {
    params.set('cursor', pageParam);
  }
  return fetchJson<PostListResponse>(`/api/users/${encodeURIComponent(username)}/posts?${params.toString()}`);
};

export const useProfilePostList = ({ username, tab, enabled, initialPage }: UseProfilePostListOptions) => {
  return useInfiniteQuery({
    queryKey: postKeys.profileTab(username, tab),
    queryFn: ({ pageParam }) => fetchProfilePostList(username, tab, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor,
    enabled,
    ...(initialPage
      ? {
          initialData: {
            pages: [initialPage],
            pageParams: [undefined],
          },
        }
      : {}),
  });
};
