import Table from "react-bootstrap/Table";
import Badge from "react-bootstrap/Badge";
import styles from "./RankingTable.module.css";
import { RankedAverageRanking } from "@/lib/ranking";
import { translateZodiacSign } from "@/lib/zodiac";

type Props = {
    // createCommonRanking() で順位を付けた星座別ランキング
    rankings: RankedAverageRanking[];
    // 「あなた」バッジを付けて強調する星座
    highlightZodiacSign?: string | null;
};

export default function RankingTable({ rankings, highlightZodiacSign = null }: Props) {
    return (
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
                            {translateZodiacSign(ranking.zodiacSign)}

                            {ranking.zodiacSign === highlightZodiacSign && (
                                <Badge bg="primary" className="ms-2">
                                    あなた
                                </Badge>
                            )}
                        </td>

                        {/* 行の星座と同じ要素の平均スコアを使う（並び順の一致を前提にしない） */}
                        <td>{Math.round(ranking.averageScore * 1000) / 1000}位</td>

                        <td>{ranking.count}</td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );
}
