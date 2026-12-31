import test from "node:test";
import assert from "node:assert/strict";
import { reportEvent, flushSteps, setOptOut } from "../src/lib/analytics.ts";

test("문항은 타이머·한도·완료·이탈에 전송하고 동의 철회 시 버린다", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const sent = [];
  const saved = globalThis.fetch;
  globalThis.window = {};
  globalThis.fetch = async (url, init) => {
    sent.push([url, JSON.parse(init.body)]);
    assert.equal(init.keepalive, true);
    return {status:204};
  };
  t.after(() => { globalThis.fetch = saved; delete globalThis.window; });
  const id = crypto.randomUUID(), entry = crypto.randomUUID();
  const send = (kind, step) => reportEvent("demo", kind, id, {step, option:kind==="ANSWER"?2:undefined}, entry);
  send("STEP",1);
  assert.equal(sent.length,0);
  t.mock.timers.tick(2000);
  assert.equal(sent[0][0],"/api/tests/demo/steps");
  send("ANSWER",1); send("STEP",2); send("COMPLETE");
  assert.deepEqual(sent[1][1].map(e=>e.kind),["ANSWER","STEP"]);
  assert.equal(sent[2][1].kind,"COMPLETE");
  for (let i=1;i<=20;i++) send("STEP",i);
  assert.equal(sent[3][1].length,20);
  send("STEP",21); flushSteps(); flushSteps();
  assert.equal(sent.length,5);
  send("STEP",22); setOptOut(true); setOptOut(false);
  t.mock.timers.tick(3000);
  assert.equal(sent.length,5);
});
