#!/usr/bin/env python3
"""Create an inspo card note for an image dropped into garden/inspo/img/.

Usage: make-inspo-card.py "/abs/path/.../garden/inspo/img/Some_Image.jpg"

Writes <vault>/garden/inspo/cards/<stem>.md unless that card already exists.
"""
import os
import sys

IMG_DIR = os.path.join("garden", "inspo", "img")
CARD_DIR = os.path.join("garden", "inspo", "cards")
EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".svg")


def clean_title(stem):
    title = stem.replace("_", " ").replace("-", " ").strip()
    title = " ".join(title.split())
    if stem.startswith("nter-"):
        title = "Inter-dimensional portal"
    return title


def find_vault(path):
    """Walk up from the file looking for a folder that has garden/inspo/img."""
    parts = os.path.normpath(path).split(os.sep)
    for i in range(len(parts), 0, -1):
        candidate = os.sep.join(parts[:i])
        if os.path.isdir(os.path.join(candidate, "garden", "inspo", "img")):
            return candidate
    return None


def main(path):
    path = os.path.normpath(path)
    vault = find_vault(path)
    if vault is None:
        print(f"no vault root found for: {path}")
        return 1
    rel = os.path.relpath(path, vault)
    if not rel.startswith(IMG_DIR + os.sep):
        print(f"ignored (not in {IMG_DIR}): {rel}")
        return 0
    name = os.path.basename(rel)
    stem, ext = os.path.splitext(name)
    if ext.lower() not in EXTENSIONS:
        print(f"ignored (not an image): {name}")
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
