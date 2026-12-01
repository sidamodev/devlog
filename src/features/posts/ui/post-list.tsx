'use client';

import { EmptyState } from '@/components/empty-state';
import { useInfinitePostList } from '@/features/posts/client/use-infinite-post-list';
import { PostFeed } from '@/features/posts/ui/post-feed';
import { FileText } from 'lucide-react';

const PostList = () => {
  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfinitePostList();

  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <PostFeed
      posts={posts}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => void refetch()}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      isFetchNextPageError={isFetchNextPageError}
      onFetchNextPage={() => void fetchNextPage()}
      emptyState={
        <EmptyState
          icon={FileText}
          title="아직 작성된 게시글이 없습니다."
          description="첫 번째 글을 작성해 생각을 공유해보세요."
        />
      }
    />
  );
};

export default PostList;
