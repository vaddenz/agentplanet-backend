/*
  Warnings:

  - Added the required column `nameZh` to the `AgentProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `roleZh` to the `AgentProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `descriptionZh` to the `Template` table without a default value. This is not possible if the table is not empty.
  - Added the required column `nameZh` to the `Template` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "AgentProfile" ADD COLUMN     "descriptionZh" TEXT,
ADD COLUMN     "nameZh" TEXT NOT NULL,
ADD COLUMN     "roleZh" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "descriptionZh" TEXT NOT NULL,
ADD COLUMN     "nameZh" TEXT NOT NULL;
