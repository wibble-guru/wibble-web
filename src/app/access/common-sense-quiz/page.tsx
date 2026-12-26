import type { Metadata } from "next";
import { commonSenseQuizSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = commonSenseQuizSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(imagePath),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "연필을 든 노란 책 캐릭터와 칠판에 적힌 이 정도는 기본 상식이지?",
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl(gamePath) },
  openGraph: {
    title,
    description,
    url: absoluteUrl(gamePath),
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    images: [sharePreviewImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [sharePreviewImage] },
  robots: { index: false, follow: false },
};

export default function CommonSenseQuizPreviewGate({ searchParams }: PageProps<"/access/common-sense-quiz">) {
  return <EntryGate searchParams={searchParams} gamePath={gamePath} />;
}
