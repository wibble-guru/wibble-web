export function pageIndex(value: string | string[] | undefined) {
  const input = Array.isArray(value) ? value[0] : value;
  return input && /^[1-9]\d{0,6}$/.test(input) ? Number(input) - 1 : 0;
}

/** 화면에서는 첫 페이지를 생략하고 API에서는 0부터 센다. */
export function catalogHref(href: string, index: number) {
  if (index <= 0) return href;
  return href + (href.includes("?") ? "&" : "?") + "page=" + (index + 1);
}
