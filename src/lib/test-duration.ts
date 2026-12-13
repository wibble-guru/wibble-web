export type DurationSort = "shortest" | "longest";

export function isDurationSort(value: unknown): value is DurationSort {
  return value === "shortest" || value === "longest";
}

export function durationLabel(minutes: number | null | undefined) {
  return minutes && minutes > 0 && Number.isFinite(minutes) ? `약 ${minutes}분` : null;
}
