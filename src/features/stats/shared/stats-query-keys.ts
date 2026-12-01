import type { StatsRange } from './stats.types';

export const statsQueryKeys = {
  all: ['stats'] as const,
  me: (range: StatsRange) => [...statsQueryKeys.all, 'me', range] as const,
};
