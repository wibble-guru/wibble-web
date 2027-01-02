export const dashboardTabs = [
  ["overview", "전체 현황"],
  ["content", "콘텐츠 분석"],
  ["audience", "사용자 분석"],
  ["recommendations", "추천 성과"],
  ["instagram", "인스타그램"],
  ["youtube", "유튜브"],
] as const;

type Tab = typeof dashboardTabs[number][0];
export const dashboardPath = "/admin/dashboard";

export function currentTab(path: string, params: Pick<URLSearchParams, "get">): Tab {
  if (path === dashboardPath + "/instagram") return "instagram";
  if (path === dashboardPath + "/youtube") return "youtube";
  if (params.get("game") || params.get("tab") === "content") return "content";
  if (params.get("tab") === "recommendations") return "recommendations";
  return params.get("tab") === "audience" ? "audience" : "overview";
}

export function tabHref(tab: Tab, params: Pick<URLSearchParams, "get">, game?: string) {
  const query = new URLSearchParams();
  for (const key of ["from", "to", "range", "compareFrom", "compareTo"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  const channel = tab === "instagram" || tab === "youtube";
  if (tab === "content" && game) query.set("game", game);
  else if (!channel && tab !== "overview") query.set("tab", tab);
  return dashboardPath + (channel ? "/" + tab : "") + (query.size ? "?" + query : "");
}
