import { searchPosts } from '@/features/posts/server/search.service';
import type { SearchMode } from '@/features/posts/shared/post.types';
import { NextRequest, NextResponse } from 'next/server';

const parseMode = (raw: string | null): SearchMode => (raw === 'keyword' ? 'keyword' : 'hybrid');

export const GET = async (request: NextRequest) => {
  const query = request.nextUrl.searchParams.get('q') ?? '';
  const rawPage = Number(request.nextUrl.searchParams.get('page') ?? '1');
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const mode = parseMode(request.nextUrl.searchParams.get('mode'));

  const response = await searchPosts(query, page, mode);
  return NextResponse.json(response);
};
