"use client";

import { useState } from "react";
import Link from "next/link";
import Form from "react-bootstrap/Form";
import Table from "react-bootstrap/Table";
import Badge from "react-bootstrap/Badge";
import styles from "./HistoryView.module.css";
import RankTrendChart, { RankSeries } from "./RankTrendChart";
import { RankedAverageRanking } from "@/lib/ranking";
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
    weeklyRanking: RankedAverageRanking[];
    monthlyStats: MonthlyStats;
};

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
    weeklyRanking,
    monthlyStats,
}: Props) {
    const [selectedSign, setSelectedSign] = useState(
        zodiacSign ?? weeklyRanking[0]?.zodiacSign ?? ZODIAC_SIGN_KEYS[0]
    );

    const hasMyHistory = myScores.some((score) => score !== null);
    const selectedSignName = translateZodiacSign(selectedSign);

    const series: RankSeries[] = [
        ...(hasMyHistory ? [{ name: "あなた", color: MY_COLOR, values: myScores }] : []),
        { name: selectedSignName, color: ZODIAC_COLOR, values: zodiacDailyRanks[selectedSign] ?? [] },
    ];

    const myWeekly = weeklyRanking.find((ranking) => ranking.zodiacSign === zodiacSign);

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
                    <h5 className={styles.sectionTitle}>過去30日の順位</h5>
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
                <p className={styles.note}>
                    {hasMyHistory ? "あなたの順位と、" : ""}
                    {selectedSignName}の日ごとの順位（12星座中）です。上にいくほど好調です。
                </p>

                <div className={styles.chartPanel}>
                    <RankTrendChart dateKeys={dateKeys} series={series} />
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
                            {[...dateKeys].reverse().map((dateKey) => {
                                const index = dateKeys.indexOf(dateKey);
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
                <h5 className={styles.sectionTitle}>🌟 直近7日間の星座ランキング</h5>
                {myWeekly && (
                    <p className={styles.note}>
                        この1週間の{translateZodiacSign(zodiacSign)}は、12星座中
                        <strong className={styles.highlight}> {myWeekly.rank}位 </strong>
                        です。
                    </p>
                )}
                {weeklyRanking.length > 0 ? (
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
                            {weeklyRanking.map((ranking) => (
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
