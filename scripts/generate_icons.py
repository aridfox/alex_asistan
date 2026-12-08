"""Generate crisp, high-resolution Alex app icons for PWA and Android."""

from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SIZE = 1024


def lerp_color(c1: tuple[int, int, int], c2: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))


def create_base_icon() -> Image.Image:
    # Radial gradient background
    bg = Image.new("RGBA", (SIZE, SIZE), (11, 16, 32, 255))
    px = bg.load()
    cx, cy = SIZE * 0.5, SIZE * 0.46
    max_dist = math.hypot(SIZE * 0.65, SIZE * 0.65)
    c_inner = (24, 38, 82)
    c_outer = (9, 13, 26)
    for y in range(SIZE):
        dy = y - cy
        for x in range(SIZE):
            t = min(1.0, math.hypot(x - cx, dy) / max_dist)
            r, g, b = lerp_color(c_inner, c_outer, t ** 1.15)
            px[x, y] = (r, g, b, 255)

    # Ambient glow layer
    glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((200, 180, 824, 804), fill=(34, 211, 238, 55))
    gd.ellipse((280, 260, 744, 724), fill=(129, 140, 248, 65))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    bg = Image.alpha_composite(bg, glow)

    # Orbital rings
    rings = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rings)
    rd.arc((180, 180, 844, 844), start=205, end=35, fill=(34, 211, 238, 190), width=14)
    rd.arc((225, 225, 799, 799), start=20, end=215, fill=(129, 140, 248, 175), width=10)
    rings_blur = rings.filter(ImageFilter.GaussianBlur(8))
    bg = Image.alpha_composite(bg, rings_blur)
    bg = Image.alpha_composite(bg, rings)

    # Stylized "A" monogram with glowing gradient feel
    letter_glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    lgd = ImageDraw.Draw(letter_glow)

    # Outer A strokes (two slanted legs + floating cyan crossbar/core)
    left_leg = [(512, 238), (566, 238), (378, 748), (314, 748)]
    right_leg = [(458, 238), (512, 238), (710, 748), (646, 748)]
    crossbar = [(392, 560), (632, 560), (610, 616), (414, 616)]

    lgd.polygon(left_leg, fill=(56, 189, 248, 130))
    lgd.polygon(right_leg, fill=(129, 140, 248, 130))
    lgd.polygon(crossbar, fill=(34, 211, 238, 160))
    letter_glow = letter_glow.filter(ImageFilter.GaussianBlur(22))
    bg = Image.alpha_composite(bg, letter_glow)

    letter = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ld = ImageDraw.Draw(letter)
    ld.polygon(left_leg, fill=(224, 247, 255, 255))
    ld.polygon(right_leg, fill=(165, 180, 252, 255))
    ld.polygon(crossbar, fill=(34, 211, 238, 255))

    # Apex AI spark diamond
    spark = [(512, 184), (534, 216), (512, 248), (490, 216)]
    ld.polygon(spark, fill=(34, 211, 238, 255))
    # Orbiting node dot
    ld.ellipse((782, 294, 822, 334), fill=(34, 211, 238, 255))
    ld.ellipse((202, 684, 236, 718), fill=(129, 140, 248, 255))

    bg = Image.alpha_composite(bg, letter)
    return bg


def make_round(img: Image.Image) -> Image.Image:
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, img.size[0], img.size[1]), fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def main() -> None:
    base = create_base_icon()

    # PWA icons
    web_icons = ROOT / "web" / "icons"
    web_icons.mkdir(parents=True, exist_ok=True)
    for sz in (192, 512):
        base.resize((sz, sz), Image.Resampling.LANCZOS).save(web_icons / f"icon-{sz}.png")

    # Android mipmap icons
    android_res = ROOT / "android" / "app" / "src" / "main" / "res"
    mipmaps = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, sz in mipmaps.items():
        d = android_res / folder
        d.mkdir(parents=True, exist_ok=True)
        sq = base.resize((sz, sz), Image.Resampling.LANCZOS)
        sq.save(d / "ic_launcher.png")
        make_round(sq).save(d / "ic_launcher_round.png")

    print("Icons generated successfully.")


if __name__ == "__main__":
    main()
