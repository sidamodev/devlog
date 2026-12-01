import type { MetricSummary } from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

type DeltaBadgeProps = {
  summary: MetricSummary;
  compact?: boolean;
  className?: string;
};

export function DeltaBadge({ summary, compact = false, className }: DeltaBadgeProps) {
  if (summary.previous === null || summary.delta === null) {
    return null;
  }

  // 이전 기간 0, 현재 > 0 → NEW
  if (summary.previous === 0 && summary.current > 0) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-0.5 rounded-md bg-emerald-500/10 font-medium tabular-nums text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400',
          compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
          className,
        )}
      >
        <ArrowUpRight className={compact ? 'size-3' : 'size-3.5'} aria-hidden="true" />
        <span>+{summary.current.toLocaleString('ko-KR')}</span>
      </span>
    );
  }

  if (summary.delta === 0) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-0.5 rounded-md bg-muted font-medium tabular-nums text-muted-foreground',
          compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
          className,
        )}
      >
        <Minus className={compact ? 'size-2.5' : 'size-3'} aria-hidden="true" />
        <span>0%</span>
      </span>
    );
  }

  const isPositive = summary.delta > 0;
  const displayPercent = summary.deltaPercent !== null ? `${Math.abs(summary.deltaPercent)}%` : `${Math.abs(summary.delta)}`;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md font-medium tabular-nums',
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
        isPositive
          ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400'
          : 'bg-rose-500/10 text-rose-600/90 dark:bg-rose-400/15 dark:text-rose-400/90',
        className,
      )}
    >
      {isPositive ? (
        <ArrowUpRight className={compact ? 'size-3' : 'size-3.5'} aria-hidden="true" />
      ) : (
        <ArrowDownRight className={compact ? 'size-3' : 'size-3.5'} aria-hidden="true" />
      )}
      <span>{displayPercent}</span>
    </span>
  );
}
