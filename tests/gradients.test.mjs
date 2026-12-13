import assert from "node:assert/strict";
import test from "node:test";
import { bannerShades, editedBannerColor, gradientColor, initialBannerColor } from "../src/lib/gradients.ts";
import { TITLE_FONTS, titleFontGroups, titleFontKeys, titleFontStyle } from "../src/lib/title-fonts.ts";

const artwork = { shadeColor: "#012345", leftShade: "rgb(30 46 50 / 55%)" };

test("이전 공통 색을 건드리지 않으면 전용 왼쪽 색과 미설정 상태를 유지한다", () => {
  const saved = { shadeColor: "#ffeecc", bannerShadeColor: null };
  const untouched = editedBannerColor(saved, saved.shadeColor, initialBannerColor(saved));
  assert.equal(untouched, undefined);
  assert.deepEqual(bannerShades(artwork, untouched, saved.shadeColor), { ...artwork, shadeColor: saved.shadeColor });
});

test("카드만 바꿀 때 배너는 이전 색을 유지하고, 자동 배너는 카드 색을 따르지 않는다", () => {
  assert.equal(editedBannerColor({}, "#aabbcc", ""), "auto");
  const saved = { shadeColor: "#ff0000" };
  assert.equal(editedBannerColor(saved, "#00ff00", initialBannerColor(saved)), "#ff0000");
  assert.equal(initialBannerColor({ ...saved, bannerShadeColor: "auto" }), "");
  assert.deepEqual(bannerShades(artwork, "auto", saved.shadeColor), artwork);
  assert.equal(editedBannerColor(null, "", ""), "auto");
});

test("배너 색을 직접 지정하면 왼쪽에도 지정 색을 쓰고 자동을 누르면 복원한다", () => {
  const saved = { bannerShadeColor: "#AabbCC" };
  assert.deepEqual(bannerShades(artwork, initialBannerColor(saved)), { shadeColor: "#AabbCC" });
  assert.equal(editedBannerColor(saved, "", ""), "auto");
  assert.equal(gradientColor("#AabbCC"), "#AabbCC");
  for (const color of ["red", "#123", "#12345678", "123456", "#zxcvbn"]) assert.equal(gradientColor(color), null);
});

test("모든 제목 글꼴이 한 그룹에만 나오고 저장한 키에 해당하는 CSS 변수를 쓴다", () => {
  assert.deepEqual(titleFontGroups.flatMap(({ keys }) => keys).sort(), [...titleFontKeys].sort());
  for (const key of titleFontKeys) {
    assert.ok(TITLE_FONTS[key].label);
    assert.equal(titleFontStyle(key).fontFamily, `var(--font-t-${key}), var(--font-sans)`);
  }
});
