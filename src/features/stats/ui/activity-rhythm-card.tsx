'use client';

import type { MyStatsResponse } from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import { useState } from 'react';

type ActivityRhythmCardProps = {
  weeklyPulse: MyStatsResponse['weeklyPulse'];
  weekdayRhythm: MyStatsResponse['weekdayRhythm'];
  className?: string;
};

type RhythmMode = 'pulse' | 'weekday';

export function ActivityRhythmCard({ weeklyPulse, weekdayRhythm, className }: ActivityRhythmCardProps) {
  const [mode, setMode] = useState<RhythmMode>('pulse');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxPulseScore = Math.max(1, ...weeklyPulse.items.map((item) => item.activityScore));
  const maxWeekdayScore = Math.max(
    1,
    ...weekdayRhythm.items.map((item) => item.receivedReactions + item.views + item.publishedPosts * 3),
  );

  const activePulseItem =
    mode === 'pulse' && hoveredIndex !== null ? weeklyPulse.items[hoveredIndex] : null;
  const activeWeekdayItem =
    mode === 'weekday' && hoveredIndex !== null ? weekdayRhythm.items[hoveredIndex] : null;

  const footerText = (() => {
    if (activePulseItem) {
      return `${activePulseItem.rangeLabel} · 발행 ${activePulseItem.posts}편 · 댓글 ${activePulseItem.comments} · 반응 ${activePulseItem.receivedReactions}`;
    }
    if (activeWeekdayItem) {
      return `${activeWeekdayItem.label}요일 · 조회 ${activeWeekdayItem.views} · 반응 ${activeWeekdayItem.receivedReactions} · 발행 ${activeWeekdayItem.publishedPosts}편`;
    }
    if (mode === 'pulse') {
      if (weeklyPulse.currentWeekStreak >= 2) {
        return `최근 8주 중 ${weeklyPulse.activeWeeks}주 활동 · ${weeklyPulse.currentWeekStreak}주 연속 기록 중`;
      }
      return weeklyPulse.activeWeeks > 0
        ? `최근 8주 중 ${weeklyPulse.activeWeeks}주 동안 기록을 남겼습니다.`
        : '최근 8주 동안의 기록 펄스가 여기에 표시됩니다.';
    }
    if (weekdayRhythm.peakEngagementDay && weekdayRhythm.peakPublishDay) {
      return `주로 ${weekdayRhythm.peakPublishDay}요일에 글을 쓰고, ${weekdayRhythm.peakEngagementDay}요일에 반응이 활발합니다.`;
    }
    if (weekdayRhythm.peakEngagementDay) {
      return `${weekdayRhythm.peakEngagementDay}요일에 독자 반응이 가장 활발합니다.`;
    }
    if (weekdayRhythm.peakPublishDay) {
      return `주로 ${weekdayRhythm.peakPublishDay}요일에 글을 발행하고 있습니다.`;
    }
    return '활동이 쌓이면 요일별 발행·반응 패턴을 보여드립니다.';
  })();

  return (
    <section
      aria-label="활동 리듬"
      className={cn('flex flex-col justify-between', className)}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">활동 리듬</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {mode === 'pulse' ? '최근 8주 기록 펄스' : '요일별 조회 · 반응 밀도'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="활동 리듬 보기 방식"
            className="inline-flex rounded-lg bg-muted/70 p-0.5 text-[11px] font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pulse'}
              onClick={() => {
                setMode('pulse');
                setHoveredIndex(null);
              }}
              className={cn(
                'rounded-md px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                mode === 'pulse'
                  ? 'bg-background text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              주간
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'weekday'}
              onClick={() => {
                setMode('weekday');
                setHoveredIndex(null);
              }}
              className={cn(
                'rounded-md px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                mode === 'weekday'
                  ? 'bg-background text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              요일
            </button>
          </div>
        </div>

        {/* 캡슐 필 바 차트 */}
        {mode === 'pulse' ? (
          <div
            className="mt-5 grid h-28 grid-cols-8 items-end gap-2"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {weeklyPulse.items.map((item, idx) => {
              const ratio = item.activityScore > 0 ? Math.max(0.16, item.activityScore / maxPulseScore) : 0.08;
              const isActive = hoveredIndex === idx;
              const hasActivity = item.activityScore > 0;
              return (
                <button
                  key={item.weekStart}
                  type="button"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onFocus={() => setHoveredIndex(idx)}
                  onBlur={() => setHoveredIndex(null)}
                  aria-label={`${item.rangeLabel}: 발행 ${item.posts}편, 댓글 ${item.comments}개`}
                  className="group flex h-full flex-col items-center justify-end gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <div className="flex h-20 w-full items-end justify-center">
                    <span
                      style={{ height: `${Math.round(ratio * 100)}%` }}
                      className={cn(
                        'w-full max-w-[1.35rem] rounded-sm transition-all duration-200',
                        item.isCurrentWeek
                          ? hasActivity
                            ? 'bg-foreground'
                            : 'bg-foreground/25 ring-1 ring-foreground/20'
                          : hasActivity
                            ? 'bg-foreground/45 group-hover:bg-foreground/75'
                            : 'bg-muted/80 group-hover:bg-muted-foreground/30',
                        isActive && 'scale-y-[1.03] ring-2 ring-foreground/20',
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-[10px] tabular-nums transition-colors',
                      item.isCurrentWeek || isActive
                        ? 'font-semibold text-foreground'
                        : 'text-muted-foreground',
                    )}
                  >
                    {item.isCurrentWeek ? '이번주' : item.label}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className="mt-5 grid h-28 grid-cols-7 items-end gap-2.5"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {weekdayRhythm.items.map((item, idx) => {
              const score = item.receivedReactions + item.views + item.publishedPosts * 3;
              const ratio = score > 0 ? Math.max(0.16, score / maxWeekdayScore) : 0.08;
              const isPeak = item.label === weekdayRhythm.peakEngagementDay;
              const isActive = hoveredIndex === idx;
              return (
                <button
                  key={item.dayIndex}
                  type="button"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onFocus={() => setHoveredIndex(idx)}
                  onBlur={() => setHoveredIndex(null)}
                  aria-label={`${item.label}요일: 조회 ${item.views}회, 반응 ${item.receivedReactions}건`}
                  className="group flex h-full flex-col items-center justify-end gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <div className="flex h-20 w-full items-end justify-center">
                    <span
                      style={{ height: `${Math.round(ratio * 100)}%` }}
                      className={cn(
                        'w-full max-w-[1.5rem] rounded-sm transition-all duration-200',
                        score === 0
                          ? 'bg-muted/80 group-hover:bg-muted-foreground/30'
                          : isPeak
                            ? 'bg-foreground'
                            : 'bg-foreground/45 group-hover:bg-foreground/75',
                        isActive && 'scale-y-[1.03] ring-2 ring-foreground/20',
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-[11px] transition-colors',
                      isPeak || isActive ? 'font-semibold text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-muted-foreground tabular-nums">{footerText}</p>
    </section>
  );
}
