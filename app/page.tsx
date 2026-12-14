import { getTodayFortune } from "@/actions/getTodayFortune";
import { authOptions } from "@/auth/authOption";
import MainForm from "@/components/MainForm";
import { prisma } from "@/lib/prisma";
import { getCachedTodayTopRankings } from "@/lib/rankingQuery";
import { getServerSession } from "next-auth";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

export default async function Home() {
  // 予期しない例外は error.tsx で表示される
  let userId: string | null = null;
  let zodiacSignOfUser: string | null = null;
  const session = await getServerSession(authOptions);
  if (session) {
    userId = session.user.id;
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      }
    });

    if (!user) {
      notFound();
    }

    zodiacSignOfUser = user.zodiacSign;

    // セッションがなかった場合、ゲストユーザーを取得
  } else {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get("guestToken")?.value;
    if (guestToken) {
      const guestUser = await prisma.user.findUnique({
        where: {
          guestToken,
        }
      });

      if (!guestUser) {
        notFound();
      }

      userId = guestUser.id;
      zodiacSignOfUser = guestUser.zodiacSign;
    }
  }

  // 今日の占い結果を取得（まだ占っていなければ null のまま「占う」ボタンを表示する）
  let todayRanking = null;
  if (userId) {
    todayRanking = await getTodayFortune(userId);
  }

  // 今日の上位3星座（全ユーザー共通なので、データだけキャッシュする）
  const todayTopRankings = await getCachedTodayTopRankings();

  return (
    <div>
      <MainForm todayRanking={todayRanking} zodiacSignOfUser={zodiacSignOfUser} todayTopRankings={todayTopRankings} />
    </div>
  );
}
