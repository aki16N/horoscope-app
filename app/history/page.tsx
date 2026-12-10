import { Metadata } from "next";
import { Prisma } from "@prisma/client";
import styles from "../HoroscopeResult/page.module.css";
import StarField from "@/components/StarField";
import HistoryView from "@/components/HistoryView";
import { prisma } from "@/lib/prisma";
import { findCurrentUser } from "@/lib/user";
import { getJapanRecentDays, getJapanStartOfMonth, toJapanDateKey } from "@/lib/date";
import { createCommonRanking } from "@/lib/ranking";
import { ZODIAC_SIGN_KEYS } from "@/lib/zodiac";
import { AverageRanking, DailyZodiacAverage, MonthlyStats } from "@/types/ranking";

export const metadata: Metadata = {
  title: "統計的星座占い｜順位の履歴と星座の推移",
  description: "これまでのあなたの順位と、星座ごとの順位の推移を確認できるページです。",
};

// 履歴として表示する日数
const HISTORY_DAYS = 30;
// 週間ランキングの集計日数
const WEEKLY_DAYS = 7;

export default async function HistoryPage() {
  const { start, dateKeys } = getJapanRecentDays(HISTORY_DAYS);
  const startOfMonth = getJapanStartOfMonth();

  const currentUser = await findCurrentUser();

  // あなたの順位（日ごとに最初の結果を採用）
  let myScores: (number | null)[] = dateKeys.map(() => null);
  let monthlyStats: MonthlyStats = { averageScore: null, bestScore: null, count: 0 };

  if (currentUser) {
    const myRankings = await prisma.ranking.findMany({
      where: {
        userId: currentUser.userId,
        createdAt: {
          gte: start < startOfMonth ? start : startOfMonth,
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const scoreByDate = new Map<string, number>();
    const monthScores: number[] = [];
    for (const ranking of myRankings) {
      const dateKey = toJapanDateKey(ranking.createdAt);
      if (scoreByDate.has(dateKey)) {
        continue;
      }
      scoreByDate.set(dateKey, ranking.score);
      if (ranking.createdAt >= startOfMonth) {
        monthScores.push(ranking.score);
      }
    }

    myScores = dateKeys.map((dateKey) => scoreByDate.get(dateKey) ?? null);
    monthlyStats = {
      averageScore: monthScores.length > 0
        ? monthScores.reduce((sum, score) => sum + score, 0) / monthScores.length
        : null,
      bestScore: monthScores.length > 0 ? Math.min(...monthScores) : null,
      count: monthScores.length,
    };
  }

  // 星座ごと・日ごとの平均スコア（日本時間で集計）
  const dailyRows = await prisma.$queryRaw<DailyZodiacAverage[]>(Prisma.sql`
    SELECT
      to_char((r."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Tokyo', 'YYYY-MM-DD') AS "date",
      u."zodiacSign",
      AVG(r.score) AS "averageScore",
      COUNT(*) AS "count"
    FROM "Ranking" r
    JOIN "User" u
      ON r."userId" = u.id
    WHERE
      u."zodiacSign" IS NOT NULL
      AND r."createdAt" >= (
        (date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo') - make_interval(days => ${HISTORY_DAYS - 1}::int))
        AT TIME ZONE 'Asia/Tokyo'
        AT TIME ZONE 'UTC'
      )
    GROUP BY 1, 2
  `);

  const dailyAverages: DailyZodiacAverage[] = dailyRows.map((row) => ({
    date: row.date,
    zodiacSign: row.zodiacSign,
    averageScore: Number(row.averageScore),
    count: Number(row.count),
  }));

  // 日ごとに星座の順位を付ける
  const zodiacDailyRanks: Record<string, (number | null)[]> = Object.fromEntries(
    ZODIAC_SIGN_KEYS.map((key) => [key, dateKeys.map(() => null)])
  );
  dateKeys.forEach((dateKey, index) => {
    const rowsOfDay = dailyAverages.filter((row) => row.date === dateKey);
    for (const ranked of createCommonRanking(rowsOfDay)) {
      if (zodiacDailyRanks[ranked.zodiacSign]) {
        zodiacDailyRanks[ranked.zodiacSign][index] = ranked.rank;
      }
    }
  });

  // 直近7日の星座別ランキング（件数で重み付けした平均スコア）
  const weeklyDateKeys = new Set(dateKeys.slice(-WEEKLY_DAYS));
  const weeklyTotals = new Map<string, { scoreSum: number; count: number }>();
  for (const row of dailyAverages) {
    if (!weeklyDateKeys.has(row.date)) {
      continue;
    }
    const total = weeklyTotals.get(row.zodiacSign) ?? { scoreSum: 0, count: 0 };
    total.scoreSum += row.averageScore * row.count;
    total.count += row.count;
    weeklyTotals.set(row.zodiacSign, total);
  }
  const weeklyAverages: AverageRanking[] = [...weeklyTotals.entries()].map(([zodiacSign, total]) => ({
    zodiacSign,
    averageScore: total.scoreSum / total.count,
    count: total.count,
  }));
  const weeklyRanking = createCommonRanking(weeklyAverages);

  return (
    <main className={styles.page}>
      <StarField />

      <div className={styles.content}>
        <HistoryView
          hasUser={currentUser !== null}
          zodiacSign={currentUser?.zodiacSign ?? null}
          dateKeys={dateKeys}
          myScores={myScores}
          zodiacDailyRanks={zodiacDailyRanks}
          weeklyRanking={weeklyRanking}
          monthlyStats={monthlyStats}
        />
      </div>
    </main>
  );
}
