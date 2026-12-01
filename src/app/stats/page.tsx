import { AuthRequiredView } from '@/components/auth/auth-required-view';
import { getMyStats } from '@/features/stats/server/service';
import { isStatsRange, type StatsRange } from '@/features/stats/shared/stats.types';
import { StatsDashboard } from '@/features/stats/ui/stats-dashboard';
import { StatsPageSkeleton } from '@/features/stats/ui/stats-skeleton';
import { getOnboardedUserOrRedirect } from '@/features/users/server/guards';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: '인사이트 | devlog',
  description: '내 게시글의 조회수, 독자 반응, 활동 리듬을 한눈에 확인하세요.',
};

type StatsPageProps = {
  searchParams: Promise<{ range?: string }>;
};

async function StatsPageContent({ searchParams }: StatsPageProps) {
  const [{ range: rawRange }, currentUser] = await Promise.all([
    searchParams,
    getOnboardedUserOrRedirect('/stats'),
  ]);

  if (!currentUser) {
    return (
      <AuthRequiredView
        redirectTo="/stats"
        title="내 인사이트를 보려면 로그인이 필요합니다"
        description="로그인하고 내 글의 조회수와 독자 반응 인사이트를 확인해보세요."
      />
    );
  }

  const initialRange: StatsRange = isStatsRange(rawRange) ? rawRange : '30d';
  const initialData = await getMyStats(currentUser.id, initialRange);

  return (
    <StatsDashboard
      initialData={initialData}
      initialRange={initialRange}
      username={currentUser.username}
    />
  );
}

const StatsPage = ({ searchParams }: StatsPageProps) => {
  return (
    <Suspense fallback={<StatsPageSkeleton />}>
      <StatsPageContent searchParams={searchParams} />
    </Suspense>
  );
};

export default StatsPage;
