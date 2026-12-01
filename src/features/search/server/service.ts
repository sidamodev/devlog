import 'server-only';

import { findPostsByIds } from '@/features/posts/server/repository';
import { toPostSummary } from '@/features/posts/server/service';
import { searchPostIdsByKeyword, searchPostIdsHybridRrf } from '@/features/search/server/repository';
import type { PostSearchResponse, SearchMode } from '@/features/search/shared/search.types';
import {
  generateEmbedding,
  getEmbeddingProvider,
  toPgVectorLiteral,
  type EmbeddingProvider,
} from '@/lib/embedding';
import { isPositiveInt } from '@/lib/number';
import { cacheLife, cacheTag } from 'next/cache';

const SEARCH_PAGE_SIZE = 10;
const MAX_QUERY_LENGTH = 100;
const MAX_TOKENS = 6;
const MIN_SEMANTIC_QUERY_LENGTH = 2;

const VECTOR_MAX_DISTANCE_BY_PROVIDER = {
  gemini: 0.36,
  openai: 0.48,
} as const;

const normalizeQuery = (raw: string): string => raw.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY_LENGTH);

const tokenizeQuery = (query: string): string[] => {
  const unique = new Set(
    query
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0),
  );
  return Array.from(unique).slice(0, MAX_TOKENS);
};

/**
 * 검색어 문자열에 대한 임베딩 벡터를 `posts` 캐시 태그와 분리해 영구 캐싱합니다.
 * 일시적 API 실패(`null`)가 캐싱되지 않도록 실패 시 예외를 던져 호출 측에서 폴백합니다.
 */
const getCachedQueryVectorLiteral = async (provider: EmbeddingProvider, query: string): Promise<string> => {
  'use cache';
  cacheLife('max');

  const vector = await generateEmbedding(query, 'query');
  if (!vector) {
    throw new Error(`EMBEDDING_UNAVAILABLE:${provider}`);
  }
  return toPgVectorLiteral(vector);
};

export const searchPosts = async (
  rawQuery: string,
  rawPage = 1,
  requestedMode: SearchMode = 'hybrid',
): Promise<PostSearchResponse> => {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');

  const query = normalizeQuery(rawQuery);
  const page = isPositiveInt(rawPage) ? rawPage : 1;

  if (!query) {
    return {
      query: '',
      mode: 'keyword',
      data: [],
      pageInfo: {
        page,
        hasNextPage: false,
        count: 0,
      },
    };
  }

  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) {
    return {
      query,
      mode: 'keyword',
      data: [],
      pageInfo: {
        page,
        hasNextPage: false,
        count: 0,
      },
    };
  }

  let mode: SearchMode = 'keyword';
  let matchedIds: number[];

  const provider = requestedMode === 'hybrid' ? getEmbeddingProvider() : null;
  const shouldRunHybrid = provider !== null && query.length >= MIN_SEMANTIC_QUERY_LENGTH;

  if (shouldRunHybrid) {
    try {
      const vectorLiteral = await getCachedQueryVectorLiteral(provider, query.toLowerCase());
      matchedIds = await searchPostIdsHybridRrf(
        tokens,
        query,
        vectorLiteral,
        VECTOR_MAX_DISTANCE_BY_PROVIDER[provider],
        page,
        SEARCH_PAGE_SIZE,
      );
      mode = 'hybrid';
    } catch {
      matchedIds = await searchPostIdsByKeyword(tokens, query, page, SEARCH_PAGE_SIZE);
      mode = 'keyword';
    }
  } else {
    matchedIds = await searchPostIdsByKeyword(tokens, query, page, SEARCH_PAGE_SIZE);
  }

  const hasNextPage = matchedIds.length > SEARCH_PAGE_SIZE;
  const pageIds = hasNextPage ? matchedIds.slice(0, SEARCH_PAGE_SIZE) : matchedIds;
  const records = await findPostsByIds(pageIds);
  const data = records.map(toPostSummary);

  return {
    query,
    mode,
    data,
    pageInfo: {
      page,
      hasNextPage,
      count: data.length,
    },
  };
};
