import 'server-only';

import { auth } from '@/auth';
import { cacheLife, cacheTag } from 'next/cache';
import { headers } from 'next/headers';
import { cache } from 'react';
import { findUserById, findUserProfileByUsername } from './repository';

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const userId = session?.user?.id;
  if (!userId) {
    return null;
  }

  return findUserById(userId);
});

export type PublicProfile = {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
  createdAt: string;
  counts: {
    posts: number;
    likes: number;
    bookmarks: number;
  };
};

export const normalizeProfileUsernameParam = (raw: string): string => {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }

  const trimmed = decoded.trim();
  const withoutAt = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  return withoutAt.toLowerCase();
};

export const getPublicProfile = async (rawUsername: string): Promise<PublicProfile | null> => {
  'use cache';
  cacheLife('minutes');

  const username = normalizeProfileUsernameParam(rawUsername);
  if (!username) {
    return null;
  }

  cacheTag('posts', `user-${username}`);

  const profile = await findUserProfileByUsername(username);
  if (!profile?.username) {
    return null;
  }

  return {
    id: profile.id,
    username: profile.username,
    name: profile.name,
    image: profile.image,
    createdAt: profile.createdAt.toISOString(),
    counts: {
      posts: profile._count.posts,
      likes: profile._count.likes,
      bookmarks: profile._count.bookmarks,
    },
  };
};
