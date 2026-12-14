export function getJapanTodayRange() {
    const now = new Date();

    const formatter = new Intl.DateTimeFormat(
        "ja-JP",
        {
            timeZone: "Asia/Tokyo",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }
    );

    const parts = formatter.formatToParts(now);
    const year = Number(
        parts.find(p => p.type === "year")?.value
    );
    const month = Number(
        parts.find(p => p.type === "month")?.value
    );
    const day = Number(
        parts.find(p => p.type === "day")?.value
    );

    const startOfToday = new Date(
        Date.UTC(
            year,
            month - 1,
            day,
            -9
        )
    );

    const startOfTommorow = new Date(
        startOfToday.getTime() + 24 * 60 * 60 * 1000
    );

    return {
        startOfToday,
        startOfTommorow,
    };
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// 日時を日本時間の日付キー（YYYY-MM-DD）に変換する
export function toJapanDateKey(date: Date): string {
    return new Date(date.getTime() + JST_OFFSET_MS).toISOString().slice(0, 10);
}

// 今日を含む直近days日分（日本時間）の開始日時と日付キー一覧を返す
export function getJapanRecentDays(days: number) {
    const { startOfToday } = getJapanTodayRange();
    const start = new Date(startOfToday.getTime() - (days - 1) * ONE_DAY_MS);

    const dateKeys = Array.from({ length: days }, (_, i) =>
        toJapanDateKey(new Date(start.getTime() + i * ONE_DAY_MS))
    );

    return { start, dateKeys };
}

// 今月1日の午前0時（日本時間）をUTCのDateで返す
export function getJapanStartOfMonth(): Date {
    const { startOfToday } = getJapanTodayRange();
    const todayKey = toJapanDateKey(startOfToday);
    const [year, month] = todayKey.split("-").map(Number);

    return new Date(Date.UTC(year, month - 1, 1) - JST_OFFSET_MS);
}

// 今日（日本時間）の日付キー（YYYY-MM-DD）を返す
export function getJapanTodayDateKey(): string {
    return toJapanDateKey(getJapanTodayRange().startOfToday);
}

// 日付キー（YYYY-MM-DD）を「2026年12月14日」の形式に変換する
export function formatJapaneseDate(dateKey: string): string {
    const [year, month, day] = dateKey.split("-").map(Number);
    return `${year}年${month}月${day}日`;
}

// 日時を日本時間の「HH:MM」に変換する
export function formatJapanTime(date: Date): string {
    return new Date(date.getTime() + JST_OFFSET_MS).toISOString().slice(11, 16);
}
