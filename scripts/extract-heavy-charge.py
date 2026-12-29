"""Build the lossless, padded charge atlas from the approved original WebP.

Usage: python scripts/extract-heavy-charge.py path/to/source.webp
Requires Pillow (only for asset preparation; not a runtime dependency).
"""
import sys
from pathlib import Path
from PIL import Image

SOURCE_SIZE = (1774, 887)
CELL = (256, 320)
PIVOT = (128, 168)
# Cuts sit in the measured transparent gaps, not on a uniform source grid.
CUTS = (0, 222, 445, 650, 880, 1100, 1320, 1545, 1774)
CENTERS = (
    ((125, 303), (333, 306), (554, 305), (776, 307), (992, 305), (1210, 307), (1435, 304), (1658, 305)),
    ((122, 621), (337, 620), (548, 620), (772, 619), (991, 620), (1212, 620), (1431, 620), (1654, 620)),
)
# The WebP has background compression noise at alpha 1–8 throughout the canvas.
# Drop only these near-invisible pixels; keep all stronger RGBA values unchanged.
CLEAN_ALPHA = 8

def extract(source):
    im = Image.open(source)
    if im.mode != "RGBA" or im.size != SOURCE_SIZE:
        raise ValueError(f"Unexpected sheet: {im.mode} {im.size}")
    atlas = Image.new("RGBA", (CELL[0] * 8, CELL[1] * 2))
    for row, (top, bottom) in enumerate(((0, 440), (440, 887))):
        for i, (left, right) in enumerate(zip(CUTS, CUTS[1:])):
            crop = im.crop((left, top, right, bottom))
            crop.putalpha(crop.getchannel("A").point(lambda a: 0 if a <= CLEAN_ALPHA else a))
            box = crop.getchannel("A").getbbox()
            if not box:
                raise ValueError(f"Empty frame {row}:{i}")
            center = CENTERS[row][i]
            x = PIVOT[0] + left + box[0] - center[0]
            y = PIVOT[1] + top + box[1] - center[1]
            frame = crop.crop(box)
            if x < 2 or y < 2 or x + frame.width > CELL[0] - 2 or y + frame.height > CELL[1] - 2:
                raise ValueError(f"Frame {row}:{i} would clip")
            atlas.paste(frame, (i * CELL[0] + x, row * CELL[1] + y))
            print(f"{row}:{i + 1} {frame.size} aligned at ({x}, {y})")
    out = Path(__file__).resolve().parents[1] / "dist/assets/vfx/heavy-charge/atlas.webp"
    # Clear hidden RGB only at fully transparent pixels; visible RGBA stays exact.
    mask = atlas.getchannel("A").point(lambda a: 255 if a else 0)
    atlas = Image.composite(atlas, Image.new("RGBA", atlas.size), mask)
    atlas.save(out, lossless=True, exact=True, method=6)
    check = Image.open(out).convert("RGBA")
    if check.tobytes() != atlas.tobytes():
        raise ValueError("RGBA changed in encoding")
    print(f"Validated {out.name}: {check.size}, 16 frames, lossless alpha")

if __name__ == "__main__":
    extract(sys.argv[1])
