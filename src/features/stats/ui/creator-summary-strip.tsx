import type { MyStatsResponse } from '@/features/stats/shared/stats.types';

type CreatorSummaryStripProps = {
  summary: MyStatsResponse['creatorSummary'];
};

export function CreatorSummaryStrip({ summary }: CreatorSummaryStripProps) {
  const items = [
    {
      label: '누적 게시글',
      value: `${summary.totalPosts.toLocaleString('ko-KR')}편`,
      sub: summary.totalPosts > 0 ? `평균 ${summary.avgReadingMinutes}분 분량` : undefined,
    },
    {
      label: '총 집필 분량',
      value: `${summary.totalReadingMinutes.toLocaleString('ko-KR')}분`,
      sub: '읽기 시간 합계',
    },
    {
      label: '남긴 댓글',
      value: `${summary.writtenComments.toLocaleString('ko-KR')}개`,
      sub: '커뮤니티 소통',
    },
    {
      label: '누른 반응',
      value: `${(summary.givenLikes + summary.savedBookmarks).toLocaleString('ko-KR')}회`,
      sub: `좋아요 ${summary.givenLikes} · 저장 ${summary.savedBookmarks}`,
    },
  ];

  return (
    <section
      aria-label="전체 기록 요약"
      className="grid grid-cols-2 gap-3 rounded-2xl border border-border/60 bg-card/70 p-4 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-border/50 sm:p-5"
    >
      {items.map((item) => (
        <div key={item.label} className="sm:px-4 first:sm:pl-0 last:sm:pr-0">
          <p className="text-[11px] font-medium text-muted-foreground">{item.label}</p>
          <p className="mt-1 text-base font-bold tracking-tight tabular-nums text-foreground sm:text-lg">
            {item.value}
          </p>
          {item.sub ? (
            <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground/85">{item.sub}</p>
          ) : null}
        </div>
      ))}
    </section>
  );
}
