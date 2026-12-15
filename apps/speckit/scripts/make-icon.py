#!/usr/bin/env python3
"""Generates the app icon set from one drawing (requires Pillow).

The mark is one sleeve of a loaded barbell: plates grow left to right, so it also reads as a
rising progress chart. Colours come from src/ui/theme.ts (canvas, text, accent).

    python3 scripts/make-icon.py            # writes assets/*.png
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SS = 4  # supersampling for smooth edges

CANVAS = (16, 16, 18)          # theme canvas #101012
CENTER = (34, 33, 38)          # lighter centre of the background glow
GOLD_TOP = (241, 218, 174)     # light end of accent gradient
GOLD_BOTTOM = (201, 163, 104)  # deep end of accent gradient (#E2C48E sits between)
BAR = (150, 143, 132)          # warm grey bar, below the plates in emphasis


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vertical_gradient(size, top, bottom):
    w, h = size
    g = Image.new("RGB", (1, h))
    for y in range(h):
        g.putpixel((0, y), lerp(top, bottom, y / max(1, h - 1)))
    return g.resize((w, h))


def radial_background(n):
    """Dark canvas with a soft glow just above centre."""
    small = 256
    img = Image.new("RGB", (small, small), CANVAS)
    px = img.load()
    cx, cy, r = small * 0.5, small * 0.42, small * 0.75
    for y in range(small):
        for x in range(small):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / r
            px[x, y] = lerp(CENTER, CANVAS, min(1.0, d) ** 1.4)
    return img.resize((n, n), Image.BICUBIC)


def mark_layers(n, scale=1.0, dx=0.0):
    """Returns (bar_mask, plate_mask) for the mark drawn in an n×n box.

    Geometry is defined on a 1024 grid; `scale` shrinks it about the centre for adaptive icons.
    """
    big = n * SS
    f = big / 1024

    def box(x0, y0, x1, y1):
        c = 512
        return [((c + (v - c) * scale) + (dx if i % 2 == 0 else 0)) * f for i, v in enumerate((x0, y0, x1, y1))]

    bar = Image.new("L", (big, big), 0)
    plates = Image.new("L", (big, big), 0)
    db, dp = ImageDraw.Draw(bar), ImageDraw.Draw(plates)

    cy = 512
    bar_h = 54
    # Bar: from a rounded tip on the left, out past the right edge (the rest of the barbell).
    db.rounded_rectangle(box(200, cy - bar_h / 2, 1100, cy + bar_h / 2), radius=bar_h / 2 * f * scale, fill=255)
    # Collar after the largest plate.
    db.rounded_rectangle(box(700, cy - 76, 746, cy + 76), radius=14 * f * scale, fill=255)

    # Plates, small (outer) to large (inner): widths, heights, gaps on the 1024 grid.
    x = 322
    for w, h in ((92, 290), (104, 470), (118, 650)):
        dp.rounded_rectangle(box(x, cy - h / 2, x + w, cy + h / 2), radius=30 * f * scale, fill=255)
        x += w + 26
    return bar, plates


def paint(base, n, scale=1.0, dx=0.0, mono=None):
    """Composites the mark onto `base` (RGBA, size n·SS) and returns it."""
    big = n * SS
    bar, plates = mark_layers(n, scale, dx)
    if mono is not None:
        layer = Image.new("RGBA", (big, big), mono + (0,))
        both = Image.composite(Image.new("L", (big, big), 255), bar, plates)
        layer.putalpha(both)
        base.alpha_composite(layer)
        return base
    # Soft shadow under the plates for depth.
    shadow = plates.filter(ImageFilter.GaussianBlur(18 * SS * n / 1024))
    sh = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    sh.putalpha(shadow.point(lambda v: int(v * 0.55)))
    base.alpha_composite(sh, (0, int(10 * SS * n / 1024)))
    bar_layer = Image.new("RGBA", (big, big), BAR + (255,))
    bar_layer.putalpha(bar)
    base.alpha_composite(bar_layer)
    gold = vertical_gradient((big, big), GOLD_TOP, GOLD_BOTTOM).convert("RGBA")
    gold.putalpha(plates)
    base.alpha_composite(gold)
    # A thin highlight along each plate's top edge.
    shifted = Image.new("L", (big, big), 0)
    shifted.paste(plates, (0, max(1, int(5 * SS * n / 1024))))
    hl = ImageChops.subtract(plates, shifted)
    light = Image.new("RGBA", (big, big), (255, 246, 226, 0))
    light.putalpha(hl.point(lambda v: int(v * 0.5)))
    base.alpha_composite(light)
    return base


def render(n, background=True, scale=1.0, dx=0.0, mono=None, mark=True):
    big = n * SS
    if background:
        base = radial_background(big).convert("RGBA")
    else:
        base = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    if mark:
        paint(base, n, scale, dx, mono)
    return base.resize((n, n), Image.LANCZOS)


def main():
    # iOS app icon: opaque, full bleed (iOS applies its own corner mask).
    render(1024).convert("RGB").save(ASSETS / "icon.png")
    # Splash: the mark alone on transparent; the app's splash background is the dark canvas.
    render(1024, background=False, scale=0.8).save(ASSETS / "splash-icon.png")
    # Android adaptive icon: mark inside the 66 % safe zone, background separate.
    render(512, background=False, scale=0.62).save(ASSETS / "android-icon-foreground.png")
    render(512, mark=False).save(ASSETS / "android-icon-background.png")
    render(432, background=False, scale=0.62, mono=(255, 255, 255)).save(ASSETS / "android-icon-monochrome.png")
    render(48, scale=0.92).save(ASSETS / "favicon.png")
    print("wrote", ", ".join(p.name for p in sorted(ASSETS.glob("*.png"))))


if __name__ == "__main__":
    main()
