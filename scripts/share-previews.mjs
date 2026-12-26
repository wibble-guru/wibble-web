import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { z } from "zod";

const text = z.string().trim().min(1);
const copy = z.strictObject({ title: text, description: text, alt: text });

// 공개할 문구만 명시적으로 등록한다. 게임 주소와 이미지 경로는 파일명에서만 만든다.
export async function readSharePreviews() {
  const names = (await readdir("src/share-previews")).filter((name) => name.endsWith(".json")).sort();
  return Promise.all(names.map(async (name) => {
    const slug = name.slice(0, -5);
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(slug)) throw new Error(`잘못된 공유 파일명: ${name}`);
    const content = copy.parse(JSON.parse(await readFile(`src/share-previews/${name}`, "utf8")));
    const imagePath = `/artwork/${slug}/share.jpg`;
    const bytes = await readFile(`public${imagePath}`);
    const { format, width, height } = await sharp(bytes).metadata();
    if (format !== "jpeg" || width !== 1200 || height !== 630) {
      throw new Error(`${imagePath}는 1200×630 JPEG여야 합니다.`);
    }
    const version = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
    return { slug, ...content, imagePath, version, gamePath: `/t/${slug}`, gatePath: `/access/${slug}` };
  }));
}
