-- CreateTable
CREATE TABLE "DailyZodiacRanking" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "zodiacSign" TEXT NOT NULL,
    "averageScore" DOUBLE PRECISION NOT NULL,
    "rank" INTEGER NOT NULL,
    "scoreSum" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "participantCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyZodiacRanking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DailyZodiacRanking_zodiacSign_date_idx" ON "DailyZodiacRanking"("zodiacSign", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyZodiacRanking_date_zodiacSign_key" ON "DailyZodiacRanking"("date", "zodiacSign");
