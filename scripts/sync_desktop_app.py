#!/usr/bin/env python3
"""
Sync compiled dist/ web portal into desktop-app/www/ for Electron Windows .exe builds.
Also generates desktop-app/build/icon.png using pure Python stdlib.
"""

import os
import shutil
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(ROOT, "dist")
DESKTOP_WWW = os.path.join(ROOT, "desktop-app", "www")
DESKTOP_BUILD = os.path.join(ROOT, "desktop-app", "build")


def write_png_icon(path: str, size: int = 256):
    # Emerald & Gold geometric dome icon (matches portal identity)
    bg = (18, 19, 22, 255)       # #121316
    emerald = (27, 77, 62, 255)  # #1B4D3E
    gold = (212, 175, 55, 255)   # #D4AF37
    cream = (243, 229, 171, 255) # #F3E5AB

    raw = bytearray()
    cx = size / 2.0
    cy = size / 2.0
    r_outer = size * 0.44
    r_inner = size * 0.36
    r_star = size * 0.14

    for y in range(size):
        raw.append(0)
        for x in range(size):
            dx = x - cx
            dy = y - cy
            d2 = dx * dx + dy * dy
            if d2 <= r_star * r_star:
                px = cream
            elif d2 <= r_inner * r_inner:
                px = emerald
            elif d2 <= r_outer * r_outer:
                px = gold
            else:
                px = bg
            raw.extend(px)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def sync_www():
    if not os.path.isdir(DIST_DIR):
        raise SystemExit("dist/ not found. Run `npm run build` first.")
    if os.path.exists(DESKTOP_WWW):
        shutil.rmtree(DESKTOP_WWW)
    os.makedirs(DESKTOP_WWW, exist_ok=True)

    skip_dirs = {"api", "admin", "database", "araclar"}
    skip_ext = {".php", ".sql", ".sqlite", ".lock", ".csv", ".bak"}

    for root, dirs, files in os.walk(DIST_DIR):
        dirs[:] = [d for d in dirs if d not in skip_dirs]
        rel_root = os.path.relpath(root, DIST_DIR)
        dest_root = DESKTOP_WWW if rel_root == "." else os.path.join(DESKTOP_WWW, rel_root)
        os.makedirs(dest_root, exist_ok=True)
        for fn in files:
            _, ext = os.path.splitext(fn.lower())
            if ext in skip_ext:
                continue
            if fn in {".htaccess", "config.local.php", "admin.txt"}:
                continue
            shutil.copy2(os.path.join(root, fn), os.path.join(dest_root, fn))

    write_png_icon(os.path.join(DESKTOP_BUILD, "icon.png"), 256)
    print(f"Synced desktop-app/www/ and generated desktop-app/build/icon.png")


if __name__ == "__main__":
    sync_www()
