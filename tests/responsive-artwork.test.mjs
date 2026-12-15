import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";
import { artworkVariant, responsiveArtwork } from "../src/lib/responsive-artwork.ts";

test("크기 목록이 비어 있으면 원본 경로를 유지하고, 임의의 원본 너비도 처리한다", () => {
  const url = (width) => `/card?variant=home-${width}`;
  assert.equal(responsiveArtwork(undefined, url), undefined);
  assert.equal(responsiveArtwork([], url), undefined);
  assert.deepEqual(responsiveArtwork([155], url), { src: url(155), srcSet: `${url(155)} 155w` });
  assert.deepEqual(responsiveArtwork([320, 508, 660], url), {
    src: url(508), srcSet: `${url(320)} 320w, ${url(508)} 508w, ${url(660)} 660w`,
  });
});

test("프록시는 허용한 크기 변형만 전달한다", () => {
  for (const value of [null, "", "home-0", "home-1921", "home-640&admin", "home-0042", "../"]) {
    assert.equal(artworkVariant(value), undefined);
  }
  for (const value of ["home-1", "home-420", "home-1920"]) assert.equal(artworkVariant(value), value);
});

test("모든 번들 배너와 포스터의 WebP 파일이 표시된 너비 및 원본 비율과 일치한다", async () => {
  const variants = JSON.parse(await readFile("src/lib/bundled-widths.json", "utf8"));
  // 목록에 등록되지 않은 원본도 검사한다. 크기별 파일만 있는 전용 배너는 제외한다.
  const originals = [];
  for (const dir of await readdir("public/artwork", { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    for (const file of await readdir(`public/artwork/${dir.name}`)) {
      if (file === "banner.webp" || file === "poster.webp") originals.push(`/artwork/${dir.name}/${file}`);
    }
  }
  assert.deepEqual(Object.keys(variants).sort(), originals.sort());
  for (const [path, widths] of Object.entries(variants)) {
    const original = await sharp(`public${path}`).metadata();
    const targets = path.endsWith("banner.webp") ? [640, 1200, 1920] : [320, 508, 768];
    assert.deepEqual(widths, [...new Set(targets.map((n) => Math.min(n, original.width)))]);
    for (const width of widths) {
      const image = await sharp(`public${path.replace(".webp", `-${width}.webp`)}`).metadata();
      assert.equal(image.format, "webp");
      assert.equal(image.width, width);
      assert.ok(Math.abs(image.height - original.height * width / original.width) <= 1);
    }
  }
});
