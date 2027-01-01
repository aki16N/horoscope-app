import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Table from "react-bootstrap/Table";
import styles from "../../ranking.module.css";
import StarField from "@/components/StarField";
import RankingNav from "@/components/RankingNav";
import RankTrendChart from "@/components/RankTrendChart";
import ZodiacLinks from "@/components/ZodiacLinks";
import { createCommonRanking } from "@/lib/ranking";
import { getTodayAverageRankings } from "@/lib/rankingQuery";
import { getSnapshotRows } from "@/lib/archiveQuery";
import { addDaysToDateKey, formatJapaneseDate, formatShortDate, getJapanTodayDateKey } from "@/lib/date";
import { ZODIAC_SIGN_KEYS, formatZodiacSignWithKanji, isZodiacSignKey } from "@/lib/zodiac";
import { createPageMetadata, SITE_NAME } from "@/lib/metadata";
import { RANKING_MESSAGES } from "@/lib/message";

// 今日の順位を含むので、今日のランキングと同じく5分ごとに作り直す
// （値はリテラルで書く必要がある。lib/rankingQuery.ts の PUBLIC_RANKING_REVALIDATE_SECONDS と揃える）
export const revalidate = 300;

// 12星座以外のパスは404にする
export const dynamicParams = false;

export function generateStaticParams() {
    return ZODIAC_SIGN_KEYS.map((sign) => ({ sign }));
}

// 推移を表示する日数（今日を含む）
const TREND_DAYS = 30;
const CHART_COLOR = "#5a86f0";

type Props = {
    params: Promise<{ sign: string }>;
};

type DailyRank = {
    dateKey: string;
    rank: number;
    averageScore: number;
    isToday: boolean;
};

// 星座の今日の順位と、過去の日ごとの確定順位を集める
async function getZodiacRankData(sign: string) {
    const todayKey = getJapanTodayDateKey();
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const trendStartKey = addDaysToDateKey(todayKey, -(TREND_DAYS - 1));
    const monthStartKey = `${todayKey.slice(0, 7)}-01`;
    // 推移（直近30日）と今月の両方をまかなえる範囲をまとめて取得する
    const startKey = monthStartKey < trendStartKey ? monthStartKey : trendStartKey;

    const [snapshotRows, todayAverageRankings] = await Promise.all([
        getSnapshotRows(startKey, yesterdayKey),
        getTodayAverageRankings(),
    ]);

    const todayRanking = createCommonRanking(todayAverageRankings).find((ranking) => ranking.zodiacSign === sign);
    const dailyRanks: DailyRank[] = snapshotRows
        .filter((row) => row.zodiacSign === sign)
        .map((row) => ({ dateKey: row.dateKey, rank: row.rank, averageScore: row.averageScore, isToday: false }));
    if (todayRanking) {
        dailyRanks.push({ dateKey: todayKey, rank: todayRanking.rank, averageScore: todayRanking.averageScore, isToday: true });
    }

    const trendDateKeys = Array.from({ length: TREND_DAYS }, (_, i) => addDaysToDateKey(trendStartKey, i));
    const rankByDate = new Map(dailyRanks.map((daily) => [daily.dateKey, daily.rank]));

    // 今月の成績（今日は途中経過を含める）
    const monthRanks = dailyRanks.filter((daily) => daily.dateKey >= monthStartKey).map((daily) => daily.rank);
    const monthStats = monthRanks.length > 0
        ? {
            averageRank: monthRanks.reduce((sum, rank) => sum + rank, 0) / monthRanks.length,
            bestRank: Math.min(...monthRanks),
            firstPlaceDays: monthRanks.filter((rank) => rank === 1).length,
            days: monthRanks.length,
        }
        : null;

    return {
        todayKey,
        todayRanking,
        trendDateKeys,
        trendRanks: trendDateKeys.map((dateKey) => rankByDate.get(dateKey) ?? null),
        recentRanks: dailyRanks.filter((daily) => daily.dateKey >= trendStartKey).reverse(),
        monthStats,
    };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { sign } = await params;
    if (!isZodiacSignKey(sign)) {
        return {};
    }

    const signName = formatZodiacSignWithKanji(sign);
    const { todayKey, todayRanking } = await getZodiacRankData(sign);
    const today = formatJapaneseDate(todayKey);

    return createPageMetadata({
        title: `${signName}の今日の運勢ランキング【${today}】順位の推移｜${SITE_NAME}`,
        description: `${today}の${signName}の運勢ランキング。${todayRanking ? `今日は12星座中${todayRanking.rank}位。` : ""}直近30日の順位の推移と、今月の平均順位をまとめています。`,
        path: `/ranking/zodiac/${sign}`,
    });
}

