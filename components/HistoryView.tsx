"use client";

import { useState } from "react";
import Link from "next/link";
import Form from "react-bootstrap/Form";
import Table from "react-bootstrap/Table";
import Badge from "react-bootstrap/Badge";
import styles from "./HistoryView.module.css";
import RankTrendChart, { RankSeries } from "./RankTrendChart";
import { HISTORY_PERIODS, HistoryPeriod, RankedAverageRanking } from "@/lib/ranking";
import { ZODIAC_SIGN_KEYS, translateZodiacSign } from "@/lib/zodiac";
import { MonthlyStats } from "@/types/ranking";

// 暗い背景で見分けやすいことを確認済みの配色
const MY_COLOR = "#c08f00";
const ZODIAC_COLOR = "#5a86f0";

type Props = {
    hasUser: boolean;
    zodiacSign: string | null;
    dateKeys: string[];
    myScores: (number | null)[];
    zodiacDailyRanks: Record<string, (number | null)[]>;
    rankingsByPeriod: Record<HistoryPeriod, RankedAverageRanking[]>;
    monthlyStats: MonthlyStats;
};

// 集計期間の切り替えボタン
function PeriodToggle({ value, onChange, label }: {
    value: HistoryPeriod;
    onChange: (period: HistoryPeriod) => void;
    label: string;
}) {
    return (
        <div className="btn-group btn-group-sm" role="group" aria-label={label}>
            {HISTORY_PERIODS.map((period) => (
                <button
                    key={period}
                    type="button"
                    className={`btn ${period === value ? "btn-light" : "btn-outline-light"}`}
                    aria-pressed={period === value}
                    onClick={() => onChange(period)}
                >
                    {period}日
                </button>
            ))}
        </div>
    );
}

function formatDate(dateKey: string) {
    const [, month, day] = dateKey.split("-").map(Number);
    return `${month}/${day}`;
}

