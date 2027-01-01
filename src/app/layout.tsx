import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { titleFontVariables } from "./fonts";
import "./globals.css";

const suit = localFont({
  src: "./fonts/SUIT-Variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-suit",
  preload: false,
  // SUIT covers only the Basic Multilingual Plane. Skip it for supplementary-plane emoji.
  declarations: [{ prop: "unicode-range", value: "U+0000-FFFF" }],
});

const suitCommon = localFont({
  src: "./fonts/Wibble-Common-Variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-suit-common",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} · 게임으로 즐기는 유형 테스트`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: "website", locale: "ko_KR", siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESCRIPTION },
  robots: { googleBot: { "max-image-preview": "large" } },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f3f8ff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${suitCommon.variable} ${suit.variable} ${titleFontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
