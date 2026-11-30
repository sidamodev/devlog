'use client';

import { togglePostBookmarkAction, togglePostLikeAction } from '@/features/posts/server/actions';
import type { ViewerReactionsResponse } from '@/features/posts/shared/post.contracts';
import { postKeys } from '@/features/posts/shared/post-query-keys';
import { POST_MESSAGES } from '@/features/posts/shared/post.rules';
import type { PostListResponse, PostSummary } from '@/features/posts/shared/post.types';
import { fetchJson } from '@/lib/http/api-client';
import {
  type InfiniteData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

const emptySubscribe = () => () => {};

const useIsHydrated = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

type PostCollectionPage = {
  data: PostSummary[];
};

export type PostCountsPatch = {
  likeCount?: number;
  commentCount?: number;
  bookmarkCount?: number;
};

const toggleIdInList = (ids: number[], postId: number, active: boolean): number[] => {
  const exists = ids.includes(postId);
  if (active) {
    return exists ? ids : [...ids, postId];
  }
  return exists ? ids.filter((id) => id !== postId) : ids;
};

export const patchPostCounts = (queryClient: QueryClient, postId: number, patch: PostCountsPatch) => {
  queryClient.setQueryData<PostCountsPatch>(postKeys.counts(postId), (prev) => ({
    ...prev,
    ...patch,
  }));

  const updateInfinite = (old: InfiniteData<PostCollectionPage> | undefined) => {
    if (!old?.pages) return old;

    let changed = false;
    const pages = old.pages.map((page) => {
      if (!Array.isArray(page.data)) return page;
      let pageChanged = false;

      const data = page.data.map((post) => {
        if (post.id !== postId) return post;
        pageChanged = true;
        changed = true;
        return {
          ...post,
          ...(patch.likeCount !== undefined ? { likeCount: patch.likeCount } : {}),
          ...(patch.commentCount !== undefined ? { commentCount: patch.commentCount } : {}),
          ...(patch.bookmarkCount !== undefined ? { bookmarkCount: patch.bookmarkCount } : {}),
        };
      });

      return pageChanged ? { ...page, data } : page;
    });

    return changed ? { ...old, pages } : old;
  };

  queryClient.setQueriesData<InfiniteData<PostCollectionPage>>({ queryKey: postKeys.lists() }, updateInfinite);
  queryClient.setQueriesData<InfiniteData<PostCollectionPage>>({ queryKey: postKeys.searches() }, updateInfinite);
};

export const usePostCounts = (postId: number) => {
  return useQuery<PostCountsPatch>({
    queryKey: postKeys.counts(postId),
    queryFn: () => ({}),
    enabled: false,
    staleTime: Infinity,
  });
};

const isProfileBookmarkQuery = (queryKey: readonly unknown[]) =>
  queryKey[0] === 'posts' && queryKey[1] === 'list' && queryKey[2] === 'profile' && queryKey[4] === 'bookmarks';

const removePostFromBookmarkCache = (queryClient: QueryClient, postId: number) => {
  queryClient.setQueriesData<InfiniteData<PostListResponse>>(
    { predicate: (query) => isProfileBookmarkQuery(query.queryKey) },
    (old) => {
      if (!old?.pages) return old;
      let changed = false;
      const pages = old.pages.map((page) => {
        const filtered = page.data.filter((post) => post.id !== postId);
        if (filtered.length !== page.data.length) {
          changed = true;
          return {
            ...page,
            data: filtered,
            pageInfo: { ...page.pageInfo, count: filtered.length },
          };
        }
        return page;
      });
      return changed ? { ...old, pages } : old;
    },
  );
};

const syncProfileBookmarkQueries = (queryClient: QueryClient) => {
  queryClient.removeQueries({
    type: 'inactive',
    predicate: (query) => isProfileBookmarkQuery(query.queryKey),
  });
  void queryClient.invalidateQueries({
    refetchType: 'active',
    predicate: (query) => isProfileBookmarkQuery(query.queryKey),
  });
};

export const useViewerReactions = () => {
  const isHydrated = useIsHydrated();
  const query = useQuery({
    queryKey: postKeys.viewerReactions(),
    queryFn: () => fetchJson<ViewerReactionsResponse>('/api/me/reactions'),
    staleTime: 1000 * 60 * 5,
  });

  if (!isHydrated) {
    return {
      ...query,
      data: undefined,
      isPending: true as const,
    };
  }

  return query;
};

export const useTogglePostLike = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const result = await togglePostLikeAction(postId);
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      return result;
    },
    onMutate: async (optimistic: { nextLiked: boolean; nextCount: number }) => {
      await queryClient.cancelQueries({ queryKey: postKeys.viewerReactions() });
      const prevReactions = queryClient.getQueryData<ViewerReactionsResponse>(postKeys.viewerReactions());

      if (prevReactions) {
        queryClient.setQueryData<ViewerReactionsResponse>(postKeys.viewerReactions(), {
          ...prevReactions,
          likedPostIds: toggleIdInList(prevReactions.likedPostIds, postId, optimistic.nextLiked),
        });
      }

      patchPostCounts(queryClient, postId, { likeCount: optimistic.nextCount });

      return { prevReactions, prevCount: optimistic.nextLiked ? optimistic.nextCount - 1 : optimistic.nextCount + 1 };
    },
    onError: (error, _variables, context) => {
      if (context?.prevReactions) {
        queryClient.setQueryData(postKeys.viewerReactions(), context.prevReactions);
      }
      if (context) {
        patchPostCounts(queryClient, postId, { likeCount: Math.max(0, context.prevCount) });
      }
      toast.error(error instanceof Error ? error.message : POST_MESSAGES.likeError);
    },
    onSuccess: (result) => {
      queryClient.setQueryData<ViewerReactionsResponse>(postKeys.viewerReactions(), (prev) =>
        prev
          ? {
              ...prev,
              likedPostIds: toggleIdInList(prev.likedPostIds, result.postId, result.liked),
            }
          : prev,
      );
      patchPostCounts(queryClient, result.postId, { likeCount: result.likeCount });
    },
  });
};

