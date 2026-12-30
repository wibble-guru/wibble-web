import test from "node:test";
import assert from "node:assert/strict";
import { currentTab, dashboardTabs, tabHref } from "../src/lib/admin/dashboard-tabs.ts";

test("다섯 탭의 직접 접속 주소와 선택 표시가 일치하고 조회 및 비교 기간을 보존한다", () => {
  const params = new URLSearchParams("from=2026-12-25&to=2026-12-31&range=7&compareFrom=2026-12-01&compareTo=2026-12-07");
  for (const [key] of dashboardTabs) {
    const url = new URL(tabHref(key, params), "https://www.wibble.guru");
    assert.equal(currentTab(url.pathname, url.searchParams), key);
    for (const [k, v] of params) assert.equal(url.searchParams.get(k), v);
  }
});

test("게임 상세 주소와 채널 탭을 구별하고 다른 탭으로 게임 선택을 넘기지 않는다", () => {
  const params = new URLSearchParams("game=year-guess&tab=audience");
  assert.equal(currentTab("/admin/dashboard", params), "content");
  assert.equal(currentTab("/admin/dashboard/youtube", params), "youtube");
  assert.equal(tabHref("instagram", params), "/admin/dashboard/instagram");
  assert.equal(tabHref("content", params, "year-guess"), "/admin/dashboard?game=year-guess");
  assert.equal(tabHref("overview", params), "/admin/dashboard");
});
