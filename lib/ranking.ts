import { AverageRanking } from "@/types/ranking";
import { formatZodiacSignWithKanji } from "@/lib/zodiac";

// 履歴ページで切り替えられる集計期間（日数）
export const HISTORY_PERIODS = [7, 30] as const;
export type HistoryPeriod = (typeof HISTORY_PERIODS)[number];

export type RankedAverageRanking = AverageRanking & {
    rank: number;
};

// 平均スコアの昇順で順位を付ける（同値は同順位: 1, 1, 3 ...）
export function createCommonRanking(averageRankings: AverageRanking[]): RankedAverageRanking[] {
    const sortedRankings = [...averageRankings].sort(
        (a, b) => a.averageScore - b.averageScore
    );

    const commonRanking: RankedAverageRanking[] = [];
    let currentRank = 1;

    for (let i = 0; i < sortedRankings.length; i++) {
        if (i > 0 && sortedRankings[i].averageScore !== sortedRankings[i - 1].averageScore) {
            currentRank = i + 1;
        }

        commonRanking.push({
            ...sortedRankings[i],
            rank: currentRank,
        });
    }

    return commonRanking;
}

// 複数日分の星座別平均スコアを、件数で重み付けして平均し、順位を付ける
// （履歴ページの期間別ランキングと、週別・月別のアーカイブで共通）
export function createWeightedRanking(rows: AverageRanking[]): RankedAverageRanking[] {
    const totals = new Map<string, { scoreSum: number; count: number }>();
    for (const row of rows) {
        const total = totals.get(row.zodiacSign) ?? { scoreSum: 0, count: 0 };
        total.scoreSum += row.averageScore * row.count;
        total.count += row.count;
        totals.set(row.zodiacSign, total);
    }

    const averages: AverageRanking[] = [...totals.entries()].map(([zodiacSign, total]) => ({
        zodiacSign,
        averageScore: total.scoreSum / total.count,
        count: total.count,
    }));
    return createCommonRanking(averages);
}

// 上位3星座を「1位が獅子座（しし座）、2位が…」の文にする
export function createTopSummary(rankings: RankedAverageRanking[]): string {
    return rankings
        .filter((ranking) => ranking.rank <= 3)
        .map((ranking) => `${ranking.rank}位が${formatZodiacSignWithKanji(ranking.zodiacSign)}`)
        .join("、");
}
