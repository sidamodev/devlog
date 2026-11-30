import 'server-only';

import type { Block } from '@blocknote/core';
import { DESCRIPTION_MAX_LENGTH, POST_MESSAGES } from '@/features/posts/shared/post.rules';
import { validatePostInput } from '@/features/posts/shared/post.schema';
import {
  buildPostDescriptionFromBlocks,
  collectTextFromBlocks,
  countImageBlocks,
  extractFirstImageUrl,
  getReadingTime,
} from '@/features/posts/shared/post-content.utils';
import type { CreatePostResult, DeletePostResult, UpdatePostResult } from '@/features/posts/shared/post.contracts';
import type { PostDetail, PostListResponse, PostSummary } from '@/features/posts/shared/post.types';
import {
  buildPostEmbeddingText,
  generateEmbedding,
  isEmbeddingEnabled,
  toPgVectorLiteral,
} from '@/lib/embedding';
import { hashids } from '@/lib/hashid';
import { toPrismaInputJson } from '@/lib/prisma-json';
import { cacheLife, cacheTag } from 'next/cache';
import { after } from 'next/server';
import {
  createPostRecord,
  deletePostRecord,
  findBookmarkedPostListByUserId,
  findPopularPostList,
  findPopularTags,
  findPostById,
  findPostList,
  findPostListByAuthorId,
  sumPostLikesByAuthorId,
  updatePostEmbedding,
  updatePostRecord,
  type PostSummaryRecord,
} from './repository';

const PAGE_SIZE = 10;

// ---------------------------------------------------------------------------
// Slug / hashid helpers
// ---------------------------------------------------------------------------

/**
 * hashids로 인코딩된 문자열을 양의 정수 id로 디코딩합니다.
 * 유효하지 않은 값이면 `undefined`를 반환합니다.
 */
const decodeHashId = (hash: string): number | undefined => {
  try {
    const [raw] = hashids.decode(hash);
    const id = typeof raw === 'bigint' ? Number(raw) : Number(raw);
    return Number.isInteger(id) && id > 0 ? id : undefined;
  } catch {
    return undefined;
  }
};

/** post id와 slug 텍스트로 공개용 slug 문자열을 만듭니다. */
const toUrlSlug = (slug: string, id: number): string => `${slug}-${hashids.encode(id)}`;

export const toPostSummary = (post: PostSummaryRecord): PostSummary => ({
  id: post.id,
  title: post.title,
  slug: toUrlSlug(post.slug, post.id),
  authorId: post.authorId,
  author: {
    id: post.author.id,
    username: post.author.username ?? '',
    name: post.author.name ?? '',
    image: post.author.image,
  },
  createdAt: post.createdAt.toISOString(),
  updatedAt: post.updatedAt.toISOString(),
  thumbnail: post.thumbnail,
  description: post.isGeneratedDescription ? `${post.description}…` : post.description,
  likeCount: post.likeCount,
  commentCount: post.commentCount,
  bookmarkCount: post.bookmarkCount,
});

const buildPaginatedPostResponse = (
  records: Array<{ cursorId: number; post: PostSummaryRecord }>,
): PostListResponse => {
  const hasNextPage = records.length > PAGE_SIZE;
  const page = hasNextPage ? records.slice(0, PAGE_SIZE) : records;
  const data = page.map(({ post }) => toPostSummary(post));

  return {
    data,
    pageInfo: {
      hasNextPage,
      count: data.length,
      nextCursor: hasNextPage ? encodeCursor(page[page.length - 1].cursorId) : undefined,
    },
  };
};

// ---------------------------------------------------------------------------
// Cursor helpers
// ---------------------------------------------------------------------------

const decodeCursor = (cursor?: string | null): number | undefined =>
  cursor ? decodeHashId(cursor) : undefined;

const encodeCursor = (id: number): string => hashids.encode(id);

// ---------------------------------------------------------------------------
// Title → slug
// ---------------------------------------------------------------------------

const toBaseSlug = (title: string): string => {
  const normalized = title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return normalized.length > 0 ? normalized : 'post';
};

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * 게시글 목록 응답 DTO를 생성합니다.
 * 커서 기반 페이징을 수행하고 Date 필드를 ISO 문자열로 직렬화합니다.
 *
 * @param rawCursor - 요청 쿼리에서 받은 원본 커서 문자열
 * @returns 목록 데이터와 페이지 정보를 포함한 API 응답
 */
