import Link from "next/link";
import styles from "./RankingNav.module.css";
import { addDaysToDateKey, getJapanTodayDateKey } from "@/lib/date";

export type RankingNavItem = "today" | "yesterday" | "weekly" | "monthly";

type Props = {
    // 今いるページ（強調表示する）
    current?: RankingNavItem;
};

// 公開ランキングページ同士をつなぐリンク（今日・昨日・今週・今月）
export default function RankingNav({ current }: Props) {
    const todayKey = getJapanTodayDateKey();
    const items: { key: RankingNavItem; label: string; href: string }[] = [
        { key: "today", label: "今日", href: "/ranking" },
        { key: "yesterday", label: "昨日", href: `/ranking/daily/${addDaysToDateKey(todayKey, -1)}` },
        { key: "weekly", label: "今週", href: "/ranking/weekly" },
        { key: "monthly", label: "今月", href: `/ranking/monthly/${todayKey.slice(0, 7)}` },
    ];

    return (
        <nav className={styles.nav} aria-label="ランキングの期間">
            {items.map((item) => (
                <Link
                    key={item.key}
                    href={item.href}
                    className={`${styles.link} ${item.key === current ? styles.active : ""}`}
                    aria-current={item.key === current ? "page" : undefined}
                >
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}
