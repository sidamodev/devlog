import 'server-only';

import type {
  CommentReplyItem,
  CommentThreadItem,
  PostCommentsResponse,
} from '@/features/comments/shared/comment.contracts';
import type { Author } from '@/features/posts/shared/post.types';
import { isPositiveInt } from '@/lib/number';
import { cacheLife, cacheTag } from 'next/cache';
import { findPostComments } from './repository';

const EDITED_THRESHOLD_MS = 1000;

export const isCommentEdited = (createdAt: Date, updatedAt: Date): boolean =>
  updatedAt.getTime() - createdAt.getTime() > EDITED_THRESHOLD_MS;

export const toCommentAuthor = (
  author: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  } | null,
): Author => {
  if (!author) {
    return {
      id: '',
      username: '',
      name: '탈퇴한 사용자',
      image: null,
    };
  }

  return {
    id: author.id,
    username: author.username ?? '',
    name: author.name ?? author.username ?? '사용자',
    image: author.image,
  };
};

const EMPTY_DELETED_AUTHOR: Author = {
  id: '',
  username: '',
  name: '',
  image: null,
};

export const getPostCommentsResponse = async (postId: number): Promise<PostCommentsResponse | null> => {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');
  cacheTag(`post-${postId}`);
  cacheTag(`post-comments-${postId}`);

  if (!isPositiveInt(postId)) {
    return null;
  }

  const result = await findPostComments(postId);
  if (!result) {
    return null;
  }

  const comments: CommentThreadItem[] = result.threads.map((thread) => {
    const isDeleted = thread.deletedAt !== null;

    const replies: CommentReplyItem[] = thread.replies.map((reply) => ({
      id: reply.id,
      postId: reply.postId,
      parentId: thread.id,
      content: reply.content,
      authorId: reply.authorId ?? '',
      author: toCommentAuthor(reply.author),
      createdAt: reply.createdAt.toISOString(),
      updatedAt: reply.updatedAt.toISOString(),
      isEdited: isCommentEdited(reply.createdAt, reply.updatedAt),
    }));

    return {
      id: thread.id,
      postId: thread.postId,
      parentId: null,
      content: isDeleted ? '' : thread.content,
      authorId: isDeleted ? '' : (thread.authorId ?? ''),
      author: isDeleted ? EMPTY_DELETED_AUTHOR : toCommentAuthor(thread.author),
      createdAt: thread.createdAt.toISOString(),
      updatedAt: thread.updatedAt.toISOString(),
      isEdited: isDeleted ? false : isCommentEdited(thread.createdAt, thread.updatedAt),
      isDeleted,
      replies,
    };
  });

  return {
    postId: result.postId,
    commentCount: result.commentCount,
    comments,
  };
};
