import assert from "node:assert/strict";
import test from "node:test";
import { trackCard, classifyReferrer, nextIdentity, optedOut, recordVisit, reportEvent, reportShare, rememberResult, sharedUrl, setOptOut } from "../src/lib/analytics.ts";
import { gameEvents } from "../src/lib/game-events.ts";

test("이전 사이트의 호스트 경계와 세부 서비스만 구분한다", () => {
  const sources = [
    ["https://L.Instagram.com./?u=secret", "INSTAGRAM"], ["https://m.search.naver.com/search?q=private", "NAVER_SEARCH"],
    ["https://m.blog.naver.com/user", "NAVER_BLOG"], ["https://cafe.naver.com", "NAVER_CAFE"],
    ["https://m.naver.com", "NAVER"], ["https://www.google.co.kr", "GOOGLE"], ["https://t.co/post", "X"],
    ["https://fmkorea.com", "FMKOREA"], ["https://notinstagram.com", "OTHER"],
    ["https://instagram.com.example.com", "OTHER"], ["https://other.org/?ref=google.com", "OTHER"],
    ["https://wibble.guru", "UNKNOWN"], ["https://game.wibble.guru/t", "UNKNOWN"],
    ["http://localhost:3000", "UNKNOWN"], ["", "UNKNOWN"], ["broken", "UNKNOWN"], ["file:///private", "UNKNOWN"],
  ];
  for (const [url, expected] of sources) assert.equal(classifyReferrer(url, "localhost"), expected, url);
});

test("30분 미활동은 새 세션, 90일 경과는 새 브라우저로 센다", () => {
  const base = nextIdentity(undefined, 0);
  const active = nextIdentity(base, 29 * 60_000);
  const idle = nextIdentity(active, 59 * 60_000);
  const expired = nextIdentity(idle, 90 * 86_400_000);
  assert.equal(active.sessionId, base.sessionId);
  assert.notEqual(idle.sessionId, base.sessionId);
  assert.equal(idle.visitorId, base.visitorId);
  assert.notEqual(expired.visitorId, base.visitorId);
  assert.notEqual(expired.sessionId, idle.sessionId);
  assert.notEqual(nextIdentity(idle, 0).visitorId, idle.visitorId);
  assert.notEqual(nextIdentity({ ...base, sessionId: "-".repeat(36) }, 1).visitorId, base.visitorId);
});

test("한 판에서 첫 도달과 첫 선택만 보내며 다시하기는 새 판이다", () => {
  const sent = [];
  let ms = 0;
  const record = gameEvents((kind, id, detail) => sent.push({ kind, id, detail }), () => ms);
  const emit = (kind, detail = {}) => record({ type: "wibble:metric", kind, ...detail });
  emit("STEP", { step: 1 });
  emit("START");
  ms = 1000;
  emit("STEP", { step: 1 });
  ms = 2500;
  emit("STEP", { step: 1 });
  emit("ANSWER", { step: 1, option: 2, correct: false, answer: "입력 원문" });
  emit("ANSWER", { step: 1, option: 3, correct: true });
  emit("ANSWER", { step: 2, option: 3 });
  ms = 5000;
  emit("COMPLETE", { resultCode: "B 등급", birthday: "입력값" });
  emit("SHARE");
  emit("START");
  emit("STEP", { step: 1 });
  emit("ANSWER", { step: 1, correct: true });
  assert.deepEqual(sent.map(x => x.kind), ["START","STEP","ANSWER","COMPLETE","SHARE","START","STEP","ANSWER"]);
  assert.deepEqual(sent[2].detail, { step: 1, option: 2, correct: false, elapsedMs: 1500 });
  assert.deepEqual(sent[3].detail, { resultCode: "B 등급", elapsedMs: 5000 });
  assert.equal(sent[4].detail.playId, sent[0].id);
  assert.notEqual(sent[5].id, sent[0].id);
  assert.equal(sent[7].detail.correct, true);
});

test("범위를 벗어난 단계, 선택지, 공유 코드와 원문 필드를 버린다", () => {
  const events = [];
  const record = gameEvents((kind, id, data) => events.push({ kind, data }));
  for (const msg of [{kind:"START"}, {kind:"STEP", step:501}, {kind:"STEP",step:1},
    {kind:"ANSWER",step:1,option:201}, {kind:"ANSWER",step:1,option:"직접 입력"},
    {kind:"COPY",refCode:"이름"}, {kind:"COMPLETE",resultCode:"=<A>!"}]) {
    record({type:"wibble:metric",...msg});
  }
  assert.deepEqual(events.map(x => x.kind), ["START","STEP","COMPLETE"]);
  assert.equal(events.at(-1).data.resultCode,"A");
});

