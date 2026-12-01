'use client';

import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { useMyStats } from '@/features/stats/client/use-my-stats';
import {
  STATS_RANGE_LABELS,
  STATS_RANGES,
  type MyStatsResponse,
  type StatsRange,
} from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import { ChartLine, SquarePen } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ActivityRhythmCard } from './activity-rhythm-card';
import { CreatorSummaryStrip } from './creator-summary-strip';
import { HeroTrendCard } from './hero-trend-card';
import { InteractionsCard } from './interactions-card';
import { TopPostsCard } from './top-posts-card';
import { TopSupportersCard } from './top-supporters-card';
import { TopicPerformanceCard } from './topic-performance-card';

type StatsDashboardProps = {
  initialData: MyStatsResponse;
  initialRange: StatsRange;
  username: string;
};

export function StatsDashboard({ initialData, initialRange, username }: StatsDashboardProps) {
  const [range, setRange] = useState<StatsRange>(initialRange);
  const { data = initialData, isFetching, isError, refetch } = useMyStats({
    range,
    initialRange,
    initialData,
  });

  const handleSelectRange = (nextRange: StatsRange) => {
    setRange(nextRange);
    const target = nextRange === '30d' ? '/stats' : `/stats?range=${nextRange}`;
    window.history.replaceState(null, '', target);
  };

  if (!data.hasPosts) {
    return (
      <div className="w-full pb-12 sm:max-w-3xl sm:px-6">
        <header className="border-b border-border/60 pt-2 pb-5 sm:pt-4">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">인사이트</h1>
          <p className="mt-1 text-sm text-muted-foreground">내 게시글의 조회수와 독자 반응을 한눈에 확인하세요.</p>
        </header>

        <div className="border-b border-border/60">
          <EmptyState
            variant="plain"
            icon={ChartLine}
            title="아직 집계할 기록이 없습니다."
            description="첫 게시글을 발행하면 조회수 추이, 독자 반응, 활동 리듬이 이곳에 차곡차곡 쌓입니다."
            className="py-16"
            action={
              <Button asChild className="px-4">
                <Link href="/write">
                  <SquarePen className="size-4" aria-hidden="true" />
                  첫 글 작성하기
                </Link>
              </Button>
            }
          />
        </div>

        <CreatorSummaryStrip summary={data.creatorSummary} />
      </div>
    );
  }

  return (
    <div className="w-full pb-12 sm:max-w-3xl sm:px-6">
      {/* 상단 헤더 + 기간 선택 필 */}
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border/60 pt-2 pb-5 sm:pt-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">인사이트</h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            내 글의 조회수, 독자 반응, 활동 리듬 요약
          </p>
        </div>

        <div
          role="tablist"
          aria-label="인사이트 기간 선택"
          className="inline-flex items-center rounded-lg border border-border/70 bg-background/80 p-0.5 dark:bg-card/60"
        >
          {STATS_RANGES.map((option) => {
            const isSelected = option === range;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectRange(option)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  isSelected
                    ? 'bg-foreground text-background shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {STATS_RANGE_LABELS[option]}
              </button>
            );
          })}
        </div>
      </header>

      {isError ? (
        <div className="flex items-center justify-between gap-3 border-b border-border/60 py-3.5 text-xs text-muted-foreground">
          <span>인사이트 데이터를 불러오는 중 문제가 발생했습니다.</span>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="h-8">
            다시 시도
          </Button>
        </div>
      ) : null}

      <div className="divide-y divide-border/60">
        {/* 1. 히어로 추이 */}
        <HeroTrendCard overview={data.overview} trend={data.trend} range={range} isFetching={isFetching} />

        {/* 2. 상호작용 구성 | 활동 리듬 (2열 헤어라인 분할) */}
        <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <InteractionsCard overview={data.overview} className="py-6 sm:py-7 sm:pr-7" />
          <ActivityRhythmCard
            weeklyPulse={data.weeklyPulse}
            weekdayRhythm={data.weekdayRhythm}
            className="py-6 sm:py-7 sm:pl-7"
          />
        </div>

        {/* 3. 자주 소통한 독자 | 반응 좋은 토픽 (2열 헤어라인 분할) */}
        <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <TopSupportersCard supporters={data.supporters} className="py-6 sm:py-7 sm:pr-7" />
          <TopicPerformanceCard topics={data.topics} className="py-6 sm:py-7 sm:pl-7" />
        </div>

        {/* 4. 주목받은 게시글 */}
        <TopPostsCard posts={data.topPosts} username={username} range={range} />

        {/* 5. 누적 기록 & 참여 요약 */}
        <CreatorSummaryStrip summary={data.creatorSummary} />
      </div>
    </div>
  );
}
