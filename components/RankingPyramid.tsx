import styles from "./RankingPyramid.module.css";
import { RankedAverageRanking } from "@/lib/ranking";
import { translateZodiacSign } from "@/lib/zodiac";

type Props = {
    // 結果ページ用：あなたのマーカー（星座の平均順位の段の中で、さらに自分のスコアで12分割した位置に置く）
    myMarker?: {
        myRank: number;
        myAverageRank: number;
    };
    // 公開ランキング用：各段の右側に星座名を表示する（平均スコアの昇順）
    rankings?: RankedAverageRanking[];
};

const PYRAMID_TOP = 20;
const PYRAMID_HEIGHT = 360;
const PYRAMID_CENTER_X = 160;
const PYRAMID_HALF_WIDTH = 170;

// 段（1〜12）の中央のY座標
const getTierCenterY = (tier: number) =>
    PYRAMID_TOP + (PYRAMID_HEIGHT * (tier - 0.5)) / 12;

const getPyramidSvgPosition = (rank: number, myAverageRank: number) => {
    const averageRankTop = ((myAverageRank - 1) / 12) * PYRAMID_HEIGHT;

    return PYRAMID_TOP + averageRankTop + (rank - 1) * PYRAMID_HEIGHT / 12 / 12;
};

const createStarPoints = (
    cx: number,
    cy: number,
    outerRadius: number,
    innerRadius: number
) => {
    const points: string[] = [];

    for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (Math.PI * i) / 5;

        const radius =
            i % 2 === 0
                ? outerRadius
                : innerRadius;

        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;

        points.push(`${x},${y}`);
    }

    return points.join(" ");
};

export default function RankingPyramid({ myMarker, rankings }: Props) {
    // 星座名を右側に並べる場合は、その分だけ横幅を広げる
    const viewBox = rankings ? "-40 0 470 400" : "-40 0 400 400";

    return (
        <div className={styles.rankingPyramid}>
            <div className={rankings ? styles.pyramidWide : styles.pyramid}>
                <svg
                    viewBox={viewBox}
                    className={styles.pyramidSvg}
                    role="img"
                    aria-label={rankings ? "12星座の今日の順位を表したピラミッド" : "あなたの今日の順位を表したピラミッド"}
                >
                    <defs>
                        {/* ピラミッドのグラデーション */}
                        <linearGradient
                            id="pyramidGradient"
                            x1="0%"
                            y1="0%"
                            x2="0%"
                            y2="100%"
                        >
                            <stop offset="0%" stopColor="#ff3324" />
                            <stop offset="35%" stopColor="#ffc107" />
                            <stop offset="65%" stopColor="#38ff31" />
                            <stop offset="100%" stopColor="#2735b9" />
                        </linearGradient>
                    </defs>

                    {/* ピラミッド本体 */}
                    <polygon
                        points="160,20 330,380 -10,380"
                        fill="url(#pyramidGradient)"
                        stroke="#ffffff"
                        strokeWidth="4"
                        strokeLinejoin="round"
                    />

                    {/* 11本の順位区切り線 */}
                    {Array.from({ length: 11 }, (_, i) => {
                        const rank = i + 1;

                        // ピラミッド上のY座標
                        const y = PYRAMID_TOP + (PYRAMID_HEIGHT * rank) / 12;

                        // ピラミッドの斜辺に合わせてX座標を計算
                        const halfWidth = (PYRAMID_HALF_WIDTH * rank) / 12;

                        return (
                            <line
                                key={rank}
                                x1={PYRAMID_CENTER_X - halfWidth}
                                y1={y}
                                x2={PYRAMID_CENTER_X + halfWidth}
                                y2={y}
                                stroke="rgba(255, 255, 255, 0.75)"
                                strokeWidth="1.5"
                            />
                        );
                    })}

                    {/* あなたのマーカー */}
                    {myMarker && (
                        <>
                            <polygon
                                points={createStarPoints(
                                    PYRAMID_CENTER_X,
                                    getPyramidSvgPosition(myMarker.myRank, myMarker.myAverageRank),
                                    9,
                                    4
                                )}
                                fill="#ffc107"
                                stroke="#ffffff"
                                strokeWidth="2"
                            />
                            {/* あなたのラベル */}
                            <text
                                x="175"
                                y={getPyramidSvgPosition(myMarker.myRank, myMarker.myAverageRank)}
                                textAnchor="start"
                                dominantBaseline="middle"
                                fill="#ffffff"
                                fontSize="14"
                                fontWeight="bold"
                                stroke="#000000"
                                strokeWidth="1"
                                paintOrder="stroke"
                            >
                                あなた
                            </text>
                        </>
                    )}

                    {/* 左側の順位 */}
                    {Array.from({ length: 12 }, (_, i) => {
                        const tier = i + 1;
                        const y = getTierCenterY(tier);

                        // ピラミッド左斜辺上のX座標から、少し左へ離す
                        const x = PYRAMID_CENTER_X - (PYRAMID_HALF_WIDTH * (y - PYRAMID_TOP)) / PYRAMID_HEIGHT - 18;

                        // 公開ランキングでは同率を反映した順位を表示する（星座が無い段は空欄）
                        const label = rankings ? rankings[i]?.rank ?? "" : tier;

                        return (
                            <text
                                key={tier}
                                x={x}
                                y={y}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#ffffff"
                                fontSize="14"
                                fontWeight="bold"
                            >
                                {label}
                            </text>
                        );
                    })}

                    {/* 右側の星座名（同率の場合も並び順で1段ずつ置く） */}
                    {rankings?.slice(0, 12).map((ranking, i) => {
                        const y = getTierCenterY(i + 1);
                        const x = PYRAMID_CENTER_X + (PYRAMID_HALF_WIDTH * (y - PYRAMID_TOP)) / PYRAMID_HEIGHT + 12;

                        return (
                            <text
                                key={ranking.zodiacSign}
                                x={x}
                                y={y}
                                textAnchor="start"
                                dominantBaseline="middle"
                                fill="#ffffff"
                                fontSize="14"
                                fontWeight="bold"
                            >
                                {translateZodiacSign(ranking.zodiacSign)}
                            </text>
                        );
                    })}
                </svg>
            </div>
        </div>
    );
}
