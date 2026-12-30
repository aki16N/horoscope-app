"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./RankTrendChart.module.css";

export type RankSeries = {
    name: string;
    color: string;
    values: (number | null)[];
};

type Props = {
    dateKeys: string[];
    series: RankSeries[];
};

const HEIGHT = 300;
const BASE_MARGIN = { top: 16, right: 84, bottom: 32, left: 40 };
// 幅が狭いときは終端ラベルを省いて（凡例で見分ける）、その分グラフを広げる
const COMPACT_WIDTH = 480;
const COMPACT_MARGIN = { ...BASE_MARGIN, right: 16, left: 34 };
const Y_TICKS = [1, 3, 6, 9, 12];

// 「YYYY-MM-DD」を「M/D」に変換
function formatDate(dateKey: string) {
    const [, month, day] = dateKey.split("-").map(Number);
    return `${month}/${day}`;
}

// 値がある区間ごとに折れ線のパスを作る（欠損日は線を途切れさせる）
function buildPath(values: (number | null)[], x: (i: number) => number, y: (v: number) => number) {
    let path = "";
    let drawing = false;
    values.forEach((value, i) => {
        if (value === null) {
            drawing = false;
            return;
        }
        path += `${drawing ? "L" : "M"}${x(i)},${y(value)} `;
        drawing = true;
    });
    return path.trim();
}

export default function RankTrendChart({ dateKeys, series }: Props) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(640);
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);

    // コンテナ幅に合わせて描画する
    useEffect(() => {
        const element = wrapperRef.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => {
            setWidth(Math.max(200, entry.contentRect.width));
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const isCompact = width < COMPACT_WIDTH;
    const MARGIN = isCompact ? COMPACT_MARGIN : BASE_MARGIN;
    const plotWidth = width - MARGIN.left - MARGIN.right;
    const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
    const step = dateKeys.length > 1 ? plotWidth / (dateKeys.length - 1) : 0;
    const x = (i: number) => MARGIN.left + i * step;
    // 1位を上、12位を下に表示する
    const y = (rank: number) => MARGIN.top + ((rank - 1) / 11) * plotHeight;

    // X軸ラベルは7日表示なら毎日、30日表示ならおよそ7日おき（最終日は必ず表示）
    const labelEvery = dateKeys.length <= 7 ? 1 : isCompact ? 10 : 7;
    const xLabelIndexes = dateKeys
        .map((_, i) => i)
        .filter((i) => (dateKeys.length - 1 - i) % labelEvery === 0);

    // 線の終端ラベル（重なる場合は上下にずらす）
    const endLabels = series
        .map((s) => {
            const lastIndex = s.values.findLastIndex((v) => v !== null);
            if (lastIndex < 0) return null;
            return { name: s.name, y: y(s.values[lastIndex] as number) };
        })
        .filter((label): label is { name: string; y: number } => label !== null)
        .sort((a, b) => a.y - b.y);
    for (let i = 1; i < endLabels.length; i++) {
        if (endLabels[i].y - endLabels[i - 1].y < 16) {
            endLabels[i].y = endLabels[i - 1].y + 16;
        }
    }

    const handlePointerMove = (e: React.PointerEvent<SVGRectElement>) => {
        const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
        if (!rect || step === 0) return;
        const offsetX = e.clientX - rect.left;
        const index = Math.round((offsetX - MARGIN.left) / step);
        setHoverIndex(Math.min(dateKeys.length - 1, Math.max(0, index)));
    };

    const tooltipLeft = hoverIndex !== null ? x(hoverIndex) : 0;
    const tooltipOnLeft = tooltipLeft > width / 2;

    return (
        <div ref={wrapperRef} className={styles.wrapper}>
            {/* 凡例 */}
            <ul className={styles.legend}>
                {series.map((s) => (
                    <li key={s.name}>
                        <span className={styles.legendSwatch} style={{ background: s.color }} />
                        {s.name}
                    </li>
                ))}
            </ul>

            <svg
                width={width}
                height={HEIGHT}
                className={styles.svg}
                role="img"
                aria-label={`過去${dateKeys.length}日の順位の推移（1位が上）`}
            >
                {/* グリッドとY軸ラベル */}
                {Y_TICKS.map((rank) => (
                    <g key={rank}>
                        <line
                            x1={MARGIN.left}
                            x2={width - MARGIN.right}
                            y1={y(rank)}
                            y2={y(rank)}
                            className={styles.grid}
                        />
                        <text x={MARGIN.left - 8} y={y(rank)} className={styles.axisLabel} textAnchor="end" dominantBaseline="middle">
                            {rank}位
                        </text>
                    </g>
                ))}

                {/* X軸ラベル */}
                {xLabelIndexes.map((i) => (
                    <text key={i} x={x(i)} y={HEIGHT - 10} className={styles.axisLabel} textAnchor="middle">
                        {i === dateKeys.length - 1 ? "今日" : formatDate(dateKeys[i])}
                    </text>
                ))}

                {/* ホバー位置の縦線 */}
                {hoverIndex !== null && (
                    <line
                        x1={x(hoverIndex)}
                        x2={x(hoverIndex)}
                        y1={MARGIN.top}
                        y2={MARGIN.top + plotHeight}
                        className={styles.crosshair}
                    />
                )}

                {/* 折れ線とマーカー */}
                {series.map((s) => (
                    <g key={s.name}>
                        <path d={buildPath(s.values, x, y)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                        {s.values.map((value, i) =>
                            value === null ? null : (
                                <circle
                                    key={i}
                                    cx={x(i)}
                                    cy={y(value)}
                                    r={hoverIndex === i ? 5 : 4}
                                    fill={s.color}
                                    className={styles.marker}
                                />
                            )
                        )}
                    </g>
                ))}

                {/* 終端ラベル */}
                {!isCompact && endLabels.map((label) => (
                    <text
                        key={label.name}
                        x={width - MARGIN.right + 10}
                        y={label.y}
                        className={styles.endLabel}
                        dominantBaseline="middle"
                    >
                        {label.name}
                    </text>
                ))}

                {/* ホバー判定用の透明な領域 */}
                <rect
                    x={MARGIN.left - step / 2}
                    y={0}
                    width={plotWidth + step}
                    height={HEIGHT}
                    fill="transparent"
                    onPointerMove={handlePointerMove}
                    onPointerLeave={() => setHoverIndex(null)}
                />
            </svg>

            {/* ツールチップ */}
            {hoverIndex !== null && (
                <div
                    className={styles.tooltip}
                    style={{
                        top: MARGIN.top + 40,
                        left: tooltipOnLeft ? undefined : tooltipLeft + 12,
                        right: tooltipOnLeft ? width - tooltipLeft + 12 : undefined,
                    }}
                >
                    <div className={styles.tooltipDate}>{formatDate(dateKeys[hoverIndex])}</div>
                    {series.map((s) => (
                        <div key={s.name} className={styles.tooltipRow}>
                            <span className={styles.legendSwatch} style={{ background: s.color }} />
                            <span>{s.name}</span>
                            <strong>{s.values[hoverIndex] !== null ? `${s.values[hoverIndex]}位` : "—"}</strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