export const getPostListResponse = async (rawCursor?: string): Promise<PostListResponse> => {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');

  const posts = await findPostList(decodeCursor(rawCursor), PAGE_SIZE);
  return buildPaginatedPostResponse(posts.map((post) => ({ cursorId: post.id, post })));
};

export const getPopularPosts = async (limit = 5): Promise<PostSummary[]> => {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');

  const posts = await findPopularPostList(limit);
  return posts.map(toPostSummary);
};

export const getPopularTags = async (limit = 8): Promise<string[]> => {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');

  const tags = await findPopularTags(limit);
  return tags.map((tag) => tag.name);
};

export const getAuthorPostListResponse = async (
  authorId: string,
  rawCursor?: string,
): Promise<PostListResponse> => {
  const posts = await findPostListByAuthorId(authorId, decodeCursor(rawCursor), PAGE_SIZE);
  return buildPaginatedPostResponse(posts.map((post) => ({ cursorId: post.id, post })));
};

export const getBookmarkedPostListResponse = async (
  userId: string,
  rawCursor?: string,
): Promise<PostListResponse> => {
  const bookmarks = await findBookmarkedPostListByUserId(userId, decodeCursor(rawCursor), PAGE_SIZE);
  return buildPaginatedPostResponse(bookmarks);
};

export const getAuthorReceivedLikeCount = async (authorId: string): Promise<number> => {
  const aggregate = await sumPostLikesByAuthorId(authorId);
  return aggregate._sum.likeCount ?? 0;
};

type GetPostDetailParams = {
  slug: string;
  username?: string;
};

/**
 * slug의 마지막 토큰(hashids)으로 게시글 상세를 조회합니다.
 * `username`이 주어지면 작성자 아이디 일치 여부도 함께 검증하며,
 * 조회 성공 시 화면 모델(PostDetail)로 정규화해서 반환합니다.
 *
 * @param params.slug - 게시글 slug (`{slugText}-{hashid}` 형식)
 * @param params.username - URL 경로에서 전달된 작성자 아이디 (선택)
 * @returns 조회 성공 시 상세 데이터, 실패 시 `null`
 */
export const getPostDetail = async ({ slug, username }: GetPostDetailParams): Promise<PostDetail | null> => {
  'use cache';
  cacheLife('hours');
  cacheTag('posts');

  if (!slug || typeof slug !== 'string') return null;

  const hashPart = slug.split('-').pop();
  if (!hashPart) return null;

  const postId = decodeHashId(hashPart);
  if (postId === undefined) return null;

  cacheTag(`post-${postId}`);

  const post = await findPostById(postId);
  if (!post) return null;

  if (username !== undefined && post.author.username !== username) {
    return null;
  }

  return {
    ...post,
    author: {
      id: post.author.id,
      username: post.author.username ?? '',
      name: post.author.name ?? '',
      image: post.author.image,
    },
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    body: post.body as Block[],
    tags: post.tags.map(({ tag }) => tag.name),
  };
};

/**
 * 게시글 생성 요청을 검증하고 저장한 뒤 API 계약 형태의 결과를 반환합니다.
 * 입력 검증 실패 시 `VALIDATION_ERROR`, 처리 중 예외 발생 시 `INTERNAL_ERROR`를 반환합니다.
 *
 * @param input - 클라이언트/액션 계층에서 전달된 게시글 생성 원본 입력값
 * @returns 생성 성공 시 게시글 메타 정보, 실패 시 에러 코드/메시지를 포함한 결과
 */
export const createPost = async (input: unknown, authorId: string): Promise<CreatePostResult> => {
  try {
    const validated = validatePostInput(input);
    if (!validated.success) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: POST_MESSAGES.invalidInput,
          fieldErrors: validated.fieldErrors,
        },
      };
    }

    const { title, body, description: userDescription, tags } = validated.data;
    const isGeneratedDescription = !userDescription;
    const description = userDescription ?? buildPostDescriptionFromBlocks(body, DESCRIPTION_MAX_LENGTH);
    const plainText = collectTextFromBlocks(body);
    const thumbnail = extractFirstImageUrl(body);
    const created = await createPostRecord({
      authorId,
      slug: toBaseSlug(title),
      title,
      description,
      isGeneratedDescription,
      body: toPrismaInputJson(body),
      plainText,
      thumbnail,
      readingTime: getReadingTime(plainText, countImageBlocks(body)),
      tags,
    });

    if (isEmbeddingEnabled()) {
      const embeddingSource = buildPostEmbeddingText({ title, description, tags, plainText });
      after(async () => {
        try {
          const vector = await generateEmbedding(embeddingSource, 'document');
          if (vector) {
            await updatePostEmbedding(created.id, toPgVectorLiteral(vector));
          }
        } catch {
          // 임베딩 실패가 게시글 등록을 막지 않도록 무시 (백필 스크립트로 보완 가능)
        }
      });
    }

    return {
      ok: true,
      post: {
        id: created.id,
        slug: toUrlSlug(created.slug, created.id),
        title: created.title,
        createdAt: created.createdAt.toISOString(),
        author: {
          id: created.author.id,
          username: created.author.username ?? '',
          name: created.author.name ?? '',
          image: created.author.image,
        },
      },
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: POST_MESSAGES.internalError,
      },
    };
  }
};

