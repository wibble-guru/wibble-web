export const SHORT_DURATION = "duration-lte-5";
export const LONG_DURATION = "duration-gte-5";

export type DurationSort = "shortest" | "longest";

export function isDurationSort(value: unknown): value is DurationSort {
  return value === "shortest" || value === "longest";
}

export function isDurationCategory(slug: unknown): slug is typeof SHORT_DURATION | typeof LONG_DURATION {
  return slug === SHORT_DURATION || slug === LONG_DURATION;
}

export function durationCategories(minutes: number | null, manual: string[]) {
  if (minutes === null) return manual.filter(isDurationCategory);
  if (minutes <= 0 || !Number.isFinite(minutes)) return [];
  if (minutes === 5) return [SHORT_DURATION, LONG_DURATION];
  return [minutes < 5 ? SHORT_DURATION : LONG_DURATION];
}

export function durationLabel(minutes: number | null | undefined, slugs: string[]) {
  if (minutes && minutes > 0) return `약 ${minutes}분`;
  const short = slugs.includes(SHORT_DURATION);
  const long = slugs.includes(LONG_DURATION);
  if (short && long) return "약 5분";
  if (short) return "5분 이하";
  if (long) return "5분 이상";
  return null;
}
