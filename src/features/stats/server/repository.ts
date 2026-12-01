import 'server-only';

import { prisma } from '@/lib/prisma';

export const findAuthorPostsForStats = async (authorId: string) => {
  return prisma.post.findMany({
    where: { authorId },
    orderBy: [{ createdAt: 'desc' }],
    select: {
      id: true,
      slug: true,
      title: true,
      readingTime: true,
      viewCount: true,
      likeCount: true,
      commentCount: true,
      bookmarkCount: true,
      createdAt: true,
      tags: {
        select: {
          tag: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });
};

export const findDailyViewsForPosts = async (postIds: number[], fromPgDate?: Date) => {
  return prisma.postDailyView.findMany({
    where: {
      postId: { in: postIds },
      ...(fromPgDate ? { date: { gte: fromPgDate } } : {}),
    },
    select: {
      postId: true,
      date: true,
      count: true,
    },
  });
};

export const findLikesForPosts = async (postIds: number[], fromUtc?: Date) => {
  return prisma.postLike.findMany({
    where: {
      postId: { in: postIds },
      ...(fromUtc ? { createdAt: { gte: fromUtc } } : {}),
    },
    select: {
      postId: true,
      userId: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
      },
    },
  });
};

export const findBookmarksForPosts = async (postIds: number[], fromUtc?: Date) => {
  return prisma.postBookmark.findMany({
    where: {
      postId: { in: postIds },
      ...(fromUtc ? { createdAt: { gte: fromUtc } } : {}),
    },
    select: {
      postId: true,
      createdAt: true,
    },
  });
};

export const findCommentsForPosts = async (postIds: number[], fromUtc?: Date) => {
  return prisma.comment.findMany({
    where: {
      postId: { in: postIds },
      deletedAt: null,
      ...(fromUtc ? { createdAt: { gte: fromUtc } } : {}),
    },
    select: {
      postId: true,
      authorId: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
      },
    },
  });
};

export const findUserRecentCommentDates = async (userId: string, fromUtc: Date) => {
  return prisma.comment.findMany({
    where: {
      authorId: userId,
      deletedAt: null,
      createdAt: { gte: fromUtc },
    },
    select: {
      createdAt: true,
    },
  });
};

export const findUserOutboundActivityCounts = async (userId: string) => {
  const [writtenComments, givenLikes, savedBookmarks] = await Promise.all([
    prisma.comment.count({
      where: {
        authorId: userId,
        deletedAt: null,
      },
    }),
    prisma.postLike.count({
      where: { userId },
    }),
    prisma.postBookmark.count({
      where: { userId },
    }),
  ]);

  return {
    writtenComments,
    givenLikes,
    savedBookmarks,
  };
};
