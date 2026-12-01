'use client';

import { statsQueryKeys } from '@/features/stats/shared/stats-query-keys';
import type { MyStatsResponse, StatsRange } from '@/features/stats/shared/stats.types';
import { fetchJson } from '@/lib/http/api-client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

type UseMyStatsParams = {
  range: StatsRange;
  initialRange: StatsRange;
  initialData: MyStatsResponse;
};

const fetchMyStats = (range: StatsRange) =>
  fetchJson<MyStatsResponse>(`/api/me/stats?range=${encodeURIComponent(range)}`, {
    cache: 'no-store',
  });

export const useMyStats = ({ range, initialRange, initialData }: UseMyStatsParams) => {
  return useQuery({
    queryKey: statsQueryKeys.me(range),
    queryFn: () => fetchMyStats(range),
    initialData: range === initialRange ? initialData : undefined,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
