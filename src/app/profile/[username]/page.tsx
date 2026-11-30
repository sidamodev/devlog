import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  getAuthorPostListResponse,
  getAuthorReceivedLikeCount,
  getBookmarkedPostListResponse,
} from '@/features/posts/server/service';
import type { ProfileTab } from '@/features/posts/shared/post-query-keys';
import { getConnectedAuthProviders, getCurrentUser, getPublicProfile } from '@/features/users/server/service';
import { formatGithubDisplayLabel, formatWebsiteDisplayLabel } from '@/features/users/shared/profile.rules';
import { ProfileSettingsModal } from '@/features/users/ui/profile-settings-modal';
import { ProfileTabs } from '@/features/users/ui/profile-tabs';
import { formatJoinedDate } from '@/lib/format-date';
import { sanitizeLinkUrl } from '@/lib/safe-url';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { FaGithub } from 'react-icons/fa';
import { LuGlobe } from 'react-icons/lu';

type ProfilePageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const getInitial = (name: string | null, username: string) =>
  (name?.trim().charAt(0) || username.charAt(0)).toUpperCase();

const resolveInitialTab = (rawTab: string | undefined, isOwnProfile: boolean): ProfileTab => {
  if (rawTab === 'bookmarks' && isOwnProfile) return 'bookmarks';
  return 'posts';
};

export const generateMetadata = async ({ params }: Pick<ProfilePageProps, 'params'>): Promise<Metadata> => {
  await connection();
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
    <div className="mb-4 px-0 pt-2 pb-4 sm:mb-5 sm:px-6 sm:pt-4">
      <div className="flex items-start gap-4 sm:gap-5">
        <div className="size-14 shrink-0 rounded-full bg-muted animate-pulse sm:size-16" />
        <div className="flex-1 space-y-2 pt-0.5">
          <div className="h-6 w-36 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-24 rounded-md bg-muted animate-pulse" />
          <div className="pt-1">
            <div className="h-3.5 w-56 rounded bg-muted animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  </section>
);

async function ProfileContent({ params, searchParams }: ProfilePageProps) {
  await connection();
  const [{ username }, { tab: rawTab }] = await Promise.all([params, searchParams]);

  const [profile, currentUser] = await Promise.all([getPublicProfile(username), getCurrentUser()]);

  if (!profile) {
    notFound();
  }

  const isOwnProfile = currentUser?.id === profile.id;
  const initialTab = resolveInitialTab(rawTab, isOwnProfile);

  const [receivedLikeCount, initialPage, connectedProviders] = await Promise.all([
    getAuthorReceivedLikeCount(profile.id),
    initialTab === 'bookmarks'
      ? getBookmarkedPostListResponse(profile.id)
      : getAuthorPostListResponse(profile.id),
    isOwnProfile && currentUser ? getConnectedAuthProviders(currentUser.id) : Promise.resolve([]),
  ]);

  const displayName = profile.name || profile.username;
  const safeGithubUrl = profile.githubUrl ? sanitizeLinkUrl(profile.githubUrl) : null;
  const safeWebsiteUrl = profile.websiteUrl ? sanitizeLinkUrl(profile.websiteUrl) : null;

  return (
    <section aria-label={`${displayName} profile`} className="w-full sm:max-w-3xl">
      <header className="mb-4 px-0 pt-2 pb-4 sm:mb-5 sm:px-6 sm:pt-4">
        <div className="flex items-start gap-4 sm:gap-5">
          <Avatar className="size-14 shrink-0 border border-border/60 sm:size-16">
            <AvatarImage src={profile.image ?? undefined} alt={`${displayName} avatar`} />
            <AvatarFallback className="text-base font-semibold sm:text-lg">
              {getInitial(profile.name, profile.username)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
                  {displayName}
                </h1>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">@{profile.username}</p>
              </div>

              {isOwnProfile ? (
                <ProfileSettingsModal
                  profile={{
                    username: profile.username,
                    name: profile.name,
                    bio: profile.bio,
                    githubUrl: profile.githubUrl,
                    websiteUrl: profile.websiteUrl,
                    image: profile.image,
                  }}
                  account={{
                    email: currentUser?.email ?? null,
                    providers: connectedProviders,
                  }}
                />
              ) : null}
            </div>

            {profile.bio ? (
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-foreground/85 wrap-break-word">
                {profile.bio}
              </p>
            ) : null}

            <dl className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:text-[13px]">
              <div className="inline-flex items-center gap-1">
                <dt>게시글</dt>
                <dd className="font-medium tabular-nums text-foreground/85">{profile.counts.posts}</dd>
              </div>
              <span aria-hidden="true" className="text-muted-foreground/40">
                ·
              </span>
              <div className="inline-flex items-center gap-1">
                <dt>받은 좋아요</dt>
                <dd className="font-medium tabular-nums text-foreground/85">{receivedLikeCount}</dd>
              </div>
              <span aria-hidden="true" className="text-muted-foreground/40">
                ·
              </span>
              <div className="inline-flex items-center gap-1">
                <dt>가입</dt>
                <dd className="text-foreground/75">{formatJoinedDate(profile.createdAt)}</dd>
              </div>
            </dl>

            {safeGithubUrl || safeWebsiteUrl ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground sm:text-[13px]">
                {safeGithubUrl ? (
                  <a
                    href={safeGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full min-w-0 items-center gap-1.5 transition-colors hover:text-foreground"
                  >
                    <FaGithub className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{formatGithubDisplayLabel(safeGithubUrl)}</span>
                  </a>
                ) : null}
                {safeWebsiteUrl ? (
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full min-w-0 items-center gap-1.5 transition-colors hover:text-foreground"
                  >
                    <LuGlobe className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{formatWebsiteDisplayLabel(safeWebsiteUrl)}</span>
                  </a>
                ) : null}
              </div>
            ) : null}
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
