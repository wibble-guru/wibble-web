// node scripts/check-google.mjs http://127.0.0.1:4188 (운영 검사는 인자 생략)
// 검색봇 UA를 보낸 HTTP 검사다. 실제 Googlebot의 수집 여부는 Search Console에서 확인한다.
import assert from "node:assert/strict";

const site = "https://www.wibble.guru";
const origin = process.argv[2] || site;
const headers = { "User-Agent": "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" };

async function read(path) {
  const response = await fetch(origin + path, { headers, redirect: "manual", signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, path + " HTTP " + response.status);
  assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex|none/i, path + " X-Robots-Tag");
  return response.text();
}

const robots = await read("/robots.txt");
assert.ok(robots.includes("Sitemap: " + site + "/sitemap.xml"));
const sitemap = await read("/sitemap.xml");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url.replaceAll("&amp;", "&"));
assert.ok(urls.includes(site + "/guide") && urls.includes(site + "/") && urls.includes(site + "/topics/personality"));
assert.equal(urls.length, new Set(urls).size, "사이트맵 중복 URL");

function checkHome(head, html, data) {
  assert.match(head, /name="google-site-verification"/);
  assert.match(head, /<title>[^<]*심리테스트[^<]*위블/);
  assert.ok(html.includes('href="/topics/personality"'));
  const website = data.find((node) => node["@type"] === "WebSite");
  assert.equal(website.name, "Wibble");
  assert.equal(website.alternateName, "위블");
  assert.ok(data.some((node) => node["@id"] === website.publisher["@id"] && node["@type"] === "Organization"));
  assert.ok(html.includes('href="/guide"'));
  assert.doesNotMatch(html.split("<main")[1].split("</main>")[0], /주제별 테스트|위블 이용 안내|성격·연애 테스트 보기/);
}

function checkGuide(html, data) {
  const faq = data.find((node) => node["@type"] === "FAQPage");
  assert.ok(faq.mainEntity.length > 0);
  for (const item of faq.mainEntity) {
    const section = html.split('<details id="' + new URL(item["@id"]).hash.slice(1) + '"')[1]?.split("</details>")[0];
    assert.ok(section?.includes(item.name) && section.includes(item.acceptedAnswer.text), item.name);
  }
}

const errors = [];
for (const url of urls) {
  assert.equal(new URL(url).origin, site);
  const path = url.slice(site.length);
  assert.match(path, /^\/(?:guide|tests(?:\?page=\d+)?|topics\/[a-z0-9_-]+|t\/[a-z0-9_-]+(?:\/types(?:\/[a-z0-9-]+)?)?)?$/i);
  try {
    const html = await read(path);
    const head = html.split("</head>")[0];
    const canonical = [...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.equal(canonical.length, 1, "head 내 대표 URL 누락 또는 중복");
    assert.equal(new URL(canonical[0][1]).href, url);
    assert.doesNotMatch(html, /<meta name="(?:googlebot|robots)" content="[^"]*(?:noindex|none)/i, "noindex");
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, "h1 개수");
    assert.match(head, /<meta name="description" content="[^"]+"/, "설명 누락");
    const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => {
      const node = JSON.parse(json);
      return node["@graph"] ?? [node];
    });
    if (path === "/guide") checkGuide(html, data);
    if (path === "/") checkHome(head, html, data);
    if (path.startsWith("/topics/") || path.startsWith("/t/")) {
      const trail = data.find((node) => node["@type"] === "BreadcrumbList");
      assert.equal(trail.itemListElement.at(-1).item, url);
      const type = path.startsWith("/topics/") || path.endsWith("/types") ? "CollectionPage" : path.includes("/types/") ? "WebPage" : "Game";
      assert.ok(data.some((node) => node["@type"] === type && node.url === url && node.isPartOf["@id"] === site + "/#website"));
    }
  } catch (error) {
    errors.push(path + " " + error.message.split("\n")[0]);
  }
}
console.log(`Googlebot HTML 검사 ${urls.length - errors.length}/${urls.length}`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
