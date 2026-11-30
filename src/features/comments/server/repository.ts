import 'server-only';

import { prisma } from '@/lib/prisma';

const commentAuthorSelect = {
  id: true,
  username: true,
  name: true,
  image: true,
} as const;

const commentBaseSelect = {
  id: true,
  postId: true,
  parentId: true,
  authorId: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  author: {
    select: commentAuthorSelect,
  },
} as const;

export const findPostComments = async (postId: number) => {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      commentCount: true,
    },
  });

  if (!post) {
    return null;
  }

  const threads = await prisma.comment.findMany({
    where: {
      postId,
      parentId: null,
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      ...commentBaseSelect,
      replies: {
        where: { deletedAt: null },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: commentBaseSelect,
      },
    },
  });

  const visibleThreads = threads.filter((thread) => thread.deletedAt === null || thread.replies.length > 0);

  return {
    postId: post.id,
    commentCount: post.commentCount,
    threads: visibleThreads,
  };
};

type CreateCommentRecordInput = {
  postId: number;
  authorId: string;
  content: string;
  parentId?: number | null;
};

export const createCommentRecord = async ({ postId, authorId, content, parentId }: CreateCommentRecordInput) => {
  return prisma.$transaction(async (tx) => {
    const post = await tx.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!post) {
      return { status: 'POST_NOT_FOUND' as const };
    }

    if (parentId !== undefined && parentId !== null) {
      const parent = await tx.comment.findUnique({
        where: { id: parentId },
        select: {
          id: true,
          postId: true,
          parentId: true,
          deletedAt: true,
        },
      });

      if (!parent || parent.postId !== postId || parent.deletedAt !== null) {
        return { status: 'PARENT_NOT_FOUND' as const };
      }

      if (parent.parentId !== null) {
        return { status: 'REPLY_DEPTH_EXCEEDED' as const };
      }
    }

    const created = await tx.comment.create({
      data: {
        postId,
        authorId,
        content,
        parentId: parentId ?? null,
      },
      select: commentBaseSelect,
    });

    const commentCount = await tx.comment.count({
      where: { postId, deletedAt: null },
    });

    await tx.post.update({
      where: { id: postId },
      data: { commentCount },
    });

    return {
      status: 'OK' as const,
      comment: created,
      commentCount,
    };
  });
};

type UpdateCommentRecordInput = {
  commentId: number;
  authorId: string;
  content: string;
};

export const updateCommentRecord = async ({ commentId, authorId, content }: UpdateCommentRecordInput) => {
  const existing = await prisma.comment.findUnique({
    where: { id: commentId },
    select: {
      id: true,
      postId: true,
      parentId: true,
      authorId: true,
      deletedAt: true,
    },
  });

  if (!existing) {
    return { status: 'NOT_FOUND' as const };
  }

  if (existing.deletedAt !== null) {
    return { status: 'ALREADY_DELETED' as const };
  }

  if (existing.authorId !== authorId) {
    return { status: 'FORBIDDEN' as const };
  }

  const updated = await prisma.comment.update({
    where: { id: commentId },
    data: { content },
    select: {
      id: true,
      postId: true,
      parentId: true,
      content: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    status: 'OK' as const,
    comment: updated,
  };
};

type DeleteCommentRecordInput = {
  commentId: number;
  authorId: string;
};

export const deleteCommentRecord = async ({ commentId, authorId }: DeleteCommentRecordInput) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        postId: true,
        parentId: true,
        authorId: true,
        deletedAt: true,
        _count: {
          select: {
            replies: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!existing) {
      return { status: 'NOT_FOUND' as const };
    }

    if (existing.deletedAt !== null) {
      return { status: 'ALREADY_DELETED' as const };
    }

    if (existing.authorId !== authorId) {
      return { status: 'FORBIDDEN' as const };
    }

    let softDeleted = false;
    let removedParentId: number | undefined;

    if (existing.parentId === null && existing._count.replies > 0) {
      softDeleted = true;
      await tx.comment.update({
        where: { id: commentId },
        data: {
          content: '',
          deletedAt: new Date(),
        },
      });
    } else {
      await tx.comment.delete({
        where: { id: commentId },
      });

      if (existing.parentId !== null) {
        const parent = await tx.comment.findUnique({
          where: { id: existing.parentId },
          select: {
            id: true,
            deletedAt: true,
            _count: {
              select: {
                replies: {
                  where: { deletedAt: null },
                },
              },
            },
          },
        });

        if (parent && parent.deletedAt !== null && parent._count.replies === 0) {
          await tx.comment.delete({
            where: { id: parent.id },
          });
          removedParentId = parent.id;
        }
      }
    }

    const commentCount = await tx.comment.count({
      where: { postId: existing.postId, deletedAt: null },
    });

    await tx.post.update({
      where: { id: existing.postId },
      data: { commentCount },
    });

    return {
      status: 'OK' as const,
      postId: existing.postId,
      commentId: existing.id,
      parentId: existing.parentId,
      softDeleted,
      removedParentId,
      commentCount,
    };
  });
};
