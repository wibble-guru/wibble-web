import assert from "node:assert/strict";
import test from "node:test";
import { readSharePreviews } from "../scripts/share-previews.mjs";
import { shareDestination, sharedTestSlug } from "../src/lib/share-path.ts";
import { previewDestination } from "../src/lib/preview.ts";

const previews = await readSharePreviews();

test("IQ 테스트 입장 화면과 공유 이미지 경로를 유지한다", () => {
  const preview = previews.find((item) => item.gamePath === "/t/iq-test");
  assert.equal(preview.gatePath, "/access/iq-test");
  assert.equal(preview.imagePath, "/artwork/iq-test/share.jpg");
  assert.match(preview.title, /IQ 테스트/);
});

test("기본 상식 퀴즈의 입장 화면과 공유 이미지 경로를 유지한다", () => {
  const preview = previews.find((item) => item.gamePath === "/t/common-sense-quiz");
  assert.equal(preview.gatePath, "/access/common-sense-quiz");
  assert.equal(preview.imagePath, "/artwork/common-sense-quiz/share.jpg");
  assert.match(preview.title, /기본 상식/);
});

test("공유 문구와 1200×630 JPEG가 테스트마다 다르고 같은 게임으로 돌아간다", () => {
  for (const key of ["title", "description", "imagePath", "version"]) {
    assert.equal(new Set(previews.map((p) => p[key])).size, previews.length, key);
  }
  for (const { slug, title, alt, gamePath, gatePath, imagePath, version } of previews) {
    assert.notEqual(title, "Wibble");
    assert.ok(alt.trim());
    assert.equal(sharedTestSlug(gamePath), slug);
    assert.equal(gatePath, `/access/${slug}`);
    assert.equal(imagePath, `/artwork/${slug}/share.jpg`);
    assert.match(version, /^[a-f0-9]{12}$/);
    assert.equal(shareDestination(gamePath, null, {}), gamePath);
  }
});

test("공유 코드와 결과 링크는 입장 후 원래 테스트로 돌아간다", () => {
  const id = "a3076647-10a7-4547-a2e7-c0fc96bf341c";
  for (const { slug, gamePath } of previews) {
    for (const key of ["via", "shareCode"]) {
      const next = `${gamePath}?${key}=${id}`;
      assert.equal(shareDestination(gamePath, next, {}), next);
      assert.equal(shareDestination(gamePath, null, { [key]: id }), next);
    }
    const result = `${gamePath}/result/${id}`;
    const next = result + "?r=ok&title=%ED%95%98%EB%82%98&tag=a&tag=b&via=" + id;
    assert.equal(sharedTestSlug(result), slug);
    assert.equal(previewDestination(shareDestination(gamePath, next, {})), next);
  }
});

test("입장 링크에서 다른 게임이나 외부 주소로 목적지를 바꿀 수 없다", () => {
  const path = "/t/iq-test";
  assert.equal(shareDestination("/", "/admin", {}), "/");
  for (const next of ["//example.org", "https://example.org/t/iq-test", "/t/other", "/access", "/admin",
    path + "/../other", path + "/result/", path + "/result/id/extra", path + "/result/..", null]) {
    assert.equal(shareDestination(path, next, {}), path);
  }
  for (const input of ["/t/", "/t/../admin", "/admin", "/t/iq-test/result", "/t/iq-test/more", "/t/iq-test/result/id%2Fmore"]) {
    assert.equal(sharedTestSlug(input), undefined);
  }
});
