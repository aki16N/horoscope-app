import { AverageRanking } from "@/types/ranking";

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
