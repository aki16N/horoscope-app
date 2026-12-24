import Table from "react-bootstrap/Table";
import Badge from "react-bootstrap/Badge";
import Link from "next/link";
import styles from "./RankingTable.module.css";
import { RankedAverageRanking } from "@/lib/ranking";
import { translateZodiacSign } from "@/lib/zodiac";

type Props = {
    // createCommonRanking() で順位を付けた星座別ランキング
    rankings: RankedAverageRanking[];
    // 「あなた」バッジを付けて強調する星座
    highlightZodiacSign?: string | null;
    // 前日からの順位の変化（プラスが上昇、null は前日のデータ無し）。指定すると「前日比」列を表示する
    rankChanges?: Record<string, number | null>;
};

// 順位の変化を「↑2」「↓1」「→」の形式にする
function formatRankChange(change: number | null | undefined): string {
    if (change === null || change === undefined) {
        return "-";
    }
    if (change > 0) {
        return `↑${change}`;
    }
    if (change < 0) {
        return `↓${-change}`;
    }
    return "→";
}

export default function RankingTable({ rankings, highlightZodiacSign = null, rankChanges }: Props) {
    return (
        <Table hover responsive className={styles.rankingTable}>
            <thead>
                <tr>
                    <th>順位</th>
                    <th>星座</th>
                    <th>平均順位</th>
                    <th>件数</th>
                    {rankChanges && <th>前日比</th>}
                </tr>
            </thead>

            <tbody>
                {rankings.map((ranking) => (
                    <tr
                        key={ranking.zodiacSign}
                        className={
                            ranking.zodiacSign === highlightZodiacSign
                                ? "table-warning"
                                : ""
                        }
                    >
                        <td>
                            {ranking.rank === 1 && "🥇"}
                            {ranking.rank === 2 && "🥈"}
                            {ranking.rank === 3 && "🥉"}
                            {ranking.rank >= 4 && ranking.rank}
                        </td>

                        <td>
                            <Link href={`/ranking/zodiac/${ranking.zodiacSign}`} className={styles.zodiacLink}>
                                {translateZodiacSign(ranking.zodiacSign)}
                            </Link>

                            {ranking.zodiacSign === highlightZodiacSign && (
                                <Badge bg="primary" className="ms-2">
                                    あなた
                                </Badge>
                            )}
                        </td>

                        {/* 行の星座と同じ要素の平均スコアを使う（並び順の一致を前提にしない） */}
                        <td>{Math.round(ranking.averageScore * 1000) / 1000}位</td>

                        <td>{ranking.count}</td>

                        {rankChanges && <td>{formatRankChange(rankChanges[ranking.zodiacSign])}</td>}
                    </tr>
                ))}
            </tbody>
        </Table>
    );
}
