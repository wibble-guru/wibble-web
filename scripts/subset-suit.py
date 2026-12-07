"""Regenerate the initial Wibble webfont with FontTools and Brotli installed."""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

fonts = Path(__file__).resolve().parents[1] / "src" / "app" / "fonts"
font = TTFont(fonts / "SUIT-Variable.woff2", recalcTimestamp=False)

# Cover the site chrome and home UI. Other glyphs use the original font.
codepoints = set(range(0x20, 0x100)) | set(range(0x2000, 0x2070))
src = fonts.parents[1]
sources = [
    src / "lib" / "site.ts",
    *src.glob("components/*.tsx"),
    *src.glob("app/(site)/(browse)/**/*.tsx"),
]
for source in sorted(sources):
    codepoints.update(ord(char) for char in source.read_text(encoding="utf-8") if "가" <= char <= "힣")

# Include common public catalog terms provided by the API.
codepoints.update(map(ord, "심야 편의점 앞선 자백 공포 추리"))

# The license reserves the original font name. Keep copyright and license records.
for record in font["name"].names:
    if record.nameID not in {0, 7, 8, 9, 10, 11, 12, 13, 14}:
        value = record.toUnicode()
        if "SUIT" in value:
            name = "WibbleCommon" if record.nameID in {6, 25} else "Wibble Common"
            record.string = value.replace("SUIT", name)

options = subset.Options()
options.layout_features = ["*"]
options.name_IDs = ["*"]
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=codepoints)
subsetter.subset(font)
font.save(fonts / "Wibble-Common-Variable.woff2")
