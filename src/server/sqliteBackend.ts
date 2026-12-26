import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  InstallWizardConfig,
  sanitizeSqliteFilename,
  validateInstallStep,
} from '../engine/installLogic';

export interface DbTableStats {
  admins: number;
  settings: number;
  profiles: number;
  calendar_rules: number;
  announcements: number;
  students: number;
  scores: number;
  games: number;
}

export interface InstallStatusResponse {
  ok: true;
  installed: boolean;
  db_engine: string;
  db_file: string;
  db_size_bytes: number;
  checks: Array<{
    id: string;
    label: string;
    passed: boolean;
    detail: string;
  }>;
  stats?: DbTableStats;
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

const DEFAULT_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (
  key_name TEXT PRIMARY KEY,
  key_value TEXT NOT NULL,
  description TEXT DEFAULT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  weekday_play_min INTEGER NOT NULL DEFAULT 30,
  weekend_play_min INTEGER NOT NULL DEFAULT 60,
  break_min INTEGER NOT NULL DEFAULT 10,
  is_free_play INTEGER NOT NULL DEFAULT 0,
  allowed_games TEXT DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS calendar_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  rule_type TEXT NOT NULL DEFAULT 'custom_range',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  profile_slug TEXT NOT NULL DEFAULT 'bayram',
  is_active INTEGER NOT NULL DEFAULT 1,
  description TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all',
  is_important INTEGER NOT NULL DEFAULT 0,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  total_stars INTEGER NOT NULL DEFAULT 0,
  completed_lessons TEXT NOT NULL DEFAULT '[]',
  last_active TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_name TEXT NOT NULL,
  lesson_slug TEXT NOT NULL,
  stage_id TEXT NOT NULL,
  test_no INTEGER NOT NULL DEFAULT 1,
  correct_count INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 1,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  mistakes_json TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1
);
`;

export class SqliteBackend {
  private dataDir: string;
  private lockFile: string;
  private configFile: string;
  private schemaPath: string;
  private db: DatabaseSync | null = null;
  private activeDbFilename = 'iyilikler_diyari.sqlite';

  constructor(rootDir: string, customDataDir?: string) {
    this.dataDir = path.resolve(customDataDir || path.join(rootDir, '.data'));
    this.lockFile = path.join(this.dataDir, 'installed.lock');
    this.configFile = path.join(this.dataDir, 'db_config.json');
    this.schemaPath = path.join(rootDir, 'public', 'database', 'schema_sqlite.sql');

    fs.mkdirSync(this.dataDir, { recursive: true });
    this.loadConfiguredFilename();
  }

  private loadConfiguredFilename() {
    if (fs.existsSync(this.configFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.configFile, 'utf-8'));
        const checked = sanitizeSqliteFilename(parsed?.db_filename || '');
        if (checked.ok) {
          this.activeDbFilename = checked.filename;
        }
      } catch {
        // keep default
      }
    }
  }

  public isInstalled(): boolean {
    return fs.existsSync(this.lockFile) && fs.existsSync(this.getDbFilePath());
  }

  public getDbFilename(): string {
    return this.activeDbFilename;
  }

  public getDbFilePath(): string {
    const resolved = path.resolve(this.dataDir, this.activeDbFilename);
    if (!resolved.startsWith(this.dataDir + path.sep)) {
      throw new Error('Veritabanı dosya yolu güvenlik sınırları dışında.');
    }
    return resolved;
  }

  public getDb(): DatabaseSync {
    if (this.db) return this.db;
    const filePath = this.getDbFilePath();
    this.db = new DatabaseSync(filePath);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
    return this.db;
  }

  public checkpoint() {
    if (this.db) {
      this.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    }
  }

  public close() {
    if (this.db) {
      this.checkpoint();
      this.db.close();
      this.db = null;
    }
  }

  public getInstallStatus(uploadsDir: string): InstallStatusResponse {
    const dbPath = this.getDbFilePath();
    const dbExists = fs.existsSync(dbPath);
    const dbSize = dbExists ? fs.statSync(dbPath).size : 0;

    let dataWritable = false;
    try {
      fs.accessSync(this.dataDir, fs.constants.W_OK);
      dataWritable = true;
    } catch {
      dataWritable = false;
    }

    let uploadsWritable = false;
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
      fs.accessSync(uploadsDir, fs.constants.W_OK);
      uploadsWritable = true;
    } catch {
      uploadsWritable = false;
    }

    const installed = this.isInstalled();
    const checks = [
      {
        id: 'sqlite_engine',
        label: 'SQLite 3 Yerel Dosya Veritabanı Motoru',
        passed: true,
        detail: 'Hazır (Yerel .sqlite dosya motoru aktif)',
      },
      {
        id: 'data_dir',
        label: 'Veritabanı Dizini Yazma İzni',
        passed: dataWritable,
        detail: dataWritable ? `database/${this.activeDbFilename} yazılabilir` : 'Yazma izni eksik',
      },
      {
        id: 'uploads_dir',
        label: 'Ses & Medya Yükleme Dizini',
        passed: uploadsWritable,
        detail: uploadsWritable ? 'uploads/ yazılabilir' : 'uploads/ yazma izni yok',
      },
      {
        id: 'install_lock',
        label: 'Kurulum Durumu',
        passed: true,
        detail: installed ? 'Kurulum tamamlanmış (Kilitli)' : 'İlk kurulum bekleniyor',
      },
    ];

    return {
      ok: true,
      installed,
      db_engine: 'SQLite 3 (Yerel Dosya)',
      db_file: `database/${this.activeDbFilename}`,
      db_size_bytes: dbSize,
      checks,
      stats: installed ? this.getTableStats() : undefined,
    };
  }

  public getTableStats(): DbTableStats {
    const db = this.getDb();
    const countOf = (table: string): number => {
      const row = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get() as { cnt: number };
      return Number(row?.cnt || 0);
    };
    return {
      admins: countOf('admins'),
      settings: countOf('settings'),
      profiles: countOf('profiles'),
      calendar_rules: countOf('calendar_rules'),
      announcements: countOf('announcements'),
      students: countOf('students'),
      scores: countOf('scores'),
      games: countOf('games'),
    };
  }

  public runInstall(rawCfg: Partial<InstallWizardConfig>): {
    ok: boolean;
    error?: string;
    errors?: Record<string, string>;
    db_file?: string;
    db_size_bytes?: number;
  } {
    if (this.isInstalled()) {
      return { ok: false, error: 'Platform zaten kurulmuş. Yeniden kurulum için yönetici sıfırlaması gerekir.' };
    }

    const cfg: InstallWizardConfig = {
      dbFilename: rawCfg.dbFilename ?? 'iyilikler_diyari.sqlite',
      siteTitle: rawCfg.siteTitle ?? 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu',
      seedSampleData: rawCfg.seedSampleData ?? true,
      adminUsername: rawCfg.adminUsername ?? 'admin',
      adminPassword: rawCfg.adminPassword ?? '',
      adminPasswordConfirm: rawCfg.adminPasswordConfirm ?? '',
      weekdayPlayMin: Number(rawCfg.weekdayPlayMin ?? 30),
      weekendPlayMin: Number(rawCfg.weekendPlayMin ?? 60),
      breakMin: Number(rawCfg.breakMin ?? 10),
      passRate: Number(rawCfg.passRate ?? 0.8),
      bayramTatilModu: Boolean(rawCfg.bayramTatilModu),
    };

    for (const step of [2, 3, 4] as const) {
      const v = validateInstallStep(step, cfg);
      if (!v.ok) {
        return {
          ok: false,
          error: Object.values(v.errors)[0] || 'Kurulum bilgileri eksik veya geçersiz.',
          errors: v.errors,
        };
      }
    }

    const fnCheck = sanitizeSqliteFilename(cfg.dbFilename);
    if (!fnCheck.ok) {
      return { ok: false, error: fnCheck.error };
    }

    this.close();
    this.activeDbFilename = fnCheck.filename;

    fs.writeFileSync(
      this.configFile,
      JSON.stringify({ db_filename: this.activeDbFilename }, null, 2),
      'utf-8'
    );

    const db = this.getDb();
    const schemaSql = fs.existsSync(this.schemaPath)
      ? fs.readFileSync(this.schemaPath, 'utf-8')
      : DEFAULT_SCHEMA_SQL;
    db.exec(schemaSql);

    const passwordHash = hashPasswordScrypt(cfg.adminPassword);
    db.prepare(
      `INSERT INTO admins (username, password_hash, email)
       VALUES (?, ?, ?)
       ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash`
    ).run(cfg.adminUsername.trim(), passwordHash, 'admin@iyiliklerdiyari.local');

    const defaultAnnouncement = {
      aktif: true,
      baslik: '📢 Önemli Duyuru: Harf Sınavı',
      metin:
        "Sevgili öğrencilerimiz, Çarşamba günü saat 14:00'te 1. Ders Harfler sınavı yapılacaktır. Hepinize başarılar dileriz!",
      tarih: new Date().toLocaleDateString('tr-TR'),
      oncelik: 'onemli',
    };
    const defaultVolumes = {
      voiceVolume: 1.0,
      sfxVolume: 0.22,
      celebrationVolume: 0.48,
    };

    const insertSetting = db.prepare(
      `INSERT INTO settings (key_name, key_value, description)
       VALUES (?, ?, ?)
       ON CONFLICT(key_name) DO UPDATE SET key_value = excluded.key_value, updated_at = datetime('now')`
    );
    insertSetting.run('site_title', cfg.siteTitle.trim(), 'Platform başlığı');
    insertSetting.run('bayram_tatil_modu', JSON.stringify(cfg.bayramTatilModu), 'Bayram/Tatil serbest oyun modu');
    insertSetting.run('hafta_ici_oyun_suresi_dk', String(cfg.weekdayPlayMin), 'Hafta içi oyun süresi (dk)');
    insertSetting.run('hafta_sonu_oyun_suresi_dk', String(cfg.weekendPlayMin), 'Hafta sonu oyun süresi (dk)');
    insertSetting.run('mola_suresi_dk', String(cfg.breakMin), 'Zorunlu mola süresi (dk)');
    insertSetting.run('gecme_orani', String(cfg.passRate), 'Test başarı oranı');
    insertSetting.run('active_profile', cfg.bayramTatilModu ? 'bayram' : 'normal', 'Aktif profil');
    insertSetting.run('sound_mode', 'mp3_first_then_tts', 'Ses çalma önceliği');
    insertSetting.run('duyuru', JSON.stringify(defaultAnnouncement), 'Öğrenci duyuru panosu');
    insertSetting.run('ses_ayarlari', JSON.stringify(defaultVolumes), 'Ses mikseri seviyeleri');
    insertSetting.run(
      'deneysel_sensorler',
      JSON.stringify({ gyroscopeEnabled: false, shakeEnabled: false }),
      'Deneysel jiroskop ve sallama sensörleri'
    );
    insertSetting.run('grafik_fizik_kalitesi', '4', '3D/2D eklem, model ve fizik kalitesi (1-5)');
    insertSetting.run('tema_modu', 'acik', 'Eğitim modülü tema tercihi (acik/koyu/mushaf)');
    insertSetting.run('oyun_sesleri', JSON.stringify({}), 'Oyun bazlı arka plan ses ve müzik ayarları');

    const insertProfile = db.prepare(
      `INSERT INTO profiles (slug, name, weekday_play_min, weekend_play_min, break_min, is_free_play, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         name = excluded.name,
         weekday_play_min = excluded.weekday_play_min,
         weekend_play_min = excluded.weekend_play_min,
         break_min = excluded.break_min,
         is_free_play = excluded.is_free_play`
    );
    insertProfile.run('normal', 'Normal Eğitim Profili', cfg.weekdayPlayMin, cfg.weekendPlayMin, cfg.breakMin, 0, 1);
    insertProfile.run('hafta_sonu', 'Hafta Sonu Profili', Math.max(cfg.weekdayPlayMin, 45), Math.max(cfg.weekendPlayMin, 90), cfg.breakMin, 0, 1);
    insertProfile.run('bayram', 'Bayram Profili (Serbest Oyun)', 120, 120, 5, 1, 1);
    insertProfile.run('tatil', 'Yarıyıl & Yaz Tatili Profili', 60, 90, 10, 1, 1);
    insertProfile.run('serbest', 'Sınırsız Serbest Mod', 180, 180, 0, 1, 1);

    if (cfg.seedSampleData) {
      const existingRules = (db.prepare('SELECT COUNT(*) AS cnt FROM calendar_rules').get() as { cnt: number }).cnt;
      if (existingRules === 0) {
        const insRule = db.prepare(
          `INSERT INTO calendar_rules (title, rule_type, start_date, end_date, profile_slug, is_active, description)
           VALUES (?, ?, ?, ?, ?, 1, ?)`
        );
        insRule.run('Ramazan Bayramı', 'religious_holiday', '2026-03-20', '2026-03-23', 'bayram', 'Ramazan Bayramı süresince oyunlar serbest açılır.');
        insRule.run('Kurban Bayramı', 'religious_holiday', '2026-05-27', '2026-05-30', 'bayram', 'Kurban Bayramı serbest oyun izni.');
        insRule.run('Yarıyıl Tatili', 'school_break', '2027-01-18', '2027-02-01', 'tatil', 'Sömestr tatili esnek oyun saatleri.');
      }

      const existingAnn = (db.prepare('SELECT COUNT(*) AS cnt FROM announcements').get() as { cnt: number }).cnt;
      if (existingAnn === 0) {
        const insAnn = db.prepare(
          `INSERT INTO announcements (title, content, audience, is_important, start_date, end_date, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1)`
        );
        insAnn.run(defaultAnnouncement.baslik, defaultAnnouncement.metin, 'all', 1, '2026-01-01', '2027-12-31');
        insAnn.run('🌙 Hoş Geldiniz', 'İyilikler Diyarı yerel SQLite veritabanı ile kuruldu. İyi dersler!', 'all', 0, '2026-01-01', '2027-12-31');
      }
    }

    const insGame = db.prepare(
      `INSERT INTO games (slug, title, category, is_enabled) VALUES (?, ?, ?, 1)
       ON CONFLICT(slug) DO UPDATE SET title = excluded.title`
    );
    [
      ['01_hicret', 'Hicret: İyilik Kervanı 3D', 'macera'],
      ['02_muezza', 'Müezzâ ile 3D Elif-Ba Avlusu', 'elifba'],
      ['03_kitmir', 'Kıtmir ile 3D Dua Vahası', 'dua'],
      ['04_abdest', '3D Şadırvan Abdest Macerası', 'ibadet'],
      ['05_zeka', '3D Zekâ ve İslami Hafıza Avlusu', 'zeka'],
      ['06_sartlar', '3D İslam & İman Şartları Bahçesi', 'akaid'],
    ].forEach(([slug, title, cat]) => insGame.run(slug, title, cat));

    fs.writeFileSync(
      this.lockFile,
      JSON.stringify({
        installed_at: new Date().toISOString(),
        db_file: this.activeDbFilename,
        admin_username: cfg.adminUsername.trim(),
      }, null, 2),
      'utf-8'
    );

    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    const dbPath = this.getDbFilePath();
    return {
      ok: true,
      db_file: `database/${this.activeDbFilename}`,
      db_size_bytes: fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0,
    };
  }

  public resetInstallLock(): void {
    if (fs.existsSync(this.lockFile)) {
      fs.unlinkSync(this.lockFile);
    }
  }

  public verifyAdminCredentials(username: string, password: string): boolean {
    if (!this.isInstalled()) return false;
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass && envPass.length > 0 && password === envPass) {
      return true;
    }
    const db = this.getDb();
    const targetUser = (username || 'admin').trim();
    const row = db
      .prepare('SELECT password_hash FROM admins WHERE username = ? LIMIT 1')
      .get(targetUser) as { password_hash: string } | undefined;
    if (!row) return false;
    return verifyPasswordScrypt(password, row.password_hash);
  }

  public getSettingsObject(): Record<string, unknown> {
    if (!this.isInstalled()) {
      return {
        bayram_tatil_modu: false,
        hafta_ici_oyun_suresi_dk: 30,
        hafta_sonu_oyun_suresi_dk: 60,
        mola_suresi_dk: 10,
        gecme_orani: 0.8,
        active_profile: 'normal',
        sound_mode: 'mp3_first_then_tts',
        duyuru: {
          aktif: true,
          baslik: '📢 Önemli Duyuru: Harf Sınavı',
          metin:
            "Sevgili öğrencilerimiz, Çarşamba günü saat 14:00'te 1. Ders Harfler sınavı yapılacaktır. Hepinize başarılar dileriz!",
          tarih: new Date().toLocaleDateString('tr-TR'),
          oncelik: 'onemli',
        },
        ses_ayarlari: {
          voiceVolume: 1.0,
          sfxVolume: 0.22,
          celebrationVolume: 0.48,
        },
        deneysel_sensorler: {
          gyroscopeEnabled: false,
          shakeEnabled: false,
        },
        grafik_fizik_kalitesi: 4,
        tema_modu: 'acik',
        oyun_sesleri: {},
      };
    }

    const db = this.getDb();
    const rows = db.prepare('SELECT key_name, key_value FROM settings').all() as Array<{
      key_name: string;
      key_value: string;
    }>;
    const out: Record<string, unknown> = {};
    for (const r of rows) {
      try {
        out[r.key_name] = JSON.parse(r.key_value);
      } catch {
        out[r.key_name] = r.key_value;
      }
    }
    return out;
  }

  public saveSettingsObject(payload: Record<string, unknown>) {
    const db = this.getDb();
    const upsert = db.prepare(
      `INSERT INTO settings (key_name, key_value, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(key_name) DO UPDATE SET key_value = excluded.key_value, updated_at = datetime('now')`
    );
    const allowedKeys = new Set([
      'site_title',
      'bayram_tatil_modu',
      'hafta_ici_oyun_suresi_dk',
      'hafta_sonu_oyun_suresi_dk',
      'mola_suresi_dk',
      'gecme_orani',
      'active_profile',
      'sound_mode',
      'duyuru',
      'ses_ayarlari',
      'deneysel_sensorler',
      'grafik_fizik_kalitesi',
      'oyun_sesleri',
      'tema_modu',
      'video_katalogu',
      'tv_yayini',
      'ebeveyn_kiosk',
    ]);
    for (const [k, v] of Object.entries(payload)) {
      if (!allowedKeys.has(k) || typeof v === 'undefined') continue;
      const serialized = typeof v === 'string' ? v : JSON.stringify(v);
      upsert.run(k, serialized);
    }

    // Keep latest announcement synced if provided inside settings
    const duyuru = payload.duyuru as
      | { aktif?: boolean; baslik?: string; metin?: string; oncelik?: string }
      | undefined;
    if (duyuru && duyuru.baslik && duyuru.metin) {
      const today = new Date().toISOString().slice(0, 10);
      const nextYear = new Date(Date.now() + 365 * 86400 * 1000).toISOString().slice(0, 10);
      const existing = db.prepare('SELECT id FROM announcements ORDER BY id DESC LIMIT 1').get() as
        | { id: number }
        | undefined;
      if (existing) {
        db.prepare(
          `UPDATE announcements SET title = ?, content = ?, is_important = ?, is_active = ? WHERE id = ?`
        ).run(
          duyuru.baslik.trim(),
          duyuru.metin.trim(),
          duyuru.oncelik === 'onemli' ? 1 : 0,
          duyuru.aktif ? 1 : 0,
          existing.id
        );
      } else {
        db.prepare(
          `INSERT INTO announcements (title, content, audience, is_important, start_date, end_date, is_active)
           VALUES (?, ?, 'all', ?, ?, ?, ?)`
        ).run(
          duyuru.baslik.trim(),
          duyuru.metin.trim(),
          duyuru.oncelik === 'onemli' ? 1 : 0,
          today,
          nextYear,
          duyuru.aktif ? 1 : 0
        );
      }
    }
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  }

  public listAnnouncements(forAdmin: boolean) {
    if (!this.isInstalled()) return [];
    const db = this.getDb();
    if (forAdmin) {
      return db.prepare('SELECT * FROM announcements ORDER BY id DESC').all();
    }
    const today = new Date().toISOString().slice(0, 10);
    return db
      .prepare(
        'SELECT * FROM announcements WHERE is_active = 1 AND start_date <= ? AND end_date >= ? ORDER BY is_important DESC, id DESC'
      )
      .all(today, today);
  }

  public upsertAnnouncement(input: {
    id?: number;
    title: string;
    content: string;
    audience?: string;
    is_important?: number | boolean;
    start_date?: string;
    end_date?: string;
    is_active?: number | boolean;
  }): number {
    const db = this.getDb();
    const today = new Date().toISOString().slice(0, 10);
    const defaultEnd = new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10);
    const allowedAudiences = new Set(['all', 'elementary', 'advanced', 'teachers']);
    const audience = allowedAudiences.has(input.audience || '') ? input.audience! : 'all';
    const isImp = input.is_important ? 1 : 0;
    const isAct = input.is_active === undefined ? 1 : input.is_active ? 1 : 0;
    const start = input.start_date || today;
    const end = input.end_date || defaultEnd;

    if (input.id && input.id > 0) {
      db.prepare(
        `UPDATE announcements SET title=?, content=?, audience=?, is_important=?, start_date=?, end_date=?, is_active=? WHERE id=?`
      ).run(input.title.trim(), input.content.trim(), audience, isImp, start, end, isAct, input.id);
      return input.id;
    }

    const res = db
      .prepare(
        `INSERT INTO announcements (title, content, audience, is_important, start_date, end_date, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(input.title.trim(), input.content.trim(), audience, isImp, start, end, isAct);
    return Number(res.lastInsertRowid);
  }

  public deleteAnnouncement(id: number) {
    const db = this.getDb();
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  }

  public listProfiles() {
    if (!this.isInstalled()) return [];
    return this.getDb().prepare('SELECT * FROM profiles ORDER BY id ASC').all();
  }

  public upsertProfile(input: {
    slug: string;
    name: string;
    weekday_play_min: number;
    weekend_play_min: number;
    break_min: number;
    is_free_play: number | boolean;
    is_active?: number | boolean;
  }) {
    const db = this.getDb();
    db.prepare(
      `INSERT INTO profiles (slug, name, weekday_play_min, weekend_play_min, break_min, is_free_play, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         name=excluded.name,
         weekday_play_min=excluded.weekday_play_min,
         weekend_play_min=excluded.weekend_play_min,
         break_min=excluded.break_min,
         is_free_play=excluded.is_free_play,
         is_active=excluded.is_active`
    ).run(
      input.slug.trim(),
      input.name.trim(),
      Math.max(5, Math.round(input.weekday_play_min)),
      Math.max(5, Math.round(input.weekend_play_min)),
      Math.max(0, Math.round(input.break_min)),
      input.is_free_play ? 1 : 0,
      input.is_active === undefined ? 1 : input.is_active ? 1 : 0
    );
  }

  public getCalendarStatus() {
    const today = new Date().toISOString().slice(0, 10);
    const day = new Date().getDay();
    const isWeekend = day === 0 || day === 6;
    let matchedRule: Record<string, unknown> | null = null;
    let profileSlug = isWeekend ? 'hafta_sonu' : 'normal';

    if (this.isInstalled()) {
      const row = this.getDb()
        .prepare(
          'SELECT * FROM calendar_rules WHERE is_active = 1 AND start_date <= ? AND end_date >= ? ORDER BY id DESC LIMIT 1'
        )
        .get(today, today) as Record<string, unknown> | undefined;
      if (row) {
        matchedRule = row;
        profileSlug = String(row.profile_slug || profileSlug);
      }
    }

    return {
      ok: true,
      today,
      is_weekend: isWeekend,
      matched_rule: matchedRule,
      effective_profile: profileSlug,
      is_free_play: profileSlug === 'bayram' || profileSlug === 'serbest',
    };
  }

  public listCalendarRules() {
    if (!this.isInstalled()) return [];
    return this.getDb().prepare('SELECT * FROM calendar_rules ORDER BY start_date ASC').all();
  }

  public upsertCalendarRule(input: {
    id?: number;
    title: string;
    rule_type?: string;
    start_date?: string;
    end_date?: string;
    profile_slug?: string;
    is_active?: number | boolean;
    description?: string;
  }): number {
    const db = this.getDb();
    const today = new Date().toISOString().slice(0, 10);
    const ruleType = input.rule_type || 'custom_range';
    const start = input.start_date || today;
    const end = input.end_date || today;
    const prof = input.profile_slug || 'bayram';
    const act = input.is_active === undefined ? 1 : input.is_active ? 1 : 0;
    const desc = (input.description || '').trim();

    if (input.id && input.id > 0) {
      db.prepare(
        `UPDATE calendar_rules SET title=?, rule_type=?, start_date=?, end_date=?, profile_slug=?, is_active=?, description=? WHERE id=?`
      ).run(input.title.trim(), ruleType, start, end, prof, act, desc, input.id);
      return input.id;
    }

    const res = db
      .prepare(
        `INSERT INTO calendar_rules (title, rule_type, start_date, end_date, profile_slug, is_active, description)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(input.title.trim(), ruleType, start, end, prof, act, desc);
    return Number(res.lastInsertRowid);
  }

  public deleteCalendarRule(id: number) {
    this.getDb().prepare('DELETE FROM calendar_rules WHERE id = ?').run(id);
  }

  public listStudents() {
    if (!this.isInstalled()) return [];
    return this.getDb().prepare('SELECT * FROM students ORDER BY total_stars DESC, id DESC').all();
  }

  public upsertStudent(input: { name: string; stars: number; completed_lessons: string[] | string }) {
    if (!this.isInstalled()) return;
    const lessonsStr = Array.isArray(input.completed_lessons)
      ? JSON.stringify(input.completed_lessons)
      : String(input.completed_lessons || '[]');
    this.getDb()
      .prepare(
        `INSERT INTO students (name, total_stars, completed_lessons, last_active)
         VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(name) DO UPDATE SET
           total_stars = excluded.total_stars,
           completed_lessons = excluded.completed_lessons,
           last_active = datetime('now')`
      )
      .run(input.name.trim() || 'Misafir', Math.max(0, Math.round(input.stars)), lessonsStr);
  }

  public recordScore(input: {
    student_name: string;
    lesson_slug: string;
    stage_id: string;
    test_no: number;
    correct_count: number;
    total_count: number;
    percentage: number;
    passed: boolean;
    duration_sec: number;
    hatalar: string[];
  }) {
    if (!this.isInstalled()) return;
    this.getDb()
      .prepare(
        `INSERT INTO scores (student_name, lesson_slug, stage_id, test_no, correct_count, total_count, percentage, passed, duration_sec, mistakes_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.student_name.trim() || 'Misafir',
        input.lesson_slug,
        input.stage_id,
        Math.max(1, Math.round(input.test_no || 1)),
        Math.max(0, Math.round(input.correct_count)),
        Math.max(1, Math.round(input.total_count)),
        Math.max(0, Math.min(100, Math.round(input.percentage))),
        input.passed ? 1 : 0,
        Math.max(0, Math.round(input.duration_sec)),
        JSON.stringify(input.hatalar || [])
      );
  }
}
