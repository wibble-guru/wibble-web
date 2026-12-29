import assert from "node:assert/strict";
import test from "node:test";
import {
  previewApiKey, previewClient,
} from "../src/lib/preview.ts";

test("서버 인증 키는 API와 일치하고 게임 피드백에 재사용되지 않는다", () => {
  process.env.WIBBLE_ADMIN_TOKEN = "local-fixture-token";
  assert.equal(previewApiKey(), "3a0a406e259a23622cdcc5421f0a46a4f991e4fd5239e1766e25d8285d2f1517");
  assert.notEqual(previewClient("local"), previewApiKey());
  assert.notEqual(previewClient("a"), previewClient("b"));
  delete process.env.WIBBLE_ADMIN_TOKEN;
  assert.throws(previewApiKey);
});
