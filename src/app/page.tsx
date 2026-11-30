import { AppFooter } from '@/components/footer/app-footer';
import { getPostListResponse } from '@/features/posts/server/service';
import { postKeys } from '@/features/posts/shared/post-query-keys';
import PostList from '@/features/posts/ui/post-list';
import { PostListSkeleton } from '@/features/posts/ui/post-list-skeleton';
import getQueryClient from '@/lib/get-query-client';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { connection } from 'next/server';
import { Suspense } from 'react';

async function PostListSection() {
  await connection();
  const queryClient = getQueryClient();
  await queryClient.prefetchInfiniteQuery({
    queryKey: postKeys.lists(),
    queryFn: ({ pageParam }) => getPostListResponse(pageParam),
    initialPageParam: undefined,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PostList />
    </HydrationBoundary>
  );
}

const MainPage = () => {
  return (
    <section aria-label="Posts" className="w-full sm:max-w-3xl">
      <Suspense fallback={<PostListSkeleton />}>
        <PostListSection />
      </Suspense>
      <AppFooter />
    </section>
  );
};
export default MainPage;
