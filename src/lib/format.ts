/** 조회수 표기: 9,820 / 2.4만 / 1.2억 */
export function formatCount(n: number) {
  if (n >= 100_000_000) return `${trim(n / 100_000_000)}억`;
  if (n >= 10_000) return `${trim(n / 10_000)}만`;
  return n.toLocaleString("ko-KR");
}

const trim = (v: number) => (v >= 100 ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, ""));

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

/** 만 단위부터 소수점 한 자리까지 표시하고 실제 횟수를 넘지 않도록 버린다. */
export function formatCompactCount(count: number) {
  if (count < 10_000) return count.toLocaleString("ko-KR");
  const [unit, suffix] = count >= 100_000_000 ? [100_000_000, "억"] as const : [10_000, "만"] as const;
  return (Math.floor(count / (unit / 10)) / 10).toFixed(1) + suffix;
}
