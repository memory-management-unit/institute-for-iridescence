#!/usr/bin/env python3
"""Create an inspo card note for an image added to garden/inspo/img/.

Usage: make-inspo-card.py "<path to image>"

The path comes from Obsidian Shell Commands' {{event_file_path:absolute}}
and may arrive with escaped slashes (\\/Users\\/...), escaped dashes, or an
escaped extension (\\\\.jpg). All of those are normalised here.

Writes <vault>/garden/inspo/cards/<stem>.md unless that card already exists.
"""
import os
import sys
import unicodedata

IMG_DIR = os.path.join("garden", "inspo", "img")
CARD_DIR = os.path.join("garden", "inspo", "cards")
EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".svg")


def clean_title(stem):
    title = stem.replace("_", " ").replace("-", " ").strip()
    title = " ".join(title.split())
    if stem.startswith("nter-"):
        title = "Inter-dimensional portal"
    return title


def normalize(path):
    """Undo Shell Commands path escaping and Unicode normalisation."""
    path = path.strip().strip('"').strip("'")
    path = path.replace("\\/", "/").replace("\\-", "-").replace("\\_", "_")
    path = path.replace("\\ ", " ")
    path = path.replace("\\.", ".")
    path = path.replace("\\", "/")
    path = unicodedata.normalize("NFC", path)
    path = os.path.expanduser(path)
    return os.path.normpath(path)


def find_vault(path):
    """Walk up from the file looking for a folder that has garden/inspo/img."""
    parts = path.split(os.sep)
    for i in range(len(parts), 0, -1):
        candidate = os.sep.join(parts[:i])
        if os.path.isdir(os.path.join(candidate, "garden", "inspo", "img")):
            return candidate
    return None


def main(path):
    path = normalize(path)
    vault = find_vault(path)
    if vault is None:
        print(f"no vault root found for: {path}")
        print("cwd:", os.getcwd())
        print("argv:", repr(sys.argv))
        return 1
    rel = os.path.relpath(path, vault)
    if not rel.startswith(IMG_DIR + os.sep):
        print(f"ignored (not in {IMG_DIR}): {rel}")
        return 0
    name = os.path.basename(rel)
    name = name.lstrip("\\/")
    stem, ext = os.path.splitext(name)
    if not stem:
        print(f"ignored (empty filename): {name}")
        return 0
    # Shell Commands fires on create, so the file may still be being written
    # and may not have its extension yet. If there's no extension, detect the
    # image type from the file's magic bytes and add the extension.
    if not ext and os.path.isfile(path):
        with open(path, "rb") as f:
            head = f.read(12)
        for magic, guessed in ((b"\xff\xd8\xff", ".jpg"), (b"\x89PNG", ".png"),
                               (b"GIF8", ".gif"), (b"RIFF", ".webp"), (b"BM", ".bmp")):
            if head.startswith(magic):
                ext = guessed
                name = stem + ext
                break
    if ext.lower() not in EXTENSIONS:
        print(f"ignored (no image extension): {name}")
        return 0
    card_path = os.path.join(vault, CARD_DIR, stem + ".md")
    if os.path.exists(card_path):
        print(f"card already exists: {card_path}")
        return 0
    os.makedirs(os.path.dirname(card_path), exist_ok=True)
    card = f"""---
type: inspo-card
image: "[[{name}]]"
source: ""
tags:
  - inspo
---

![[{name}]]

# {clean_title(stem)}

## notes

## references
"""
    with open(card_path, "w") as f:
        f.write(card)
    print(f"created {card_path}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("usage: make-inspo-card.py <image path>")
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
