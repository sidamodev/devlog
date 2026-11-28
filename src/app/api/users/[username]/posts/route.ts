import {
  getAuthorPostListResponse,
  getBookmarkedPostListResponse,
  getLikedPostListResponse,
} from '@/features/posts/server/service';
import type { ProfileTab } from '@/features/posts/shared/post-query-keys';
import { getCurrentUser, getPublicProfile } from '@/features/users/server/service';
import { NextRequest, NextResponse } from 'next/server';

const VALID_TABS = new Set<ProfileTab>(['posts', 'liked', 'bookmarks']);

const parseTab = (raw: string | null): ProfileTab => {
  if (raw && VALID_TABS.has(raw as ProfileTab)) {
    return raw as ProfileTab;
  }
  return 'posts';
};

export const GET = async (
  request: NextRequest,
  context: { params: Promise<{ username: string }> },
) => {
  const { username } = await context.params;
  const tab = parseTab(request.nextUrl.searchParams.get('tab'));
  const cursor = request.nextUrl.searchParams.get('cursor') ?? undefined;

  const profile = await getPublicProfile(username);
  if (!profile) {
    return NextResponse.json({ message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
  }

  if (tab === 'bookmarks') {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }
    if (currentUser.id !== profile.id) {
      return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
    }

    const response = await getBookmarkedPostListResponse(profile.id, cursor);
    return NextResponse.json(response);
  }

  if (tab === 'liked') {
    const response = await getLikedPostListResponse(profile.id, cursor);
    return NextResponse.json(response);
  }

  const response = await getAuthorPostListResponse(profile.id, cursor);
  return NextResponse.json(response);
};
