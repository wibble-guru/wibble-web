import type { Metadata } from "next";
import { firstBiteExamSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = firstBiteExamSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(imagePath),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "첫끼 특급을 운전하는 만두 차장과 네 가지 음식",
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

export default function FirstBiteExamPreviewGate({ searchParams }: PageProps<"/access/first-bite-exam">) {
  return <EntryGate searchParams={searchParams} gamePath={gamePath} />;
}
