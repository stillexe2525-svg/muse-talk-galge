#!/usr/bin/env python3
"""Cut face icons out of generated expression images.

The agent decides where the face is by looking at the images; this script only
draws a grid to read coordinates from, and crops where it is told.

  python3 faces.py grid neutral.png neutral-grid.png
      Draws lines about every 1/16 of the image (64 px on 1024, 100 px on
      1600; --step to choose), labelled with their coordinates, over a copy of
      the image, so that the agent can read off a square around the face.

  python3 faces.py crop --box 320,180,560 --out faces/ neutral.png happy.png ...
  python3 faces.py crop --box 320,180,560 --box sad=330,190,560 --out faces/ *.png
      Crops each image to the square at x,y with sides of size pixels (one
      --box for all, NAME=x,y,size for the image whose file stem is NAME),
      writes faces/<stem>.webp at 512 x 512, and faces/_sheet.png, all crops
      side by side with their names, for the agent to check.

Needs Pillow (python3 -m pip install --user pillow).
"""
import argparse
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("Pillow is not installed: python3 -m pip install --user pillow")

SIZE = 512
STEPS = (16, 25, 32, 50, 64, 100, 128, 200, 256)


def grid(args: argparse.Namespace) -> None:
    image = Image.open(args.image).convert("RGB")
    draw = ImageDraw.Draw(image)
    w, h = image.size
    step = args.step or min(STEPS, key=lambda s: abs(s - min(w, h) / 16))
    try:  # Pillow 10.1 and later scale the default font; older ones draw it small
        font = ImageFont.load_default(size=max(12, min(w, h) // 50))
    except TypeError:
        font = ImageFont.load_default()
    for x in range(0, w, step):
        major = x % (step * 4) == 0
        draw.line([(x, 0), (x, h)], fill=(255, 0, 0) if major else (255, 160, 160), width=2 if major else 1)
        draw.text((x + 2, 2), str(x), fill=(255, 0, 0), font=font)
    for y in range(0, h, step):
        major = y % (step * 4) == 0
        draw.line([(0, y), (w, y)], fill=(0, 0, 255) if major else (160, 160, 255), width=2 if major else 1)
        draw.text((2, y + 2), str(y), fill=(0, 0, 255), font=font)
    image.save(args.out)
    print(f"{args.out}: {w} x {h}, lines every {step} px")


def parse_box(text: str) -> tuple[int, int, int]:
    parts = [int(v) for v in text.split(",")]
    if len(parts) != 3 or parts[2] <= 0:
        raise argparse.ArgumentTypeError(f"box must be x,y,size: {text}")
    return parts[0], parts[1], parts[2]


def crop(args: argparse.Namespace) -> None:
    default = None
    named: dict[str, tuple[int, int, int]] = {}
    for spec in args.box:
        if "=" in spec:
            name, value = spec.split("=", 1)
            named[name] = parse_box(value)
        else:
            default = parse_box(spec)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    crops: list[tuple[str, Image.Image]] = []
    for path in map(Path, args.images):
        box = named.get(path.stem, default)
        if box is None:
            sys.exit(f"no --box for {path.name}")
        x, y, size = box
        image = Image.open(path).convert("RGB")
        w, h = image.size
        if x < 0 or y < 0 or x + size > w or y + size > h:
            print(f"warning: {path.name}: box {x},{y},{size} goes outside {w} x {h}; the outside is filled", file=sys.stderr)
        face = image.crop((x, y, x + size, y + size)).resize((SIZE, SIZE), Image.LANCZOS)
        target = out / f"{path.stem}.webp"
        face.save(target, "WEBP", quality=88)
        crops.append((path.stem, face))
        print(f"{target}: from {x},{y},{size}")
    thumb = 192
    sheet = Image.new("RGB", (thumb * min(len(crops), 5), (thumb + 20) * ((len(crops) + 4) // 5)), "white")
    draw = ImageDraw.Draw(sheet)
    for i, (name, face) in enumerate(crops):
        cx, cy = (i % 5) * thumb, (i // 5) * (thumb + 20)
        sheet.paste(face.resize((thumb, thumb)), (cx, cy))
        draw.text((cx + 4, cy + thumb + 4), name, fill="black")
    sheet.save(out / "_sheet.png")
    print(f"{out / '_sheet.png'}: {len(crops)} faces")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    g = sub.add_parser("grid", help="draw a coordinate grid over an image")
    g.add_argument("image")
    g.add_argument("out")
    g.add_argument("--step", type=int, default=None, help="pixels between lines; chosen from the size if left out")
    g.set_defaults(run=grid)
    c = sub.add_parser("crop", help="crop squares to 512 px webp icons")
    c.add_argument("--box", action="append", required=True, help="x,y,size for all, or NAME=x,y,size")
    c.add_argument("--out", required=True)
    c.add_argument("images", nargs="+")
    c.set_defaults(run=crop)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
