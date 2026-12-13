export function gradientColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : null;
}

type SavedColors = { shadeColor?: string | null; bannerShadeColor?: string | null };

export function initialBannerColor(test: SavedColors | null) {
  return test?.bannerShadeColor === "auto" ? "" : test?.bannerShadeColor ?? test?.shadeColor ?? "";
}

// 예전 공통 색을 쓰는 작품은 두 색이 그대로면 생략한다. 카드만 바꿀 때는 원래 배너 색을 별도로 저장한다.
export function editedBannerColor(test: SavedColors | null, card: string, banner: string) {
  if (test && test.bannerShadeColor == null && card === (test.shadeColor ?? "") && banner === initialBannerColor(test)) {
    return undefined;
  }
  return banner || "auto";
}

// 미설정 배너만 기존 공통 색을 따른다. 'auto'는 카드와 독립적인 작품별 기본색이다.
export function bannerShades(artwork: { shadeColor?: string; leftShade?: string },
  bannerColor?: string | null, legacyColor?: string | null) {
  if (bannerColor && gradientColor(bannerColor)) return { shadeColor: bannerColor };
  return {
    shadeColor: bannerColor == null ? legacyColor ?? artwork.shadeColor : artwork.shadeColor,
    leftShade: artwork.leftShade,
  };
}
