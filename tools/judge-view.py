"""Judge view: an approximation of what make.fun's judge is shown for one entry, built from its
dossier.json, for local mock judging. RULES.txt describes the real one (dossier-view/v1): one JPEG
contact sheet (the cover fitted inside 768 x 480 on top, the other screenshots in a row beneath it,
each in a smaller cell, never enlarged) and a short outline of the source (the Source files and
Totals lines, then each file's path and size with its first declarations). The real view's exact
cell sizes and outline budget are not published, so this one is close, not identical.

    /usr/bin/python3 tools/judge-view.py <dossier.json> <out dir> [--outline-lines 45]

Writes <out dir>/contact.jpg and <out dir>/outline.md. Needs Pillow.
"""
import argparse
import base64
import io
import json
import os
import re

from PIL import Image

COVER_BOX = (768, 480)
DECLARATION = re.compile(
    r"^\s*(export\s+)?(default\s+)?(async\s+)?(function\*?\s+\w+|class\s+\w+|const\s+\w+|let\s+\w+|var\s+\w+)"
)


def fit(image, box):
    """Shrink (never enlarge) to fit inside box, keeping the aspect ratio."""
    scale = min(box[0] / image.width, box[1] / image.height, 1.0)
    return image.resize((max(1, round(image.width * scale)), max(1, round(image.height * scale))), Image.LANCZOS)


def contact_sheet(images):
    """The cover on top, fitted to 768 x 480; the others in one row beneath, in equal cells."""
    cover = fit(images[0], COVER_BOX)
    others = images[1:]
    cell_w = COVER_BOX[0] // max(1, len(others))
    cell_h = round(cell_w * COVER_BOX[1] / COVER_BOX[0])
    smalls = [fit(im, (cell_w - 4, cell_h - 4)) for im in others]
    height = cover.height + (cell_h if smalls else 0)
    sheet = Image.new("RGB", (COVER_BOX[0], height), (16, 16, 16))
    sheet.paste(cover, ((COVER_BOX[0] - cover.width) // 2, 0))
    for i, im in enumerate(smalls):
        sheet.paste(im, (i * cell_w + (cell_w - im.width) // 2, cover.height + (cell_h - im.height) // 2))
    return sheet


def outline(text, max_lines):
    """Each source file's heading line, then its first declarations, shared out until the budget runs out."""
    lines = text.split("\n")
    head = [l for l in lines[:12] if l.startswith("Source files") or l.startswith("Totals")]
    files = []
    current = None
    for line in lines:
        m = re.match(r"^### (\S+) \((\d+) lines, (\d+) bytes\)", line)
        if m:
            current = {"path": m.group(1), "size": f"{m.group(2)} lines, {m.group(3)} bytes", "decls": []}
            files.append(current)
            continue
        if current is None:
            continue
        if current["path"].endswith(".html"):
            if re.search(r'id="|<script|<link', line):
                current["decls"].append(line.strip()[:100])
        elif DECLARATION.match(line):
            current["decls"].append(line.strip()[:100].rstrip("{ ").rstrip())
    out = ["Outline of the entry's own source (paths, sizes, first declarations):"] + head
    budget = max_lines - len(out) - len(files) - 1
    per_file = max(1, budget // max(1, len(files)))
    shown = 0
    for f in files:
        out.append(f"{f['path']} ({f['size']})")
        for d in f["decls"][:per_file]:
            out.append("  " + d)
            shown += 1
    left = sum(len(f["decls"]) for f in files) - shown
    out.append(f"[{left} more declarations left out]")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dossier")
    ap.add_argument("out")
    ap.add_argument("--outline-lines", type=int, default=45)
    a = ap.parse_args()
    d = json.load(open(a.dossier))
    os.makedirs(a.out, exist_ok=True)
    images = [Image.open(io.BytesIO(base64.b64decode(im["base64"]))).convert("RGB") for im in d["images"]]
    contact_sheet(images).save(os.path.join(a.out, "contact.jpg"), quality=85)
    with open(os.path.join(a.out, "outline.md"), "w") as f:
        f.write(outline(d["text"], a.outline_lines) + "\n")
    print("wrote", os.path.join(a.out, "contact.jpg"), "and outline.md")


if __name__ == "__main__":
    main()