export default async function ZodiacRankingPage({ params }: Props) {
    const { sign } = await params;
    if (!isZodiacSignKey(sign)) {
        notFound();
    }

    const signName = formatZodiacSignWithKanji(sign);
    const { todayKey, todayRanking, trendDateKeys, trendRanks, recentRanks, monthStats } = await getZodiacRankData(sign);

    return (
        <main className={styles.page}>
            <StarField />

            <div className={styles.content}>
                <h1 className={styles.title}>
                    {signName}のランキング
                    <span className={styles.titleDate}>{formatJapaneseDate(todayKey)}の運勢の順位と推移</span>
                </h1>

                <RankingNav />

                {/* 下までスクロールしなくても占いに進めるように、上にもボタンを置く */}
                <div className={styles.ctaTop}>
                    <Link href="/" className={styles.ctaButton}>
                        {RANKING_MESSAGES.JOIN_BUTTON}
                    </Link>
                </div>

                {/* 今日の順位 */}
                <div className={styles.todayRank}>
                    {todayRanking ? (
                        <>
                            <div className={styles.todayRankLabel}>今日の順位</div>
                            <div className={styles.todayRankValue}>
                                {todayRanking.rank}
                                <span className={styles.statUnit}>位</span>
                            </div>
                            <p className={styles.lead}>{RANKING_MESSAGES.ZODIAC_TODAY_RANK(signName, todayRanking.rank)}</p>
                        </>
                    ) : (
                        <p className={styles.noData}>{RANKING_MESSAGES.ZODIAC_NO_DATA_TODAY(signName)}</p>
                    )}
                    <Link href="/ranking" className={styles.inlineLink}>
                        今日の12星座ランキングを見る →
                    </Link>
                </div>

                {/* 今月の成績 */}
                <h2 className={styles.sectionTitle}>📅 今月の{signName}</h2>
                {monthStats ? (
                    <>
                        <div className={styles.statTiles}>
                            <div className={styles.statTile}>
                                <div className={styles.statLabel}>平均順位</div>
                                <div className={styles.statValue}>
                                    {monthStats.averageRank.toFixed(1)}
                                    <span className={styles.statUnit}>位</span>
                                </div>
                            </div>
                            <div className={styles.statTile}>
                                <div className={styles.statLabel}>最高順位</div>
                                <div className={styles.statValue}>
                                    {monthStats.bestRank}
                                    <span className={styles.statUnit}>位</span>
                                </div>
                            </div>
                            <div className={styles.statTile}>
                                <div className={styles.statLabel}>1位の日数</div>
                                <div className={styles.statValue}>
                                    {monthStats.firstPlaceDays}
                                    <span className={styles.statUnit}>/ {monthStats.days}日</span>
                                </div>
                            </div>
                        </div>
                        <p className={styles.note}>{RANKING_MESSAGES.ZODIAC_MONTH_NOTE}</p>
                    </>
                ) : (
                    <p className={styles.noData}>{RANKING_MESSAGES.ZODIAC_NO_TREND}</p>
                )}

                {/* 直近30日の推移 */}
                <h2 className={styles.sectionTitle}>📈 直近{TREND_DAYS}日の順位の推移</h2>
                {recentRanks.length > 0 ? (
                    <>
                        <div className={styles.chartPanel}>
                            <RankTrendChart
                                dateKeys={trendDateKeys}
                                series={[{ name: signName, color: CHART_COLOR, values: trendRanks }]}
                            />
                        </div>
                        <p className={styles.note}>{RANKING_MESSAGES.ZODIAC_TREND_NOTE}</p>

                        <details className={styles.tableToggle}>
                            <summary>日ごとの順位を表で見る</summary>
                            <Table size="sm" hover responsive className={`${styles.dailyRankTable} mt-2`}>
                                <thead>
                                    <tr>
                                        <th>日付</th>
                                        <th>順位</th>
                                        <th>平均スコア</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentRanks.map((daily) => (
                                        <tr key={daily.dateKey}>
                                            <td>
                                                <Link href={daily.isToday ? "/ranking" : `/ranking/daily/${daily.dateKey}`}>
                                                    {daily.isToday ? "今日" : formatShortDate(daily.dateKey)}
                                                </Link>
                                            </td>
                                            <td>{daily.rank}位</td>
                                            <td>{(Math.round(daily.averageScore * 100) / 100).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </details>
                    </>
                ) : (
                    <p className={styles.noData}>{RANKING_MESSAGES.ZODIAC_NO_TREND}</p>
                )}

                <div className={styles.cta}>
                    <Link href="/" className={styles.ctaButton}>
                        {RANKING_MESSAGES.JOIN_BUTTON}
                    </Link>
                </div>

                <ZodiacLinks current={sign} />

                <section className={styles.about}>
                    <h2>このランキングについて</h2>
                    <p>{RANKING_MESSAGES.ABOUT_DETAIL}</p>
                </section>
            </div>
        </main>
    );
}
