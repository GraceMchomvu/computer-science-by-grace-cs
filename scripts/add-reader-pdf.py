#!/usr/bin/env python3
"""Turn a PDF into watermarked reader pages and add it to the notes catalog.

The website never links the PDF. Commit the new page images and the catalog
change, then point paper1/topics.json at the printed document id.

Example:
  python3 scripts/add-reader-pdf.py questions.pdf \
    --title "Hardware — Topical past paper questions" \
    --topic "3 Hardware" \
    --type "Past-paper practice" \
    --level as-9618 \
    --level-label "AS Level 9618"
"""
import argparse
import json
import secrets
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "assets" / "reader" / "catalog.json"
PAGE_DIR = ROOT / "assets" / "reader" / "p"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
INDIGO = (61, 52, 139, 42)
TARGET_W = 1400


def render_page(page):
    zoom = TARGET_W / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def stamp(img, page_no, page_count):
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    font = ImageFont.truetype(FONT, 54)
    tile = Image.new("RGBA", (380, 150), (0, 0, 0, 0))
    ImageDraw.Draw(tile).text((12, 40), "Grace.CS", font=font, fill=INDIGO)
    tile = tile.rotate(32, expand=True, resample=Image.Resampling.BICUBIC)
    for y in range(-80, img.height, 260):
        for x in range(-80, img.width, 340):
            overlay.alpha_composite(tile, (x, y))
    base = img.convert("RGBA")
    base.alpha_composite(overlay)
    flat = Image.new("RGB", base.size, (255, 255, 255))
    flat.paste(base, mask=base.split()[-1])

    foot_h = 40
    out = Image.new("RGB", (flat.width, flat.height + foot_h), (255, 255, 255))
    out.paste(flat, (0, 0))
    draw = ImageDraw.Draw(out)
    draw.line((0, flat.height, flat.width, flat.height), fill=(61, 52, 139), width=3)
    small = ImageFont.truetype(FONT_REG, 16)
    draw.text((16, flat.height + 10), "Computer Science By Grace.CS  ·  csbygrace.com", font=small, fill=(61, 52, 139))
    label = "Page %d of %d" % (page_no, page_count)
    tw = draw.textlength(label, font=small)
    draw.text((flat.width - tw - 16, flat.height + 10), label, font=small, fill=(61, 52, 139))
    return out


def new_id(existing):
    while True:
        doc_id = secrets.token_hex(6)
        if doc_id not in existing:
            return doc_id


def main():
    parser = argparse.ArgumentParser(description="Add a PDF to the protected reader catalog.")
    parser.add_argument("pdf")
    parser.add_argument("--title", required=True)
    parser.add_argument("--topic", required=True)
    parser.add_argument("--type", required=True)
    parser.add_argument("--level", required=True)
    parser.add_argument("--level-label", required=True)
    args = parser.parse_args()

    pdf = Path(args.pdf)
    if not pdf.is_file():
        raise SystemExit("PDF not found: " + str(pdf))
    catalog = json.loads(CATALOG.read_text())
    docs = catalog.setdefault("docs", {})
    doc_id = new_id(docs)
    src = pymupdf.open(pdf)
    names = []
    widths = []
    heights = []
    PAGE_DIR.mkdir(parents=True, exist_ok=True)
    total = src.page_count
    for i, page in enumerate(src, start=1):
        image = stamp(render_page(page), i, total)
        name = secrets.token_hex(8) + ".webp"
        image.save(PAGE_DIR / name, "WEBP", quality=74, method=4)
        names.append(name)
        widths.append(image.width)
        heights.append(image.height)
        print("page", i, "/", total, flush=True)
    docs[doc_id] = {
        "title": args.title,
        "topic": args.topic,
        "type": args.type,
        "level": args.level,
        "levelLabel": args.level_label,
        "pages": names,
        "widths": widths,
        "heights": heights,
    }
    CATALOG.write_text(json.dumps(catalog, indent=1, ensure_ascii=False) + "\n")
    print("doc", doc_id)


if __name__ == "__main__":
    main()
