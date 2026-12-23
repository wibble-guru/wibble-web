// 화면에 보이는 카드들이 한 요청을 공유한다. 이전 화면의 늦은 응답은 무시한다.
const listeners = new Set<() => void>();
let counts = new Map<string, number>();
let version = 0;

export function currentViews(slug: string, fallback: number) {
  return counts.get(slug) ?? fallback;
}

export async function refreshViews() {
  if (!listeners.size) return;
  const request = ++version;
  try {
    const response = await fetch("/api/view-counts", { cache: "no-store" });
    if (!response.ok) return;
    const data: Record<string, number> = await response.json();
    if (request !== version) return;
    counts = new Map(Object.entries(data));
    listeners.forEach(notify => notify());
  } catch {
    // 연결이 끊겨도 마지막 조회수나 카탈로그 기본값을 유지한다.
  }
}

function onRestore(event: PageTransitionEvent) {
  if (event.persisted) void refreshViews();
}

function onVisible() {
  if (document.visibilityState === "visible") void refreshViews();
}

export function subscribeViews(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    window.addEventListener("pageshow", onRestore);
    document.addEventListener("visibilitychange", onVisible);
    void refreshViews();
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      version++;
      window.removeEventListener("pageshow", onRestore);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}
