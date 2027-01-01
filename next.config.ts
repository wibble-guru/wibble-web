import type { NextConfig } from "next";

type RemotePattern = { protocol: "http" | "https"; hostname: string; port: string; pathname: string };

/** 썸네일·결과 이미지를 next/image로 최적화할 수 있도록 API 도메인과 WIBBLE_IMAGE_HOSTS를 허용한다. */
function imageHosts(): RemotePattern[] {
  const sources = [process.env.WIBBLE_API_URL, ...(process.env.WIBBLE_IMAGE_HOSTS ?? "").split(",")];
  return sources.flatMap((raw) => {
    const value = raw?.trim();
    if (!value) return [];
    try {
      const url = new URL(value.includes("://") ? value : `https://${value}`);
      return [{ protocol: url.protocol === "http:" ? "http" : "https", hostname: url.hostname, port: url.port, pathname: "/**" }];
    } catch {
      return [];
    }
  });
}

// Googlebot도 동적 페이지의 canonical을 최초 HTML의 <head>에서 읽도록 한다.
const LIMITED_BOTS =
  /[\w-]+-Google|Google-[\w-]+|Googlebot|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|kakaotalk-scrap|Daumoa|OAI-SearchBot|ChatGPT-User|PerplexityBot|Claude-SearchBot/i;

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  cacheComponents: true,
  partialPrefetching: true,
  htmlLimitedBots: LIMITED_BOTS,
  images: {
    remotePatterns: imageHosts(),
    // 로컬 목업 API(127.0.0.1) 이미지를 확인할 때만 켠다. 배포 환경에서는 켜지 않는다.
    dangerouslyAllowLocalIP: process.env.WIBBLE_ALLOW_LOCAL_IMAGES === "1",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
