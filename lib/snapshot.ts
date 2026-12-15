import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createCommonRanking } from "@/lib/ranking";
import { addDaysToDateKey, dateKeyToDbDate, dbDateToDateKey, getJapanTodayDateKey } from "@/lib/date";

// Cron で確定保存し直す日数（今日を除く直近の日数）
// ダミーの Ranking は1カ月以上前の分が削除されるため、確実にデータが残っている28日分までにする
export const SNAPSHOT_BACKFILL_DAYS = 28;

type DailyAggregateRow = {
  zodiacSign: string;
  scoreSum: bigint;
  count: bigint;
  participantCount: bigint;
};

// 指定した日（日本時間）の星座別ランキングを集計して保存する（すでにあれば置き換える）
// 今日以降の日付は確定していないので保存しない。保存した星座の数を返す
export async function saveDailySnapshot(dateKey: string): Promise<number> {
  if (dateKey >= getJapanTodayDateKey()) {
    throw new Error(`確定していない日付のスナップショットは作れません: ${dateKey}`);
  }

  // createdAt は UTC で保存されているので、日本時間の0時（= UTC の前日15時）で区切る
  const rows = await prisma.$queryRaw<DailyAggregateRow[]>(Prisma.sql`
    SELECT
      u."zodiacSign",
      SUM(r.score) AS "scoreSum",
      COUNT(*) AS "count",
      COUNT(DISTINCT r."userId") FILTER (WHERE u."isDummy" = false) AS "participantCount"
    FROM "Ranking" r
    JOIN "User" u
      ON r."userId" = u.id
    WHERE
      u."zodiacSign" IS NOT NULL
      AND r."createdAt" >= (${dateKey}::date - INTERVAL '9 hours')
      AND r."createdAt" < (${dateKey}::date + INTERVAL '15 hours')
    GROUP BY u."zodiacSign"
  `);

  if (rows.length === 0) {
    return 0;
  }

  const participantCounts = new Map(rows.map((row) => [row.zodiacSign, Number(row.participantCount)]));
  const scoreSums = new Map(rows.map((row) => [row.zodiacSign, Number(row.scoreSum)]));
  const rankings = createCommonRanking(
    rows.map((row) => ({
      zodiacSign: row.zodiacSign,
      averageScore: Number(row.scoreSum) / Number(row.count),
      count: Number(row.count),
    }))
  );

  const date = dateKeyToDbDate(dateKey);
  await prisma.$transaction([
    prisma.dailyZodiacRanking.deleteMany({ where: { date } }),
    prisma.dailyZodiacRanking.createMany({
      data: rankings.map((ranking) => ({
        date,
        zodiacSign: ranking.zodiacSign,
        averageScore: ranking.averageScore,
        rank: ranking.rank,
        scoreSum: scoreSums.get(ranking.zodiacSign) ?? 0,
        count: ranking.count,
        participantCount: participantCounts.get(ranking.zodiacSign) ?? 0,
      })),
    }),
  ]);

  return rankings.length;
}

// 前日分は毎回保存し直し、それより前はスナップショットが無い日だけ保存する
// （Cron が失敗した日や、この機能を入れる前の日を埋めるため）。保存した日付の一覧を返す
export async function saveRecentSnapshots(): Promise<string[]> {
  const todayKey = getJapanTodayDateKey();
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const oldestKey = addDaysToDateKey(todayKey, -SNAPSHOT_BACKFILL_DAYS);

  const existing = await prisma.dailyZodiacRanking.findMany({
    where: {
      date: {
        gte: dateKeyToDbDate(oldestKey),
        lt: dateKeyToDbDate(yesterdayKey),
      },
    },
    select: { date: true },
    distinct: ["date"],
  });
  const existingKeys = new Set(existing.map((row) => dbDateToDateKey(row.date)));

  const savedDateKeys: string[] = [];
  for (let dateKey = yesterdayKey; dateKey >= oldestKey; dateKey = addDaysToDateKey(dateKey, -1)) {
    if (dateKey !== yesterdayKey && existingKeys.has(dateKey)) {
      continue;
    }
    if (await saveDailySnapshot(dateKey) > 0) {
      savedDateKeys.push(dateKey);
    }
  }

  return savedDateKeys;
}
