import type { MetadataRoute } from "next";
import { getSnapshotDateKeys } from "@/lib/archiveQuery";
import { dateKeyToDbDate, getJapanTodayDateKey } from "@/lib/date";
import { ZODIAC_SIGN_KEYS } from "@/lib/zodiac";

// 日別アーカイブが毎日増えるので、1時間ごとに作り直す（Cron が前日分を確定したときにも作り直す）
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.statistical-horoscope.com";
  const dateKeys = await getSnapshotDateKeys();

  // 月別ページ：スナップショットがある月と今月
  const months = [...new Set([...dateKeys.map((key) => key.slice(0, 7)), getJapanTodayDateKey().slice(0, 7)])].sort();

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
    },
    {
      url: `${baseUrl}/ranking`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ranking/weekly`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    // 星座別ページ
    ...ZODIAC_SIGN_KEYS.map((sign) => ({
      url: `${baseUrl}/ranking/zodiac/${sign}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    {
      url: `${baseUrl}/ranking/popular`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.6,
    },
    ...months.map((month) => ({
      url: `${baseUrl}/ranking/monthly/${month}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    // 日別アーカイブは確定後に変わらないので、その日付を更新日にする
    ...dateKeys.map((dateKey) => ({
      url: `${baseUrl}/ranking/daily/${dateKey}`,
      lastModified: dateKeyToDbDate(dateKey),
      changeFrequency: "never" as const,
      priority: 0.5,
    })),
    {
      url: `${baseUrl}/history`,
      lastModified: new Date(),
    },
  ];
}
