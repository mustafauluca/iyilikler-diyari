#!/usr/bin/env python3
"""
Syncs compiled offline web bundle into /android-clone/app/src/main/assets/www/
with an ES2015 / Chrome 44+ (Android 5.0 Lollipop WebView) IIFE bundle,
lightweight polyfills, low-overhead Lollipop startup defaults, and real PNG launcher icons.
"""

import os
import re
import shutil
import struct
import subprocess
import zlib

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(ROOT_DIR, "dist")
ANDROID_DIR = os.path.join(ROOT_DIR, "android-clone")
WWW_DIR = os.path.join(ANDROID_DIR, "app", "src", "main", "assets", "www")
RES_DIR = os.path.join(ANDROID_DIR, "app", "src", "main", "res")


def make_png_rgba(width: int, height: int, pixels: bytes) -> bytes:
    """Create valid RGBA PNG file using only Python stdlib zlib/struct."""
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(pixels[y * stride:(y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), level=9)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def generate_launcher_icons():
    """Generate Kaaba-gold & emerald rounded icon PNGs for mipmap-mdpi/hdpi/xhdpi/xxhdpi (Android 5+ safe)."""
    sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
    }
    for folder, size in sizes.items():
        buf = bytearray(size * size * 4)
        cx = size / 2.0
        cy = size / 2.0
        r_outer = size * 0.44
        for y in range(size):
            for x in range(size):
                dx = abs(x + 0.5 - cx)
                dy = abs(y + 0.5 - cy)
                idx = (y * size + x) * 4
                # Rounded square badge
                in_badge = (dx <= r_outer and dy <= r_outer and (dx * dx + dy * dy <= (r_outer * 1.24) ** 2))
                if not in_badge:
                    buf[idx:idx + 4] = b"\x00\x00\x00\x00"
                    continue

                # Border gold
                near_edge = (dx > r_outer * 0.88 or dy > r_outer * 0.88)
                # Kaaba cube silhouette in center
                in_cube = (dx < size * 0.20 and (y - cy) > -size * 0.17 and (y - cy) < size * 0.21)
                in_kiswa_band = in_cube and (-size * 0.10 < (y - cy) < -size * 0.03)
                if near_edge or in_kiswa_band:
                    # Gold #D4AF37
                    buf[idx:idx + 4] = bytes([212, 175, 55, 255])
                elif in_cube:
                    # Deep Kaaba charcoal #121316
                    buf[idx:idx + 4] = bytes([18, 19, 22, 255])
                else:
                    # Ravza Emerald background #1B4D3E
                    buf[idx:idx + 4] = bytes([27, 77, 62, 255])

        out_dir = os.path.join(RES_DIR, folder)
        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, "ic_launcher.png"), "wb") as f:
            f.write(make_png_rgba(size, size, bytes(buf)))


