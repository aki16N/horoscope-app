import type { Metadata } from "next";
import Link from "next/link";
import styles from "./ranking.module.css";
import StarField from "@/components/StarField";
import RankingPyramid from "@/components/RankingPyramid";
import RankingTable from "@/components/RankingTable";
import RankingNav from "@/components/RankingNav";
import ZodiacLinks from "@/components/ZodiacLinks";
import { createCommonRanking, createTopSummary } from "@/lib/ranking";
import { getTodayAverageRankings, getTodayParticipantCount } from "@/lib/rankingQuery";
import { formatJapaneseDate, formatJapanTime, getJapanTodayDateKey } from "@/lib/date";
import { createPageMetadata, SITE_NAME } from "@/lib/metadata";
import { RANKING_MESSAGES } from "@/lib/message";

// Cookie やセッションは読まず、5分ごとに作り直す静的ページとして配信する
// （値はリテラルで書く必要がある。lib/rankingQuery.ts の PUBLIC_RANKING_REVALIDATE_SECONDS と揃える）
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
    const today = formatJapaneseDate(getJapanTodayDateKey());
    const rankings = createCommonRanking(await getTodayAverageRankings());
    const topSummary = createTopSummary(rankings);

    return createPageMetadata({
        title: `今日の星座ランキング【${today}】12星座占いの順位｜${SITE_NAME}`,
        description: topSummary
            ? `${today}の12星座ランキング。今日の運勢ランキングは、${topSummary}。みんなが占ったスコアを星座ごとに平均して集計しています。`
            : `${today}の12星座ランキング。今日の運勢の順位を、みんなが占ったスコアを星座ごとに平均して集計しています。`,
        path: "/ranking",
    });
}

export default async function RankingPage() {
    const today = formatJapaneseDate(getJapanTodayDateKey());
    const [averageRankings, participantCount] = await Promise.all([
        getTodayAverageRankings(),
        getTodayParticipantCount(),
    ]);
    const rankings = createCommonRanking(averageRankings);
    const topSummary = createTopSummary(rankings);

    return (
        <main className={styles.page}>
            <StarField />

            <div className={styles.content}>
                <h1 className={styles.title}>
                    今日の星座ランキング
                    <span className={styles.titleDate}>{today}の12星座占いの順位</span>
                </h1>

                <RankingNav current="today" />

                {/* 下までスクロールしなくても占いに進めるように、上にもボタンを置く */}
                <div className={styles.ctaTop}>
                    <Link href="/" className={styles.ctaButton}>
                        {RANKING_MESSAGES.JOIN_BUTTON}
                    </Link>
                </div>

                <p className={styles.lead}>{RANKING_MESSAGES.ABOUT_SHORT}</p>

                <div className={styles.stats}>
                    <span className={styles.participants}>
                        {RANKING_MESSAGES.PARTICIPANTS_TODAY(participantCount)}
                    </span>
                    <span>{RANKING_MESSAGES.UPDATED_AT(formatJapanTime(new Date()))}</span>
                </div>

                {rankings.length > 0 ? (
                    <>
                        <p className={styles.lead}>{RANKING_MESSAGES.TOP_SUMMARY_TODAY(topSummary)}</p>

                        <RankingPyramid rankings={rankings} />

                        <h2 className={styles.sectionTitle}>🌟 12星座の平均順位ランキング</h2>
                        <RankingTable rankings={rankings} />
                    </>
                ) : (
                    <p className={styles.noData}>{RANKING_MESSAGES.NO_DATA_TODAY}</p>
                )}

                <div className={styles.cta}>
                    <Link href="/" className={styles.ctaButton}>
                        {RANKING_MESSAGES.JOIN_BUTTON}
                    </Link>
                </div>

                <ZodiacLinks />

                <section className={styles.about}>
                    <h2>このランキングについて</h2>
                    <p>{RANKING_MESSAGES.ABOUT_DETAIL}</p>
                </section>
            </div>
        </main>
    );
}
