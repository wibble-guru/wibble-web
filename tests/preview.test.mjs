import assert from "node:assert/strict";
import test from "node:test";
import {
  createPreviewSession, PREVIEW_SECONDS, previewApiKey, previewClient, previewDestination, validPreviewSession,
} from "../src/lib/preview.ts";

test("서버 인증 키는 API와 일치하고 접속처, 세션에 재사용되지 않는다", () => {
  process.env.WIBBLE_ADMIN_TOKEN = "local-fixture-token";
  assert.equal(previewApiKey(), "3a0a406e259a23622cdcc5421f0a46a4f991e4fd5239e1766e25d8285d2f1517");
  assert.notEqual(previewClient("local"), previewApiKey());
  assert.notEqual(previewClient("a"), previewClient("b"));
  assert.equal(validPreviewSession(previewApiKey()), false);
});

test("매번 다른 쿠키를 발급하고 만료 직전까지만 허용한다", (t) => {
  process.env.WIBBLE_ADMIN_TOKEN = "test-session";
  const now = Date.now();
  t.mock.timers.enable({ apis: ["Date"], now });
  const session = createPreviewSession();
  assert.notEqual(session, createPreviewSession());
  assert.equal(PREVIEW_SECONDS, 86400);
  t.mock.timers.setTime(now + 86400000 - 1);
  assert.equal(validPreviewSession(session), true);
  t.mock.timers.tick(1);
  assert.equal(validPreviewSession(session), false);
});

test("위조, 잘못된 서명, 설정 누락 시 통과하지 못한다", () => {
  process.env.WIBBLE_ADMIN_TOKEN = "one";
  const session = createPreviewSession();
  const [expires, nonce] = session.split(".");
  for (const bad of [undefined, "", "true", session + ".x", session.slice(1),
    session.replace(expires, String(Number(expires) + 1)), `${expires}.${nonce}.${previewApiKey()}`]) {
    assert.equal(validPreviewSession(bad), false);
  }
  process.env.WIBBLE_ADMIN_TOKEN = "two";
  assert.equal(validPreviewSession(session), false);
  delete process.env.WIBBLE_ADMIN_TOKEN;
  assert.equal(validPreviewSession(session), false);
  assert.throws(createPreviewSession);
});

test("공유 링크와 검색어는 보존하고 외부 주소나 입장 화면으로 돌아가지 않는다", () => {
  for (const path of ["/", "/t/test/result/123?result=a%26b", "/search?q=test", "/admin"]) {
    assert.equal(previewDestination(path), path);
  }
  for (const bad of [null, ["a"], "", "https://example.com", "//example.com", "/\\example.com",
    "/a/..//example.com", "/\n/example.com", "/access?next=/"]) {
    assert.equal(previewDestination(bad), "/");
  }
});
