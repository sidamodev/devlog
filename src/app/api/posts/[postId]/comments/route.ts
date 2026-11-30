import { getPostCommentsResponse } from '@/features/posts/server/comment.service';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ postId: string }>;
};

export const GET = async (_request: NextRequest, { params }: RouteContext) => {
  const { postId: rawPostId } = await params;
  const postId = Number(rawPostId);

  if (!Number.isInteger(postId) || postId <= 0) {
    return NextResponse.json({ message: '유효하지 않은 게시글 ID입니다.' }, { status: 400 });
  }

  const response = await getPostCommentsResponse(postId);
  if (!response) {
    return NextResponse.json({ message: '게시글을 찾을 수 없습니다.' }, { status: 404 });
  }

  return NextResponse.json(response, {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
};
