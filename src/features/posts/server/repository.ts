import 'server-only';

import { prisma } from '@/lib/prisma';
import { Prisma } from '../../../../generated/prisma/client';

const authorInclude = {
  author: {
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
    },
  },
} as const;

const postSummarySelect = {
  id: true,
  title: true,
  slug: true,
  ...authorInclude,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  thumbnail: true,
  description: true,
  isGeneratedDescription: true,
  likeCount: true,
  commentCount: true,
  bookmarkCount: true,
} as const;

export type PostSummaryRecord = Prisma.PostGetPayload<{ select: typeof postSummarySelect }>;

export const findPostList = async (cursor: number | undefined, pageSize: number) => {
  return prisma.post.findMany({
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ id: 'desc' }],
    select: postSummarySelect,
  });
};

export const findPopularPostList = async (limit: number) => {
  return prisma.post.findMany({
    take: limit,
    orderBy: [{ likeCount: 'desc' }, { id: 'desc' }],
    select: postSummarySelect,
  });
};

export const findPopularTags = async (limit: number) => {
  return prisma.tag.findMany({
    where: { posts: { some: {} } },
    take: limit,
    orderBy: [{ posts: { _count: 'desc' } }, { name: 'asc' }],
    select: {
      name: true,
      _count: {
        select: {
          posts: true,
        },
      },
    },
  });
};

export const findPostListByAuthorId = async (authorId: string, cursor: number | undefined, pageSize: number) => {
  return prisma.post.findMany({
    where: { authorId },
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ id: 'desc' }],
    select: postSummarySelect,
  });
};

export const findBookmarkedPostListByUserId = async (
  userId: string,
  cursor: number | undefined,
  pageSize: number,
) => {
  const bookmarks = await prisma.postBookmark.findMany({
    where: { userId },
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ id: 'desc' }],
    select: {
      id: true,
      post: {
        select: postSummarySelect,
      },
    },
  });

  return bookmarks.map(({ id, post }) => ({ cursorId: id, post }));
};

export const sumPostLikesByAuthorId = async (authorId: string) => {
  return prisma.post.aggregate({
    where: { authorId },
    _sum: {
      likeCount: true,
    },
  });
};

export const findPostsByIds = async (ids: number[]): Promise<PostSummaryRecord[]> => {
  if (ids.length === 0) return [];

  const records = await prisma.post.findMany({
    where: { id: { in: ids } },
    select: postSummarySelect,
  });

  const byId = new Map(records.map((record) => [record.id, record]));
  return ids.map((id) => byId.get(id)).filter((record): record is PostSummaryRecord => Boolean(record));
};

export const findPostById = async (id: number) => {
  return prisma.post.findUnique({
    where: { id },
    include: {
      ...authorInclude,
      tags: {
        include: {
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

type CreatePostRecordInput = {
  authorId: string;
  slug: string;
  title: string;
  description: string;
  isGeneratedDescription: boolean;
  body: Prisma.InputJsonValue;
  plainText: string;
  thumbnail: string | null;
  readingTime: number;
  tags: string[];
};

export const createPostRecord = async (input: CreatePostRecordInput) => {
  return prisma.post.create({
    data: {
      authorId: input.authorId,
      slug: input.slug,
      title: input.title,
      description: input.description,
      isGeneratedDescription: input.isGeneratedDescription,
      body: input.body,
      plainText: input.plainText,
      readingTime: input.readingTime,
      thumbnail: input.thumbnail,
      ...(input.tags.length > 0
        ? {
            tags: {
              create: input.tags.map((name) => ({
                tag: {
                  connectOrCreate: {
                    where: { name },
                    create: { name },
                  },
                },
              })),
            },
          }
        : {}),
    },
    include: authorInclude,
  });
};

type UpdatePostRecordInput = Omit<CreatePostRecordInput, 'authorId'> & {
  postId: number;
  authorId: string;
};

export const updatePostRecord = async (input: UpdatePostRecordInput) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.post.findUnique({
      where: { id: input.postId },
      select: { id: true, authorId: true },
    });

    if (!existing) {
      return { status: 'NOT_FOUND' as const };
    }

    if (existing.authorId !== input.authorId) {
      return { status: 'FORBIDDEN' as const };
    }

    const post = await tx.post.update({
      where: { id: input.postId },
      data: {
        slug: input.slug,
        title: input.title,
        description: input.description,
        isGeneratedDescription: input.isGeneratedDescription,
        body: input.body,
        plainText: input.plainText,
        readingTime: input.readingTime,
        thumbnail: input.thumbnail,
        tags: {
          deleteMany: {},
          ...(input.tags.length > 0
            ? {
                create: input.tags.map((name) => ({
                  tag: {
                    connectOrCreate: {
                      where: { name },
                      create: { name },
                    },
                  },
                })),
              }
            : {}),
        },
      },
      include: authorInclude,
    });

    return { status: 'OK' as const, post };
  });
};

export const deletePostRecord = async ({ postId, authorId }: { postId: number; authorId: string }) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.post.findUnique({
      where: { id: postId },
      select: {
        id: true,
        authorId: true,
        author: {
          select: {
            username: true,
          },
        },
      },
    });

    if (!existing) {
      return { status: 'NOT_FOUND' as const };
    }

    if (existing.authorId !== authorId) {
      return { status: 'FORBIDDEN' as const };
    }

    await tx.post.delete({
      where: { id: postId },
    });

    return {
      status: 'OK' as const,
      postId: existing.id,
      authorUsername: existing.author.username ?? '',
    };
  });
};

