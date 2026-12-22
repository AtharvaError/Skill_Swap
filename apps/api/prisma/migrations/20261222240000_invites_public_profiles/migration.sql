-- AlterTable
ALTER TABLE "User" ADD COLUMN "referredById" TEXT,
ADD COLUMN "publicProfile" BOOLEAN NOT NULL DEFAULT false;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
