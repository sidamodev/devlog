'use client';

import type { HeroMetricKey, MyStatsResponse, StatsRange, TrendPoint } from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import { useId, useMemo, useRef, useState } from 'react';
import { DeltaBadge } from './delta-badge';

type HeroTrendCardProps = {
  overview: MyStatsResponse['overview'];
  trend: TrendPoint[];
  range: StatsRange;
  isFetching?: boolean;
};

type MetricMeta = {
  key: HeroMetricKey;
  label: string;
  unit: string;
  emptyText: string;
};

const METRIC_OPTIONS: readonly MetricMeta[] = [
  { key: 'views', label: '조회수', unit: '회', emptyText: '이 기간에 집계된 조회수가 아직 없습니다.' },
  { key: 'engagements', label: '전체 반응', unit: '건', emptyText: '이 기간에 받은 반응이 아직 없습니다.' },
  { key: 'likes', label: '좋아요', unit: '개', emptyText: '이 기간에 받은 좋아요가 아직 없습니다.' },
  { key: 'comments', label: '댓글', unit: '개', emptyText: '이 기간에 달린 댓글이 아직 없습니다.' },
  { key: 'bookmarks', label: '북마크', unit: '회', emptyText: '이 기간에 저장된 북마크가 아직 없습니다.' },
  { key: 'posts', label: '발행', unit: '편', emptyText: '이 기간에 발행한 게시글이 아직 없습니다.' },
];

const RANGE_COMPARE_LABELS: Record<StatsRange, string> = {
  '7d': '이전 7일 대비',
  '30d': '이전 30일 대비',
  '90d': '이전 90일 대비',
  all: '전체 누적 기준',
};

const SVG_WIDTH = 640;
const SVG_HEIGHT = 188;
const PAD_TOP = 18;
const PAD_BOTTOM = 26;
const PAD_LEFT = 8;
const PAD_RIGHT = 8;
const CHART_WIDTH = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const CHART_HEIGHT = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

type ChartCoord = {
  x: number;
  y: number;
  value: number;
  point: TrendPoint;
};

/**
 * 오버슈트(0 이하로 내려가거나 극값을 넘기는 현상) 없이 부드러운 단조 삼차 베지어 곡선을 생성합니다.
 */
