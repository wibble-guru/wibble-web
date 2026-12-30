import type { Media, Point } from "./instagram";
export const minute = 60000,
  hour = 60 * minute,
  day = 24 * hour;
export const elapsed = (m: Media, p: Point) =>
  (Date.parse(p.at) - Date.parse(m.post.publishedAt)) / minute;
export function checkpoint(m: Media, minutes: number) {
  const maxWait = minutes < 180 ? 6 : minutes < 1440 ? 20 : 65;
  return m.history.find(
    (p) => elapsed(m, p) >= minutes && elapsed(m, p) <= minutes + maxWait,
  );
}
export function gain(m: Media, hours: number) {
  const end = m.history.at(-1);
  if (end?.views == null) return null;
  const target = Date.parse(end.at) - hours * hour;
  const start = m.history
    .filter(
      (p) =>
        p.views != null && Math.abs(Date.parse(p.at) - target) <= 10 * minute,
    )
    .sort(
      (a, b) =>
        Math.abs(Date.parse(a.at) - target) -
        Math.abs(Date.parse(b.at) - target),
    )[0];
  return start?.views == null ? null : end.views - start.views;
}
export function median(v: number[]) {
  const a = [...v].sort((x, y) => x - y);
  return a.length
    ? (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2
    : null;
}
export function csv(rows: unknown[][]) {
  return (
    "\ufeff" +
    rows
      .map((row) =>
        row
          .map((value) => {
            const text = String(value ?? "");
            return (
              '"' +
              (/^\s*[=+@-]/.test(text) && typeof value === "string"
                ? "'"
                : "") +
              text.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      )
      .join("\r\n")
  );
}
