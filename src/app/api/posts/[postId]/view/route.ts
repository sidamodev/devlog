import {
  isAutomatedUserAgent,
  isPrefetchRequest,
  parseViewedCookie,
  recordPostView,
  serializeViewedCookie,
  VIEW_COOKIE_NAME,
  VIEW_DEDUP_WINDOW_MINUTES,
} from '@/features/stats/server/view.service';
import { getCurrentUser } from '@/features/users/server/service';
import { isPositiveInt } from '@/lib/number';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ postId: string }>;
};

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export const POST = async (request: NextRequest, { params }: RouteContext) => {
  const { postId: rawPostId } = await params;
  const postId = Number(rawPostId);

  if (!isPositiveInt(postId)) {
    return NextResponse.json({ message: '유효하지 않은 게시글 ID입니다.' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (isPrefetchRequest(request.headers) || isAutomatedUserAgent(request.headers.get('user-agent'))) {
    return NextResponse.json({ counted: false }, { headers: NO_STORE_HEADERS });
  }

  const nowMinutes = Math.floor(Date.now() / 60_000);
  const viewedMap = parseViewedCookie(request.cookies.get(VIEW_COOKIE_NAME)?.value, nowMinutes);

  if (viewedMap.has(postId)) {
    return NextResponse.json({ counted: false }, { headers: NO_STORE_HEADERS });
  }

  const currentUser = await getCurrentUser();
  const result = await recordPostView(postId, currentUser?.id ?? null);

  if (result.status === 'NOT_FOUND') {
    return NextResponse.json({ message: '게시글을 찾을 수 없습니다.' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  if (result.status === 'SKIPPED_AUTHOR') {
    return NextResponse.json({ counted: false }, { headers: NO_STORE_HEADERS });
  }

  viewedMap.set(postId, nowMinutes);
  const response = NextResponse.json({ counted: true }, { headers: NO_STORE_HEADERS });
  response.cookies.set(VIEW_COOKIE_NAME, serializeViewedCookie(viewedMap), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: VIEW_DEDUP_WINDOW_MINUTES * 60,
  });

  return response;
};
