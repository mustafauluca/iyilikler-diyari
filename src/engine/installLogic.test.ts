import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_INSTALL_CONFIG,
  sanitizeSqliteFilename,
  validateInstallStep,
} from './installLogic';
import { SqliteBackend } from '../server/sqliteBackend';

test('sanitizeSqliteFilename normalizes valid names and blocks traversal', () => {
  const autoExt = sanitizeSqliteFilename('okul_veritabani');
  assert.equal(autoExt.ok, true);
  assert.equal(autoExt.filename, 'okul_veritabani.sqlite');

  const explicitDb = sanitizeSqliteFilename('kuran_akademi.db');
  assert.equal(explicitDb.ok, true);
  assert.equal(explicitDb.filename, 'kuran_akademi.db');

  for (const bad of ['', '../secret.sqlite', 'sub/file.sqlite', 'a\\b.sqlite', 'shell.php', 'a b.sqlite']) {
    const res = sanitizeSqliteFilename(bad);
    assert.equal(res.ok, false, `Expected rejection for ${bad}`);
  }
});

test('validateInstallStep validates site, admin password, and schedule bounds', () => {
  const step2Bad = validateInstallStep(2, {
    ...DEFAULT_INSTALL_CONFIG,
    dbFilename: '../hack.sqlite',
    siteTitle: 'Ab',
  });
  assert.equal(step2Bad.ok, false);
  assert.ok(step2Bad.errors.dbFilename);
  assert.ok(step2Bad.errors.siteTitle);

  const step3Mismatch = validateInstallStep(3, {
    ...DEFAULT_INSTALL_CONFIG,
    adminUsername: 'bad user!',
    adminPassword: '123',
    adminPasswordConfirm: '456',
  });
  assert.equal(step3Mismatch.ok, false);
  assert.ok(step3Mismatch.errors.adminUsername);
  assert.ok(step3Mismatch.errors.adminPassword);
  assert.ok(step3Mismatch.errors.adminPasswordConfirm);

  const step3Ok = validateInstallStep(3, {
    ...DEFAULT_INSTALL_CONFIG,
    adminUsername: 'mudur_01',
    adminPassword: 'GucluSifre!2026',
    adminPasswordConfirm: 'GucluSifre!2026',
  });
  assert.equal(step3Ok.ok, true);

  const step4Bad = validateInstallStep(4, {
    ...DEFAULT_INSTALL_CONFIG,
    weekdayPlayMin: 1,
    passRate: 0.2,
  });
  assert.equal(step4Bad.ok, false);
  assert.ok(step4Bad.errors.weekdayPlayMin);
  assert.ok(step4Bad.errors.passRate);
});

test('SqliteBackend full install lifecycle, auth, persistence, and lock reset', () => {
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iyilikler-sqlite-test-'));
  const tempUploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iyilikler-uploads-test-'));
  const backend = new SqliteBackend(process.cwd(), tempDataDir);

  try {
    const before = backend.getInstallStatus(tempUploadsDir);
    assert.equal(before.installed, false);
    assert.equal(before.checks.every((c) => c.passed), true);

    const installRes = backend.runInstall({
      ...DEFAULT_INSTALL_CONFIG,
      dbFilename: 'ozel_medrese',
      adminUsername: 'ogretmen1',
      adminPassword: 'TestSifresi!99',
      adminPasswordConfirm: 'TestSifresi!99',
      weekdayPlayMin: 45,
      bayramTatilModu: true,
      seedSampleData: true,
    });
    assert.equal(installRes.ok, true);
    assert.equal(installRes.db_file, 'database/ozel_medrese.sqlite');
    assert.ok((installRes.db_size_bytes || 0) > 0);
    assert.equal(backend.isInstalled(), true);

    // Duplicate install is blocked
    const dupRes = backend.runInstall({
      ...DEFAULT_INSTALL_CONFIG,
      adminPassword: 'AnotherPassword123',
      adminPasswordConfirm: 'AnotherPassword123',
    });
    assert.equal(dupRes.ok, false);

    // Verify admin password hashing (scrypt) and reject wrong/legacy password
    assert.equal(backend.verifyAdminCredentials('ogretmen1', 'TestSifresi!99'), true);
    assert.equal(backend.verifyAdminCredentials('ogretmen1', 'WrongPassword1'), false);
    assert.equal(backend.verifyAdminCredentials('ogretmen1', 'ElifbaAdmin2026!'), false);

    // Settings persistence & secret field filtering
    backend.saveSettingsObject({
      bayram_tatil_modu: false,
      hafta_ici_oyun_suresi_dk: 35,
      admin_sifre: 'ShouldNotBeStored',
      duyuru: {
        aktif: true,
        baslik: 'SQLite Test Duyurusu',
        metin: 'Yerel veritabanından okundu.',
        oncelik: 'onemli',
      },
    });
    const loaded = backend.getSettingsObject();
    assert.equal(loaded.bayram_tatil_modu, false);
    assert.equal(loaded.hafta_ici_oyun_suresi_dk, 35);
    assert.equal(loaded.admin_sifre, undefined);

    // Parameterized students, scores, announcements
    backend.upsertStudent({ name: 'Zeynep', stars: 42, completed_lessons: ['01_harfler'] });
    backend.recordScore({
      student_name: 'Zeynep',
      lesson_slug: '01_harfler',
      stage_id: 'harf_tanima',
      test_no: 1,
      correct_count: 9,
      total_count: 10,
      percentage: 90,
      passed: true,
      duration_sec: 48,
      hatalar: [],
    });
    const stats = backend.getTableStats();
    assert.equal(stats.admins, 1);
    assert.equal(stats.students, 1);
    assert.equal(stats.scores, 1);
    assert.ok(stats.announcements >= 2);
    assert.equal(stats.games, 6);

    // Reset lock keeps SQLite file intact while allowing re-install wizard
    backend.resetInstallLock();
    assert.equal(backend.isInstalled(), false);
    assert.equal(fs.existsSync(backend.getDbFilePath()), true);
  } finally {
    backend.close();
    fs.rmSync(tempDataDir, { recursive: true, force: true });
    fs.rmSync(tempUploadsDir, { recursive: true, force: true });
  }
});
