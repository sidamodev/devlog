export const STATS_RANGES = ['7d', '30d', '90d', 'all'] as const;

export type StatsRange = (typeof STATS_RANGES)[number];

export const STATS_RANGE_LABELS: Record<StatsRange, string> = {
  '7d': '7일',
  '30d': '30일',
  '90d': '90일',
  all: '전체',
};

export const isStatsRange = (value: unknown): value is StatsRange =>
  typeof value === 'string' && (STATS_RANGES as readonly string[]).includes(value);

export type HeroMetricKey = 'views' | 'engagements' | 'likes' | 'comments' | 'bookmarks' | 'posts';
export type TopPostSortKey = 'views' | 'engagements' | 'likes' | 'bookmarks' | 'comments';

export type MetricSummary = {
  current: number;
  previous: number | null;
  delta: number | null;
  deltaPercent: number | null;
};

export type TrendPoint = {
  key: string;
  label: string;
  tooltipLabel: string;
  views: number;
  engagements: number;
  likes: number;
  comments: number;
  bookmarks: number;
  posts: number;
};

export type WeeklyPulseItem = {
  weekStart: string;
  label: string;
  rangeLabel: string;
  posts: number;
  comments: number;
  receivedReactions: number;
  views: number;
  activityScore: number;
  isCurrentWeek: boolean;
};

export type WeekdayRhythmItem = {
  dayIndex: number;
  label: string;
  publishedPosts: number;
  receivedReactions: number;
  views: number;
};

export type TopSupporterItem = {
  userId: string;
  username: string;
  name: string;
  image: string | null;
  likes: number;
  comments: number;
  total: number;
};

export type TopicPerformanceItem = {
  tag: string;
  postCount: number;
  totalViews: number;
  totalReactions: number;
  avgViews: number;
  avgReactions: number;
};

export type TopPostBadge = 'saved' | 'discussion' | 'popular' | null;

export type TopPostItem = {
  id: number;
  slug: string;
  title: string;
  createdAt: string;
  readingTime: number;
  views: number;
  likes: number;
  comments: number;
  bookmarks: number;
  engagements: number;
  badge: TopPostBadge;
};

export type MyStatsResponse = {
  range: StatsRange;
  granularity: 'day' | 'week' | 'month';
  hasPosts: boolean;
  overview: {
    views: MetricSummary;
    engagements: MetricSummary;
    likes: MetricSummary;
    comments: MetricSummary;
    bookmarks: MetricSummary;
    posts: MetricSummary;
    engagementRate: number | null;
  };
  trend: TrendPoint[];
  weeklyPulse: {
    items: WeeklyPulseItem[];
    activeWeeks: number;
    currentWeekStreak: number;
  };
  weekdayRhythm: {
    items: WeekdayRhythmItem[];
    peakPublishDay: string | null;
    peakEngagementDay: string | null;
  };
  supporters: TopSupporterItem[];
  topics: TopicPerformanceItem[];
  topPosts: TopPostItem[];
  creatorSummary: {
    totalPosts: number;
    totalReadingMinutes: number;
    avgReadingMinutes: number;
    writtenComments: number;
    givenLikes: number;
    savedBookmarks: number;
  };
};
