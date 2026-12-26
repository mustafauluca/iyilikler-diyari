import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { SqliteBackend } from './src/server/sqliteBackend';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const PORT = Number(process.env.PORT || 3000);

const backend = new SqliteBackend(ROOT_DIR);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map<string, { username: string; expiresAt: number }>();

function signToken(tokenId: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  return `${tokenId}.${sig}`;
}

function verifyToken(rawToken: string | undefined): { username: string } | null {
  if (!rawToken || !rawToken.includes('.')) return null;
  const [tokenId, sig] = rawToken.split('.', 2);
  if (!tokenId || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  const entry = sessions.get(tokenId);
  if (!entry || entry.expiresAt < Date.now()) {
    sessions.delete(tokenId);
    return null;
  }
  return { username: entry.username };
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function extractAdminSession(req: Request): { username: string; viaCookie: boolean } | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifyToken(token);
    if (verified) return { ...verified, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.iyilikler_admin_session) {
    const verified = verifyToken(cookies.iyilikler_admin_session);
    if (verified) return { ...verified, viaCookie: true };
  }
  return null;
}

function isSameOriginMutationAllowed(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
    return originHost === forwardedHost;
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = extractAdminSession(req);
  if (!session) {
    res.status(401).json({ ok: false, error: 'Yetkisiz erişim. Lütfen yönetici girişi yapın.' });
    return;
  }
  if (
    session.viaCookie &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase()) &&
    !req.headers.authorization &&
    !req.headers['x-requested-with'] &&
    !isSameOriginMutationAllowed(req)
  ) {
    res.status(403).json({ ok: false, error: 'Geçersiz istek kaynağı.' });
    return;
  }
  (req as Request & { adminUser?: string }).adminUser = session.username;
  next();
}

