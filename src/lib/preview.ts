import { createHmac } from "node:crypto";

function sign(purpose: string) {
  const secret = process.env.WIBBLE_ADMIN_TOKEN;
  if (!secret?.trim()) throw new Error("API 인증을 위한 서버 설정이 필요합니다.");
  return createHmac("sha256", secret).update(`wibble:preview:${purpose}`).digest("hex");
}

export const previewApiKey = () => sign("api:v1");
export const previewClient = (address: string) => sign(`client:v1:${address}`);
