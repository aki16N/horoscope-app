import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.statistical-horoscope.com";

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
    },
  ];
}