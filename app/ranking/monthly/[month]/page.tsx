import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "../../ranking.module.css";
import StarField from "@/components/StarField";
import RankingPyramid from "@/components/RankingPyramid";
import RankingTable from "@/components/RankingTable";
import RankingNav from "@/components/RankingNav";
import DailyArchiveList from "../../DailyArchiveList";
import { createTopSummary } from "@/lib/ranking";
import { getDailyTopSigns, getSnapshotDateKeys, getSnapshotRows, summarizePeriod } from "@/lib/archiveQuery";
import { addDaysToDateKey, addMonthsToMonthKey, formatJapaneseMonth, getJapanTodayDateKey, isValidMonthKey } from "@/lib/date";
import { createPageMetadata, SITE_NAME } from "@/lib/metadata";
import { RANKING_MESSAGES } from "@/lib/message";

// 確定済みのスナップショットから集計するので、1時間ごとの作り直しで十分
// （Cron が前日分を確定したときにも作り直す）
export const revalidate = 3600;

// ビルド時には作らず、初めてアクセスされたときに作ってキャッシュする
export async function generateStaticParams() {
    return [];
}

type Props = {
    params: Promise<{ month: string }>;
};

// 月の集計範囲（今月は確定済みの昨日まで）。表示できない月は null
function getMonthRange(month: string) {
    if (!isValidMonthKey(month)) {
        return null;
    }
    const todayKey = getJapanTodayDateKey();
    const currentMonth = todayKey.slice(0, 7);
    if (month > currentMonth) {
        return null;
    }

    const startKey = `${month}-01`;
    const lastDayKey = addDaysToDateKey(`${addMonthsToMonthKey(month, 1)}-01`, -1);
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    return {
        startKey,
        endKey: lastDayKey < yesterdayKey ? lastDayKey : yesterdayKey,
        isCurrentMonth: month === currentMonth,
    };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { month } = await params;
    const range = getMonthRange(month);
    if (!range) {
        return {};
    }

    const monthLabel = formatJapaneseMonth(month);
    const { rankings } = summarizePeriod(await getSnapshotRows(range.startKey, range.endKey));
    const topSummary = createTopSummary(rankings);
    const summaryText = topSummary ? `${topSummary}。` : "";

    return createPageMetadata({
        title: range.isCurrentMonth
            ? `今月の星座占いランキング【${monthLabel}】12星座の運勢の順位｜${SITE_NAME}`
            : `${monthLabel}の星座占いランキング｜12星座の運勢の順位｜${SITE_NAME}`,
        description: `${monthLabel}の星座占いランキング。${summaryText}毎日の12星座の順位を、件数で重み付けして平均しています。`,
        path: `/ranking/monthly/${month}`,
    });
}

export default async function MonthlyRankingPage({ params }: Props) {
    const { month } = await params;
    const range = getMonthRange(month);
    if (!range) {
        notFound();
    }

    const [rows, dateKeys] = await Promise.all([
        getSnapshotRows(range.startKey, range.endKey),
        getSnapshotDateKeys(),
    ]);
    // 今月はまだデータが無くてもページを出す（月初など）。過去の月でデータが無ければ404
    if (rows.length === 0 && !range.isCurrentMonth) {
        notFound();
    }

    const { rankings, participantCount, dayCount } = summarizePeriod(rows);
    const monthLabel = formatJapaneseMonth(month);
    const previousMonth = addMonthsToMonthKey(month, -1);
    const hasPreviousMonth = dateKeys.some((key) => key.startsWith(previousMonth));
    const nextMonth = range.isCurrentMonth ? null : addMonthsToMonthKey(month, 1);

    return (
        <main className={styles.page}>
            <StarField />

            <div className={styles.content}>
                <h1 className={styles.title}>
                    {range.isCurrentMonth ? "今月" : monthLabel}の星座占いランキング
                    <span className={styles.titleDate}>
                        {range.isCurrentMonth ? `${monthLabel}の12星座の運勢の順位（昨日まで）` : "12星座の運勢の順位"}
                    </span>
                </h1>

                <RankingNav current={range.isCurrentMonth ? "monthly" : undefined} />

                {rankings.length > 0 ? (
                    <>
                        <div className={styles.stats}>
                            <span className={styles.participants}>
                                {RANKING_MESSAGES.PARTICIPANTS_PERIOD(participantCount)}
                            </span>
                            <span>集計日数：{dayCount}日</span>
                        </div>

                        <p className={styles.lead}>
                            {range.isCurrentMonth
                                ? RANKING_MESSAGES.TOP_SUMMARY_CURRENT(monthLabel, createTopSummary(rankings))
                                : RANKING_MESSAGES.TOP_SUMMARY_PAST(monthLabel, createTopSummary(rankings))}
                        </p>

                        <RankingPyramid rankings={rankings} />

                        <h2 className={styles.sectionTitle}>🌟 {monthLabel}の12星座 平均順位ランキング</h2>
                        <RankingTable rankings={rankings} />

                        <h2 className={styles.sectionTitle}>📅 {monthLabel}の日別ランキング</h2>
                        <DailyArchiveList dailyTopSigns={getDailyTopSigns(rows)} />
                    </>
                ) : (
                    <p className={styles.noData}>{RANKING_MESSAGES.NO_DATA_MONTH}</p>
                )}

                <div className={styles.pager}>
                    <span>
                        {hasPreviousMonth && (
                            <Link href={`/ranking/monthly/${previousMonth}`}>
                                ← {formatJapaneseMonth(previousMonth)}
                            </Link>
                        )}
                    </span>
                    <span>
                        {nextMonth && (
                            <Link href={`/ranking/monthly/${nextMonth}`}>
                                {formatJapaneseMonth(nextMonth)} →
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
