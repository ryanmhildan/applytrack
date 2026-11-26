-- AlterEnum
ALTER TYPE "AuthTokenPurpose" ADD VALUE 'CHANGE_EMAIL';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "pendingEmail" TEXT;

