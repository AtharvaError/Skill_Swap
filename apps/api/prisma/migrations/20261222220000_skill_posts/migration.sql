-- CreateTable
CREATE TABLE "SkillPost" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "SkillPost_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SkillPost_closedAt_createdAt_idx" ON "SkillPost"("closedAt", "createdAt");

-- CreateIndex
CREATE INDEX "SkillPost_userId_idx" ON "SkillPost"("userId");

-- AddForeignKey
ALTER TABLE "SkillPost" ADD CONSTRAINT "SkillPost_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillPost" ADD CONSTRAINT "SkillPost_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
