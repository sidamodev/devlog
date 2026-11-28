import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  getAuthorPostListResponse,
  getAuthorReceivedLikeCount,
  getBookmarkedPostListResponse,
  getLikedPostListResponse,
} from '@/features/posts/server/service';
import type { ProfileTab } from '@/features/posts/shared/post-query-keys';
import { getCurrentUser, getPublicProfile } from '@/features/users/server/service';
import { ProfileTabs } from '@/features/users/ui/profile-tabs';
import { formatJoinedDate } from '@/lib/format-date';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

type ProfilePageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const getInitial = (name: string | null, username: string) =>
  (name?.trim().charAt(0) || username.charAt(0)).toUpperCase();

const resolveInitialTab = (rawTab: string | undefined, isOwnProfile: boolean): ProfileTab => {
  if (rawTab === 'liked') return 'liked';
  if (rawTab === 'bookmarks' && isOwnProfile) return 'bookmarks';
  return 'posts';
};

export const generateMetadata = async ({ params }: Pick<ProfilePageProps, 'params'>): Promise<Metadata> => {
  const { username } = await params;
  const profile = await getPublicProfile(username);

  if (!profile) {
    return {
      title: '사용자를 찾을 수 없습니다 | devlog',
    };
  }

  const displayName = profile.name || profile.username;
  const title = `${displayName} (@${profile.username}) | devlog`;
  const description = `${displayName}님의 devlog 프로필 · 게시글 ${profile.counts.posts}개`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'profile',
      username: profile.username,
      ...(profile.image ? { images: [profile.image] } : {}),
    },
  };
};

const ProfileSkeleton = () => (
  <section aria-hidden="true" className="w-full sm:max-w-3xl">
    <div className="mb-6 rounded-3xl border bg-card p-5 sm:border-0 sm:bg-transparent sm:p-6">
      <div className="flex items-start gap-4">
        <div className="size-16 rounded-full bg-muted animate-pulse" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-6 w-36 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-24 rounded-md bg-muted animate-pulse" />
        </div>
      </div>
    </div>
  </section>
);

async function ProfileContent({ params, searchParams }: ProfilePageProps) {
  const [{ username }, { tab: rawTab }] = await Promise.all([params, searchParams]);

  const [profile, currentUser] = await Promise.all([getPublicProfile(username), getCurrentUser()]);

  if (!profile) {
    notFound();
  }

  const isOwnProfile = currentUser?.id === profile.id;
  const initialTab = resolveInitialTab(rawTab, isOwnProfile);

  const [receivedLikeCount, initialPage] = await Promise.all([
    getAuthorReceivedLikeCount(profile.id),
    initialTab === 'liked'
      ? getLikedPostListResponse(profile.id)
      : initialTab === 'bookmarks'
        ? getBookmarkedPostListResponse(profile.id)
        : getAuthorPostListResponse(profile.id),
  ]);

  const displayName = profile.name || profile.username;

  return (
    <section aria-label={`${displayName} profile`} className="w-full sm:max-w-3xl">
      <header className="mb-6 rounded-3xl border bg-card p-5 sm:border-0 sm:bg-transparent sm:p-6">
        <div className="flex items-start gap-4">
          <Avatar className="size-16 border border-border/60">
            <AvatarImage src={profile.image ?? undefined} alt={`${displayName} avatar`} />
            <AvatarFallback className="text-lg font-semibold">{getInitial(profile.name, profile.username)}</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold tracking-tight">{displayName}</h1>
              <p className="mt-1 text-sm text-muted-foreground">@{profile.username}</p>
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-3 text-sm sm:flex sm:gap-6">
              <div>
                <dt className="text-xs text-muted-foreground">게시글</dt>
                <dd className="mt-1 font-semibold tabular-nums">{profile.counts.posts}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">받은 좋아요</dt>
                <dd className="mt-1 font-semibold tabular-nums">{receivedLikeCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">가입</dt>
                <dd className="mt-1 font-semibold">{formatJoinedDate(profile.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </header>

      <ProfileTabs
        username={profile.username}
        isOwnProfile={isOwnProfile}
        initialTab={initialTab}
        initialPage={initialPage}
        counts={profile.counts}
      />
    </section>
  );
}

const ProfilePage = ({ params, searchParams }: ProfilePageProps) => {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent params={params} searchParams={searchParams} />
    </Suspense>
  );
};
export default ProfilePage;
