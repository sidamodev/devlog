/*
  Warnings:

  - A unique constraint covering the columns `[postId,userId]` on the table `PostBookmark` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[postId,userId]` on the table `PostLike` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateExtension
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;

-- DropIndex
DROP INDEX IF EXISTS "Post_createdAt_id_idx";

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "embedding" vector(768),
ADD COLUMN     "plainText" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "PostBookmark_postId_userId_key" ON "PostBookmark"("postId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "PostLike_postId_userId_key" ON "PostLike"("postId", "userId");
