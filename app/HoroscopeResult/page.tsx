import HoroscopeResult from "@/components/HoroscopeResult";
import styles from "./page.module.css";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { getTodayAverageRankings } from "@/lib/rankingQuery";
import StarField from "@/components/StarField";
import { findUserId } from "@/lib/user";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "統計的星座占い｜占い結果",
  description: "星座ごとの統計データをもとに、あなたの今日の運勢ランキングを表示したページです。",
  // 本人だけが見られる個人の結果ページなので、検索結果には載せない
  robots: {
    index: false,
    follow: true,
  },
};

type Props = {
  searchParams: Promise<{ rankId?: string }>
}

export default async function RankResult({ searchParams }: Props) {
  const params = await searchParams;
  const rankId = Number(params.rankId);
  if (!params.rankId || isNaN(rankId)) {
    redirect("/");
  }

  const { userId, zodiacSign } = await findUserId();
  if (!userId && userId === "") {
    redirect("/");
  }

  const userRanking = await prisma.ranking.findFirst({
    where: {
      id: rankId,
      userId,
    },
  });
  if (!userRanking) {
    redirect("/");
  }

  // 当日（日本時間）の星座ごとの平均スコア（平均スコアの昇順）
  const averageRankingOfZodiacSigns = await getTodayAverageRankings();

  return (
    <main className={styles.page}>
      <StarField />

      <div className={styles.content}>
        <HoroscopeResult myRank={Number(userRanking.score)} zodiacSign={zodiacSign} averageRankings={averageRankingOfZodiacSigns} />
      </div>
    </main>
  );
}