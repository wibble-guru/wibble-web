import assert from "node:assert/strict";
import test from "node:test";
import { gameEvents } from "../src/lib/game-events.ts";

test("프레임 준비와 결과 복원은 시작·완료로 세지 않고, 같은 판의 완료는 한 번만 센다", () => {
  const events = [];
  const record = gameEvents((kind, id) => events.push([kind, id]));
  record({type: "ready", kind: "START"});
  for (const kind of ["READY", "COMPLETE", "START", "COMPLETE", "COMPLETE", "SHARE", "SHARE", "START"]) {
    record({type: "wibble:metric", kind});
  }
  assert.deepEqual(events.map(([kind]) => kind), ["READY","START","COMPLETE","SHARE","SHARE","START"]);
  assert.equal(events[1][1], events[2][1]);
  assert.equal(new Set(events.map(([,id]) => id)).size, 5);
});

test("결과 공유 메뉴를 여닫는 것만으로는 게임의 공유나 복사를 기록하지 않는다", () => {
  const events = [];
  const record = gameEvents((kind) => events.push(kind));
  record({ type: "wibble:metric", kind: "START" });
  record({ type: "wibble:metric", kind: "COMPLETE", resultCode: "express" });
  const menu = { source: "psytest-game", type: "share-result", resultId: "express" };
  record(menu);
  record(menu);
  assert.deepEqual(events, ["START", "COMPLETE"]);
});
