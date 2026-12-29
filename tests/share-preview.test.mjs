import assert from "node:assert/strict";
import test from "node:test";
import { readSharePreviews } from "../scripts/share-previews.mjs";

const previews = await readSharePreviews();

test("IQ 테스트 공유 이미지 경로를 유지한다", () => {
  const preview = previews.find((item) => item.gamePath === "/t/iq-test");
  assert.equal(preview.imagePath, "/artwork/iq-test/share.jpg");
  assert.match(preview.title, /IQ 테스트/);
});

test("기본 상식 퀴즈의 공유 이미지 경로를 유지한다", () => {
  const preview = previews.find((item) => item.gamePath === "/t/common-sense-quiz");
  assert.equal(preview.imagePath, "/artwork/common-sense-quiz/share.jpg");
  assert.match(preview.title, /기본 상식/);
});

test("공유 문구와 1200×630 JPEG가 테스트마다 다르고 같은 게임으로 돌아간다", () => {
  for (const key of ["title", "description", "imagePath", "version"]) {
    assert.equal(new Set(previews.map((p) => p[key])).size, previews.length, key);
  }
  for (const { slug, title, alt, gamePath, imagePath, version } of previews) {
    assert.notEqual(title, "Wibble");
    assert.ok(alt.trim());
    assert.equal(gamePath, `/t/${slug}`);
    assert.equal(imagePath, `/artwork/${slug}/share.jpg`);
    assert.match(version, /^[a-f0-9]{12}$/);
  }
});
