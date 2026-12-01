import 'server-only';

import { hashids } from '@/lib/hashid';
import type {
  MetricSummary,
  MyStatsResponse,
  StatsRange,
  TopPostBadge,
  TopPostItem,
  TopSupporterItem,
  TopicPerformanceItem,
  TrendPoint,
  WeekdayRhythmItem,
  WeeklyPulseItem,
} from '@/features/stats/shared/stats.types';
import {
  diffDateKeys,
  formatShortMonthDay,
  getWeekdayIndexMonFirst,
  getWeekStartMondayKey,
  keyToPgDate,
  kstDateKeyToUtcStart,
  pgDateToKey,
  shiftDateKey,
  toKstDateKey,
  toMonthKey,
} from './kst-date';
import {
  findAuthorPostsForStats,
  findBookmarksForPosts,
  findCommentsForPosts,
  findDailyViewsForPosts,
  findLikesForPosts,
  findUserOutboundActivityCounts,
  findUserRecentCommentDates,
} from './repository';

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const;
const PULSE_WEEK_COUNT = 8;

const RANGE_DAYS: Record<Exclude<StatsRange, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const toUrlSlug = (slug: string, id: number): string => `${slug}-${hashids.encode(id)}`;

const buildMetricSummary = (current: number, previous: number | null): MetricSummary => {
  if (previous === null) {
    return { current, previous: null, delta: null, deltaPercent: null };
  }
  const delta = current - previous;
  const deltaPercent = previous > 0 ? Math.round((delta / previous) * 100) : null;
  return { current, previous, delta, deltaPercent };
};

const formatDayTooltipLabel = (key: string): string => {
  const [, month, day] = key.split('-');
  const weekday = WEEKDAY_LABELS[getWeekdayIndexMonFirst(key)];
  return `${Number(month)}월 ${Number(day)}일 (${weekday})`;
};

const formatMonthLabel = (monthKey: string): string => {
  const [year, month] = monthKey.split('-');
  return `${year.slice(2)}.${Number(month)}`;
};

const formatMonthTooltipLabel = (monthKey: string): string => {
  const [year, month] = monthKey.split('-');
  return `${year}년 ${Number(month)}월`;
};

const enumerateDateKeys = (startKey: string, endKey: string): string[] => {
  const keys: string[] = [];
  let cursor = startKey;
  while (cursor <= endKey) {
    keys.push(cursor);
    cursor = shiftDateKey(cursor, 1);
  }
  return keys;
};

const enumerateWeekStarts = (startKey: string, endKey: string): string[] => {
  const keys: string[] = [];
  let cursor = getWeekStartMondayKey(startKey);
  const lastWeek = getWeekStartMondayKey(endKey);
  while (cursor <= lastWeek) {
    keys.push(cursor);
    cursor = shiftDateKey(cursor, 7);
  }
  return keys;
};

