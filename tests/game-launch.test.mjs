import test from "node:test";
import assert from "node:assert/strict";
import { isLaunchTicket, launchSlug, reloadOnReturn, requestedGame } from "../src/lib/game-launch.ts";

test("등록된 운영 주소만 자신의 실행권을 받을 수 있다", () => {
  assert.equal(launchSlug("https://wibble-protocol-zero.vercel.app"), "protocol-zero");
  assert.equal(launchSlug("https://wibble-store.vercel.app"), "midnight-store");
  assert.equal(launchSlug("https://wibble-court-ten.vercel.app"), "12-minute-confession");
  assert.equal(launchSlug("https://wibble-velvet-tarot.vercel.app"), "velvet-tarot");
  assert.equal(launchSlug("https://wibble-velvet-tarot.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-constellation-post-office.vercel.app"), "constellation-post-office");
  assert.equal(launchSlug("https://wibble-constellation-post-office.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-satoori-exam.vercel.app"), "satoori-exam");
  assert.equal(launchSlug("https://wibble-jeju-exam.vercel.app"), "jeju-exam");
  assert.equal(launchSlug("https://wibble-satoori-exam.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-jeju-exam.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-past-life-vending.vercel.app"), "past-life-vending");
  assert.equal(launchSlug("https://wibble-past-life-vending.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-checkpoint-17.vercel.app"), "checkpoint-17");
  assert.equal(launchSlug("https://wibble-checkpoint-17.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-new-year-2027.vercel.app"), "new-year-2027");
  assert.equal(launchSlug("https://wibble-new-year-2027.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-first-bite-exam.vercel.app"), "first-bite-exam");
  assert.equal(launchSlug("http://wibble-first-bite-exam.vercel.app"), undefined);
  assert.equal(launchSlug("https://wibble-first-bite-exam.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-fortune-cookie.vercel.app"), "fortune-cookie");
  assert.equal(launchSlug("https://wibble-life-shop.vercel.app"), "life-shop");
  assert.equal(launchSlug("https://wibble-love-gem.vercel.app"), "love-gem");
  assert.equal(launchSlug("https://wibble-year-guess.vercel.app"), "year-guess");
  assert.equal(launchSlug("https://wibble-fortune-cookie.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-life-shop.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-love-gem.vercel.app.example.org"), undefined);
  assert.equal(launchSlug("https://wibble-year-guess.vercel.app.example.org"), undefined);
  for (const origin of ["http://wibble-store.vercel.app", "https://wibble-store.vercel.app.example.org", "null", ""]) {
    assert.equal(launchSlug(origin), undefined);
  }
});

test("다른 창과 다른 게임, 일반 게임 메시지에는 실행권을 전달하지 않는다", () => {
  const frame = {};
  const origin = "https://wibble-store.vercel.app";
  const message = { origin, source: frame, data: { type: "wibble:launch-request" } };
  assert.equal(requestedGame(message, frame, origin), "midnight-store");
  assert.equal(requestedGame(message, {}, origin), undefined);
  assert.equal(requestedGame(message, frame, "https://wibble-protocol-zero.vercel.app"), undefined);
  assert.equal(requestedGame({ ...message, data: { type: "ready" } }, frame, origin), undefined);
});

test("형식이 맞지 않는 실행권은 거절한다", () => {
  assert.equal(isLaunchTicket("b".repeat(64)), true);
  for (const value of ["", "0".repeat(63), "z".repeat(64), null, {}]) assert.equal(isLaunchTicket(value), false);
});

test("위블 IQ 테스트는 등록된 프레임에서만 실행권을 요청하고 재입장 시 새로 연다", () => {
  const origin = "https://wibble-iq-test.vercel.app";
  const frame = {};
  const message = { origin, source: frame, data: { type: "wibble:launch-request" } };
  assert.equal(launchSlug(origin), "iq-test");
  assert.equal(requestedGame(message, frame, origin), "iq-test");
  assert.equal(requestedGame(message, {}, origin), undefined);
  assert.equal(requestedGame(message, frame, "https://wibble-first-bite-exam.vercel.app"), undefined);
  assert.equal(launchSlug("http://wibble-iq-test.vercel.app"), undefined);
  assert.equal(launchSlug(origin + ".example.org"), undefined);
  assert.equal(reloadOnReturn("iq-test"), true);
  assert.equal(reloadOnReturn("first-bite-exam"), true);
  assert.equal(reloadOnReturn("jeju-exam"), false);
});

test("기본 상식 퀴즈는 등록된 프레임에서만 실행권을 요청하고 재입장 시 새로 연다", () => {
  const origin = "https://wibble-common-sense-quiz.vercel.app";
  const frame = {};
  const message = { origin, source: frame, data: { type: "wibble:launch-request" } };
  assert.equal(launchSlug(origin), "common-sense-quiz");
  assert.equal(requestedGame(message, frame, origin), "common-sense-quiz");
  assert.equal(requestedGame(message, {}, origin), undefined);
  assert.equal(requestedGame(message, frame, "https://wibble-first-bite-exam.vercel.app"), undefined);
  assert.equal(launchSlug("http://wibble-common-sense-quiz.vercel.app"), undefined);
  assert.equal(launchSlug(origin + ".example.org"), undefined);
  assert.equal(reloadOnReturn("common-sense-quiz"), true);
});
