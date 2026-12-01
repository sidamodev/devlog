'use client';

import { Button } from '@/components/ui/button';
import { useMyStats } from '@/features/stats/client/use-my-stats';
import {
  STATS_RANGE_LABELS,
  STATS_RANGES,
  type MyStatsResponse,
  type StatsRange,
} from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useState } from 'react';
import { LuChartLine, LuSquarePen } from 'react-icons/lu';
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
      <div className="w-full space-y-6 pb-8 sm:max-w-3xl">
        <header className="px-0 pt-2 sm:pt-4">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">인사이트</h1>
          <p className="mt-1 text-sm text-muted-foreground">내 게시글의 조회수와 독자 반응을 한눈에 확인하세요.</p>
        </header>

        <section className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-card/90 px-6 py-16 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted/70 text-muted-foreground">
            <LuChartLine className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">아직 집계할 기록이 없어요</h2>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
            첫 게시글을 발행하면 조회수 추이, 독자 반응, 활동 리듬이 이곳에 차곡차곡 쌓입니다.
          </p>
          <Button asChild className="mt-6">
            <Link href="/write">
              <LuSquarePen className="size-4" aria-hidden="true" />
              첫 글 작성하기
            </Link>
          </Button>
        </section>

        <CreatorSummaryStrip summary={data.creatorSummary} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 pb-10 sm:max-w-3xl sm:space-y-5">
      {/* 상단 헤더 + 기간 선택 필 */}
      <header className="flex flex-wrap items-end justify-between gap-3 px-0 pt-2 sm:pt-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">인사이트</h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            내 글의 조회수, 독자 반응, 활동 리듬 요약
          </p>
        </div>

        <div
          role="tablist"
          aria-label="통계 기간 선택"
          className="inline-flex items-center rounded-full border border-border/60 bg-card/90 p-1"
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
                  'rounded-full px-3 py-1 text-xs font-medium transition-all',
                  isSelected
                    ? 'bg-foreground text-background shadow-xs'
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
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/80 px-4 py-3 text-xs text-muted-foreground">
          <span>통계 데이터를 불러오는 중 문제가 발생했어요.</span>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      ) : null}

      {/* 1. 히어로 추이 카드 */}
      <HeroTrendCard overview={data.overview} trend={data.trend} range={range} isFetching={isFetching} />

      {/* 2. 상호작용 구성 + 활동 리듬 (2열 벤토) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        <InteractionsCard overview={data.overview} />
        <ActivityRhythmCard weeklyPulse={data.weeklyPulse} weekdayRhythm={data.weekdayRhythm} />
      </div>

      {/* 3. 자주 소통한 독자 + 반응 좋은 토픽 (2열 벤토) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        <TopSupportersCard supporters={data.supporters} />
        <TopicPerformanceCard topics={data.topics} />
      </div>

      {/* 4. 주목받은 게시글 */}
      <TopPostsCard posts={data.topPosts} username={username} range={range} />

      {/* 5. 누적 기록 & 참여 요약 */}
      <CreatorSummaryStrip summary={data.creatorSummary} />
    </div>
  );
}
