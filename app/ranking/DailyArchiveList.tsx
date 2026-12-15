import Link from "next/link";
import styles from "./ranking.module.css";
import { formatJapaneseDate } from "@/lib/date";
import { translateZodiacSign } from "@/lib/zodiac";

type Props = {
    // 日付キーと、その日の1位の星座（同率1位は複数）
    dailyTopSigns: Map<string, string[]>;
};

// 日別ランキングへのリンク一覧（新しい日付が先）
export default function DailyArchiveList({ dailyTopSigns }: Props) {
    const dateKeys = [...dailyTopSigns.keys()].sort().reverse();

    return (
        <ul className={styles.dayList}>
            {dateKeys.map((dateKey) => (
                <li key={dateKey}>
                    <Link href={`/ranking/daily/${dateKey}`}>
                        {formatJapaneseDate(dateKey)}の星座ランキング
                        <span className={styles.dayListTop}>
                            1位：{(dailyTopSigns.get(dateKey) ?? []).map(translateZodiacSign).join("・")}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
