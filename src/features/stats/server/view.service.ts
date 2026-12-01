import 'server-only';

import { isPositiveInt } from '@/lib/number';
import { prisma } from '@/lib/prisma';
import { keyToPgDate, toKstDateKey } from './kst-date';

const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegram|discordbot|slackbot|kakaotalk-scrap|lighthouse|pagespeed|headlesschrome|playwright|puppeteer|phantomjs|preview/i;

export const VIEW_COOKIE_NAME = 'devlog_pv';
export const VIEW_DEDUP_WINDOW_MINUTES = 360; // 6시간
const MAX_COOKIE_ENTRIES = 40;

export const isAutomatedUserAgent = (userAgent: string | null): boolean => {
  if (!userAgent) return false;
  return BOT_UA_PATTERN.test(userAgent);
};

export const isPrefetchRequest = (headers: Headers): boolean => {
  const purpose = (headers.get('sec-purpose') ?? headers.get('purpose') ?? '').toLowerCase();
  return purpose.includes('prefetch') || purpose.includes('preview');
};

type CookieViewMap = Map<number, number>;

export const parseViewedCookie = (rawCookie: string | undefined, nowMinutes: number): CookieViewMap => {
  const entries: CookieViewMap = new Map();
  if (!rawCookie) return entries;

  for (const token of rawCookie.split(',')) {
    const [rawPostId, rawTimestamp] = token.split(':');
    const postId = Number(rawPostId);
    const timestamp = Number(rawTimestamp);
    if (!isPositiveInt(postId) || !Number.isFinite(timestamp)) continue;
    if (nowMinutes - timestamp > VIEW_DEDUP_WINDOW_MINUTES) continue;
    entries.set(postId, timestamp);
  }

  return entries;
};

export const serializeViewedCookie = (entries: CookieViewMap): string => {
  return Array.from(entries.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_COOKIE_ENTRIES)
    .map(([postId, timestamp]) => `${postId}:${timestamp}`)
    .join(',');
};

export type RecordPostViewResult =
  | { status: 'NOT_FOUND' }
  | { status: 'SKIPPED_AUTHOR' }
  | { status: 'COUNTED' };

export const recordPostView = async (
  postId: number,
  viewerUserId: string | null,
): Promise<RecordPostViewResult> => {
  if (!isPositiveInt(postId)) {
    return { status: 'NOT_FOUND' };
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true },
  });

  if (!post) {
    return { status: 'NOT_FOUND' };
  }

  // 작성자 본인의 조회는 통계에서 제외
  if (viewerUserId && post.authorId === viewerUserId) {
    return { status: 'SKIPPED_AUTHOR' };
  }

  const todayPgDate = keyToPgDate(toKstDateKey(new Date()));

  await prisma.$transaction([
    prisma.post.update({
      where: { id: post.id },
      data: { viewCount: { increment: 1 } },
    }),
    prisma.postDailyView.upsert({
      where: {
        postId_date: {
          postId: post.id,
          date: todayPgDate,
        },
      },
      create: {
        postId: post.id,
        date: todayPgDate,
        count: 1,
      },
      update: {
        count: { increment: 1 },
      },
    }),
  ]);

  return { status: 'COUNTED' };
};
