import { findViewerReactionIds } from '@/features/posts/server/repository';
import type { ViewerReactionsResponse } from '@/features/posts/shared/post.contracts';
import { getCurrentUser } from '@/features/users/server/service';
import { NextResponse } from 'next/server';

export const GET = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    const payload: ViewerReactionsResponse = {
      authenticated: false,
      viewer: null,
      likedPostIds: [],
      bookmarkedPostIds: [],
    };
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  }

  const { likedPostIds, bookmarkedPostIds } = await findViewerReactionIds(currentUser.id);
  const payload: ViewerReactionsResponse = {
    authenticated: true,
    viewer: {
      id: currentUser.id,
      username: currentUser.username,
      name: currentUser.name,
      image: currentUser.image,
    },
    likedPostIds,
    bookmarkedPostIds,
  };
  return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
};
