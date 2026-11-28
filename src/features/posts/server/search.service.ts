import 'server-only';

import { findPostsByIds } from '@/features/posts/server/repository';
import { searchPostIdsByKeyword, searchPostIdsHybridRrf } from '@/features/posts/server/search.repository';
import { toPostSummary } from '@/features/posts/server/service';
import type { PostSearchResponse, SearchMode } from '@/features/posts/shared/post.types';
import { generateEmbedding, getEmbeddingProvider, toPgVectorLiteral } from '@/lib/embedding';
import { cacheLife, cacheTag } from 'next/cache';

const SEARCH_PAGE_SIZE = 10;
const MAX_QUERY_LENGTH = 100;
const MAX_TOKENS = 6;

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

export const searchPosts = async (rawQuery: string, rawPage = 1): Promise<PostSearchResponse> => {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');

  const query = normalizeQuery(rawQuery);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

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
  let matchedIds: number[] = [];

  const provider = getEmbeddingProvider();
  const queryVector = provider ? await generateEmbedding(query, 'query') : null;
  if (provider && queryVector) {
    try {
      matchedIds = await searchPostIdsHybridRrf(
        tokens,
        query,
        toPgVectorLiteral(queryVector),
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
