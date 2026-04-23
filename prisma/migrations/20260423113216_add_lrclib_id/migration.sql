/*
  Warnings:

  - A unique constraint covering the columns `[lrclibId]` on the table `Song` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Song" ADD COLUMN     "lrclibId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Song_lrclibId_key" ON "Song"("lrclibId");
