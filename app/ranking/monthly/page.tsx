import { redirect } from "next/navigation";
import { getJapanTodayDateKey } from "@/lib/date";

// アクセスした時点の今月を求めるため、キャッシュせずに毎回判定する
export const dynamic = "force-dynamic";

// /ranking/monthly は今月のページへ移動する
export default function MonthlyRankingIndexPage() {
    redirect(`/ranking/monthly/${getJapanTodayDateKey().slice(0, 7)}`);
}