export const useTogglePostBookmark = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const result = await togglePostBookmarkAction(postId);
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      return result;
    },
    onMutate: async (optimistic: { nextBookmarked: boolean; nextCount: number }) => {
      await queryClient.cancelQueries({ queryKey: postKeys.viewerReactions() });
      const prevReactions = queryClient.getQueryData<ViewerReactionsResponse>(postKeys.viewerReactions());

      if (prevReactions) {
        queryClient.setQueryData<ViewerReactionsResponse>(postKeys.viewerReactions(), {
          ...prevReactions,
          bookmarkedPostIds: toggleIdInList(prevReactions.bookmarkedPostIds, postId, optimistic.nextBookmarked),
        });
      }

      patchPostCounts(queryClient, postId, { bookmarkCount: optimistic.nextCount });
      if (!optimistic.nextBookmarked) {
        removePostFromBookmarkCache(queryClient, postId);
      }

      return {
        prevReactions,
        prevCount: optimistic.nextBookmarked ? optimistic.nextCount - 1 : optimistic.nextCount + 1,
      };
    },
    onError: (error, _variables, context) => {
      if (context?.prevReactions) {
        queryClient.setQueryData(postKeys.viewerReactions(), context.prevReactions);
      }
      if (context) {
        patchPostCounts(queryClient, postId, { bookmarkCount: Math.max(0, context.prevCount) });
      }
      syncProfileBookmarkQueries(queryClient);
      toast.error(error instanceof Error ? error.message : POST_MESSAGES.bookmarkError);
    },
    onSuccess: (result) => {
      queryClient.setQueryData<ViewerReactionsResponse>(postKeys.viewerReactions(), (prev) =>
        prev
          ? {
              ...prev,
              bookmarkedPostIds: toggleIdInList(prev.bookmarkedPostIds, result.postId, result.bookmarked),
            }
          : prev,
      );
      patchPostCounts(queryClient, result.postId, { bookmarkCount: result.bookmarkCount });
      syncProfileBookmarkQueries(queryClient);
    },
  });
};
