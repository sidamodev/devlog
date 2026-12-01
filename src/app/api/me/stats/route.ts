import { getMyStats } from '@/features/stats/server/service';
import { isStatsRange, type StatsRange } from '@/features/stats/shared/stats.types';
import { getCurrentUser } from '@/features/users/server/service';
import { NextRequest, NextResponse } from 'next/server';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export const GET = async (request: NextRequest) => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const rawRange = request.nextUrl.searchParams.get('range');
  const range: StatsRange = isStatsRange(rawRange) ? rawRange : '30d';

  const stats = await getMyStats(currentUser.id, range);
  return NextResponse.json(stats, { headers: NO_STORE_HEADERS });
};
