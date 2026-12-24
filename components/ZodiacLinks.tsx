import Link from "next/link";
import styles from "./ZodiacLinks.module.css";
import { ZODIAC_SIGN_KEYS, ZODIAC_SIGN_KANJI_NAMES, translateZodiacSign } from "@/lib/zodiac";
import { RANKING_MESSAGES } from "@/lib/message";

type Props = {
    // 今いる星座ページの星座（強調表示する）
    current?: string;
};

// 12星座別ページと人気の星座ページへのリンク（公開ランキングページの下部に置く）
export default function ZodiacLinks({ current }: Props) {
    return (
        <nav className={styles.wrapper} aria-label="12星座別のランキング">
            <h2 className={styles.title}>{RANKING_MESSAGES.ZODIAC_LINKS_TITLE}</h2>
            <ul className={styles.list}>
                {ZODIAC_SIGN_KEYS.map((key) => (
                    <li key={key}>
                        <Link
                            href={`/ranking/zodiac/${key}`}
                            className={`${styles.link} ${key === current ? styles.active : ""}`}
                            aria-current={key === current ? "page" : undefined}
                        >
                            <span className={styles.kanji}>{ZODIAC_SIGN_KANJI_NAMES[key]}</span>
                            <span className={styles.kana}>{translateZodiacSign(key)}</span>
                        </Link>
                    </li>
                ))}
            </ul>
            <p className={styles.popular}>
                <Link href="/ranking/popular">{RANKING_MESSAGES.POPULAR_LINK}</Link>
            </p>
        </nav>
    );
}