export const updatePostEmbedding = async (postId: number, vectorLiteral: string) => {
  await prisma.$executeRaw`
    UPDATE "Post"
    SET "embedding" = ${vectorLiteral}::vector
    WHERE "id" = ${postId}
  `;
};

const isUniqueConstraintError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

export const findViewerReactionIds = async (userId: string) => {
  const [likes, bookmarks] = await Promise.all([
    prisma.postLike.findMany({
      where: { userId },
      select: { postId: true },
    }),
    prisma.postBookmark.findMany({
      where: { userId },
      select: { postId: true },
    }),
  ]);

  return {
    likedPostIds: likes.map((item) => item.postId),
    bookmarkedPostIds: bookmarks.map((item) => item.postId),
  };
};

export const togglePostLikeRecord = async (
  postId: number,
  userId: string,
): Promise<{ liked: boolean; likeCount: number; authorId: string } | null> => {
  try {
    return await prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id: postId },
        select: { id: true, authorId: true },
      });
      if (!post) return null;

      const deleted = await tx.postLike.deleteMany({
        where: { postId, userId },
      });

      if (deleted.count > 0) {
        const updated = await tx.post.update({
          where: { id: postId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        });
        const likeCount = Math.max(0, updated.likeCount);
        if (updated.likeCount < 0) {
          await tx.post.update({ where: { id: postId }, data: { likeCount: 0 } });
        }
        return { liked: false, likeCount, authorId: post.authorId };
      }

      await tx.postLike.create({ data: { postId, userId } });
      const updated = await tx.post.update({
        where: { id: postId },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });
      return { liked: true, likeCount: updated.likeCount, authorId: post.authorId };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const post = await prisma.post.findUnique({
        where: { id: postId },
        select: { likeCount: true, authorId: true },
      });
      if (!post) return null;
      return { liked: true, likeCount: post.likeCount, authorId: post.authorId };
    }
    throw error;
  }
};

export const togglePostBookmarkRecord = async (
  postId: number,
  userId: string,
): Promise<{ bookmarked: boolean; bookmarkCount: number } | null> => {
  try {
    return await prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id: postId },
        select: { id: true },
      });
      if (!post) return null;

      const deleted = await tx.postBookmark.deleteMany({
        where: { postId, userId },
      });

      if (deleted.count > 0) {
        const updated = await tx.post.update({
          where: { id: postId },
          data: { bookmarkCount: { decrement: 1 } },
          select: { bookmarkCount: true },
        });
        const bookmarkCount = Math.max(0, updated.bookmarkCount);
        if (updated.bookmarkCount < 0) {
          await tx.post.update({ where: { id: postId }, data: { bookmarkCount: 0 } });
        }
        return { bookmarked: false, bookmarkCount };
      }

      await tx.postBookmark.create({ data: { postId, userId } });
      const updated = await tx.post.update({
        where: { id: postId },
        data: { bookmarkCount: { increment: 1 } },
        select: { bookmarkCount: true },
      });
      return { bookmarked: true, bookmarkCount: updated.bookmarkCount };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const post = await prisma.post.findUnique({
        where: { id: postId },
        select: { bookmarkCount: true },
      });
      if (!post) return null;
      return { bookmarked: true, bookmarkCount: post.bookmarkCount };
    }
    throw error;
  }
};
