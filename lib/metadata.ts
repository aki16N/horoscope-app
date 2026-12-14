import type { Metadata } from "next";

export const SITE_NAME = "統計的星座占い";
const OGP_IMAGE = {
  url: "/images/ogp.png",
  width: 1200,
  height: 630,
  alt: SITE_NAME,
};

type PageMetadataInput = {
  title: string;
  description: string;
  // canonical にするパス（例: "/ranking"）
  path: string;
};

// 公開ページ用のメタデータ（canonical・OGP・X カード）を作る
// openGraph はレイアウトの値と浅くマージされるため、画像なども含めて指定し直す
export function createPageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      images: [OGP_IMAGE],
      locale: "ja_JP",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OGP_IMAGE.url],
    },
  };
}
