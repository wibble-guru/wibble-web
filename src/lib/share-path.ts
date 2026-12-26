export const SHARE_TARGET_HEADER = "x-wibble-share-target";

// 결과 쿼리는 입장 후 복귀에만 쓴다. 공유 제목이나 이미지로 해석하지 않는다.
export function sharedTestSlug(pathname: string) {
  return /^\/t\/([a-z0-9][a-z0-9_-]{0,63})(?:\/result\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,63})?$/.exec(pathname)?.[1];
}

export function shareDestination(
  gamePath: string,
  next: string | null,
  params: Record<string, string | string[] | undefined>,
) {
  const slug = sharedTestSlug(gamePath);
  if (slug && next && sharedTestSlug(next.split("?")[0]) === slug) return next;

  // 입장 화면 주소로 직접 들어온 경우에도 기존 추천 코드를 유지한다.
  const tracking = new URLSearchParams();
  for (const key of ["via", "shareCode"]) {
    const value = params[key];
    if (typeof value === "string" && /^[a-f0-9-]{36}$/i.test(value)) tracking.set(key, value);
  }
  return gamePath + (tracking.size ? "?" + tracking : "");
}
