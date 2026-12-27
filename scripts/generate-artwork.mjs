import { readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { readSharePreviews } from "./share-previews.mjs";

// 입장 쿠키가 필요한 번들 이미지는 Next 이미지 최적화 서버를 거치지 않는다.
const variants = {};
const entries = await readdir("public/artwork", { withFileTypes: true });
for (const slug of entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()) {
  const files = await readdir(`public/artwork/${slug}`);
  for (const [name, targets] of [["banner", [640, 1200, 1920]], ["poster", [320, 508, 768]]]) {
    if (!files.includes(`${name}.webp`)) continue;
    const path = `/artwork/${slug}/${name}.webp`;
    const original = sharp(`public${path}`);
    const { width } = await original.metadata();
    const widths = [...new Set(targets.map((target) => Math.min(width, target)))];
    variants[path] = widths;
    for (const size of widths) {
      await original.clone().resize(size).webp({ quality: 82 })
        .toFile(`public/artwork/${slug}/${name}-${size}.webp`);
    }
  }
}
await writeFile("src/lib/bundled-widths.json", JSON.stringify(variants, null, 2) + "\n");

await writeFile("src/lib/share-previews.generated.json", JSON.stringify(await readSharePreviews(), null, 2) + "\n");
