import { searchPosts } from '@/features/posts/server/search.service';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (request: NextRequest) => {
  const query = request.nextUrl.searchParams.get('q') ?? '';
  const rawPage = Number(request.nextUrl.searchParams.get('page') ?? '1');
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const response = await searchPosts(query, page);
  return NextResponse.json(response);
};
