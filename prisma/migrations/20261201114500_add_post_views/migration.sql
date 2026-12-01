-- AlterTable
ALTER TABLE "Post" ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "PostDailyView" (
    "postId" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PostDailyView_pkey" PRIMARY KEY ("postId","date")
);

-- CreateIndex
CREATE INDEX "PostDailyView_date_idx" ON "PostDailyView"("date");

-- AddForeignKey
ALTER TABLE "PostDailyView" ADD CONSTRAINT "PostDailyView_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
