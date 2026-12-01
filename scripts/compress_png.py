"""Allège les captures PNG du guide : palette de 256 couleurs (tramage Floyd-Steinberg), largeur max 1100 px.

Le format reste PNG (le générateur Word ne lit que le PNG). Usage : uv run python scripts/compress_png.py docs/jury/guide
"""

import sys
from pathlib import Path

from PIL import Image

MAX_WIDTH = 1100


def compress(path: Path) -> tuple[int, int]:
    before = path.stat().st_size
    with Image.open(path) as img:
        rgb = img.convert("RGB")
    if rgb.width > MAX_WIDTH:
        rgb = rgb.resize((MAX_WIDTH, round(rgb.height * MAX_WIDTH / rgb.width)), Image.Resampling.LANCZOS)
    rgb.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(
        path, optimize=True
    )
    return before, path.stat().st_size


def main(folder: str) -> None:
    files = sorted(Path(folder).glob("*.png"))
    if not files:
        raise SystemExit(f"Aucun PNG dans {folder}")
    total_before = total_after = 0
    for f in files:
        before, after = compress(f)
        total_before += before
        total_after += after
    print(f"ok  {len(files)} PNG : {total_before / 1e6:.1f} Mo -> {total_after / 1e6:.1f} Mo")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage : compress_png.py <dossier>")
    main(sys.argv[1])
