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

export const ZODIAC_SIGN_KEYS = Object.keys(ZODIAC_SIGN_NAMES);

export function translateZodiacSign(zodiacSign: string | null): string {
    if (!zodiacSign) {
        return "";
    }
    return ZODIAC_SIGN_NAMES[zodiacSign] ?? "";
}
