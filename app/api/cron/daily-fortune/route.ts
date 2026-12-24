
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { saveRecentSnapshots } from "@/lib/snapshot";

export const dynamic = "force-dynamic";

function getJapanTodayRange() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);

  const year = Number(
    parts.find((part) => part.type === "year")?.value
  );
  const month = Number(
    parts.find((part) => part.type === "month")?.value
  );
  const day = Number(
    parts.find((part) => part.type === "day")?.value
  );

  // 日本時間の午前0時をUTCのDateに変換
  const start = new Date(
    Date.UTC(year, month - 1, day) - 9 * 60 * 60 * 1000
  );

  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  // 日本時間の1カ月前の午前0時をUTCのDateに変換
  // 前月に同じ日が無い場合（例: 3/31 → 2/31）は前月末日に丸める
  const lastDayOfPrevMonth = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();
  const oneMonthAgo = new Date(
    Date.UTC(year, month - 2, Math.min(day, lastDayOfPrevMonth)) -
      9 * 60 * 60 * 1000
  );

  return { start, end, oneMonthAgo };
}

export async function GET(request: Request) {
  // Cron専用のAPIを保護する
  const authHeader = request.headers.get("authorization");

  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401 }
    );
  }

  console.info("ダミーデータ作成");
  try {
    const { start, end, oneMonthAgo } = getJapanTodayRange();

    // ダミーユーザーを取得
    const dummyUsers = await prisma.user.findMany({
      where: {
        isDummy: true,
        zodiacSign: { not: null },
      },
      select: {
        id: true,
        zodiacSign: true,
      },
    });

    let createdCount = 0;
    let skippedCount = 0;

    for (const user of dummyUsers) {
      // 今日の結果がすでにあるか確認
      const existingRanking = await prisma.ranking.findFirst({
        where: {
          userId: user.id,
          createdAt: {
            gte: start,
            lt: end,
          },
        },
        select: { id: true },
      });

      if (existingRanking) {
        skippedCount++;
        continue;
      }

      // 1〜12のランダムなスコアを作成
      const score = Math.floor(Math.random() * 12) + 1;

      await prisma.ranking.create({
        data: {
          userId: user.id,
          score,
        },
      });

      createdCount++;
    }

    // 前日分のランキングを確定保存する（古いダミーデータを削除する前に行う）
    console.info("前日分のランキングを確定保存");
    const snapshotDates = await saveRecentSnapshots();

    // 確定したランキングを使う公開ページを、次のアクセス時に作り直す
    revalidatePath("/ranking");
    revalidatePath("/ranking/daily/[date]", "page");
    revalidatePath("/ranking/weekly");
    revalidatePath("/ranking/monthly/[month]", "page");
    revalidatePath("/ranking/zodiac/[sign]", "page");
    revalidatePath("/sitemap.xml");

    // 当日分のダミーデータ作成後、1カ月以上前のダミーユーザーのランキングを削除
    console.info("古いダミーデータ削除");
    const { count: deletedCount } = await prisma.ranking.deleteMany({
      where: {
        createdAt: {
          lt: oneMonthAgo,
        },
        user: {
          isDummy: true,
        },
      },
    });

    return NextResponse.json({
      success: true,
      createdCount,
      skippedCount,
      deletedCount,
      snapshotDates,
      totalDummyUsers: dummyUsers.length,
    });
  } catch (error) {
    console.error("Daily dummy fortune job failed:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
