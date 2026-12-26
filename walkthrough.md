# Security Summary

A full security audit and hardening pass was completed across the web frontend, Node.js/Express + SQLite backend (`server.ts`, `src/server/sqliteBackend.ts`), PHP API/admin endpoints (`public/api/*.php`, `public/admin/*.php`, `public/install.php`, `public/rapor.php`), and packaging script (`scripts/finalize_dist.py`).

## Fixed Security Issues

1. **Removed Exposed FTP Package Download & Plaintext Credentials Artifact**
   - Removed the `FTP Paketi (.zip)` download button from `src/components/Header.tsx` and FTP/PIN setup hints from `src/components/ParentReportModal.tsx`.
   - Deleted all exposed distribution archives (`public/iyilikler_diyari_dist.zip`, `dist/iyilikler_diyari_dist.zip`) and credential files (`public/admin.txt`, `dist/admin.txt`, `admin.txt`) from web-served directories.
   - Updated `scripts/finalize_dist.py` to emit the deployment archive outside webroots (`release/iyilikler_diyari_dist.zip`) and stop generating `admin.txt`.

2. **Removed Unauthenticated Lesson/Playtime Lock Bypass**
   - Removed the client-side `"Kilidi Test İçin Aç 🔓"` lock bypass control from `src/App.tsx` and `src/games/GamesHub.tsx`.

3. **Authentication, Session, CSRF & Origin Hardening**
   - `server.ts`: Added HMAC-SHA256 signed session tokens (`timingSafeEqual`), `HttpOnly`/`SameSite` session cookies, same-origin checks for cookie-authenticated state mutations (`POST`/`PUT`/`PATCH`/`DELETE`), authenticated guards (`requireAdmin`) on admin/write endpoints (`/api/settings`, `/api/announcements`, `/api/profiles`, `/api/calendar`, `/api/students` GET, `/api/stats`, `/api/backup`, `/api/audio` upload, `/api/install` `reset`), and redacted unauthenticated `/api/install` metadata.
   - `public/api/config.php` & PHP endpoints (`public/api/*.php`, `public/admin/*.php`, `public/install.php`, `public/rapor.php`): Replaced hardcoded fallback credentials, enforced `password_verify()`/`password_hash()`, verified CSRF tokens and authenticated admin sessions on administrative endpoints and actions, restricted database backups/student lists/settings mutations to authenticated sessions, and added strict input/type validation and path-traversal guards (`isAllowedAudioTarget`).

4. **Strict Input Bounds & Setting Allowlists**
   - `src/server/sqliteBackend.ts` & `server.ts`: Enforced strict setting key allowlists (`ALLOWED_SETTING_KEYS`), clamped numeric play-time, percentage, star, score, and string length bounds, and enforced quality level clamping (`1..5`).

---

## PoC Verification

Verified against the live local server (`http://127.0.0.1:3000`) and filesystem after the final build:

1. **Public ZIP & Credential Files Blocked / Absent**
   - Verified `public/` and `dist/` contain no `.zip` or `admin.txt` files (`release/iyilikler_diyari_dist.zip` is isolated outside webroots).
   - `GET http://127.0.0.1:3000/iyilikler_diyari_dist.zip` -> `HTTP 200 [text/html]` (SPA fallback only, no archive served).
   - `GET http://127.0.0.1:3000/admin.txt` -> `HTTP 200 [text/html]` (SPA fallback only, no credential file served).

2. **Unauthenticated Sensitive Endpoints Rejected**
   - `POST http://127.0.0.1:3000/api/settings` (unauthenticated) -> `HTTP 401` (`{"ok":false,"error":"Yetkisiz erişim. Lütfen yönetici girişi yapın."}`).
   - `GET http://127.0.0.1:3000/api/students` (unauthenticated) -> `HTTP 401` (`{"ok":false,"error":"Yetkisiz erişim. Lütfen yönetici girişi yapın."}`).
   - `POST http://127.0.0.1:3000/api/install` with `{"action":"reset"}` (unauthenticated) -> `HTTP 401` (`{"ok":false,"error":"Yetkisiz erişim. Lütfen yönetici girişi yapın."}`).
   - `GET http://127.0.0.1:3000/api/install` (unauthenticated, installed) -> `HTTP 200` (`{"ok":true,"installed":true,"db_engine":"SQLite 3","checks":[]}` with sensitive stats redacted).

3. **UI Exposure & Visual Checks**
   - Headless Chromium inspection of `http://localhost:3000/` confirmed neither the FTP ZIP download link in the header nor the `"Kilidi Test İçin Aç"` bypass exists in the rendered DOM, and unit tests (`npx --yes tsx --test src/engine/*.test.ts`) passed `54/54`.