test("결과 페이지에서 이어진 공유에 원래 판을 연결하고 추적 거부 시 메시지와 링크 추적을 중지한다", async (t) => {
  const requests = [];
  const store = new Map();
  const code = crypto.randomUUID(), entry = crypto.randomUUID(), play = crypto.randomUUID();
  const location = { search: "?via=" + code, pathname: "/t/demo" };
  Object.assign(globalThis, {
    window: { location, document: { referrer: "https://l.instagram.com/private?token=secret" }, matchMedia: () => ({ matches: false }) }, location, innerWidth: 1200,
    localStorage: { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k) },
  });
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, {body}) => {
    requests.push([url, JSON.parse(body)]);
    return {status:204};
  };
  t.after(() => {
    globalThis.fetch = orig;
    for (const key of ["window","location","innerWidth","localStorage"]) delete globalThis[key];
  });
  recordVisit("DETAIL", entry, "demo");
  reportEvent("demo", "COMPLETE", play, {}, entry);
  const records = JSON.parse(store.get("wibble:recommendations:v1"));
  assert.deepEqual(records.map(r => r.action), ["DETAIL", "COMPLETE"]);
  location.pathname = "/t/demo/result/123";
  rememberResult("demo", location.pathname + "?result=1");
  recordVisit("RESULT", crypto.randomUUID(), "demo");
  const ref = crypto.randomUUID();
  reportShare("demo", "COPY", ref);
  assert.equal(requests[0][1].refCode, code);
  assert.equal(requests[0][1].referrerSource, "INSTAGRAM");
  assert.equal("referrerSource" in requests[2][1], false);
  assert.doesNotMatch(JSON.stringify([requests, [...store.values()]]), /instagram\.com|private|secret/);
  assert.equal(requests[2][1].sessionId, requests[0][1].sessionId);
  assert.equal(requests[3][1].entryId, entry);
  assert.equal(requests[3][1].playId, play);
  assert.equal(requests[3][1].refCode, ref);
  const url = "https://example.org/t/demo?x=1";
  assert.equal(sharedUrl(url, ref), url + "&via=" + ref);
  const key = "wibble:audience:v1";
  const previous = JSON.parse(store.get(key));
  const last = Date.now() - 31 * 60_000;
  store.set(key, JSON.stringify({ ...previous, created: last, last }));
  recordVisit("SITE", crypto.randomUUID());
  assert.notEqual(requests[4][1].sessionId, previous.sessionId);
  assert.equal(requests[4][1].referrerSource, "UNKNOWN");
  setOptOut(true);
  assert.equal(optedOut(), true);
  recordVisit("SITE", crypto.randomUUID());
  reportShare("demo", "SHARE", ref);
  assert.equal(requests.length, 5);
  assert.equal(sharedUrl(url, ref), url);
  assert.deepEqual([...store.values()], ["1"]);
  setOptOut(false);
});

test("추천 클릭 직후의 같은 탭 대상 방문만 한 번 연결한다", t => {
  const sent = [];
  const orig = globalThis.fetch;
  const location = { search:"", pathname:"/t/b" };
  Object.assign(globalThis, { window: {location, matchMedia:()=>({matches:true})}, location,
    fetch: async (url,{body}) => { if(url.endsWith("recommendations")) sent.push(JSON.parse(body)); return {status:204}; } });
  t.after(() => { globalThis.fetch=orig; delete globalThis.window; delete globalThis.location; setOptOut(false); });
  const card = {cardId:crypto.randomUUID(),source:"a",target:"b",slot:1,placement:"RESULT"};
  trackCard(card,false);
  trackCard(card,true);
  const entry = crypto.randomUUID();
  recordVisit("DETAIL",entry,"b");
  recordVisit("DETAIL",crypto.randomUUID(),"b");
  trackCard(card,true,false);
  recordVisit("DETAIL",crypto.randomUUID(),"b");
  setOptOut(true);
  trackCard(card,true);
  assert.deepEqual(sent.map(c=>c.entryId),[undefined,undefined,entry,undefined]);
  assert.ok(sent.every(c=>c.cardId===card.cardId));
});
