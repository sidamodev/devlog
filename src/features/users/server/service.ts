import 'server-only';

import { auth } from '@/auth';
import { safeDecodeURIComponent } from '@/lib/safe-url';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { cache } from 'react';
import { findUserById, findUserConnectedProviders, findUserProfileByUsername } from './repository';

export const getCurrentUser = cache(async () => {
  await connection();
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const userId = session?.user?.id;
  if (!userId) {
    return null;
  }

  return findUserById(userId);
});

export const getConnectedAuthProviders = cache(async (userId: string): Promise<string[]> => {
  return findUserConnectedProviders(userId);
});

export type PublicProfile = {
  id: string;
  username: string;
  name: string | null;
  bio: string | null;
  githubUrl: string | null;
  websiteUrl: string | null;
  image: string | null;
  createdAt: string;
  counts: {
    posts: number;
    bookmarks: number;
  };
};

export const normalizeProfileUsernameParam = (raw: string): string => {
  const trimmed = safeDecodeURIComponent(raw).trim();
  const withoutAt = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  return withoutAt.toLowerCase();
};

export const getPublicProfile = cache(async (rawUsername: string): Promise<PublicProfile | null> => {
  const username = normalizeProfileUsernameParam(rawUsername);
  if (!username) {
    return null;
  }

  const profile = await findUserProfileByUsername(username);
  if (!profile?.username) {
    return null;
  }

  return {
    id: profile.id,
    username: profile.username,
    name: profile.name,
    bio: profile.bio,
    githubUrl: profile.githubUrl,
    websiteUrl: profile.websiteUrl,
    image: profile.image,
    createdAt: profile.createdAt.toISOString(),
    counts: {
      posts: profile._count.posts,
      bookmarks: profile._count.bookmarks,
    },
  };
});
