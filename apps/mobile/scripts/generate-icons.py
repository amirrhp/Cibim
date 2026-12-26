#!/usr/bin/env python3
"""Generate Cibim PNG icons/splash from the design in assets/icon.svg.

Binary assets are NOT committed to git (repo stays text-only / pushable as
text). Run this once after cloning, and before any EAS/store build:

    python3 scripts/generate-icons.py        # requires Pillow: pip install pillow

Outputs (gitignored): assets/icon.png, splash-icon.png, favicon.png,
android-icon-{foreground,background,monochrome}.png
"""
from pathlib import Path

from PIL import Image, ImageDraw

ACCENT = (14, 124, 102, 255)      # #0E7C66
WHITE = (255, 255, 255, 255)
TRANSPARENT = (0, 0, 0, 0)
ASSETS = Path(__file__).resolve().parent.parent / "assets"


def draw_mark(draw: ImageDraw.ImageDraw, size: int, color=WHITE) -> None:
    """Pocket (rounded U) + coin, matching assets/icon.svg proportions."""
    s = size / 1024
    w = int(72 * s)
    # pocket sides + bottom arc
    draw.line([(272 * s, 320 * s), (272 * s, 540 * s)], fill=color, width=w)
    draw.line([(752 * s, 320 * s), (752 * s, 540 * s)], fill=color, width=w)
    draw.arc([272 * s, 300 * s, 752 * s, 780 * s], start=0, end=180, fill=color, width=w)
    draw.line([(272 * s, 320 * s), (752 * s, 320 * s)], fill=color, width=w)
    # coin
    r = 72 * s
    draw.ellipse([512 * s - r, 256 * s - r, 512 * s + r, 256 * s + r], fill=color)


def icon(size: int = 1024) -> Image.Image:
    img = Image.new("RGBA", (size, size), TRANSPARENT)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 224 / 1024), fill=ACCENT)
    draw_mark(d, size)
    return img


def foreground(size: int = 1024) -> Image.Image:
    """Adaptive-icon foreground: mark inside the safe zone, transparent bg."""
    img = Image.new("RGBA", (size, size), TRANSPARENT)
    inner = int(size * 0.66)
    mark = Image.new("RGBA", (inner, inner), TRANSPARENT)
    draw_mark(ImageDraw.Draw(mark), inner)
    img.alpha_composite(mark, ((size - inner) // 2, (size - inner) // 2))
    return img


def main() -> None:
    ASSETS.mkdir(exist_ok=True)
    icon().save(ASSETS / "icon.png")
    icon(512).save(ASSETS / "splash-icon.png")
    icon(48).save(ASSETS / "favicon.png")
    foreground().save(ASSETS / "android-icon-foreground.png")
    Image.new("RGBA", (1024, 1024), ACCENT).save(ASSETS / "android-icon-background.png")
    foreground().save(ASSETS / "android-icon-monochrome.png")
    print(f"icons written to {ASSETS}")


if __name__ == "__main__":
    main()
