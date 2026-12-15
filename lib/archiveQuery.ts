import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { RankedAverageRanking, createWeightedRanking } from "@/lib/ranking";
import { dateKeyToDbDate, dbDateToDateKey } from "@/lib/date";

// スナップショットの1行（日付は日付キーに変換済み）
export type SnapshotRow = RankedAverageRanking & {
    dateKey: string;
    participantCount: number;
};

// スナップショットがある日付キーの一覧（古い順）
export const getSnapshotDateKeys = cache(async (): Promise<string[]> => {
    const rows = await prisma.dailyZodiacRanking.findMany({
        select: { date: true },
        distinct: ["date"],
        orderBy: { date: "asc" },
    });
    return rows.map((row) => dbDateToDateKey(row.date));
});

// 指定した期間（両端を含む）のスナップショットを取得する
export const getSnapshotRows = cache(async (startKey: string, endKey: string): Promise<SnapshotRow[]> => {
    const rows = await prisma.dailyZodiacRanking.findMany({
        where: {
            date: {
                gte: dateKeyToDbDate(startKey),
                lte: dateKeyToDbDate(endKey),
            },
        },
        orderBy: [{ date: "asc" }, { rank: "asc" }, { averageScore: "asc" }],
    });

    return rows.map((row) => ({
        dateKey: dbDateToDateKey(row.date),
        zodiacSign: row.zodiacSign,
        averageScore: row.averageScore,
        count: row.count,
        rank: row.rank,
        participantCount: row.participantCount,
    }));
});

// 1日分のランキング（確定済みの順位をそのまま使う）
export async function getDailySnapshotRanking(dateKey: string) {
    const rows = await getSnapshotRows(dateKey, dateKey);
    return {
        rankings: rows as RankedAverageRanking[],
        participantCount: sumParticipants(rows),
    };
}

// 期間のランキング（件数で重み付けした平均スコアで順位を付け直す）
export function summarizePeriod(rows: SnapshotRow[]) {
    return {
        rankings: createWeightedRanking(rows),
        participantCount: sumParticipants(rows),
        dayCount: new Set(rows.map((row) => row.dateKey)).size,
    };
}

// 日付ごとの1位の星座（同率1位は全て）
export function getDailyTopSigns(rows: SnapshotRow[]): Map<string, string[]> {
    const topSigns = new Map<string, string[]>();
    for (const row of rows) {
        if (row.rank !== 1) {
            continue;
        }
        topSigns.set(row.dateKey, [...(topSigns.get(row.dateKey) ?? []), row.zodiacSign]);
    }
    return topSigns;
}

// ダミーを除いた参加人数の合計（期間の場合は延べ人数）
function sumParticipants(rows: SnapshotRow[]): number {
    return rows.reduce((sum, row) => sum + row.participantCount, 0);
}
