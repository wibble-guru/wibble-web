import { isArtworkPath, type ArtworkSlot } from "@/lib/test-artwork";

// Match only versions with pre-encoded WebP variants in the public artwork API.
const WIDTHS = new Map<string, readonly [number, number, ...number[]]>([
  ["banner/cce951b7046d98d7e5061ef7750f5fffb6fc1a0221c447ac73c7d2b64a884b1a", [640, 1200, 1920]],
  ["banner/dd53ebfc6f182615e126840b61671f81183ccfbbe1397237cd5cd4bd832ae3d5", [640, 1200, 1920]],
  ["card/5a591859ad87c4d27f0e9a8d91aef628e7657a8002ac7e1730020510d5f514bf", [320, 508]],
  ["card/29718bbc49328797993f91ddd40998c7044515f4dd4dfc32378ea709a2e6e2fe", [320, 508, 768]],
]);

export function homeArtworkSource(origin: string | undefined, path: unknown, slug: string, slot: ArtworkSlot) {
  if (!origin || !isArtworkPath(path, slug, slot)) return undefined;
  const version = path.slice(path.lastIndexOf("/") + 1);
  const widths = WIDTHS.get(`${slot}/${version}`);
  if (!widths) return undefined;
  const url = (width: number) => `${origin}${path}?variant=home-${width}`;
  return {
    src: url(widths[1]),
    srcSet: widths.map((width) => `${url(width)} ${width}w`).join(", "),
  };
}
