import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { iqTestSharePreview, sharePreviews } from "../src/lib/share-preview.ts";

test("위블 IQ 테스트 링크가 전용 입장 화면과 공유 이미지를 사용한다", () => {
  const preview = sharePreviews.find((item) => item.gamePath === "/t/iq-test");
  assert.equal(preview, iqTestSharePreview);
  assert.equal(preview.gatePath, "/access/iq-test");
  assert.equal(preview.imagePath, "/artwork/iq-test/share.jpg");
  assert.equal(preview.title, "위블 IQ 테스트");
});

test("입장 전에 공개하는 공유 이미지는 미리보기 메타데이터에 맞는 1200×630 JPEG다", async () => {
  for (const { imagePath } of sharePreviews) {
    const { format, width, height } = await sharp(`public${imagePath}`).metadata();
    assert.deepEqual([format, width, height], ["jpeg", 1200, 630], imagePath);
  }
});