function issueSessionCookieAndToken(req: Request, res: Response, username: string): string {
  const tokenId = crypto.randomBytes(24).toString('hex');
  sessions.set(tokenId, { username, expiresAt: Date.now() + SESSION_TTL_MS });
  const signed = signToken(tokenId);
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieAttrs = [
    `iyilikler_admin_session=${encodeURIComponent(signed)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ...(isHttps ? ['Secure', 'Partitioned'] : []),
  ];
  res.setHeader('Set-Cookie', cookieAttrs.join('; '));
  return signed;
}

function isAllowedAudioTarget(relPath: string): string | null {
  const clean = String(relPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  if (!clean || clean.includes('..')) return null;
  if (!/^(dersler|oyunlar|ortak)\/[a-zA-Z0-9_\/-]+\.(mp3|wav|ogg|m4a|webm)$/.test(clean)) {
    return null;
  }
  const baseDir = path.resolve(PUBLIC_DIR);
  const dest = path.resolve(baseDir, clean);
  if (!dest.startsWith(baseDir + path.sep)) return null;
  return clean;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Use raw buffer parser on audio.php multipart uploads; JSON parser elsewhere
  app.use((req, res, next) => {
    if (
      (req.path === '/api/audio.php' || req.path === '/api/audio') &&
      (req.headers['content-type'] || '').includes('multipart/form-data')
    ) {
      next();
      return;
    }
    express.json({ limit: '2mb' })(req, res, next);
  });
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // 1. Install Wizard API
  const buildPublicInstallStatus = (req: Request) => {
    const raw = backend.getInstallStatus(UPLOADS_DIR);
    if (raw.installed && !extractAdminSession(req)) {
      return {
        ok: true,
        installed: true,
        db_engine: 'SQLite 3',
        checks: [],
      };
    }
    return raw;
  };

  const handleInstallStatus = (req: Request, res: Response) => {
    res.json(buildPublicInstallStatus(req));
  };

  const handleInstallRun = (req: Request, res: Response) => {
    const action = String(req.query.action || req.body?.action || 'install');
    if (action === 'status') {
      res.json(buildPublicInstallStatus(req));
      return;
    }
    if (action === 'reset') {
      return requireAdmin(req, res, () => {
        backend.resetInstallLock();
        res.json({ ok: true, message: 'Kurulum kilidi kaldırıldı. Sihirbaz yeniden başlatılabilir.' });
      });
    }

    const result = backend.runInstall(req.body || {});
    if (!result.ok) {
      res.status(backend.isInstalled() ? 403 : 400).json(result);
      return;
    }

    const username = String(req.body?.adminUsername || 'admin').trim();
    const token = issueSessionCookieAndToken(req, res, username);
    res.json({ ...result, token, user: username });
  };

  app.get(['/api/install.php', '/api/install'], handleInstallStatus);
  app.post(['/api/install.php', '/api/install'], handleInstallRun);

  // 2. Auth API
  const handleAuth = (req: Request, res: Response) => {
    const action = String(req.query.action || req.body?.action || 'check');
    if (action === 'check') {
      const session = extractAdminSession(req);
      res.json({
        ok: true,
        authenticated: Boolean(session),
        installed: backend.isInstalled(),
        user: session?.username || null,
      });
      return;
    }
    if (action === 'logout') {
      const cookies = parseCookies(req.headers.cookie);
      const token =
        (req.headers.authorization?.startsWith('Bearer ') && req.headers.authorization.slice(7).trim()) ||
        cookies.iyilikler_admin_session;
      if (token && token.includes('.')) {
        sessions.delete(token.split('.', 1)[0]);
      }
      const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
      const clearAttrs = [
        'iyilikler_admin_session=',
        'Path=/',
        'HttpOnly',
        'Max-Age=0',
        isHttps ? 'SameSite=None' : 'SameSite=Lax',
        ...(isHttps ? ['Secure', 'Partitioned'] : []),
      ];
      res.setHeader('Set-Cookie', clearAttrs.join('; '));
      res.json({ ok: true, message: 'Çıkış yapıldı.' });
      return;
    }
    if (action === 'login') {
      const username = String(req.body?.username || 'admin').trim();
      const password = String(req.body?.password || '');
      if (!password) {
        res.status(400).json({ ok: false, error: 'Şifre boş bırakılamaz.' });
        return;
      }
      if (!backend.isInstalled()) {
        res.status(409).json({
          ok: false,
          error: 'Önce Kurulum Sihirbazı tamamlanmalıdır.',
        });
        return;
      }
      if (!backend.verifyAdminCredentials(username, password)) {
        res.status(401).json({ ok: false, error: 'Geçersiz yönetici kullanıcı adı veya şifre.' });
        return;
      }
      const token = issueSessionCookieAndToken(req, res, username);
      res.json({ ok: true, user: username, token, message: 'Giriş başarılı.' });
      return;
    }
    res.status(400).json({ ok: false, error: 'Geçersiz işlem.' });
  };

  app.all(['/api/auth.php', '/api/auth'], handleAuth);

  // 3. Settings API
  app.get(['/api/settings.php', '/api/settings'], (_req, res) => {
    res.json({
      ok: true,
      installed: backend.isInstalled(),
      db_engine: 'SQLite 3',
      settings: backend.getSettingsObject(),
    });
  });

  app.post(['/api/settings.php', '/api/settings'], requireAdmin, (req, res) => {
    if (!backend.isInstalled()) {
      res.status(409).json({ ok: false, error: 'Önce kurulumu tamamlayınız.' });
      return;
    }
    backend.saveSettingsObject(req.body || {});
    res.json({ ok: true, message: 'Ayarlar SQLite veritabanına kaydedildi.' });
  });

  // 4. Announcements API
  app.get(['/api/announcements.php', '/api/announcements'], (req, res) => {
    const forAdmin = Boolean(req.query.all) && Boolean(extractAdminSession(req));
    res.json({ ok: true, announcements: backend.listAnnouncements(forAdmin) });
  });

  app.post(['/api/announcements.php', '/api/announcements'], requireAdmin, (req, res) => {
    const title = String(req.body?.title || '').trim();
    const content = String(req.body?.content || '').trim();
    if (!title || !content) {
      res.status(400).json({ ok: false, error: 'Duyuru başlığı ve metni zorunludur.' });
      return;
    }
    const id = backend.upsertAnnouncement({ ...req.body, title, content });
    res.json({ ok: true, id, message: 'Duyuru SQLite veritabanına kaydedildi.' });
  });

  app.delete(['/api/announcements.php', '/api/announcements'], requireAdmin, (req, res) => {
    const id = Number(req.query.id || 0);
    if (!id) {
      res.status(400).json({ ok: false, error: 'Duyuru ID zorunludur.' });
      return;
    }
    backend.deleteAnnouncement(id);
    res.json({ ok: true, message: 'Duyuru silindi.' });
  });

  // 5. Profiles API
  app.get(['/api/profiles.php', '/api/profiles'], (_req, res) => {
    res.json({ ok: true, profiles: backend.listProfiles() });
  });

  app.post(['/api/profiles.php', '/api/profiles'], requireAdmin, (req, res) => {
    const slug = String(req.body?.slug || '').trim();
    const name = String(req.body?.name || '').trim();
    if (!slug || !name) {
      res.status(400).json({ ok: false, error: 'Profil kodu ve adı zorunludur.' });
      return;
    }
    backend.upsertProfile({
      slug,
      name,
      weekday_play_min: Number(req.body?.weekday_play_min ?? 30),
      weekend_play_min: Number(req.body?.weekend_play_min ?? 60),
      break_min: Number(req.body?.break_min ?? 10),
      is_free_play: Boolean(req.body?.is_free_play),
      is_active: req.body?.is_active ?? true,
    });
    res.json({ ok: true, message: 'Profil kaydedildi.' });
  });

  // 6. Calendar Rules API
  app.get(['/api/calendar.php', '/api/calendar'], (req, res) => {
    const action = String(req.query.action || 'status');
    if (action === 'list') {
      return requireAdmin(req, res, () => {
        res.json({ ok: true, rules: backend.listCalendarRules() });
      });
    }
    res.json(backend.getCalendarStatus());
  });

  app.post(['/api/calendar.php', '/api/calendar'], requireAdmin, (req, res) => {
    const title = String(req.body?.title || '').trim();
    if (!title) {
      res.status(400).json({ ok: false, error: 'Takvim kural başlığı zorunludur.' });
      return;
    }
    const id = backend.upsertCalendarRule({ ...req.body, title });
    res.json({ ok: true, id, message: 'Takvim kuralı kaydedildi.' });
  });

  app.delete(['/api/calendar.php', '/api/calendar'], requireAdmin, (req, res) => {
    const id = Number(req.query.id || 0);
    if (!id) {
      res.status(400).json({ ok: false, error: 'ID zorunludur.' });
      return;
    }
    backend.deleteCalendarRule(id);
    res.json({ ok: true, message: 'Kural silindi.' });
  });

  // 7. Students & Scores API
  app.get(['/api/students.php', '/api/students'], requireAdmin, (_req, res) => {
    res.json({ ok: true, students: backend.listStudents() });
  });

  app.post(['/api/students.php', '/api/students'], (req, res) => {
    if (!backend.isInstalled()) {
      res.json({ ok: true, skipped: true });
      return;
    }
    const rawName = String(req.body?.name || 'Misafir').trim().slice(0, 64) || 'Misafir';
    const boundedStars = Math.max(0, Math.min(1000000, Math.round(Number(req.body?.stars || 0) || 0)));
    const rawLessons = Array.isArray(req.body?.completed_lessons)
      ? req.body.completed_lessons.slice(0, 64)
      : String(req.body?.completed_lessons || '[]').slice(0, 4096);
    backend.upsertStudent({
      name: rawName,
      stars: boundedStars,
      completed_lessons: rawLessons,
    });
    res.json({ ok: true, message: 'Öğrenci ilerlemesi SQLite veritabanına kaydedildi.' });
  });

  app.post(['/api/scores.php', '/api/scores'], (req, res) => {
    if (!backend.isInstalled()) {
      res.json({ ok: true, skipped: true });
      return;
    }
    const rawHatalar = Array.isArray(req.body?.hatalar)
      ? req.body.hatalar.slice(0, 50).map((x: unknown) => String(x).slice(0, 32))
      : [];
    backend.recordScore({
      student_name: String(req.body?.student_name || req.body?.ad || 'Misafir').trim().slice(0, 64) || 'Misafir',
      lesson_slug: String(req.body?.lesson_slug || req.body?.lessonSlug || '').trim().slice(0, 64),
      stage_id: String(req.body?.stage_id || req.body?.asamaId || '').trim().slice(0, 64),
      test_no: Math.max(1, Math.min(999, Math.round(Number(req.body?.test_no ?? req.body?.testNo ?? 1) || 1))),
      correct_count: Math.max(0, Math.min(1000, Math.round(Number(req.body?.correct_count ?? req.body?.dogru ?? 0) || 0))),
      total_count: Math.max(1, Math.min(1000, Math.round(Number(req.body?.total_count ?? req.body?.toplam ?? 1) || 1))),
      percentage: Math.max(0, Math.min(100, Math.round(Number(req.body?.percentage ?? req.body?.yuzde ?? 0) || 0))),
      passed: Boolean(req.body?.passed ?? req.body?.gecti),
      duration_sec: Math.max(0, Math.min(86400, Math.round(Number(req.body?.duration_sec ?? req.body?.sureSn ?? 0) || 0))),
      hatalar: rawHatalar,
    });
    res.json({ ok: true, message: 'Test skoru SQLite veritabanına kaydedildi.' });
  });

  // 8. Stats & SQLite Backup API
  app.get(['/api/stats.php', '/api/stats'], requireAdmin, (_req, res) => {
    const status = backend.getInstallStatus(UPLOADS_DIR);
    res.json({
      ok: true,
      stats: {
        app_name: 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu',
        version: '2.6.0',
        status: status.installed ? 'online' : 'needs_install',
        db_engine: status.db_engine,
        db_file: status.db_file,
        db_size_bytes: status.db_size_bytes,
        installed: status.installed,
        tables: status.stats || null,
        today: new Date().toLocaleDateString('tr-TR'),
      },
    });
  });

  app.get(['/api/backup.php', '/api/backup'], requireAdmin, (_req, res) => {
    if (!backend.isInstalled()) {
      res.status(404).json({ ok: false, error: 'Veritabanı henüz oluşturulmadı.' });
      return;
    }
    backend.checkpoint();
    const dbPath = backend.getDbFilePath();
    if (!fs.existsSync(dbPath)) {
      res.status(404).json({ ok: false, error: 'SQLite dosyası bulunamadı.' });
      return;
    }
    res.download(dbPath, backend.getDbFilename());
  });

  // 9. Audio Check & Upload API
  app.get(['/api/audio.php', '/api/audio'], (req, res) => {
    const action = String(req.query.action || 'status');
    if (action === 'check') {
      const targetRel = isAllowedAudioTarget(String(req.query.path || ''));
      if (!targetRel) {
        res.json({ ok: false, exists: false });
        return;
      }
      const full = path.resolve(PUBLIC_DIR, targetRel);
      const exists = fs.existsSync(full);
      res.json({
        ok: true,
        exists,
        size: exists ? fs.statSync(full).size : 0,
      });
      return;
    }
    res.json({ ok: true, service: 'audio_api' });
  });

  app.post(
    ['/api/audio.php', '/api/audio'],
    requireAdmin,
    express.raw({ type: 'multipart/form-data', limit: '15mb' }),
    async (req, res) => {
      try {
        const contentType = req.headers['content-type'] || '';
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const webReq = new globalThis.Request('http://localhost/upload', {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: new Uint8Array(rawBody),
        });
        const form = await webReq.formData();
        const targetRel = isAllowedAudioTarget(String(form.get('target_path') || ''));
        const file = form.get('audio');

        if (!targetRel || !(file instanceof Blob)) {
          res.status(400).json({ ok: false, error: 'Geçersiz ses yolu veya dosya.' });
          return;
        }

        const destFull = path.resolve(PUBLIC_DIR, targetRel);
        if (!destFull.startsWith(path.resolve(PUBLIC_DIR) + path.sep)) {
          res.status(400).json({ ok: false, error: 'Geçersiz hedef dizin.' });
          return;
        }

        fs.mkdirSync(path.dirname(destFull), { recursive: true });
        const bytes = Buffer.from(await file.arrayBuffer());
        fs.writeFileSync(destFull, bytes);
        res.json({ ok: true, path: targetRel, size: bytes.length });
      } catch (err) {
        res.status(500).json({ ok: false, error: 'Ses dosyası kaydedilemedi.' });
      }
    }
  );

  // 10. Video Upload API (authenticated, allowlisted extensions, confined path)
  app.post(
    ['/api/video_upload.php', '/api/video_upload'],
    requireAdmin,
    express.raw({ type: 'multipart/form-data', limit: '80mb' }),
    async (req, res) => {
      try {
        const contentType = req.headers['content-type'] || '';
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const webReq = new globalThis.Request('http://localhost/upload-video', {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: new Uint8Array(rawBody),
        });
        const form = await webReq.formData();
        const file = form.get('video');
        if (!(file instanceof File)) {
          res.status(400).json({ ok: false, error: 'Video dosyası bulunamadı.' });
          return;
        }
        const allowedExt = new Set(['.mp4', '.webm', '.ogg', '.m4v']);
        const origName = path.basename(file.name || 'video.mp4');
        const ext = path.extname(origName).toLowerCase();
        if (!allowedExt.has(ext)) {
          res.status(400).json({ ok: false, error: 'Yalnızca .mp4, .webm, .ogg veya .m4v dosyaları kabul edilir.' });
          return;
        }
        const bytes = Buffer.from(await file.arrayBuffer());
        if (bytes.length === 0 || bytes.length > 75 * 1024 * 1024) {
          res.status(400).json({ ok: false, error: 'Dosya boyutu 1 bayt ile 75 MB arasında olmalıdır.' });
          return;
        }
        const uploadDir = path.resolve(PUBLIC_DIR, 'uploads', 'videolar');
        fs.mkdirSync(uploadDir, { recursive: true });
        const safeBase = path
          .basename(origName, ext)
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '_')
          .slice(0, 48) || 'video';
        const finalName = `${safeBase}_${Date.now()}${ext}`;
        const destFull = path.resolve(uploadDir, finalName);
        if (!destFull.startsWith(uploadDir + path.sep)) {
          res.status(400).json({ ok: false, error: 'Geçersiz hedef dizin.' });
          return;
        }
        fs.writeFileSync(destFull, bytes);
        res.json({
          ok: true,
          url: `uploads/videolar/${finalName}`,
          filename: finalName,
          size_bytes: bytes.length,
        });
      } catch {
        res.status(500).json({ ok: false, error: 'Video yükleme sırasında hata oluştu.' });
      }
    }
  );

  // Mount Vite Dev Middleware in development or serve dist/ in production
  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`İyilikler Diyarı server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
