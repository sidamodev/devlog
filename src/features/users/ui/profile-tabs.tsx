'use client';

import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useViewerReactions } from '@/features/posts/client/use-post-reactions';
import { useProfilePostList } from '@/features/posts/client/use-profile-post-list';
import type { ProfileTab } from '@/features/posts/shared/post-query-keys';
import type { PostListResponse, PostSummary } from '@/features/posts/shared/post.types';
import { PostAuthorMenu } from '@/features/posts/ui/post-author-menu';
import { PostFeed } from '@/features/posts/ui/post-feed';
import { Bookmark, FileText, SquarePen, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

type ProfileTabsProps = {
  username: string;
  isOwnProfile: boolean;
  initialTab: ProfileTab;
  initialPage: PostListResponse;
  counts: {
    posts: number;
    bookmarks: number;
  };
};

type ProfileTabPanelProps = {
  username: string;
  tab: ProfileTab;
  isActive: boolean;
  initialPage?: PostListResponse;
  hideAuthor?: boolean;
  renderItemActions?: (post: PostSummary) => ReactNode;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
};

const ProfileTabPanel = ({
  username,
  tab,
  isActive,
  initialPage,
  hideAuthor = false,
  renderItemActions,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: ProfileTabPanelProps) => {
  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useProfilePostList({
    username,
    tab,
    enabled: isActive,
    initialPage,
  });

  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <PostFeed
      posts={posts}
      isLoading={isLoading}
      isError={isError}
      errorMessage="목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요."
      onRetry={() => void refetch()}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      isFetchNextPageError={isFetchNextPageError}
      canFetchNextPage={isActive}
      onFetchNextPage={() => void fetchNextPage()}
      hideAuthor={hideAuthor}
      renderItemActions={renderItemActions}
      emptyState={
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      }
    />
  );
};

export function ProfileTabs({ username, isOwnProfile, initialTab, initialPage, counts }: ProfileTabsProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const { data: reactions } = useViewerReactions();

  if (!isOwnProfile) {
    return (
      <div className="border-t border-border/60 pt-2">
        <ProfileTabPanel
          username={username}
          tab="posts"
          isActive
          initialPage={initialPage}
          hideAuthor
          emptyIcon={FileText}
          emptyTitle="아직 공개된 글이 없습니다."
        />
      </div>
    );
  }

  const liveBookmarksCount = reactions?.authenticated ? reactions.bookmarkedPostIds.length : counts.bookmarks;

  const handleTabChange = (next: string) => {
    const nextTab = next as ProfileTab;
    setActiveTab(nextTab);
    const targetUrl = nextTab === 'posts' ? `/@${username}` : `/@${username}?tab=${nextTab}`;
    window.history.replaceState(null, '', targetUrl);
  };

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
      <TabsList variant="line" className="mb-2 w-full justify-start border-b px-0 sm:px-6">
        <TabsTrigger value="posts" className="sm:flex-none sm:px-4">
          <span>게시글</span>
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{counts.posts}</span>
        </TabsTrigger>
        <TabsTrigger value="bookmarks" className="sm:flex-none sm:px-4">
          <span>북마크</span>
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{liveBookmarksCount}</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="posts">
        <ProfileTabPanel
          username={username}
          tab="posts"
          isActive={activeTab === 'posts'}
          initialPage={initialTab === 'posts' ? initialPage : undefined}
          hideAuthor
          renderItemActions={(post) => <PostAuthorMenu postId={post.id} postTitle={post.title} />}
          emptyIcon={FileText}
          emptyTitle="아직 작성한 글이 없습니다."
          emptyDescription="첫 번째 글을 작성해 개발 기록을 시작해보세요."
          emptyAction={
            <Button asChild className="px-4">
              <Link href="/write">
                <SquarePen aria-hidden="true" />
                글쓰기
              </Link>
            </Button>
          }
        />
      </TabsContent>

      <TabsContent value="bookmarks">
        <ProfileTabPanel
          username={username}
          tab="bookmarks"
          isActive={activeTab === 'bookmarks'}
          initialPage={initialTab === 'bookmarks' ? initialPage : undefined}
          emptyIcon={Bookmark}
          emptyTitle="아직 북마크한 글이 없습니다."
          emptyDescription="다시 읽고 싶은 글을 북마크해 모아둘 수 있습니다."
        />
      </TabsContent>
    </Tabs>
  );
}