export type EditablePost = {
  id: number;
  slug: string;
  title: string;
  description: string;
  isGeneratedDescription: boolean;
  body: Block[];
  tags: string[];
  updatedAt: string;
};

export const getPostForEdit = async (postId: number, authorId: string): Promise<EditablePost | null> => {
  if (!Number.isInteger(postId) || postId <= 0) return null;

  const post = await findPostById(postId);
  if (!post || post.authorId !== authorId) return null;

  return {
    id: post.id,
    slug: toUrlSlug(post.slug, post.id),
    title: post.title,
    description: post.description,
    isGeneratedDescription: post.isGeneratedDescription,
    body: post.body as Block[],
    tags: post.tags.map(({ tag }) => tag.name),
    updatedAt: post.updatedAt.toISOString(),
  };
};

export const updatePost = async (postId: number, input: unknown, authorId: string): Promise<UpdatePostResult> => {
  if (!Number.isInteger(postId) || postId <= 0) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: POST_MESSAGES.postNotFound,
      },
    };
  }

  try {
    const validated = validatePostInput(input);
    if (!validated.success) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: POST_MESSAGES.invalidInput,
          fieldErrors: validated.fieldErrors,
        },
      };
    }

    const { title, body, description: userDescription, tags } = validated.data;
    const isGeneratedDescription = !userDescription;
    const description = userDescription ?? buildPostDescriptionFromBlocks(body, DESCRIPTION_MAX_LENGTH);
    const plainText = collectTextFromBlocks(body);
    const thumbnail = extractFirstImageUrl(body);

    const updated = await updatePostRecord({
      postId,
      authorId,
      slug: toBaseSlug(title),
      title,
      description,
      isGeneratedDescription,
      body: toPrismaInputJson(body),
      plainText,
      thumbnail,
      readingTime: getReadingTime(plainText, countImageBlocks(body)),
      tags,
    });

    if (updated.status === 'NOT_FOUND') {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: POST_MESSAGES.postNotFound,
        },
      };
    }

    if (updated.status === 'FORBIDDEN') {
      return {
        ok: false,
        error: {
          code: 'FORBIDDEN',
          message: POST_MESSAGES.forbidden,
        },
      };
    }

    if (isEmbeddingEnabled()) {
      const embeddingSource = buildPostEmbeddingText({ title, description, tags, plainText });
      after(async () => {
        try {
          const vector = await generateEmbedding(embeddingSource, 'document');
          if (vector) {
            await updatePostEmbedding(updated.post.id, toPgVectorLiteral(vector));
          }
        } catch {
          // 임베딩 실패가 게시글 수정을 막지 않도록 무시
        }
      });
    }

    return {
      ok: true,
      post: {
        id: updated.post.id,
        slug: toUrlSlug(updated.post.slug, updated.post.id),
        title: updated.post.title,
        updatedAt: updated.post.updatedAt.toISOString(),
        author: {
          id: updated.post.author.id,
          username: updated.post.author.username ?? '',
          name: updated.post.author.name ?? '',
          image: updated.post.author.image,
        },
      },
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: POST_MESSAGES.updateError,
      },
    };
  }
};

export const deletePost = async (postId: number, authorId: string): Promise<DeletePostResult> => {
  if (!Number.isInteger(postId) || postId <= 0) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: POST_MESSAGES.postNotFound,
      },
    };
  }

  try {
    const deleted = await deletePostRecord({ postId, authorId });

    if (deleted.status === 'NOT_FOUND') {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: POST_MESSAGES.postNotFound,
        },
      };
    }

    if (deleted.status === 'FORBIDDEN') {
      return {
        ok: false,
        error: {
          code: 'FORBIDDEN',
          message: POST_MESSAGES.forbidden,
        },
      };
    }

    return {
      ok: true,
      postId: deleted.postId,
      authorUsername: deleted.authorUsername,
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: POST_MESSAGES.deleteError,
      },
    };
  }
};
