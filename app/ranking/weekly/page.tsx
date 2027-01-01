import type { Metadata } from "next";
import Link from "next/link";
import styles from "../ranking.module.css";
import StarField from "@/components/StarField";
import RankingPyramid from "@/components/RankingPyramid";
import RankingTable from "@/components/RankingTable";
import RankingNav from "@/components/RankingNav";
import ZodiacLinks from "@/components/ZodiacLinks";
import DailyArchiveList from "../DailyArchiveList";
import { createTopSummary } from "@/lib/ranking";
import { getDailyTopSigns, getSnapshotRows, summarizePeriod } from "@/lib/archiveQuery";
import { addDaysToDateKey, formatShortDate, getJapanTodayDateKey } from "@/lib/date";
import { createPageMetadata, SITE_NAME } from "@/lib/metadata";
import { RANKING_MESSAGES } from "@/lib/message";

// 確定済みのスナップショットから集計するので、1時間ごとの作り直しで十分
// （Cron が前日分を確定したときにも作り直す）
export const revalidate = 3600;

const WEEK_DAYS = 7;

// 直近7日間（今日を除く、確定済みの昨日まで）
function getWeekRange() {
    const endKey = addDaysToDateKey(getJapanTodayDateKey(), -1);
    const startKey = addDaysToDateKey(endKey, -(WEEK_DAYS - 1));
    return { startKey, endKey, label: `${formatShortDate(startKey)}〜${formatShortDate(endKey)}` };
}

export async function generateMetadata(): Promise<Metadata> {
    const { startKey, endKey, label } = getWeekRange();
    const { rankings } = summarizePeriod(await getSnapshotRows(startKey, endKey));
    const topSummary = createTopSummary(rankings);

    return createPageMetadata({
        title: `今週の運勢ランキング【${label}】12星座占いの順位｜${SITE_NAME}`,
        description: `今週（${label}の7日間）の星座占いランキング。${topSummary ? `${topSummary}。` : ""}毎日の12星座の順位を、件数で重み付けして平均しています。`,
        path: "/ranking/weekly",
    });
}

export default async function WeeklyRankingPage() {
    const { startKey, endKey, label } = getWeekRange();
    const rows = await getSnapshotRows(startKey, endKey);
    const { rankings, participantCount, dayCount } = summarizePeriod(rows);

    return (
        <main className={styles.page}>
            <StarField />

            <div className={styles.content}>
                <h1 className={styles.title}>
                    今週の星座ランキング
                    <span className={styles.titleDate}>{label}の運勢ランキング（直近7日間）</span>
                </h1>

                <RankingNav current="weekly" />

                {/* 下までスクロールしなくても占いに進めるように、上にもボタンを置く */}
                <div className={styles.ctaTop}>
                    <Link href="/" className={styles.ctaButton}>
                        {RANKING_MESSAGES.JOIN_BUTTON}
                    </Link>
                </div>

                {rankings.length > 0 ? (
                    <>
                        <div className={styles.stats}>
                            <span className={styles.participants}>
                                {RANKING_MESSAGES.PARTICIPANTS_PERIOD(participantCount)}
                            </span>
                            <span>集計日数：{dayCount}日</span>
                        </div>

                        <p className={styles.lead}>
                            {RANKING_MESSAGES.TOP_SUMMARY_PAST(`今週（${label}）`, createTopSummary(rankings))}
                        </p>

                        <RankingPyramid rankings={rankings} />

                        <h2 className={`${styles.sectionTitle} ${styles.longSectionTitle}`}>🌟 今週の12星座 平均順位ランキング</h2>
                        <RankingTable rankings={rankings} />

                        <h2 className={styles.sectionTitle}>📅 日別のランキング</h2>
                        <DailyArchiveList dailyTopSigns={getDailyTopSigns(rows)} />
                    </>
                ) : (
                    <p className={styles.noData}>{RANKING_MESSAGES.NO_DATA_WEEK}</p>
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
                    <p className="mt-2">{RANKING_MESSAGES.ARCHIVE_NOTE}</p>
                </section>
            </div>
        </main>
    );
}
