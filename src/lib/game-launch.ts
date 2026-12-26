const games = new Map([
  ["https://wibble-protocol-zero.vercel.app", "protocol-zero"],
  ["https://wibble-store.vercel.app", "midnight-store"],
  ["https://wibble-court-ten.vercel.app", "12-minute-confession"],
  ["https://wibble-velvet-tarot.vercel.app", "velvet-tarot"],
  ["https://wibble-constellation-post-office.vercel.app", "constellation-post-office"],
  ["https://wibble-satoori-exam.vercel.app", "satoori-exam"],
  ["https://wibble-jeju-exam.vercel.app", "jeju-exam"],
  ["https://wibble-past-life-vending.vercel.app", "past-life-vending"],
  ["https://wibble-checkpoint-17.vercel.app", "checkpoint-17"],
  ["https://wibble-new-year-2027.vercel.app", "new-year-2027"],
  ["https://wibble-common-sense-quiz.vercel.app", "common-sense-quiz"],
  ["https://wibble-iq-test.vercel.app", "iq-test"],
  ["https://wibble-first-bite-exam.vercel.app", "first-bite-exam"],
  ["https://wibble-fortune-cookie.vercel.app", "fortune-cookie"],
  ["https://wibble-life-shop.vercel.app", "life-shop"],
  ["https://wibble-love-gem.vercel.app", "love-gem"],
  ["https://wibble-year-guess.vercel.app", "year-guess"],
]);

export function launchSlug(origin: string) {
  return games.get(origin);
}

// 숨겨진 동안 실행권을 기다리다 만료될 수 있어 목록에서 돌아올 때 새 프레임을 여는 게임이다.
export function reloadOnReturn(slug: string) {
  return slug === "first-bite-exam" || slug === "iq-test" || slug === "common-sense-quiz";
}

export function requestedGame(event: Pick<MessageEvent, "origin" | "source" | "data">, frame: Window | null, origin: string) {
  if (!frame || event.source !== frame || event.origin !== origin || event.data?.type !== "wibble:launch-request") return;
  return launchSlug(origin);
}

export function isLaunchTicket(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}
