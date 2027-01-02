import data from "./result-types.json" with { type: "json" };

// 각 wibble-<slug> 게임의 공통 결과 문구만 선별한다. 응답, 닉네임, 플레이 ID는 받지 않는다.
type Profile = { id: string; title: string; lead: string; body: string[]; match?: string };
const profiles = new Map<string, Profile[]>(Object.entries(data));

export const typesFor = (slug: string) => profiles.get(slug);
export const typesPath = (slug: string, id?: string) => `/t/${slug}/types${id ? "/" + id : ""}`;

export function lookupTypes(slug: string, parts: string[] = []) {
  const list = typesFor(slug);
  if (!list || parts.length > 1) return;
  const profile = list.find((item) => item.id === parts[0]);
  if (parts.length && !profile) return;
  return { list, profile };
}
