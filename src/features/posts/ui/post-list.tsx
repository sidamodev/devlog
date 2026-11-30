'use client';

import { useInfinitePostList } from '@/features/posts/client/use-infinite-post-list';
import { PostFeed } from '@/features/posts/ui/post-feed';
import { LuFileText } from 'react-icons/lu';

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
        <div className="flex min-h-60 flex-col items-center justify-center gap-2 px-4 py-14 text-center">
          <LuFileText className="size-6 text-muted-foreground/60" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">아직 작성된 게시글이 없습니다.</p>
          <p className="text-xs text-muted-foreground">첫 번째 글을 작성해 생각을 공유해보세요.</p>
        </div>
      }
    />
  );
};

export default PostList;
