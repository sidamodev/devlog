import 'server-only';

import { prisma } from '@/lib/prisma';
import type { Prisma } from '../../../../generated/prisma/client';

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

export const findPostListByAuthorId = async (authorId: string, cursor: number | undefined, pageSize: number) => {
  return prisma.post.findMany({
    where: { authorId },
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ id: 'desc' }],
    select: postSummarySelect,
  });
};

export const findLikedPostListByUserId = async (userId: string, cursor: number | undefined, pageSize: number) => {
  const likes = await prisma.postLike.findMany({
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

  return likes.map(({ id, post }) => ({ cursorId: id, post }));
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
    include: authorInclude,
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
  readingTime: number;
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
      thumbnail: null,
    },
    include: authorInclude,
  });
};

export const updatePostEmbedding = async (postId: number, vectorLiteral: string) => {
  await prisma.$executeRaw`
    UPDATE "Post"
    SET "embedding" = ${vectorLiteral}::vector
    WHERE "id" = ${postId}
  `;
};
