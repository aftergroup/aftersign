-- CreateEnum
CREATE TYPE "ApiTokenScope" AS ENUM ('DOCUMENTS', 'TEAM', 'ORGANISATION', 'ADMIN');

-- AlterTable
ALTER TABLE "ApiToken" ADD COLUMN     "scope" "ApiTokenScope" NOT NULL DEFAULT 'DOCUMENTS';