const buildMonotonePath = (coords: ChartCoord[]): string => {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  const n = coords.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const slopes: number[] = [];

  for (let i = 0; i < n - 1; i += 1) {
    dx.push(coords[i + 1].x - coords[i].x);
    dy.push(coords[i + 1].y - coords[i].y);
    slopes.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  // Fritsch-Carlson clamping
  for (let i = 0; i < n - 1; i += 1) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const hypot = Math.hypot(a, b);
      if (hypot > 3) {
        const scale = 3 / hypot;
        tangents[i] = scale * a * slopes[i];
        tangents[i + 1] = scale * b * slopes[i];
      }
    }
  }

  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const step = dx[i] / 3;
    const cp1x = coords[i].x + step;
    const cp1y = coords[i].y + tangents[i] * step;
    const cp2x = coords[i + 1].x - step;
    const cp2y = coords[i + 1].y - tangents[i + 1] * step;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${coords[i + 1].x.toFixed(2)} ${coords[i + 1].y.toFixed(2)}`;
  }

  return d;
};

export function HeroTrendCard({ overview, trend, range, isFetching = false }: HeroTrendCardProps) {
  const [selectedMetric, setSelectedMetric] = useState<HeroMetricKey>('views');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gradientId = useId();

  const metricMeta = METRIC_OPTIONS.find((item) => item.key === selectedMetric) ?? METRIC_OPTIONS[0];
  const metricSummary = overview[selectedMetric];

  const { coords, maxValue, linePath, areaPath, xAxisIndices } = useMemo(() => {
    const values = trend.map((point) => point[selectedMetric]);
    const peak = Math.max(0, ...values);
    // 상단 여유 확보
    const scaleMax = peak === 0 ? 1 : peak <= 3 ? peak + 1 : Math.ceil(peak * 1.15);
    const baselineY = PAD_TOP + CHART_HEIGHT;

    const computed: ChartCoord[] = trend.map((point, index) => {
      const ratioX = trend.length <= 1 ? 0.5 : index / (trend.length - 1);
      const value = point[selectedMetric];
      const ratioY = peak === 0 ? 0 : value / scaleMax;
      return {
        x: PAD_LEFT + ratioX * CHART_WIDTH,
        y: baselineY - ratioY * CHART_HEIGHT,
        value,
        point,
      };
    });

    const line = buildMonotonePath(computed);
    const area =
      computed.length > 0
        ? `${line} L ${computed[computed.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${computed[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
        : '';

    const labelCount = Math.min(5, trend.length);
    const indices: number[] = [];
    if (labelCount === 1) {
      indices.push(0);
    } else if (labelCount > 1) {
      for (let i = 0; i < labelCount; i += 1) {
        indices.push(Math.round((i * (trend.length - 1)) / (labelCount - 1)));
      }
    }

    return {
      coords: computed,
      maxValue: peak,
      linePath: line,
      areaPath: area,
      xAxisIndices: Array.from(new Set(indices)),
    };
  }, [trend, selectedMetric]);

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (coords.length === 0 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;

    const relX = ((event.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const clampedX = Math.max(PAD_LEFT, Math.min(PAD_LEFT + CHART_WIDTH, relX));
    const ratio = (clampedX - PAD_LEFT) / CHART_WIDTH;
    const nextIndex = Math.round(ratio * (coords.length - 1));
    setActiveIndex(Math.max(0, Math.min(coords.length - 1, nextIndex)));
  };

  const handleChartKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (coords.length === 0) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((prev) => (prev === null ? 0 : Math.min(coords.length - 1, prev + 1)));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((prev) => (prev === null ? coords.length - 1 : Math.max(0, prev - 1)));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(coords.length - 1);
    } else if (event.key === 'Escape') {
      setActiveIndex(null);
    }
  };

  const activeCoord = activeIndex !== null ? coords[activeIndex] : null;
  const tooltipPercentX = activeCoord ? (activeCoord.x / SVG_WIDTH) * 100 : 50;
  const baselineY = PAD_TOP + CHART_HEIGHT;
  const midY = PAD_TOP + CHART_HEIGHT / 2;

  return (
    <section
      aria-label="기간별 주요 지표 추이"
      className={cn('py-6 transition-opacity sm:py-7', isFetching && 'opacity-75')}
    >
      {/* 상단 헤드라인 숫자 */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{metricMeta.label}</p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-4xl">
              {metricSummary.current.toLocaleString('ko-KR')}
            </span>
            <DeltaBadge summary={metricSummary} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {RANGE_COMPARE_LABELS[range]}
            {selectedMetric === 'views' && overview.engagementRate !== null ? (
              <>
                <span className="mx-1.5 text-muted-foreground/40">·</span>
                <span>
                  반응률{' '}
                  <strong className="font-medium tabular-nums text-foreground/85">
                    {overview.engagementRate}%
                  </strong>
                </span>
              </>
            ) : null}
          </p>
        </div>

        {/* 메트릭 전환 탭 */}
        <div
          role="tablist"
          aria-label="지표 선택"
          className="flex flex-wrap items-center gap-0.5 rounded-lg bg-muted/70 p-0.5"
        >
          {METRIC_OPTIONS.map((option) => {
            const isSelected = option.key === selectedMetric;
            return (
              <button
                key={option.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedMetric(option.key);
                  setActiveIndex(null);
                }}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  isSelected
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 스무스 라인/에어리어 차트 */}
      <div className="relative mt-6 select-none">
        {/* 플로팅 툴팁 */}
        {activeCoord ? (
          <div
            aria-live="polite"
            style={{
              left: `${Math.max(12, Math.min(88, tooltipPercentX))}%`,
            }}
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 rounded-lg border border-border/80 bg-popover/95 px-2.5 py-1.5 text-xs shadow-sm backdrop-blur-sm"
          >
            <p className="whitespace-nowrap text-[11px] text-muted-foreground">{activeCoord.point.tooltipLabel}</p>
            <p className="mt-0.5 whitespace-nowrap font-semibold tabular-nums text-foreground">
              {metricMeta.label} {activeCoord.value.toLocaleString('ko-KR')}
              {metricMeta.unit}
            </p>
          </div>
        ) : null}

        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          tabIndex={coords.length > 0 ? 0 : undefined}
          className="h-44 w-full touch-none overflow-visible rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:h-48"
          role="img"
          aria-label={`${metricMeta.label} 추이 차트 (좌우 방향키로 날짜별 수치 탐색)`}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          onPointerLeave={() => setActiveIndex(null)}
          onKeyDown={handleChartKeyDown}
          onFocus={() => {
            if (activeIndex === null && coords.length > 0) {
              setActiveIndex(coords.length - 1);
            }
          }}
          onBlur={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* 은은한 수평 가이드라인 */}
          <line
            x1={PAD_LEFT}
            y1={PAD_TOP}
            x2={SVG_WIDTH - PAD_RIGHT}
            y2={PAD_TOP}
            stroke="currentColor"
            strokeDasharray="3 4"
            className="text-border/60"
          />
          <line
            x1={PAD_LEFT}
            y1={midY}
            x2={SVG_WIDTH - PAD_RIGHT}
            y2={midY}
            stroke="currentColor"
            strokeDasharray="3 4"
            className="text-border/50"
          />
          <line
            x1={PAD_LEFT}
            y1={baselineY}
            x2={SVG_WIDTH - PAD_RIGHT}
            y2={baselineY}
            stroke="currentColor"
            className="text-border/80"
          />

          {/* 영역 & 곡선 */}
          {maxValue > 0 && areaPath ? (
            <path d={areaPath} fill={`url(#${gradientId})`} className="text-foreground" />
          ) : null}
          {linePath ? (
            <path
              d={linePath}
              fill="none"
              stroke="currentColor"
              strokeWidth={maxValue > 0 ? 2.2 : 1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className={maxValue > 0 ? 'text-foreground' : 'text-muted-foreground/35'}
            />
          ) : null}

          {/* 호버 가이드라인 & 액티브 포인트 */}
          {activeCoord ? (
            <g>
              <line
                x1={activeCoord.x}
                y1={PAD_TOP}
                x2={activeCoord.x}
                y2={baselineY}
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-foreground/35"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={6}
                className="fill-foreground/15"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={3.5}
                className="fill-foreground stroke-background"
                strokeWidth={2}
              />
            </g>
          ) : null}

          {/* X축 눈금 라벨 */}
          {xAxisIndices.map((idx, position) => {
            const coord = coords[idx];
            if (!coord) return null;
            const anchor =
              position === 0 ? 'start' : position === xAxisIndices.length - 1 ? 'end' : 'middle';
            return (
              <text
                key={coord.point.key}
                x={coord.x}
                y={SVG_HEIGHT - 4}
                textAnchor={anchor}
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {coord.point.label}
              </text>
            );
          })}
        </svg>

        {maxValue === 0 ? (
          <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-4 text-center text-xs text-muted-foreground">
            {metricMeta.emptyText}
          </p>
        ) : null}
      </div>
    </section>
  );
}