ANDROID5_POLYFILLS_JS = r"""(function () {
  if (typeof window === 'undefined') return;
  window.__ANDROID_CLONE__ = {
    minSdk: 21,
    targetLabel: 'Android 5+ (Lollipop)',
    defaultQuality: 2,
    offlineAssets: true
  };
  try {
    if (typeof window.globalThis === 'undefined') {
      window.globalThis = window;
    }
    if (typeof window.queueMicrotask !== 'function') {
      window.queueMicrotask = function (cb) {
        Promise.resolve().then(cb);
      };
    }
    if (typeof Object.fromEntries !== 'function') {
      Object.fromEntries = function (entries) {
        var out = {};
        if (!entries) return out;
        for (var i = 0; i < entries.length; i++) {
          var pair = entries[i];
          if (pair && pair.length >= 2) out[pair[0]] = pair[1];
        }
        return out;
      };
    }
    if (!Array.prototype.flat) {
      Array.prototype.flat = function (depth) {
        var d = depth === undefined ? 1 : Number(depth);
        var res = [];
        for (var i = 0; i < this.length; i++) {
          if (i in this) {
            var item = this[i];
            if (Array.isArray(item) && d > 0) {
              res = res.concat(item.flat(d - 1));
            } else {
              res.push(item);
            }
          }
        }
        return res;
      };
    }
    if (!Array.prototype.at) {
      Array.prototype.at = function (n) {
        var idx = Math.trunc(n) || 0;
        if (idx < 0) idx += this.length;
        return idx < 0 || idx >= this.length ? undefined : this[idx];
      };
    }
    if (!String.prototype.replaceAll) {
      String.prototype.replaceAll = function (search, replacement) {
        return this.split(search).join(replacement);
      };
    }
    if (typeof window.ResizeObserver === 'undefined') {
      window.ResizeObserver = function (callback) {
        this._cb = callback;
        this._targets = [];
        this._onResize = function () {
          var entries = [];
          for (var i = 0; i < this._targets.length; i++) {
            var el = this._targets[i];
            entries.push({ target: el, contentRect: el.getBoundingClientRect() });
          }
          if (entries.length && this._cb) this._cb(entries, this);
        }.bind(this);
      };
      window.ResizeObserver.prototype.observe = function (target) {
        if (this._targets.indexOf(target) === -1) {
          this._targets.push(target);
          window.addEventListener('resize', this._onResize);
        }
      };
      window.ResizeObserver.prototype.unobserve = function (target) {
        this._targets = this._targets.filter(function (t) { return t !== target; });
      };
      window.ResizeObserver.prototype.disconnect = function () {
        this._targets = [];
        window.removeEventListener('resize', this._onResize);
      };
    }
    // İlk kurulumda Android 5 cihazlar için akıcı kalite profili (seviye 2) ayarla
    var key = 'elifba_system_settings';
    if (window.localStorage && !window.localStorage.getItem(key)) {
      window.localStorage.setItem(key, JSON.stringify({
        bayram_tatil_modu: false,
        hafta_ici_oyun_suresi_dk: 30,
        hafta_sonu_oyun_suresi_dk: 60,
        mola_suresi_dk: 10,
        gecme_orani: 0.8,
        tema_modu: 'acik',
        grafik_fizik_kalitesi: 2
      }));
    }
  } catch (e) {}
})();
"""


def find_dist_css():
    assets_dir = os.path.join(DIST_DIR, "assets")
    if os.path.isdir(assets_dir):
        for fn in sorted(os.listdir(assets_dir)):
            if fn.endswith(".css"):
                return fn
    return None


def build_es2015_bundle(assets_dir: str):
    esbuild_bin = os.path.join(ROOT_DIR, "node_modules", ".bin", "esbuild")
    if not os.path.exists(esbuild_bin):
        raise RuntimeError("esbuild binary not found in node_modules/.bin/esbuild")

    # Build classic IIFE bundle compatible with Android 5.0+ WebView (es2015 / Chrome 51+)
    cmd = [
        esbuild_bin,
        os.path.join(ROOT_DIR, "src", "main.tsx"),
        "--bundle",
        "--format=iife",
        "--target=es2015,chrome51",
        "--minify",
        "--define:process.env.NODE_ENV=\"production\"",
        "--loader:.tsx=tsx",
        "--loader:.ts=ts",
        "--loader:.css=empty",
        "--loader:.jpg=file",
        "--loader:.jpeg=file",
        "--loader:.png=file",
        "--loader:.svg=file",
        "--asset-names=media/[name]-[hash]",
        "--public-path=assets/",
        "--entry-names=app.android5",
        f"--outdir={assets_dir}",
    ]
    subprocess.run(cmd, cwd=ROOT_DIR, check=True)
    # Rename generated main.js -> app.android5.js if esbuild named it after entry basename
    main_js = os.path.join(assets_dir, "main.js")
    target_js = os.path.join(assets_dir, "app.android5.js")
    if os.path.exists(main_js) and not os.path.exists(target_js):
        os.replace(main_js, target_js)


