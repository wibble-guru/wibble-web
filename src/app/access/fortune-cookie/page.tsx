import type { Metadata } from "next";
import { fortuneCookieSharePreview } from "@/lib/share-preview";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { EntryGate } from "../EntryGate";

const { gamePath, imagePath, title, description } = fortuneCookieSharePreview;
const sharePreviewImage = {
  url: absoluteUrl(imagePath),
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "포춘쿠키와 위블 제빵사",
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

export default function FortuneCookiePreviewGate({ searchParams }: PageProps<"/access/fortune-cookie">) {
  return <EntryGate searchParams={searchParams} gamePath={gamePath} />;
}
