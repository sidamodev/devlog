import 'server-only';

import { prisma } from '@/lib/prisma';
import { Prisma } from '../../../../generated/prisma/client';

const CANDIDATE_LIMIT = 100;
const RRF_K = 60.0;

const escapeLikePattern = (value: string): string => value.replace(/[\\%_]/g, '\\$&');

const toContainsPattern = (value: string): string => `%${escapeLikePattern(value)}%`;

const buildKeywordConditions = (tokens: string[]): Prisma.Sql => {
  const tokenClauses = tokens.map((token) => {
    const pattern = toContainsPattern(token);
    return Prisma.sql`(
      p."title" ILIKE ${pattern} ESCAPE '\\'
      OR p."description" ILIKE ${pattern} ESCAPE '\\'
      OR p."plainText" ILIKE ${pattern} ESCAPE '\\'
      OR EXISTS (
        SELECT 1
        FROM "PostTag" pt
        JOIN "Tag" t ON t."id" = pt."tagId"
        WHERE pt."postId" = p."id"
          AND t."name" ILIKE ${pattern} ESCAPE '\\'
      )
    )`;
  });

  return Prisma.join(tokenClauses, ' AND ');
};

const buildKeywordScore = (tokens: string[], fullQuery: string): Prisma.Sql => {
  const fullPattern = toContainsPattern(fullQuery);
  const terms: Prisma.Sql[] = [
    Prisma.sql`CASE WHEN p."title" ILIKE ${fullPattern} ESCAPE '\\' THEN 10 ELSE 0 END`,
    Prisma.sql`CASE WHEN p."description" ILIKE ${fullPattern} ESCAPE '\\' THEN 4 ELSE 0 END`,
  ];

  for (const token of tokens) {
    const pattern = toContainsPattern(token);
    terms.push(
      Prisma.sql`CASE WHEN EXISTS (
        SELECT 1
        FROM "PostTag" pt
        JOIN "Tag" t ON t."id" = pt."tagId"
        WHERE pt."postId" = p."id"
          AND t."name" ILIKE ${pattern} ESCAPE '\\'
      ) THEN 6 ELSE 0 END`,
      Prisma.sql`CASE WHEN p."title" ILIKE ${pattern} ESCAPE '\\' THEN 4 ELSE 0 END`,
      Prisma.sql`CASE WHEN p."description" ILIKE ${pattern} ESCAPE '\\' THEN 2 ELSE 0 END`,
      Prisma.sql`CASE WHEN p."plainText" ILIKE ${pattern} ESCAPE '\\' THEN 1 ELSE 0 END`,
    );
  }

  return Prisma.join(terms, ' + ');
};

export const searchPostIdsByKeyword = async (
  tokens: string[],
  fullQuery: string,
  page: number,
  pageSize: number,
): Promise<number[]> => {
  const whereClause = buildKeywordConditions(tokens);
  const scoreExpr = buildKeywordScore(tokens, fullQuery);
  const offset = (page - 1) * pageSize;

  const rows = await prisma.$queryRaw<Array<{ id: number }>>(Prisma.sql`
    SELECT p."id"
    FROM "Post" p
    WHERE ${whereClause}
    ORDER BY (${scoreExpr}) DESC, p."id" DESC
    LIMIT ${pageSize + 1}
    OFFSET ${offset}
  `);

  return rows.map((row) => row.id);
};

export const searchPostIdsHybridRrf = async (
  tokens: string[],
  fullQuery: string,
  vectorLiteral: string,
  maxDistance: number,
  page: number,
  pageSize: number,
): Promise<number[]> => {
  const whereClause = buildKeywordConditions(tokens);
  const scoreExpr = buildKeywordScore(tokens, fullQuery);
  const offset = (page - 1) * pageSize;

  const rows = await prisma.$queryRaw<Array<{ id: number }>>(Prisma.sql`
    WITH keyword_matches AS (
      SELECT
        p."id",
        ROW_NUMBER() OVER (ORDER BY (${scoreExpr}) DESC, p."id" DESC) AS kw_rank
      FROM "Post" p
      WHERE ${whereClause}
      ORDER BY (${scoreExpr}) DESC, p."id" DESC
      LIMIT ${CANDIDATE_LIMIT}
    ),
    vector_candidates AS MATERIALIZED (
      SELECT
        p."id",
        (p."embedding" <=> ${vectorLiteral}::vector) AS distance
      FROM "Post" p
      WHERE p."embedding" IS NOT NULL
      ORDER BY p."embedding" <=> ${vectorLiteral}::vector
      LIMIT ${CANDIDATE_LIMIT}
    ),
    vector_matches AS (
      SELECT
        vc."id",
        ROW_NUMBER() OVER (ORDER BY vc.distance ASC, vc."id" DESC) AS vec_rank
      FROM vector_candidates vc
      WHERE vc.distance < ${maxDistance}
    ),
    combined AS (
      SELECT
        COALESCE(k."id", v."id") AS "id",
        COALESCE(1.0 / (${RRF_K} + k.kw_rank), 0.0) + COALESCE(1.0 / (${RRF_K} + v.vec_rank), 0.0) AS rrf_score
      FROM keyword_matches k
      FULL OUTER JOIN vector_matches v ON k."id" = v."id"
    )
    SELECT "id"
    FROM combined
    ORDER BY rrf_score DESC, "id" DESC
    LIMIT ${pageSize + 1}
    OFFSET ${offset}
  `);

  return rows.map((row) => row.id);
};
