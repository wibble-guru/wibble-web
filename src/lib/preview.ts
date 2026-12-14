import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const PREVIEW_COOKIE = "wibble_preview";
export const PREVIEW_SECONDS = 24 * 60 * 60;

// 두 서버가 공유하는 비밀을 용도마다 분리한다. 입장 코드는 웹에 저장하지 않는다.
function sign(purpose: string) {
  const secret = process.env.WIBBLE_ADMIN_TOKEN;
  if (!secret?.trim()) throw new Error("입장 확인을 위한 서버 설정이 필요합니다.");
  return createHmac("sha256", secret).update(`wibble:preview:${purpose}`).digest("hex");
}

export const previewApiKey = () => sign("api:v1");
export const previewClient = (address: string) => sign(`client:v1:${address}`);

export function createPreviewSession() {
  const payload = `${Date.now() + PREVIEW_SECONDS * 1000}.${randomBytes(16).toString("hex")}`;
  return `${payload}.${sign(`session:v1:${payload}`)}`;
}

export function validPreviewSession(value?: string) {
  if (!value || !process.env.WIBBLE_ADMIN_TOKEN?.trim()) return false;
  const fields = /^(\d{13})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(value);
  if (!fields || Number(fields[1]) <= Date.now()) return false;
  const expected = sign(`session:v1:${fields[1]}.${fields[2]}`);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(fields[3]));
}

/** 입장 후에는 원래 보던 사이트 내부 주소로만 돌아간다. */
export function previewDestination(path: unknown) {
  if (typeof path !== "string" || !path.startsWith("/") || /[\\\u0000-\u001f]/.test(path)) return "/";
  const base = "https://wibble.invalid";
  try {
    const url = new URL(path, base);
    if (url.origin !== base || url.pathname.startsWith("//") || url.pathname.startsWith("/access")) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}
