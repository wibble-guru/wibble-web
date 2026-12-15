/** 작은 원본은 후보가 한 장일 수도 있으므로 실제 생성된 너비만 알린다. */
export function responsiveArtwork(widths: readonly number[] | undefined, url: (width: number) => string) {
  if (!widths?.length) return undefined;
  return {
    src: url(widths[1] ?? widths[0]),
    srcSet: widths.map((width) => `${url(width)} ${width}w`).join(", "),
  };
}

export function artworkVariant(value: string | null) {
  return value && /^home-[1-9]\d{0,3}$/.test(value) && Number(value.slice(5)) <= 1920 ? value : undefined;
}
