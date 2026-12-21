-- AlterTable
ALTER TABLE "ReverseShare" ADD COLUMN "description" TEXT;

ALTER TABLE "ReverseShare" ADD COLUMN "easyUpload" BOOLEAN NOT NULL DEFAULT false;
