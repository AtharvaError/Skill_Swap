ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "emailVerifyHash" TEXT;
ALTER TABLE "User" ADD COLUMN "emailVerifyExpires" TIMESTAMP(3);
CREATE UNIQUE INDEX "User_emailVerifyHash_key" ON "User"("emailVerifyHash");

-- Members who joined before verification existed keep full access.
UPDATE "User" SET "emailVerifiedAt" = "createdAt";
