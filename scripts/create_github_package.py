#!/usr/bin/env python3
"""
Builds a clean, minimal, GitHub-upload-ready ZIP archive (dist_archive/iyilikler_diyari_github.zip)
and verifies zero large files, zero secrets/runtime DBs, and presence of GitHub Actions workflow.
All generated artifacts (node_modules, dist, release, android www, desktop www) are excluded
because GitHub Actions rebuilds them automatically on push.
"""

import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "dist_archive")
OUT_ZIP = os.path.join(OUT_DIR, "iyilikler_diyari_github.zip")

INCLUDE_FILES = [
    ".gitignore",
    ".env.example",
    "package.json",
    "bun.lock",
    "index.html",
    "tsconfig.json",
    "vite.config.ts",
    "server.ts",
    "metadata.json",
    "README.md",
]

INCLUDE_DIRS = [
    ".github",
    "github-workflow",
    "src",
    "public",
    "scripts",
    "migration",
    "android-clone",
    "desktop-app",
]

SKIP_DIR_PREFIXES = (
    "android-clone/app/src/main/assets/www",
    "android-clone/app/build",
    "android-clone/.gradle",
    "desktop-app/www",
    "desktop-app/dist-win",
    "desktop-app/node_modules",
    "public/uploads/videolar",
    "node_modules",
    ".git",
    ".data",
    "__pycache__",
)

SKIP_EXT = {
    ".sqlite",
    ".sqlite3",
    ".sqlite-wal",
    ".sqlite-shm",
    ".db",
    ".zip",
    ".bak",
    ".log",
    ".csv",
    ".pyc",
}

SKIP_BASENAMES = {
    "installed.lock",
    "db_config.json",
    "config.local.php",
    "admin.txt",
    ".DS_Store",
}


def should_skip(rel_path: str) -> bool:
    norm = rel_path.replace("\\", "/")
    for pref in SKIP_DIR_PREFIXES:
        if norm == pref or norm.startswith(pref + "/"):
            return True
    base = os.path.basename(norm)
    if base in SKIP_BASENAMES:
        return True
    if base.startswith(".env") and base != ".env.example":
        return True
    _, ext = os.path.splitext(base.lower())
    if ext in SKIP_EXT:
        return True
    if norm.startswith("public/oyunlar/") and (base == "index.html" or base == "index.php" or base == "oyun.json"):
        # Keep oyunlar metadata; CI regenerates index.html with fresh Vite hashes during npm run build
        return False
    return False


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    if os.path.exists(OUT_ZIP):
        os.remove(OUT_ZIP)

    added = []
    max_file = (0, "")

    with zipfile.ZipFile(OUT_ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for fn in INCLUDE_FILES:
            full = os.path.join(ROOT, fn)
            if os.path.isfile(full):
                zf.write(full, fn)
                sz = os.path.getsize(full)
                added.append(fn)
                if sz > max_file[0]:
                    max_file = (sz, fn)

        for d in INCLUDE_DIRS:
            d_full = os.path.join(ROOT, d)
            if not os.path.isdir(d_full):
                continue
            for root, dirs, files in os.walk(d_full):
                rel_root = os.path.relpath(root, ROOT).replace("\\", "/")
                if should_skip(rel_root):
                    dirs[:] = []
                    continue
                dirs[:] = sorted([sd for sd in dirs if not should_skip(f"{rel_root}/{sd}")])
                for fn in sorted(files):
                    rel = f"{rel_root}/{fn}"
                    if should_skip(rel):
                        continue
                    full = os.path.join(root, fn)
                    zf.write(full, rel)
                    sz = os.path.getsize(full)
                    added.append(rel)
                    if sz > max_file[0]:
                        max_file = (sz, rel)

    assert ".github/workflows/build-apps.yml" in added, "Workflow missing from GitHub ZIP!"
    assert "github-workflow/build-apps.yml" in added, "Backup workflow copy missing!"
    assert "android-clone/app/build.gradle" in added, "Android build.gradle missing!"
    assert "desktop-app/package.json" in added, "Desktop package.json missing!"
    assert max_file[0] < 20 * 1024 * 1024, f"File too large for GitHub web upload: {max_file}"

    zip_size = os.path.getsize(OUT_ZIP)
    print(f"Created clean GitHub upload package: {OUT_ZIP}")
    print(f"  Files included: {len(added)}")
    print(f"  ZIP size: {zip_size / (1024*1024):.2f} MB")
    print(f"  Largest single file: {max_file[1]} ({max_file[0] / (1024*1024):.2f} MB)")


if __name__ == "__main__":
    main()
