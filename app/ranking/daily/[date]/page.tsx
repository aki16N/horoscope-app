import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import styles from "../../ranking.module.css";
import StarField from "@/components/StarField";
import RankingPyramid from "@/components/RankingPyramid";
import RankingTable from "@/components/RankingTable";
import RankingNav from "@/components/RankingNav";
import { createTopSummary } from "@/lib/ranking";
import { getDailySnapshotRanking, getSnapshotDateKeys } from "@/lib/archiveQuery";
import { addDaysToDateKey, formatJapaneseDate, formatJapaneseMonth, getJapanTodayDateKey, isValidDateKey } from "@/lib/date";
import { createPageMetadata, SITE_NAME } from "@/lib/metadata";
import { RANKING_MESSAGES } from "@/lib/message";

// 確定済みの過去の日付だけを表示するので、1時間ごとの作り直しで十分
export const revalidate = 3600;

// ビルド時には作らず、初めてアクセスされたときに作ってキャッシュする
export async function generateStaticParams() {
    return [];
}

type Props = {
    params: Promise<{ date: string }>;
};

// 表示できる過去の日付かどうか（今日は今日のランキングへ、それ以外の不正な日付は404）
function validateDateKey(dateKey: string): "past" | "today" | "invalid" {
    if (!isValidDateKey(dateKey)) {
        return "invalid";
    }
    const todayKey = getJapanTodayDateKey();
    if (dateKey === todayKey) {
        return "today";
    }
    return dateKey < todayKey ? "past" : "invalid";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { date } = await params;
    if (validateDateKey(date) !== "past") {
        return {};
    }

    const { rankings } = await getDailySnapshotRanking(date);
    const dateLabel = formatJapaneseDate(date);
    const topSummary = createTopSummary(rankings);

    return createPageMetadata({
        title: `${dateLabel}の星座ランキング｜12星座占いの順位｜${SITE_NAME}`,
        description: `${dateLabel}の12星座ランキング（確定版）。${topSummary ? `${topSummary}。` : ""}みんなが占ったスコアを星座ごとに平均して集計した結果です。`,
        path: `/ranking/daily/${date}`,
    });
}

export default async function DailyRankingPage({ params }: Props) {
    const { date } = await params;
    const status = validateDateKey(date);
    if (status === "today") {
        redirect("/ranking");
    }
    if (status === "invalid") {
        notFound();
    }

    const [{ rankings, participantCount }, previousDay, dateKeys] = await Promise.all([
        getDailySnapshotRanking(date),
        getDailySnapshotRanking(addDaysToDateKey(date, -1)),
        getSnapshotDateKeys(),
    ]);
    if (rankings.length === 0) {
        notFound();
    }

    // 前日からの順位の変化（前日のデータが無ければ列を出さない）
    const previousRanks = new Map(previousDay.rankings.map((ranking) => [ranking.zodiacSign, ranking.rank]));
    const rankChanges = previousRanks.size > 0
        ? Object.fromEntries(
            rankings.map((ranking) => {
                const previousRank = previousRanks.get(ranking.zodiacSign);
                return [ranking.zodiacSign, previousRank === undefined ? null : previousRank - ranking.rank];
            })
        )
        : undefined;

    // 前後の日（スナップショットがある日だけ。翌日が今日なら今日のランキングへ）
    const previousKey = [...dateKeys].reverse().find((key) => key < date);
    const nextKey = dateKeys.find((key) => key > date);
    const isYesterday = addDaysToDateKey(date, 1) === getJapanTodayDateKey();

    const dateLabel = formatJapaneseDate(date);
    const monthKey = date.slice(0, 7);

    return (
        <main className={styles.page}>
            <StarField />

            <div className={styles.content}>
                <h1 className={styles.title}>
                    {dateLabel}の星座ランキング
                    <span className={styles.titleDate}>12星座占いの順位（確定版）</span>
                </h1>

                <RankingNav current={isYesterday ? "yesterday" : undefined} />

                <div className={styles.stats}>
                    <span className={styles.participants}>
                        {RANKING_MESSAGES.PARTICIPANTS_DAY(participantCount)}
                    </span>
                </div>

                <p className={styles.lead}>
                    {RANKING_MESSAGES.TOP_SUMMARY_PAST(dateLabel, createTopSummary(rankings))}
                </p>

                <RankingPyramid rankings={rankings} />

                <h2 className={styles.sectionTitle}>🌟 12星座の平均順位ランキング</h2>
                <RankingTable rankings={rankings} rankChanges={rankChanges} />

                <div className={styles.pager}>
                    <span>
                        {previousKey && (
                            <Link href={`/ranking/daily/${previousKey}`}>
                                ← {formatJapaneseDate(previousKey)}
                            </Link>
                        )}
                    </span>
                    <span>
                        <Link href={`/ranking/monthly/${monthKey}`}>
                            {formatJapaneseMonth(monthKey)}のランキング
                        </Link>
                    </span>
                    <span>
                        {isYesterday ? (
                            <Link href="/ranking">今日のランキング →</Link>
                        ) : nextKey && (
                            <Link href={`/ranking/daily/${nextKey}`}>
                                {formatJapaneseDate(nextKey)} →
                            </Link>
                        )}
                    </span>
                </div>

                <div className={styles.cta}>
                    <Link href="/" className={styles.ctaButton}>
                        {RANKING_MESSAGES.JOIN_BUTTON}
                    </Link>
                </div>

                <section className={styles.about}>
                    <h2>このランキングについて</h2>
                    <p>{RANKING_MESSAGES.ABOUT_DETAIL}</p>
                    <p className="mt-2">{RANKING_MESSAGES.ARCHIVE_NOTE}</p>
                </section>
            </div>
        </main>
    );
}
