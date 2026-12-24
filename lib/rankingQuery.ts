import { cache } from "react";
import { unstable_cache } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createCommonRanking, RankedAverageRanking } from "@/lib/ranking";
import { AverageRanking } from "@/types/ranking";

// 公開ページ（ランキングなど）のキャッシュ秒数
export const PUBLIC_RANKING_REVALIDATE_SECONDS = 300;

// 当日（日本時間）の Ranking に絞る条件。Ranking のエイリアスは r とする
const TODAY_CONDITION = Prisma.sql`
  r."createdAt" >= (
    date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo')
    AT TIME ZONE 'Asia/Tokyo'
    AT TIME ZONE 'UTC'
  )
  AND r."createdAt" < (
    (date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo') + INTERVAL '1 day')
    AT TIME ZONE 'Asia/Tokyo'
    AT TIME ZONE 'UTC'
  )
`;

// 当日の星座ごとの平均スコア（平均スコアの昇順）
// 同じリクエスト内（generateMetadata とページ本体など）では1回だけ実行する
export const getTodayAverageRankings = cache(async (): Promise<AverageRanking[]> => {
  const result = await prisma.$queryRaw<AverageRanking[]>(Prisma.sql`
    SELECT
      u."zodiacSign",
      AVG(r.score) AS "averageScore",
      COUNT(*) AS "count"
    FROM "Ranking" r
    JOIN "User" u
      ON r."userId" = u.id
    WHERE
      u."zodiacSign" IS NOT NULL
      AND r."score" IS NOT NULL
      AND ${TODAY_CONDITION}
    GROUP BY u."zodiacSign"
    ORDER BY AVG(r.score) ASC
  `);

  return result.map((item) => ({
    zodiacSign: item.zodiacSign,
    averageScore: Number(item.averageScore),
    count: Number(item.count),
  }));
});

// 当日に占ったユーザーの人数（ダミーユーザーは除く）
export const getTodayParticipantCount = cache(async (): Promise<number> => {
  const result = await prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`
    SELECT COUNT(DISTINCT r."userId") AS "count"
    FROM "Ranking" r
    JOIN "User" u
      ON r."userId" = u.id
    WHERE
      u."isDummy" = false
      AND u."zodiacSign" IS NOT NULL
      AND ${TODAY_CONDITION}
  `);

  return Number(result[0]?.count ?? 0);
});

// トップページ用：当日の上位3位までの星座（Cookie を読むページなので、データだけキャッシュする）
export const getCachedTodayTopRankings = unstable_cache(
  async (): Promise<RankedAverageRanking[]> => {
    const rankings = createCommonRanking(await getTodayAverageRankings());
    return rankings.filter((ranking) => ranking.rank <= 3);
  },
  ["today-top-rankings"],
  { revalidate: PUBLIC_RANKING_REVALIDATE_SECONDS }
);

export type PopularZodiacSign = {
  zodiacSign: string;
  userCount: number;
};

// 直近days日間（今日を含む、日本時間）に占ったユーザーの人数を星座ごとに数える（ダミーユーザーは除く）
// 星座はユーザーが現在選んでいる星座で数える
export async function getPopularZodiacSigns(days: number): Promise<PopularZodiacSign[]> {
  const result = await prisma.$queryRaw<{ zodiacSign: string; userCount: bigint }[]>(Prisma.sql`
    SELECT
      u."zodiacSign",
      COUNT(DISTINCT r."userId") AS "userCount"
    FROM "Ranking" r
    JOIN "User" u
      ON r."userId" = u.id
    WHERE
      u."isDummy" = false
      AND u."zodiacSign" IS NOT NULL
      AND r."createdAt" >= (
        (date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo') - make_interval(days => ${days - 1}::int))
        AT TIME ZONE 'Asia/Tokyo'
        AT TIME ZONE 'UTC'
      )
    GROUP BY u."zodiacSign"
    ORDER BY COUNT(DISTINCT r."userId") DESC
  `);

  return result.map((item) => ({
    zodiacSign: item.zodiacSign,
    userCount: Number(item.userCount),
  }));
}