def copy_offline_assets():
    if os.path.exists(WWW_DIR):
        shutil.rmtree(WWW_DIR)
    os.makedirs(os.path.join(WWW_DIR, "assets"), exist_ok=True)

    # Copy only offline-safe folders from dist/
    for folder in ("dersler", "ortak", "covers", "motor"):
        src = os.path.join(DIST_DIR, folder)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(WWW_DIR, folder), dirs_exist_ok=True)

    # Copy root cover.jpg & manifest if present
    for fn in ("cover.jpg", "manifest.webmanifest"):
        src = os.path.join(DIST_DIR, fn)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(WWW_DIR, fn))

    # Copy compiled Tailwind CSS from dist/assets/
    css_fn = find_dist_css()
    if css_fn:
        shutil.copy2(os.path.join(DIST_DIR, "assets", css_fn), os.path.join(WWW_DIR, "assets", "app.android5.css"))

    # Write polyfills & ES2015 IIFE JS bundle
    with open(os.path.join(WWW_DIR, "assets", "android5-polyfills.js"), "w", encoding="utf-8") as f:
        f.write(ANDROID5_POLYFILLS_JS)

    build_es2015_bundle(os.path.join(WWW_DIR, "assets"))

    # Rewrite index.html cleanly for Android 5+ offline WebView
    css_link = '  <link rel="stylesheet" href="assets/app.android5.css" />\n' if css_fn else ""
    index_html = f"""<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>İyilikler Diyarı | Android 5+</title>
  <style>
    html, body {{ touch-action: manipulation; -webkit-tap-highlight-color: transparent; overscroll-behavior: contain; }}
  </style>
{css_link}</head>
<body class="bg-[#121316] text-[#FAF7F0] m-0 p-0">
  <div id="root"></div>
  <script src="assets/android5-polyfills.js"></script>
  <script defer src="assets/app.android5.js"></script>
</body>
</html>
"""
    with open(os.path.join(WWW_DIR, "index.html"), "w", encoding="utf-8") as f:
        f.write(index_html)

    # Copy oyunlar/*/ cleanly as Android 5 compatible offline HTML routes (no .php files)
    dist_oyunlar = os.path.join(DIST_DIR, "oyunlar")
    www_oyunlar = os.path.join(WWW_DIR, "oyunlar")
    if os.path.isdir(dist_oyunlar):
        for slug in sorted(os.listdir(dist_oyunlar)):
            src_g = os.path.join(dist_oyunlar, slug)
            if not os.path.isdir(src_g):
                continue
            dst_g = os.path.join(www_oyunlar, slug)
            os.makedirs(dst_g, exist_ok=True)
            for sub in ("sesler", "modeller"):
                if os.path.isdir(os.path.join(src_g, sub)):
                    shutil.copytree(os.path.join(src_g, sub), os.path.join(dst_g, sub), dirs_exist_ok=True)
            if os.path.exists(os.path.join(src_g, "oyun.json")):
                shutil.copy2(os.path.join(src_g, "oyun.json"), os.path.join(dst_g, "oyun.json"))

            title = slug
            html_src = os.path.join(src_g, "index.html")
            if os.path.exists(html_src):
                with open(html_src, "r", encoding="utf-8") as f:
                    m = re.search(r"<title>(.*?)</title>", f.read())
                    if m:
                        title = m.group(1)

            g_html = f"""<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <base href="../../" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>{title}</title>
  <script>
    window.__STANDALONE_GAME_ID__ = {repr(slug).replace("'", '"')};
  </script>
{css_link}</head>
<body class="bg-[#121316] text-[#FAF7F0] m-0 p-0 overflow-hidden">
  <div id="root"></div>
  <script src="assets/android5-polyfills.js"></script>
  <script defer src="assets/app.android5.js"></script>
</body>
</html>
"""
            with open(os.path.join(dst_g, "index.html"), "w", encoding="utf-8") as f:
                f.write(g_html)

    # Remove any accidental .php files inside www/
    for root, _, files in os.walk(WWW_DIR):
        for fn in files:
            if fn.endswith(".php"):
                os.remove(os.path.join(root, fn))


def main():
    generate_launcher_icons()
    copy_offline_assets()
    js_size = os.path.getsize(os.path.join(WWW_DIR, "assets", "app.android5.js"))
    print(f"Android 5+ (API 21) offline bundle synced -> {WWW_DIR} (app.android5.js: {js_size:,} bytes)")


if __name__ == "__main__":
    main()
