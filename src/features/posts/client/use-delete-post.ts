'use client';

import { deletePostAction } from '@/features/posts/server/actions';
import type { DeletePostResult, ViewerReactionsResponse } from '@/features/posts/shared/post.contracts';
import { postKeys } from '@/features/posts/shared/post-query-keys';
import { POST_MESSAGES } from '@/features/posts/shared/post.rules';
import type { PostSummary } from '@/features/posts/shared/post.types';
import { type InfiniteData, type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

type PostCollectionPage = {
  data: PostSummary[];
  pageInfo: {
    count: number;
    [key: string]: unknown;
  };
};
type DeletePostSuccess = Extract<DeletePostResult, { ok: true }>;

type UseDeletePostOptions = {
  onSuccess?: (result: DeletePostSuccess) => void;
};

const removePostFromCollections = (queryClient: QueryClient, postId: number) => {
  const filterOut = (old: InfiniteData<PostCollectionPage> | undefined) => {
    if (!old?.pages) return old;

    let changed = false;
    const pages = old.pages.map((page) => {
      if (!Array.isArray(page.data)) return page;
      const filtered = page.data.filter((post) => post.id !== postId);
      if (filtered.length !== page.data.length) {
        changed = true;
        return {
          ...page,
          data: filtered,
          pageInfo: {
            ...page.pageInfo,
            count: filtered.length,
          },
        };
      }
      return page;
    });

    return changed ? { ...old, pages } : old;
  };

  queryClient.setQueriesData<InfiniteData<PostCollectionPage>>({ queryKey: postKeys.lists() }, filterOut);
  queryClient.setQueriesData<InfiniteData<PostCollectionPage>>({ queryKey: postKeys.searches() }, filterOut);
};

export const useDeletePost = (options?: UseDeletePostOptions) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (postId: number) => {
      const result = await deletePostAction(postId);
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      return result;
    },
    onSuccess: (result) => {
      removePostFromCollections(queryClient, result.postId);

      queryClient.setQueryData<ViewerReactionsResponse>(postKeys.viewerReactions(), (prev) =>
        prev
          ? {
              ...prev,
              likedPostIds: prev.likedPostIds.filter((id) => id !== result.postId),
              bookmarkedPostIds: prev.bookmarkedPostIds.filter((id) => id !== result.postId),
            }
          : prev,
      );

      queryClient.removeQueries({ queryKey: postKeys.detail(result.postId) });
      void queryClient.invalidateQueries({ queryKey: postKeys.lists() });

      toast.success('게시글이 삭제되었습니다.');

      if (options?.onSuccess) {
        options.onSuccess(result);
      } else {
        router.refresh();
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : POST_MESSAGES.deleteError);
    },
  });
};
