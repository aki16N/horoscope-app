export const ERROR_MESSAGES = {
    // DB系
    DATABASE_CONNECTION_FAILED: "現在サービスに接続できません。\nしばらく時間をおいてから再度お試しください。",
    USER_CREATE_FAILED: "ユーザーの作成に失敗しました。",
    USER_NOT_FOUND: "ユーザーが見つかりませんでした。",
    GUEST_USER_NOT_FOUND: "ゲストユーザーが見つかりませんでした。",
    DUPLICATE_DATA: "入力された情報は既に登録されています。",
    DATA_NOT_FOUND: "対象のデータが見つかりませんでした。\n更新してもう一度お試しください。",
    DATABASE_ERROR: "処理中にエラーが発生しました。\nしばらく時間をおいてから再度お試しください。",

    UNEXPECTED_ERROR: "予期しないエラーが発生しました。",
} as const;

export const CONFIRM_MESSAGE = {
    CREATE_FORTUNE_AGAIN: "星座が変更されています。\n再度占うと前回の結果は失われますが、もう一度占いますか？",
} as const;

// 公開ランキングページの文言
export const RANKING_MESSAGES = {
    ABOUT_SHORT: "みんなのランダムスコアを集計した遊びのランキングです。",
    ABOUT_DETAIL:
        "占うと1〜12のスコアがランダムに決まり、その日に占った全員のスコアを星座ごとに平均して順位を付けています。参加者が少ない日でもランキングが空にならないよう、各星座1件ずつ自動で作るスコアも含めて集計しています。",
    JOIN_BUTTON: "✨ あなたも占ってランキングに参加する ✨",
    NO_DATA_TODAY: "まだ今日の集計データがありません。\nあなたが一番乗りで占ってみませんか？",
    TOP_SUMMARY_TODAY: (summary: string) => `今日の運勢ランキングは、${summary}です。`,
    TOP_SUMMARY_PAST: (period: string, summary: string) => `${period}の運勢ランキングは、${summary}でした。`,
    TOP_SUMMARY_CURRENT: (period: string, summary: string) => `${period}の運勢ランキングは、ここまで${summary}です。`,
    PARTICIPANTS_TODAY: (count: number) => `本日の参加者：${count}人`,
    UPDATED_AT: (time: string) => `${time}時点の集計（5分ごとに更新）`,
    TOP3_TITLE: "今日の星座ランキング TOP3",
    SEE_ALL_RANKING: "12星座の順位をすべて見る →",
    ARCHIVE_NOTE: "日別・週別・月別のランキングは、毎日0時（日本時間）に確定した前日までの集計結果から作っています。",
    PARTICIPANTS_DAY: (count: number) => `参加者：${count}人`,
    PARTICIPANTS_PERIOD: (count: number) => `延べ参加者：${count}人`,
    NO_DATA_MONTH: "この月の確定したランキングはまだありません。\n明日の0時以降に、今日までの結果が反映されます。",
    NO_DATA_WEEK: "直近7日間の確定したランキングはまだありません。",
    ZODIAC_LINKS_TITLE: "🔮 12星座別のランキング",
    POPULAR_LINK: "👥 参加者が多い星座を見る →",
    // 星座別ページ
    ZODIAC_TODAY_RANK: (signName: string, rank: number) => `今日の${signName}は、12星座中${rank}位です。`,
    ZODIAC_NO_DATA_TODAY: (signName: string) => `今日の${signName}の集計データはまだありません。`,
    ZODIAC_TREND_NOTE: "過去の日は毎日0時（日本時間）に確定した順位、最終日は今日の途中経過です。上にいくほど上位です。",
    ZODIAC_NO_TREND: "まだ順位の記録がありません。",
    ZODIAC_MONTH_NOTE: "今月の平均順位は、今月の各日の順位（今日は途中経過）を平均したものです。",
    // 人気の星座ページ
    POPULAR_LEAD: (days: number) => `直近${days}日間に占った人の数を星座ごとに数えたランキングです。運勢の良し悪しとは関係ありません。`,
    POPULAR_TOTAL: (count: number) => `直近30日間の参加者：${count}人`,
    POPULAR_NO_DATA: "まだ参加者のデータがありません。",
    POPULAR_NOTE:
        "同じ人が何日占っても1人として数えています。星座は各ユーザーが現在選んでいる星座で数え、ランキング用に自動で作るスコアは含めていません。",
} as const;