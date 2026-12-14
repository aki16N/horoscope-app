// 星座キーと日本語名の対応
export const ZODIAC_SIGN_NAMES: Record<string, string> = {
    aries: "おひつじ座",
    taurus: "おうし座",
    gemini: "ふたご座",
    cancer: "かに座",
    leo: "しし座",
    virgo: "おとめ座",
    libra: "てんびん座",
    scorpius: "さそり座",
    sagittarius: "いて座",
    capricornus: "やぎ座",
    aquarius: "みずがめ座",
    pisces: "うお座",
};

// 星座キーと漢字表記の対応（SEO 用に、かな表記と併記して使う）
export const ZODIAC_SIGN_KANJI_NAMES: Record<string, string> = {
    aries: "牡羊座",
    taurus: "牡牛座",
    gemini: "双子座",
    cancer: "蟹座",
    leo: "獅子座",
    virgo: "乙女座",
    libra: "天秤座",
    scorpius: "蠍座",
    sagittarius: "射手座",
    capricornus: "山羊座",
    aquarius: "水瓶座",
    pisces: "魚座",
};

export const ZODIAC_SIGN_KEYS = Object.keys(ZODIAC_SIGN_NAMES);

// 既存の星座キーかどうか
export function isZodiacSignKey(value: string): boolean {
    return Object.hasOwn(ZODIAC_SIGN_NAMES, value);
}

export function translateZodiacSign(zodiacSign: string | null): string {
    if (!zodiacSign) {
        return "";
    }
    return ZODIAC_SIGN_NAMES[zodiacSign] ?? "";
}

// 「蠍座（さそり座）」の形式で星座名を返す
export function formatZodiacSignWithKanji(zodiacSign: string | null): string {
    if (!zodiacSign || !isZodiacSignKey(zodiacSign)) {
        return "";
    }
    return `${ZODIAC_SIGN_KANJI_NAMES[zodiacSign]}（${ZODIAC_SIGN_NAMES[zodiacSign]}）`;
}
