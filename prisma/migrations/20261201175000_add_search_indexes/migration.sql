-- Ensure required extensions exist before creating search indexes
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;

-- Trigram GIN indexes for ILIKE partial keyword matching across Korean + English text
CREATE INDEX IF NOT EXISTS "Post_title_trgm_idx" ON "Post" USING gin ("title" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Post_description_trgm_idx" ON "Post" USING gin ("description" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Post_plainText_trgm_idx" ON "Post" USING gin ("plainText" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Tag_name_trgm_idx" ON "Tag" USING gin ("name" gin_trgm_ops);

-- HNSW cosine distance index for pgvector nearest-neighbor search
CREATE INDEX IF NOT EXISTS "Post_embedding_hnsw_idx" ON "Post" USING hnsw ("embedding" vector_cosine_ops);
