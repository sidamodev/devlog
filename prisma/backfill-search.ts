import 'dotenv/config';
import type { Block } from '@blocknote/core';
import { collectTextFromBlocks } from '../src/features/posts/shared/post-content.utils';
import { prisma } from '../src/lib/prisma';

const EMBEDDING_DIMENSIONS = 768;
const MAX_INPUT_CHARS = 6000;

type Provider = 'gemini' | 'openai' | null;

const getProvider = (): Provider => {
  if (process.env.GEMINI_API_KEY?.trim()) return 'gemini';
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai';
  return null;
};

const embedDocument = async (provider: Exclude<Provider, null>, text: string): Promise<number[] | null> => {
  const input = text.trim().slice(0, MAX_INPUT_CHARS);
  if (!input) return null;

  if (provider === 'gemini') {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY!.trim(),
        },
        body: JSON.stringify({
          content: { parts: [{ text: input }] },
          taskType: 'RETRIEVAL_DOCUMENT',
          outputDimensionality: EMBEDDING_DIMENSIONS,
        }),
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { embedding?: { values?: number[] } };
    return json.embedding?.values ?? null;
  }

  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`,
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input,
      dimensions: EMBEDDING_DIMENSIONS,
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
  return json.data?.[0]?.embedding ?? null;
};

async function ensureExtensionsAndIndexes() {
  console.log('[search:backfill] Ensuring pg_trgm & pgvector extensions and indexes...');
  await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
  await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector;');
  await prisma.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "Post_title_trgm_idx" ON "Post" USING gin ("title" gin_trgm_ops);',
  );
  await prisma.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "Post_description_trgm_idx" ON "Post" USING gin ("description" gin_trgm_ops);',
  );
  await prisma.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "Post_plainText_trgm_idx" ON "Post" USING gin ("plainText" gin_trgm_ops);',
  );
  await prisma.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "Tag_name_trgm_idx" ON "Tag" USING gin ("name" gin_trgm_ops);',
  );
  await prisma.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "Post_embedding_hnsw_idx" ON "Post" USING hnsw ("embedding" vector_cosine_ops);',
  );
}

async function backfillPlainText() {
  const posts = await prisma.post.findMany({
    where: { plainText: '' },
    select: { id: true, body: true },
  });

  if (posts.length === 0) {
    console.log('[search:backfill] All posts already have plainText.');
    return;
  }

  for (const post of posts) {
    const plainText = collectTextFromBlocks(Array.isArray(post.body) ? (post.body as Block[]) : []);
    await prisma.post.update({
      where: { id: post.id },
      data: { plainText },
    });
  }

  console.log(`[search:backfill] Updated plainText for ${posts.length} posts.`);
}

async function backfillEmbeddings() {
  const provider = getProvider();
  if (!provider) {
    console.log('[search:backfill] No GEMINI_API_KEY or OPENAI_API_KEY found — skipping vector backfill.');
    return;
  }

  const missing = await prisma.$queryRaw<Array<{ id: number; title: string; description: string; plainText: string }>>`
    SELECT "id", "title", "description", "plainText"
    FROM "Post"
    WHERE "embedding" IS NULL
    ORDER BY "id" ASC
  `;

  if (missing.length === 0) {
    console.log('[search:backfill] All posts already have embeddings.');
    return;
  }

  console.log(`[search:backfill] Generating ${provider} embeddings for ${missing.length} posts...`);

  let updated = 0;
  for (const post of missing) {
    const source = [post.title, post.description, post.plainText].filter(Boolean).join('\n\n');
    const vector = await embedDocument(provider, source);
    if (!vector || vector.length !== EMBEDDING_DIMENSIONS) {
      console.warn(`[search:backfill] Failed to embed post #${post.id}, skipping.`);
      continue;
    }

    const literal = `[${vector.map((v) => Number(v.toFixed(6))).join(',')}]`;
    await prisma.$executeRaw`
      UPDATE "Post"
      SET "embedding" = ${literal}::vector
      WHERE "id" = ${post.id}
    `;
    updated += 1;
  }

  console.log(`[search:backfill] Embedded ${updated}/${missing.length} posts using ${provider}.`);
}

async function main() {
  await ensureExtensionsAndIndexes();
  await backfillPlainText();
  await backfillEmbeddings();
}

main()
  .catch((error) => {
    console.error('[search:backfill] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
