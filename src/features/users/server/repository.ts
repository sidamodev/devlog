import 'server-only';

import { Prisma } from '../../../../generated/prisma/client';
import { prisma } from '@/lib/prisma';

const publicUserSelect = {
  id: true,
  username: true,
  name: true,
  image: true,
} as const;

const usernameSeedSelect = {
  ...publicUserSelect,
  bio: true,
  email: true,
} as const;

const publicProfileSelect = {
  ...publicUserSelect,
  bio: true,
  githubUrl: true,
  websiteUrl: true,
  createdAt: true,
  _count: {
    select: {
      posts: true,
      bookmarks: true,
    },
  },
} as const;

export type CurrentUser = Prisma.UserGetPayload<{ select: typeof usernameSeedSelect }>;
export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;
export type PublicProfileUser = Prisma.UserGetPayload<{ select: typeof publicProfileSelect }>;

const isUniqueConstraintError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

const toPublicUser = (user: CurrentUser): PublicUser => ({
  id: user.id,
  username: user.username ?? '',
  name: user.name,
  image: user.image,
});

export const findUserById = async (userId: string): Promise<CurrentUser | null> => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: usernameSeedSelect,
  });
};

export const findUserProfileByUsername = async (username: string): Promise<PublicProfileUser | null> => {
  return prisma.user.findUnique({
    where: { username },
    select: publicProfileSelect,
  });
};

export const findUserConnectedProviders = async (userId: string): Promise<string[]> => {
  const accounts = await prisma.account.findMany({
    where: { userId },
    select: { providerId: true },
    orderBy: { createdAt: 'asc' },
  });

  return Array.from(new Set(accounts.map((account) => account.providerId)));
};

export const claimUsername = async (userId: string, username: string): Promise<PublicUser | null> => {
  try {
    return await prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { id: userId },
        select: usernameSeedSelect,
      });

      if (!existingUser) {
        return null;
      }

      if (existingUser.username) {
        return toPublicUser(existingUser);
      }

      await tx.user.updateMany({
        where: {
          id: userId,
          username: null,
        },
        data: {
          username,
        },
      });

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: publicUserSelect,
      });

      if (!user?.username) return null;
      return user;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return null;
    }

    throw error;
  }
};

export const updateUserProfileRecord = async (
  userId: string,
  data: {
    name: string;
    bio: string | null;
    githubUrl: string | null;
    websiteUrl: string | null;
    image?: string | null;
  },
) => {
  return prisma.user.update({
    where: { id: userId },
    data: {
      name: data.name,
      bio: data.bio,
      githubUrl: data.githubUrl,
      websiteUrl: data.websiteUrl,
      ...(data.image !== undefined ? { image: data.image } : {}),
    },
    select: {
      id: true,
      username: true,
      name: true,
      bio: true,
      githubUrl: true,
      websiteUrl: true,
      image: true,
    },
  });
};

export const deleteUserAccountRecord = async (userId: string) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true },
    });

    if (!existing) {
      return null;
    }

    const [likedPosts, bookmarkedPosts, userCommentsOnOtherPosts] = await Promise.all([
      tx.postLike.findMany({
        where: { userId, post: { authorId: { not: userId } } },
        select: { postId: true },
      }),
      tx.postBookmark.findMany({
        where: { userId, post: { authorId: { not: userId } } },
        select: { postId: true },
      }),
      tx.comment.findMany({
        where: { authorId: userId, post: { authorId: { not: userId } } },
        select: {
          id: true,
          postId: true,
          parentId: true,
        },
      }),
    ]);

    const affectedLikePostIds = Array.from(new Set(likedPosts.map((row) => row.postId)));
    const affectedBookmarkPostIds = Array.from(new Set(bookmarkedPosts.map((row) => row.postId)));
    const affectedCommentPostIds = Array.from(new Set(userCommentsOnOtherPosts.map((row) => row.postId)));
    const allAffectedPostIds = Array.from(
      new Set([...affectedLikePostIds, ...affectedBookmarkPostIds, ...affectedCommentPostIds]),
    );

    // 1. 타인 게시글에 탈퇴 유저가 작성한 대댓글 먼저 삭제
    const replyIds = userCommentsOnOtherPosts.filter((c) => c.parentId !== null).map((c) => c.id);
    const touchedParentIds = Array.from(
      new Set(
        userCommentsOnOtherPosts
          .map((c) => c.parentId)
          .filter((parentId): parentId is number => parentId !== null),
      ),
    );

    if (replyIds.length > 0) {
      await tx.comment.deleteMany({
        where: { id: { in: replyIds } },
      });
    }

    // 2. 타인 게시글에 탈퇴 유저가 작성한 루트 댓글 처리:
    //    남아있는 타인의 활성 답글이 있으면 소프트 삭제(authorId = null)로 답글 보존, 없으면 물리 삭제
    const rootCommentIds = userCommentsOnOtherPosts.filter((c) => c.parentId === null).map((c) => c.id);
    if (rootCommentIds.length > 0) {
      const rootCommentsWithReplyCounts = await tx.comment.findMany({
        where: { id: { in: rootCommentIds } },
        select: {
          id: true,
          _count: {
            select: {
              replies: {
                where: { deletedAt: null },
              },
            },
          },
        },
      });

      const toSoftDeleteIds = rootCommentsWithReplyCounts
        .filter((c) => c._count.replies > 0)
        .map((c) => c.id);
      const toHardDeleteIds = rootCommentsWithReplyCounts
        .filter((c) => c._count.replies === 0)
        .map((c) => c.id);

      if (toSoftDeleteIds.length > 0) {
        await tx.comment.updateMany({
          where: { id: { in: toSoftDeleteIds } },
          data: {
            authorId: null,
            content: '',
            deletedAt: new Date(),
          },
        });
      }

      if (toHardDeleteIds.length > 0) {
        await tx.comment.deleteMany({
          where: { id: { in: toHardDeleteIds } },
        });
      }
    }

    // 3. 대댓글 삭제로 인해 답글이 0개가 된 기존 소프트 삭제 부모 댓글 정리
    if (touchedParentIds.length > 0) {
      await tx.comment.deleteMany({
        where: {
          id: { in: touchedParentIds },
          deletedAt: { not: null },
          replies: {
            none: {
              deletedAt: null,
            },
          },
        },
      });
    }

    // 4. 유저 삭제 (본인 게시글·좋아요·북마크·세션·계정 Cascade, 보존된 소프트 삭제 댓글은 이미 authorId=null)
    await tx.user.delete({
      where: { id: userId },
    });

    // 5. 타인 게시글의 비정규화 카운트 동기화
    await Promise.all(
      allAffectedPostIds.map(async (postId) => {
        const [likeCount, bookmarkCount, commentCount] = await Promise.all([
          affectedLikePostIds.includes(postId) ? tx.postLike.count({ where: { postId } }) : undefined,
          affectedBookmarkPostIds.includes(postId) ? tx.postBookmark.count({ where: { postId } }) : undefined,
          affectedCommentPostIds.includes(postId)
            ? tx.comment.count({ where: { postId, deletedAt: null } })
            : undefined,
        ]);

        await tx.post.update({
          where: { id: postId },
          data: {
            ...(likeCount !== undefined ? { likeCount } : {}),
            ...(bookmarkCount !== undefined ? { bookmarkCount } : {}),
            ...(commentCount !== undefined ? { commentCount } : {}),
          },
        });
      }),
    );

    return {
      userId: existing.id,
      username: existing.username,
      affectedPostIds: allAffectedPostIds,
    };
  });
};