export default function HistoryView({
    hasUser,
    zodiacSign,
    dateKeys,
    myScores,
    zodiacDailyRanks,
    rankingsByPeriod,
    monthlyStats,
}: Props) {
    const [chartPeriod, setChartPeriod] = useState<HistoryPeriod>(30);
    const [rankingPeriod, setRankingPeriod] = useState<HistoryPeriod>(7);
    const [selectedSign, setSelectedSign] = useState(
        zodiacSign ?? rankingsByPeriod[7][0]?.zodiacSign ?? ZODIAC_SIGN_KEYS[0]
    );

    // 選んだ期間の分だけ表示する（配列の末尾が今日）
    const chartDateKeys = dateKeys.slice(-chartPeriod);
    const chartMyScores = myScores.slice(-chartPeriod);
    const chartZodiacRanks = (zodiacDailyRanks[selectedSign] ?? []).slice(-chartPeriod);

    const hasMyHistory = chartMyScores.some((score) => score !== null);
    const selectedSignName = translateZodiacSign(selectedSign);

    const series: RankSeries[] = [
        ...(hasMyHistory ? [{ name: "あなた", color: MY_COLOR, values: chartMyScores }] : []),
        { name: selectedSignName, color: ZODIAC_COLOR, values: chartZodiacRanks },
    ];

    const periodRanking = rankingsByPeriod[rankingPeriod];
    const myPeriodRanking = periodRanking.find((item) => item.zodiacSign === zodiacSign);

    return (
        <section className={styles.main}>
            <h3 className="text-center mb-4">📈 順位の履歴と星座の推移</h3>

            {/* 今月のあなたの成績 */}
            <section className={styles.section}>
                <h5 className={styles.sectionTitle}>今月のあなた</h5>
                {hasUser && monthlyStats.count > 0 ? (
                    <div className={styles.stats}>
                        <div className={styles.statTile}>
                            <div className={styles.statLabel}>平均順位</div>
                            <div className={styles.statValue}>
                                {(Math.round((monthlyStats.averageScore ?? 0) * 10) / 10).toFixed(1)}
                                <span className={styles.statUnit}>位</span>
                            </div>
                        </div>
                        <div className={styles.statTile}>
                            <div className={styles.statLabel}>最高順位</div>
                            <div className={styles.statValue}>
                                {monthlyStats.bestScore}
                                <span className={styles.statUnit}>位</span>
                            </div>
                        </div>
                        <div className={styles.statTile}>
                            <div className={styles.statLabel}>占った日数</div>
                            <div className={styles.statValue}>
                                {monthlyStats.count}
                                <span className={styles.statUnit}>日</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className={styles.empty}>
                        <p className="mb-3">今月の占い結果はまだありません。</p>
                        <Link href="/" className="btn btn-warning">
                            ✨ 今日の運勢を占う ✨
                        </Link>
                    </div>
                )}
            </section>

            {/* 過去30日の推移 */}
            <section className={styles.section}>
                <div className={styles.chartHeader}>
                    <h5 className={styles.sectionTitle}>過去{chartPeriod}日の順位</h5>
                    <div className={styles.controls}>
                        <PeriodToggle value={chartPeriod} onChange={setChartPeriod} label="グラフの表示期間" />
                        <Form.Select
                        size="sm"
                        className={styles.signSelect}
                        value={selectedSign}
                        onChange={(e) => setSelectedSign(e.target.value)}
                        aria-label="推移を表示する星座"
                    >
                        {ZODIAC_SIGN_KEYS.map((key) => (
                            <option key={key} value={key}>
                                {translateZodiacSign(key)}
                                {key === zodiacSign ? "（あなた）" : ""}
                            </option>
                        ))}
                        </Form.Select>
                    </div>
                </div>
                <p className={styles.note}>
                    {hasMyHistory ? "あなたの順位と、" : ""}
                    {selectedSignName}の日ごとの順位（12星座中）です。上にいくほど好調です。
                    <Link href={`/ranking/zodiac/${selectedSign}`} className="ms-2">
                        {selectedSignName}のランキングページへ →
                    </Link>
                </p>

                <div className={styles.chartPanel}>
                    <RankTrendChart dateKeys={chartDateKeys} series={series} />
                </div>

                {/* 表形式でも確認できるようにする */}
                <details className={styles.tableToggle}>
                    <summary>表で見る</summary>
                    <Table size="sm" responsive className={`${styles.table} mt-2`}>
                        <thead>
                            <tr>
                                <th>日付</th>
                                {series.map((s) => (
                                    <th key={s.name}>{s.name}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {[...chartDateKeys].reverse().map((dateKey) => {
                                const index = chartDateKeys.indexOf(dateKey);
                                return (
                                    <tr key={dateKey}>
                                        <td>{formatDate(dateKey)}</td>
                                        {series.map((s) => (
                                            <td key={s.name}>
                                                {s.values[index] != null ? `${s.values[index]}位` : "—"}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </Table>
                </details>
            </section>

            {/* 直近7日の星座ランキング */}
            <section className={styles.section}>
                <div className={styles.chartHeader}>
                    <h5 className={styles.sectionTitle}>🌟 直近{rankingPeriod}日間の星座ランキング</h5>
                    <PeriodToggle value={rankingPeriod} onChange={setRankingPeriod} label="ランキングの集計期間" />
                </div>
                {myPeriodRanking && (
                    <p className={styles.note}>
                        直近{rankingPeriod}日間の{translateZodiacSign(zodiacSign)}は、12星座中
                        <strong className={styles.highlight}> {myPeriodRanking.rank}位 </strong>
                        です。
                    </p>
                )}
                {periodRanking.length > 0 ? (
                    <Table hover responsive className={styles.rankingTable}>
                        <thead>
                            <tr>
                                <th>順位</th>
                                <th>星座</th>
                                <th>平均順位</th>
                                <th>件数</th>
                            </tr>
                        </thead>
                        <tbody>
                            {periodRanking.map((ranking) => (
                                <tr
                                    key={ranking.zodiacSign}
                                    className={ranking.zodiacSign === zodiacSign ? "table-warning" : ""}
                                >
                                    <td>
                                        {ranking.rank === 1 && "🥇"}
                                        {ranking.rank === 2 && "🥈"}
                                        {ranking.rank === 3 && "🥉"}
                                        {ranking.rank >= 4 && ranking.rank}
                                    </td>
                                    <td>
                                        {translateZodiacSign(ranking.zodiacSign)}
                                        {ranking.zodiacSign === zodiacSign && (
                                            <Badge bg="primary" className="ms-2">
                                                あなた
                                            </Badge>
                                        )}
                                    </td>
                                    <td>{(Math.round(ranking.averageScore * 100) / 100).toFixed(2)}位</td>
                                    <td>{ranking.count}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                ) : (
                    <p className="text-center">集計データがありません。</p>
                )}
            </section>
        </section>
    );
}
