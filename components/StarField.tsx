"use client";

import { useSyncExternalStore } from "react";
import styles from "./StarField.module.css";

type Star = {
    id: number;
    left: number;
    top: number;
};

// 星の配置はランダムなので、サーバーとブラウザで表示がずれないようにブラウザ側でだけ作る
let cachedStars: Star[] | null = null;
const noStars: Star[] = [];

function getStars(): Star[] {
    if (!cachedStars) {
        cachedStars = Array.from(
            { length: 80 },
            (_, i) => ({
                id: i,
                left: Math.random() * 100,
                top: Math.random() * 100,
            })
        );
    }
    return cachedStars;
}

// 外部の変化を購読する必要はないので何もしない
function subscribe() {
    return () => {};
}

export default function StarField() {
    // サーバー描画時は星なし、ブラウザでの表示後にランダムな星を表示する
    const stars = useSyncExternalStore(subscribe, getStars, () => noStars);

    return (
        <div className={styles.field}>
            {stars.map((star) => (
                <span
                    key={star.id}
                    className={styles.star}
                    style={{
                        left: `${star.left}%`,
                        top: `${star.top}%`,
                    }}
                />
            ))}
        </div>
    );
}
