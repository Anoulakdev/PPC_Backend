-- AlterTable
ALTER TABLE "Power" ADD COLUMN     "hourListId" INTEGER;

-- CreateTable
CREATE TABLE "HourList" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "code" VARCHAR(50),

    CONSTRAINT "HourList_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Power" ADD CONSTRAINT "Power_hourListId_fkey" FOREIGN KEY ("hourListId") REFERENCES "HourList"("id") ON DELETE SET NULL ON UPDATE CASCADE;
