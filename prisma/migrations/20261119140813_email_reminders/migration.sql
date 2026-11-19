-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailReminders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "reminderLocale" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN     "reminderSentOn" TEXT,
ADD COLUMN     "reminderTestAt" TIMESTAMP(3);
