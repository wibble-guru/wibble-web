import assert from "node:assert/strict";
import test from "node:test";
import { sendYearResponse } from "../src/lib/year-feedback.ts";

test("출생연도 전송 거부, 잘못된 응답, 중복 응답과 완료 이벤트 지연을 구분한다", async t => {
  const play=crypto.randomUUID();
  const answers=Array.from({length:12},(_,i)=>({id:(i<6?"M0":"P0")+(i%6+1),option:1}));
  const data={actual:2009,predicted:1998,answers};
  const statuses=[409,204,429];
  const post=t.mock.method(globalThis,"fetch",async()=>new Response(null,{status:statuses.shift()}));
  assert.equal(await sendYearResponse(play,data,()=>true),"disabled");
  assert.equal(await sendYearResponse(play,{...data,actual:3000},()=>false),"failed");
  assert.equal(await sendYearResponse(play,{...data,answers:answers.map(()=>answers[0])},()=>false),"failed");
  assert.equal(post.mock.callCount(),0);
  assert.equal(await sendYearResponse(play,data,()=>false),"saved");
  assert.equal(await sendYearResponse(play,data,()=>false),"duplicate");
  assert.equal(post.mock.callCount(),3);
});
