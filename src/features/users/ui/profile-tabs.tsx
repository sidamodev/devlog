'use client';

import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProfilePostList } from '@/features/posts/client/use-profile-post-list';
import type { ProfileTab } from '@/features/posts/shared/post-query-keys';
import type { PostListResponse } from '@/features/posts/shared/post.types';
import PostListItem from '@/features/posts/ui/post-list-item';
import useIntersectionObserver from '@/hooks/useIntersectionObserver';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { LuLoader, LuPenLine } from 'react-icons/lu';

type ProfileTabsProps = {
  username: string;
  isOwnProfile: boolean;
  initialTab: ProfileTab;
  initialPage: PostListResponse;
  counts: {
    posts: number;
    likes: number;
    bookmarks: number;
  };
};

type ProfileTabPanelProps = {
  username: string;
  tab: ProfileTab;
  isActive: boolean;
  initialPage?: PostListResponse;
  hideAuthor?: boolean;
  emptyTitle: string;
  emptyAction?: ReactNode;
};

const ProfileTabPanel = ({
  username,
  tab,
  isActive,
  initialPage,
  hideAuthor = false,
  emptyTitle,
  emptyAction,
}: ProfileTabPanelProps) => {
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useProfilePostList({
    username,
    tab,
    enabled: isActive,
    initialPage,
  });

  const sentinelRef = useIntersectionObserver<HTMLLIElement>(() => {
    if (isActive && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  });

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-3xl border bg-card p-8 sm:border-0 sm:bg-transparent">
        <LuLoader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-3xl border bg-card p-8 text-center sm:border-0 sm:bg-transparent">
        <p className="text-sm text-muted-foreground">목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.</p>
      </div>
    );
  }

  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  if (posts.length === 0) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center rounded-3xl border bg-card p-8 text-center sm:border-0 sm:bg-transparent">
        <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
        {emptyAction ? <div className="mt-4">{emptyAction}</div> : null}
      </div>
    );
  }

  return (
    <ul className="flex flex-col rounded-3xl border bg-card p-4 sm:border-0 sm:bg-transparent sm:p-6 divide-y divide-border/40">
      {posts.map((post) => (
        <li key={post.id} className="py-4">
          <PostListItem post={post} hideAuthor={hideAuthor} />
        </li>
      ))}
      <li ref={sentinelRef} className="flex min-h-5 items-center justify-center py-4">
        {hasNextPage ? <LuLoader className="size-5 animate-spin text-muted-foreground" /> : null}
      </li>
    </ul>
  );
};

export function ProfileTabs({ username, isOwnProfile, initialTab, initialPage, counts }: ProfileTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);

  const handleTabChange = (next: string) => {
    const nextTab = next as ProfileTab;
    setActiveTab(nextTab);
    const targetUrl = nextTab === 'posts' ? `/@${username}` : `/@${username}?tab=${nextTab}`;
    router.replace(targetUrl, { scroll: false });
  };

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
      <TabsList variant="line" className="mb-2 w-full justify-start border-b px-2 sm:px-6">
        <TabsTrigger value="posts" className="sm:flex-none sm:px-4">
          <span>게시글</span>
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{counts.posts}</span>
        </TabsTrigger>
        <TabsTrigger value="liked" className="sm:flex-none sm:px-4">
          <span>좋아요한 글</span>
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{counts.likes}</span>
        </TabsTrigger>
        {isOwnProfile ? (
          <TabsTrigger value="bookmarks" className="sm:flex-none sm:px-4">
            <span>북마크</span>
            <span className="text-xs font-normal tabular-nums text-muted-foreground">{counts.bookmarks}</span>
          </TabsTrigger>
        ) : null}
      </TabsList>

      <TabsContent value="posts">
        <ProfileTabPanel
          username={username}
          tab="posts"
          isActive={activeTab === 'posts'}
          initialPage={initialTab === 'posts' ? initialPage : undefined}
          hideAuthor
          emptyTitle={isOwnProfile ? '아직 작성한 글이 없습니다.' : '아직 공개된 글이 없습니다.'}
          emptyAction={
            isOwnProfile ? (
              <Button asChild>
                <Link href="/write">
                  <LuPenLine aria-hidden="true" />
                  글쓰기
                </Link>
              </Button>
            ) : undefined
          }
        />
      </TabsContent>

      <TabsContent value="liked">
        <ProfileTabPanel
          username={username}
          tab="liked"
          isActive={activeTab === 'liked'}
          initialPage={initialTab === 'liked' ? initialPage : undefined}
          emptyTitle="아직 좋아요한 글이 없습니다."
        />
      </TabsContent>

      {isOwnProfile ? (
        <TabsContent value="bookmarks">
          <ProfileTabPanel
            username={username}
            tab="bookmarks"
            isActive={activeTab === 'bookmarks'}
            initialPage={initialTab === 'bookmarks' ? initialPage : undefined}
            emptyTitle="아직 북마크한 글이 없습니다."
          />
        </TabsContent>
      ) : null}
    </Tabs>
  );
}
