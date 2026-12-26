#!/usr/bin/env python3
"""
Splits the clean GitHub archive (dist_archive/iyilikler_diyari_github.zip) into
EXACTLY 10 numbered stages inside dist_archive/github_10_asama/ so users can
upload or git-push safely without hitting GitHub's file-count or payload limits.

Stage 10 intentionally contains ONLY `.github/workflows/build-apps.yml` so that
GitHub Actions triggers ONCE after all source files are already uploaded.
Also generates ready-to-run 10-stage git push scripts for Linux/macOS/Git Bash (.sh)
and Windows (.bat) plus a Turkish guide (ASAMA_REHBERI.txt).
"""

import os
import shutil
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_ZIP = os.path.join(ROOT, "dist_archive", "iyilikler_diyari_github.zip")
OUT_DIR = os.path.join(ROOT, "dist_archive", "github_10_asama")


def split_even(items: list[str], n_parts: int) -> list[list[str]]:
    k, m = divmod(len(items), n_parts)
    return [items[i * k + min(i, m):(i + 1) * k + min(i + 1, m)] for i in range(n_parts)]


def main():
    if not os.path.isfile(SRC_ZIP):
        raise SystemExit(f"Source archive missing: {SRC_ZIP}. Run scripts/create_github_package.py first.")

    if os.path.exists(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    os.makedirs(OUT_DIR, exist_ok=True)

    with zipfile.ZipFile(SRC_ZIP, "r") as zf:
        all_names = sorted(zf.namelist())

        s1, s2, s3, s4, s5, dersler_pool, oyunlar_pool, s10 = [], [], [], [], [], [], [], []

        for name in all_names:
            if name == ".github/workflows/build-apps.yml" or name.startswith(".github/"):
                s10.append(name)
            elif name.startswith(("android-clone/", "desktop-app/")):
                s2.append(name)
            elif name.startswith(("src/games/", "src/assets/")):
                s4.append(name)
            elif name.startswith("src/"):
                s3.append(name)
            elif name.startswith(("public/covers/", "public/dersler/")):
                dersler_pool.append(name)
            elif name.startswith("public/oyunlar/"):
                oyunlar_pool.append(name)
            elif name.startswith("public/"):
                s5.append(name)
            else:
                # Root config files, scripts/, migration/, github-workflow/
                s1.append(name)

        s6, s7 = split_even(dersler_pool, 2)
        s8, s9 = split_even(oyunlar_pool, 2)

        stages = [
            ("asama_01_kok_ve_kurulum", "Kök yapılandırma, scripts, migration ve yedek workflow", s1),
            ("asama_02_android_ve_desktop", "Android (5-9/9-13/13+) ve Windows EXE kaynakları", s2),
            ("asama_03_src_temel_ve_engine", "React çekirdek, bileşenler, servisler ve motor testleri", s3),
            ("asama_04_src_oyunlar_ve_gorseller", "2D/3D oyun motorları ve kapak görselleri", s4),
            ("asama_05_public_sistem", "PHP API, Admin paneli, DB şemaları, motor ve ortak", s5),
            ("asama_06_public_kapaklar_dersler_1", "Kapaklar ve dersler (1/2)", s6),
            ("asama_07_public_dersler_2", "Dersler (2/2)", s7),
            ("asama_08_public_oyunlar_1", "Modüler oyun rotaları (1/2)", s8),
            ("asama_09_public_oyunlar_2", "Modüler oyun rotaları (2/2)", s9),
            ("asama_10_workflow_baslat", "GitHub Actions otomatik APK + EXE derleme tetikleyici", s10),
        ]

        # Integrity check: exact union with zero duplicates and zero missing files
        combined = []
        for _, _, flist in stages:
            combined.extend(flist)
        assert len(combined) == len(all_names), f"Count mismatch: {len(combined)} vs {len(all_names)}"
        assert set(combined) == set(all_names), "File set mismatch!"
        assert len(s10) == 1 and s10[0] == ".github/workflows/build-apps.yml", f"Unexpected s10: {s10}"

        max_batch = max(len(flist) for _, _, flist in stages)
        guide_lines = [
            "İYİLİKLER DİYARI — 10 AŞAMALI GITHUB YÜKLEME / PUSH REHBERİ",
            "============================================================",
            "",
            f"Toplam: {len(all_names)} temiz dosya, 10 küçük paket (en büyük paket {max_batch} dosya).",
            "Aşama 10 (`.github/workflows/build-apps.yml`) bilinçli olarak EN SONA konuldu:",
            "Böylece 1-9 arası dosyalar yüklenirken GitHub Actions boşuna hata vermez;",
            "10. aşama yüklendiği anda 3 Android APK + Windows EXE + FTP ZIP otomatik üretilir.",
            "",
            "AŞAMA LİSTESİ:",
        ]

        sh_lines = [
            "#!/usr/bin/env bash",
            "set -e",
            "# Kullanim: bash git_10_asama_push.sh [dal_adi]  (varsayilan: main)",
            'BRANCH="${1:-main}"',
            'SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"',
            "push_with_retry() {",
            "  local n=1",
            "  while [ $n -le 3 ]; do",
            '    if git push -u origin "$BRANCH"; then return 0; fi',
            '    echo "Push basarisiz ($n/3), 4 sn bekleniyor..."',
            "    sleep 4",
            "    n=$((n+1))",
            "  done",
            "  return 1",
            "}",
            "",
        ]

        bat_lines = [
            "@echo off",
            "chcp 65001 >nul",
            "set BRANCH=%~1",
            "if \"%BRANCH%\"==\"\" set BRANCH=main",
            "set SCRIPT_DIR=%~dp0",
            "echo 10 asamali GitHub push basliyor (dal: %BRANCH%)...",
            "",
        ]

        for idx, (slug, desc, flist) in enumerate(stages, start=1):
            zip_path = os.path.join(OUT_DIR, f"{slug}.zip")
            raw_bytes = 0
            with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as out_zf:
                for rel in flist:
                    data = zf.read(rel)
                    out_zf.writestr(rel, data)
                    raw_bytes += len(data)
            zip_mb = os.path.getsize(zip_path) / (1024 * 1024)
            assert len(flist) <= 90, f"Stage {idx} too large ({len(flist)} files)!"
            guide_lines.append(f"  {idx:02d}. {slug}.zip — {len(flist):3d} dosya, {zip_mb:.2f} MB — {desc}")

            # Write manifest file for git 10-stage scripts
            manifest_name = f"manifest_{idx:02d}.txt"
            with open(os.path.join(OUT_DIR, manifest_name), "w", encoding="utf-8", newline="\n") as mf:
                mf.write("\n".join(flist) + "\n")

            sh_lines.append(f'echo "=== Asama {idx:02d}/10: {desc} ({len(flist)} dosya) ==="')
            sh_lines.append(f'while IFS= read -r f; do [ -e "$f" ] && git add -- "$f"; done < "$SCRIPT_DIR/{manifest_name}"')
            sh_lines.append(f'if ! git diff --cached --quiet; then git commit -m "Asama {idx:02d}/10: {desc}"; push_with_retry; else echo "Degisiklik yok, atlaniyor."; fi')
            sh_lines.append("")

            bat_lines.append(f'echo === Asama {idx:02d}/10: {desc} ({len(flist)} dosya) ===')
            bat_lines.append(f'for /f "usebackq delims=" %%F in ("%SCRIPT_DIR%{manifest_name}") do if exist "%%F" git add -- "%%F"')
            bat_lines.append(f'git diff --cached --quiet || (git commit -m "Asama {idx:02d}/10: {desc}" && git push -u origin %BRANCH%)')
            bat_lines.append("")

        guide_lines.extend([
            "",
            "NASIL YÜKLENİR? (2 YÖNTEM)",
            "",
            "YÖNTEM A — KOMUT SATIRI İLE OTOMATİK 10 AŞAMALI PUSH (ÖNERİLEN):",
            "1) `iyilikler_diyari_github.zip` dosyasını bir klasöre çıkartın.",
            "2) O klasörde git deposunu bağlayın:",
            "     git init",
            "     git branch -M main",
            "     git remote add origin https://github.com/KULLANICI/DEPO.git",
            "3) Windows'ta `git_10_asama_push.bat main` veya Mac/Linux/Git Bash'te",
            "   `bash git_10_asama_push.sh main` çalıştırın.",
            "",
            "YÖNTEM B — GITHUB WEB ARAYÜZÜNDEN SIRAYLA YÜKLEME:",
            "1) `asama_01_*.zip` dosyasından `asama_09_*.zip` dosyasına kadar sırayla",
            "   klasöre çıkartıp GitHub'da `Add file → Upload files` ile yükleyin.",
            "2) En son 10. aşamada GitHub'da `Add file → Create new file` diyerek",
            "   `.github/workflows/build-apps.yml` adını yazıp `github-workflow/build-apps.yml`",
            "   içeriğini yapıştırın ve Commit edin.",
            "3) GitHub Actions otomatik olarak çalışır ve `Releases → latest` altında:",
            "   - iyilikler-diyari-android-5-9.apk",
            "   - iyilikler-diyari-android-9-13.apk",
            "   - iyilikler-diyari-android-13-plus.apk",
            "   - IyiliklerDiyari-Setup-2.7.0.exe",
            "   - IyiliklerDiyari-Portable-2.7.0.exe",
            "   - iyilikler_diyari_release.zip",
            "   dosyalarını oluşturur.",
        ])

        with open(os.path.join(OUT_DIR, "ASAMA_REHBERI.txt"), "w", encoding="utf-8", newline="\n") as gf:
            gf.write("\n".join(guide_lines) + "\n")

        sh_path = os.path.join(OUT_DIR, "git_10_asama_push.sh")
        with open(sh_path, "w", encoding="utf-8", newline="\n") as sf:
            sf.write("\n".join(sh_lines) + "\necho '10 asamali push tamamlandi!'\n")
        os.chmod(sh_path, 0o755)

        bat_path = os.path.join(OUT_DIR, "git_10_asama_push.bat")
        with open(bat_path, "w", encoding="utf-8", newline="\r\n") as bf:
            bf.write("\n".join(bat_lines) + "\necho 10 asamali push tamamlandi!\npause\n")

        print("\n".join(guide_lines))


if __name__ == "__main__":
    main()