const enumerateMonthKeys = (startKey: string, endKey: string): string[] => {
  const keys: string[] = [];
  let [year, month] = startKey.split('-').map(Number);
  const [endYear, endMonth] = endKey.split('-').map(Number);
  while (year < endYear || (year === endYear && month <= endMonth)) {
    keys.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return keys;
};

const resolvePostBadge = (item: {
  views: number;
  likes: number;
  comments: number;
  bookmarks: number;
  engagements: number;
}): TopPostBadge => {
  if (item.engagements >= 3) {
    if (item.bookmarks >= 2 && item.bookmarks / item.engagements >= 0.4) {
      return 'saved';
    }
    if (item.comments >= 2 && item.comments / item.engagements >= 0.35) {
      return 'discussion';
    }
  }
  return null;
};

const createEmptyTrendPoint = (key: string, label: string, tooltipLabel: string): TrendPoint => ({
  key,
  label,
  tooltipLabel,
  views: 0,
  engagements: 0,
  likes: 0,
  comments: 0,
  bookmarks: 0,
  posts: 0,
});

const buildEmptyWeeklyPulse = (todayKey: string): WeeklyPulseItem[] => {
  const currentWeekMonday = getWeekStartMondayKey(todayKey);
  const items: WeeklyPulseItem[] = [];
  for (let i = PULSE_WEEK_COUNT - 1; i >= 0; i -= 1) {
    const weekStart = shiftDateKey(currentWeekMonday, -i * 7);
    const weekEnd = shiftDateKey(weekStart, 6);
    items.push({
      weekStart,
      label: formatShortMonthDay(weekStart),
      rangeLabel: `${formatShortMonthDay(weekStart)} – ${formatShortMonthDay(weekEnd)}`,
      posts: 0,
      comments: 0,
      receivedReactions: 0,
      views: 0,
      activityScore: 0,
      isCurrentWeek: i === 0,
    });
  }
  return items;
};

export const getMyStats = async (userId: string, range: StatsRange = '30d'): Promise<MyStatsResponse> => {
  const now = new Date();
  const todayKey = toKstDateKey(now);
  const currentWeekMonday = getWeekStartMondayKey(todayKey);
  const pulseStartKey = shiftDateKey(currentWeekMonday, -(PULSE_WEEK_COUNT - 1) * 7);

  const [posts, outboundActivity] = await Promise.all([
    findAuthorPostsForStats(userId),
    findUserOutboundActivityCounts(userId),
  ]);

  const totalReadingMinutes = posts.reduce((acc, post) => acc + post.readingTime, 0);
  const avgReadingMinutes = posts.length > 0 ? Math.round((totalReadingMinutes / posts.length) * 10) / 10 : 0;

  if (posts.length === 0) {
    const emptyRangeDays = range === 'all' ? 30 : RANGE_DAYS[range];
    const startKey = shiftDateKey(todayKey, -(emptyRangeDays - 1));
    const trend = enumerateDateKeys(startKey, todayKey).map((key) =>
      createEmptyTrendPoint(key, formatShortMonthDay(key), formatDayTooltipLabel(key)),
    );

    return {
      range,
      granularity: 'day',
      hasPosts: false,
      overview: {
        views: buildMetricSummary(0, range === 'all' ? null : 0),
        engagements: buildMetricSummary(0, range === 'all' ? null : 0),
        likes: buildMetricSummary(0, range === 'all' ? null : 0),
        comments: buildMetricSummary(0, range === 'all' ? null : 0),
        bookmarks: buildMetricSummary(0, range === 'all' ? null : 0),
        posts: buildMetricSummary(0, range === 'all' ? null : 0),
        engagementRate: null,
      },
      trend,
      weeklyPulse: {
        items: buildEmptyWeeklyPulse(todayKey),
        activeWeeks: 0,
        currentWeekStreak: 0,
      },
      weekdayRhythm: {
        items: WEEKDAY_LABELS.map((label, dayIndex) => ({
          dayIndex,
          label,
          publishedPosts: 0,
          receivedReactions: 0,
          views: 0,
        })),
        peakPublishDay: null,
        peakEngagementDay: null,
      },
      supporters: [],
      topics: [],
      topPosts: [],
      creatorSummary: {
        totalPosts: 0,
        totalReadingMinutes: 0,
        avgReadingMinutes: 0,
        ...outboundActivity,
      },
    };
  }

  const rangeDays = range === 'all' ? null : RANGE_DAYS[range];
  const currentStartKey = rangeDays ? shiftDateKey(todayKey, -(rangeDays - 1)) : null;
  const prevEndKey = currentStartKey ? shiftDateKey(currentStartKey, -1) : null;
  const prevStartKey = prevEndKey && rangeDays ? shiftDateKey(prevEndKey, -(rangeDays - 1)) : null;

  // 기간 비교 + 8주 펄스를 한 번의 조회로 커버
  const fetchFromKey =
    prevStartKey === null ? undefined : prevStartKey < pulseStartKey ? prevStartKey : pulseStartKey;
  const fetchFromPgDate = fetchFromKey ? keyToPgDate(fetchFromKey) : undefined;
  const fetchFromUtc = fetchFromKey ? kstDateKeyToUtcStart(fetchFromKey) : undefined;
  const pulseStartUtc = kstDateKeyToUtcStart(pulseStartKey);

  const postIds = posts.map((post) => post.id);

  const [dailyViews, likes, bookmarks, comments, myRecentComments] = await Promise.all([
    findDailyViewsForPosts(postIds, fetchFromPgDate),
    findLikesForPosts(postIds, fetchFromUtc),
    findBookmarksForPosts(postIds, fetchFromUtc),
    findCommentsForPosts(postIds, fetchFromUtc),
    findUserRecentCommentDates(userId, pulseStartUtc),
  ]);

  const isInCurrent = (key: string): boolean => {
    if (key > todayKey) return false;
    return currentStartKey === null || key >= currentStartKey;
  };

  const isInPrevious = (key: string): boolean => {
    if (prevStartKey === null || prevEndKey === null) return false;
    return key >= prevStartKey && key <= prevEndKey;
  };

  // -------------------------------------------------------------------------
  // 1. Trend granularity & buckets
  // -------------------------------------------------------------------------
  let trendStartKey = currentStartKey;
  if (!trendStartKey) {
    let earliest = todayKey;
    for (const post of posts) {
      const key = toKstDateKey(post.createdAt);
      if (key < earliest) earliest = key;
    }
    for (const view of dailyViews) {
      const key = pgDateToKey(view.date);
      if (key < earliest) earliest = key;
    }
    const minWindowStart = shiftDateKey(todayKey, -29);
    trendStartKey = earliest < minWindowStart ? earliest : minWindowStart;
  }

  const spanDays = diffDateKeys(trendStartKey, todayKey) + 1;
  const granularity: MyStatsResponse['granularity'] =
    range !== 'all' || spanDays <= 90 ? 'day' : spanDays <= 365 ? 'week' : 'month';

  const trendMap = new Map<string, TrendPoint>();
  if (granularity === 'day') {
    for (const key of enumerateDateKeys(trendStartKey, todayKey)) {
      trendMap.set(key, createEmptyTrendPoint(key, formatShortMonthDay(key), formatDayTooltipLabel(key)));
    }
  } else if (granularity === 'week') {
    for (const weekStart of enumerateWeekStarts(trendStartKey, todayKey)) {
      const weekEnd = shiftDateKey(weekStart, 6);
      const clippedEnd = weekEnd > todayKey ? todayKey : weekEnd;
      trendMap.set(
        weekStart,
        createEmptyTrendPoint(
          weekStart,
          formatShortMonthDay(weekStart),
          `${formatShortMonthDay(weekStart)} – ${formatShortMonthDay(clippedEnd)}`,
        ),
      );
    }
  } else {
    for (const monthKey of enumerateMonthKeys(trendStartKey, todayKey)) {
      trendMap.set(
        monthKey,
        createEmptyTrendPoint(monthKey, formatMonthLabel(monthKey), formatMonthTooltipLabel(monthKey)),
      );
    }
  }

  const resolveTrendBucket = (dateKey: string): TrendPoint | undefined => {
    if (granularity === 'day') return trendMap.get(dateKey);
    if (granularity === 'week') return trendMap.get(getWeekStartMondayKey(dateKey));
    return trendMap.get(toMonthKey(dateKey));
  };

  // -------------------------------------------------------------------------
  // 2. Weekly pulse (8 weeks) & Weekday rhythm (Mon..Sun)
  // -------------------------------------------------------------------------
  const weeklyPulseItems = buildEmptyWeeklyPulse(todayKey);
  const weeklyPulseMap = new Map<string, WeeklyPulseItem>(
    weeklyPulseItems.map((item) => [item.weekStart, item]),
  );

  const weekdayItems: WeekdayRhythmItem[] = WEEKDAY_LABELS.map((label, dayIndex) => ({
    dayIndex,
    label,
    publishedPosts: 0,
    receivedReactions: 0,
    views: 0,
  }));

  // -------------------------------------------------------------------------
  // 3. Per-post period counters, Overview totals, Supporters
  // -------------------------------------------------------------------------
  const perPostPeriod = new Map<
    number,
    { views: number; likes: number; comments: number; bookmarks: number }
  >();
  const ensurePostPeriod = (postId: number) => {
    let entry = perPostPeriod.get(postId);
    if (!entry) {
      entry = { views: 0, likes: 0, comments: 0, bookmarks: 0 };
      perPostPeriod.set(postId, entry);
    }
    return entry;
  };

  const supportersMap = new Map<string, TopSupporterItem>();
  const addSupporter = (
    person: { id: string; username: string | null; name: string | null; image: string | null } | null,
    type: 'like' | 'comment',
  ) => {
    if (!person || person.id === userId || !person.username) return;
    let item = supportersMap.get(person.id);
    if (!item) {
      item = {
        userId: person.id,
        username: person.username,
        name: person.name?.trim() || person.username,
        image: person.image,
        likes: 0,
        comments: 0,
        total: 0,
      };
      supportersMap.set(person.id, item);
    }
    if (type === 'like') item.likes += 1;
    else item.comments += 1;
    item.total += 1;
  };

  let curViews = 0;
  let prevViews = 0;
  let curLikes = 0;
  let prevLikes = 0;
  let curComments = 0;
  let prevComments = 0;
  let curBookmarks = 0;
  let prevBookmarks = 0;
  let curPosts = 0;
  let prevPosts = 0;

  // Posts
  for (const post of posts) {
    const key = toKstDateKey(post.createdAt);
    if (isInCurrent(key)) {
      curPosts += 1;
      const bucket = resolveTrendBucket(key);
      if (bucket) bucket.posts += 1;
      weekdayItems[getWeekdayIndexMonFirst(key)].publishedPosts += 1;
    } else if (isInPrevious(key)) {
      prevPosts += 1;
    }

    const pulseWeek = weeklyPulseMap.get(getWeekStartMondayKey(key));
    if (pulseWeek) {
      pulseWeek.posts += 1;
    }
  }

  // My own comments in last 8 weeks (for weekly pulse activity)
  for (const comment of myRecentComments) {
    const key = toKstDateKey(comment.createdAt);
    const pulseWeek = weeklyPulseMap.get(getWeekStartMondayKey(key));
    if (pulseWeek) {
      pulseWeek.comments += 1;
    }
  }

  // Daily views
  for (const view of dailyViews) {
    const key = pgDateToKey(view.date);
    if (isInCurrent(key)) {
      curViews += view.count;
      ensurePostPeriod(view.postId).views += view.count;
      const bucket = resolveTrendBucket(key);
      if (bucket) bucket.views += view.count;
      weekdayItems[getWeekdayIndexMonFirst(key)].views += view.count;
    } else if (isInPrevious(key)) {
      prevViews += view.count;
    }

    const pulseWeek = weeklyPulseMap.get(getWeekStartMondayKey(key));
    if (pulseWeek) {
      pulseWeek.views += view.count;
    }
  }

  // Likes
  for (const like of likes) {
    const key = toKstDateKey(like.createdAt);
    if (isInCurrent(key)) {
      curLikes += 1;
      ensurePostPeriod(like.postId).likes += 1;
      const bucket = resolveTrendBucket(key);
      if (bucket) {
        bucket.likes += 1;
        bucket.engagements += 1;
      }
      weekdayItems[getWeekdayIndexMonFirst(key)].receivedReactions += 1;
      addSupporter(like.user, 'like');
    } else if (isInPrevious(key)) {
      prevLikes += 1;
    }

    const pulseWeek = weeklyPulseMap.get(getWeekStartMondayKey(key));
    if (pulseWeek) {
      pulseWeek.receivedReactions += 1;
    }
  }

  // Bookmarks
  for (const bookmark of bookmarks) {
    const key = toKstDateKey(bookmark.createdAt);
    if (isInCurrent(key)) {
      curBookmarks += 1;
      ensurePostPeriod(bookmark.postId).bookmarks += 1;
      const bucket = resolveTrendBucket(key);
      if (bucket) {
        bucket.bookmarks += 1;
        bucket.engagements += 1;
      }
      weekdayItems[getWeekdayIndexMonFirst(key)].receivedReactions += 1;
    } else if (isInPrevious(key)) {
      prevBookmarks += 1;
    }

    const pulseWeek = weeklyPulseMap.get(getWeekStartMondayKey(key));
    if (pulseWeek) {
      pulseWeek.receivedReactions += 1;
    }
  }

  // Comments received on author's posts
  for (const comment of comments) {
    const key = toKstDateKey(comment.createdAt);
    if (isInCurrent(key)) {
      curComments += 1;
      ensurePostPeriod(comment.postId).comments += 1;
      const bucket = resolveTrendBucket(key);
      if (bucket) {
        bucket.comments += 1;
        bucket.engagements += 1;
      }
      weekdayItems[getWeekdayIndexMonFirst(key)].receivedReactions += 1;
      addSupporter(comment.author, 'comment');
    } else if (isInPrevious(key)) {
      prevComments += 1;
    }

    const pulseWeek = weeklyPulseMap.get(getWeekStartMondayKey(key));
    if (pulseWeek) {
      pulseWeek.receivedReactions += 1;
    }
  }

  // All-time total views should match Post.viewCount if any mismatch exists
  if (range === 'all') {
    const lifetimeViews = posts.reduce((acc, post) => acc + post.viewCount, 0);
    if (lifetimeViews > curViews) {
      curViews = lifetimeViews;
    }
  }

  const curEngagements = curLikes + curComments + curBookmarks;
  const prevEngagements = prevLikes + prevComments + prevBookmarks;
  const engagementRate = curViews > 0 ? Math.round((curEngagements / curViews) * 1000) / 10 : null;

  // Weekly pulse activity scores & streak
  for (const item of weeklyPulseItems) {
    // 글 발행에 가중치를 두고 댓글 작성과 받은 반응을 반영
    item.activityScore = item.posts * 3 + item.comments + Math.min(item.receivedReactions, 5);
  }
  const activeWeeks = weeklyPulseItems.filter((item) => item.posts > 0 || item.comments > 0).length;
  let currentWeekStreak = 0;
  for (let i = weeklyPulseItems.length - 1; i >= 0; i -= 1) {
    const week = weeklyPulseItems[i];
    if (week.posts > 0 || week.comments > 0) {
      currentWeekStreak += 1;
    } else if (i === weeklyPulseItems.length - 1) {
      // 이번 주가 아직 안 끝났으면 지난주부터 연속 기록 계산
      continue;
    } else {
      break;
    }
  }

  // Weekday peak insights
  const topPublishWeekday = [...weekdayItems].sort((a, b) => b.publishedPosts - a.publishedPosts)[0];
  const topEngagementWeekday = [...weekdayItems].sort(
    (a, b) => b.receivedReactions + b.views - (a.receivedReactions + a.views),
  )[0];

  const peakPublishDay = topPublishWeekday && topPublishWeekday.publishedPosts > 0 ? topPublishWeekday.label : null;
  const peakEngagementDay =
    topEngagementWeekday && topEngagementWeekday.receivedReactions + topEngagementWeekday.views > 0
      ? topEngagementWeekday.label
      : null;

  // -------------------------------------------------------------------------
  // 4. Top Posts (period-scoped for ranged, lifetime for 'all')
  // -------------------------------------------------------------------------
  const allPostStats: TopPostItem[] = posts.map((post) => {
    const counts =
      range === 'all'
        ? {
            views: post.viewCount,
            likes: post.likeCount,
            comments: post.commentCount,
            bookmarks: post.bookmarkCount,
          }
        : (perPostPeriod.get(post.id) ?? { views: 0, likes: 0, comments: 0, bookmarks: 0 });

    const engagements = counts.likes + counts.comments + counts.bookmarks;

    return {
      id: post.id,
      slug: toUrlSlug(post.slug, post.id),
      title: post.title,
      createdAt: post.createdAt.toISOString(),
      readingTime: post.readingTime,
      views: counts.views,
      likes: counts.likes,
      comments: counts.comments,
      bookmarks: counts.bookmarks,
      engagements,
      badge: resolvePostBadge({ ...counts, engagements }),
    };
  });

  // 클라이언트에서 정렬 탭(조회/반응/좋아요/북마크/댓글) 전환이 즉시 되도록 각 기준 상위 후보를 합집합으로 최대 25개 반환
  const topCandidateIds = new Set<number>();
  const sortSelectors: Array<(item: TopPostItem) => number> = [
    (item) => item.views,
    (item) => item.engagements,
    (item) => item.likes,
    (item) => item.bookmarks,
    (item) => item.comments,
  ];
  for (const selector of sortSelectors) {
    [...allPostStats]
      .sort((a, b) => selector(b) - selector(a) || b.engagements - a.engagements || b.id - a.id)
      .slice(0, 8)
      .forEach((item) => topCandidateIds.add(item.id));
  }
  const topPosts = allPostStats
    .filter((item) => topCandidateIds.has(item.id))
    .sort((a, b) => b.views - a.views || b.engagements - a.engagements || b.id - a.id)
    .slice(0, 25);

  // -------------------------------------------------------------------------
  // 5. Topic (Tag) performance
  // -------------------------------------------------------------------------
  const topicMap = new Map<
    string,
    { postCount: number; totalViews: number; totalReactions: number }
  >();
  for (const post of posts) {
    const counts =
      range === 'all'
        ? {
            views: post.viewCount,
            reactions: post.likeCount + post.commentCount + post.bookmarkCount,
          }
        : (() => {
            const p = perPostPeriod.get(post.id);
            return {
              views: p?.views ?? 0,
              reactions: (p?.likes ?? 0) + (p?.comments ?? 0) + (p?.bookmarks ?? 0),
            };
          })();

    for (const { tag } of post.tags) {
      const current = topicMap.get(tag.name) ?? { postCount: 0, totalViews: 0, totalReactions: 0 };
      current.postCount += 1;
      current.totalViews += counts.views;
      current.totalReactions += counts.reactions;
      topicMap.set(tag.name, current);
    }
  }

  const topics: TopicPerformanceItem[] = Array.from(topicMap.entries())
    .map(([tag, data]) => ({
      tag,
      postCount: data.postCount,
      totalViews: data.totalViews,
      totalReactions: data.totalReactions,
      avgViews: Math.round((data.totalViews / data.postCount) * 10) / 10,
      avgReactions: Math.round((data.totalReactions / data.postCount) * 10) / 10,
    }))
    .sort(
      (a, b) =>
        b.avgReactions - a.avgReactions ||
        b.avgViews - a.avgViews ||
        b.postCount - a.postCount ||
        a.tag.localeCompare(b.tag),
    )
    .slice(0, 6);

  // -------------------------------------------------------------------------
  // 6. Top Supporters
  // -------------------------------------------------------------------------
  const supporters = Array.from(supportersMap.values())
    .sort((a, b) => b.total - a.total || b.comments - a.comments || b.likes - a.likes)
    .slice(0, 5);

  const hasPrevious = range !== 'all';

  return {
    range,
    granularity,
    hasPosts: true,
    overview: {
      views: buildMetricSummary(curViews, hasPrevious ? prevViews : null),
      engagements: buildMetricSummary(curEngagements, hasPrevious ? prevEngagements : null),
      likes: buildMetricSummary(curLikes, hasPrevious ? prevLikes : null),
      comments: buildMetricSummary(curComments, hasPrevious ? prevComments : null),
      bookmarks: buildMetricSummary(curBookmarks, hasPrevious ? prevBookmarks : null),
      posts: buildMetricSummary(curPosts, hasPrevious ? prevPosts : null),
      engagementRate,
    },
    trend: Array.from(trendMap.values()),
    weeklyPulse: {
      items: weeklyPulseItems,
      activeWeeks,
      currentWeekStreak,
    },
    weekdayRhythm: {
      items: weekdayItems,
      peakPublishDay,
      peakEngagementDay,
    },
    supporters,
    topics,
    topPosts,
    creatorSummary: {
      totalPosts: posts.length,
      totalReadingMinutes,
      avgReadingMinutes,
      ...outboundActivity,
    },
  };
};
