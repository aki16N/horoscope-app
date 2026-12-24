"use client";

import styles from "./HoroscopeResult.module.css";
import { AverageRanking } from '@/types/ranking';
import Card from "react-bootstrap/Card";
import Link from "next/link";
import { createCommonRanking } from "@/lib/ranking";
import { translateZodiacSign } from "@/lib/zodiac";
import RankingPyramid from "./RankingPyramid";
import RankingTable from "./RankingTable";

type Props = {
    myRank: number
    zodiacSign: string | null
    averageRankings: AverageRanking[]
}

export default function HoroscopeResult({ myRank, zodiacSign, averageRankings }: Props) {
    const commonRanking = createCommonRanking(averageRankings);

    // 自分の星座の平均順位
    const myAverage = commonRanking.find(
        (ranking) => ranking.zodiacSign === zodiacSign
    );

    return (
        <section className={styles.resultMain}>
            <header className={styles.titleArea}>
                <h3 className="text-center mb-2">
                    今日の運勢
                </h3>
            </header>

            <section className={styles.resultBody}>
                {myAverage ? (
                    <>
                        <section className={styles.resultBar}>
                            <RankingPyramid
                                myMarker={{ myRank, myAverageRank: myAverage.rank }}
                            />
                        </section>

                        <section className={styles.averageMyRank}>
                            <Card className="bg-light mb-4">
                                <Card.Body>
                                    <div className="d-flex justify-content-around text-center">
                                        <div>
                                            <h6>{translateZodiacSign(zodiacSign)}の順位</h6>
                                            <h3>{myAverage.rank}位</h3>
                                        </div>

                                        <div>
                                            <h6>あなたの順位</h6>
                                            <h3>{myRank}位</h3>
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>
                        </section>
                    </>
                ) : (
                    <p className="text-center">
                        平均データがありません。
                    </p>
                )}

                <hr className="my-5" />

                <section className={styles.averageRank}>
                    <h4 className="mb-4 text-center">
                        🌟 星座別 平均順位ランキング
                    </h4>

                    <RankingTable rankings={commonRanking} highlightZodiacSign={zodiacSign} />
                </section>

                <div className="text-center mt-4 d-flex flex-wrap justify-content-center gap-2">
                    <Link href="/history" className="btn btn-outline-light">
                        📈 これまでの順位と星座の推移を見る
                    </Link>
                    {zodiacSign && (
                        <Link href={`/ranking/zodiac/${zodiacSign}`} className="btn btn-outline-light">
                            🔮 {translateZodiacSign(zodiacSign)}の順位の推移を見る
                        </Link>
                    )}
                </div>
            </section>
        </section>
    );
}
