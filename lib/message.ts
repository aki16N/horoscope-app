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
    PARTICIPANTS_TODAY: (count: number) => `本日の参加者：${count}人`,
    UPDATED_AT: (time: string) => `${time}時点の集計（5分ごとに更新）`,
    TOP3_TITLE: "今日の星座ランキング TOP3",
    SEE_ALL_RANKING: "12星座の順位をすべて見る →",
} as const;