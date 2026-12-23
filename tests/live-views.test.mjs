import { test } from "node:test";
import assert from "node:assert/strict";
import { currentViews, refreshViews, subscribeViews } from "../src/lib/live-views.ts";

test("카드끼리 요청을 공유하고 늦게 도착한 이전 조회 결과와 실패 응답을 무시한다", async t => {
  const pending = [];
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  t.mock.method(globalThis, "fetch", (url, options) => {
    assert.equal(url, "/api/view-counts");
    assert.equal(options.cache, "no-store");
    return new Promise(resolve => pending.push(resolve));
  });
  let updates = 0;
  const leave = subscribeViews(() => updates++);
  const other = subscribeViews(() => updates++);
  assert.equal(pending.length, 1);
  assert.equal(currentViews("shop", 21), 21);
  const latest = refreshViews();
  pending[1](Response.json({ shop: 22, other: 0 }));
  await latest;
  pending[0](Response.json({ shop: 21 }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(currentViews("shop", 21), 22);
  assert.equal(currentViews("other", 1), 0);
  assert.equal(updates, 2);
  const failed = refreshViews();
  pending[2](new Response(null, { status: 502 }));
  await failed;
  assert.equal(currentViews("shop", 21), 22);
  leave();
  other();
  await refreshViews();
  assert.equal(pending.length, 3);
  const back = subscribeViews(() => updates++);
  assert.equal(pending.length, 4);
  back();
  pending[3](Response.json({ shop: 23 }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(currentViews("shop", 21), 22);
});
