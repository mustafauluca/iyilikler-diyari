export interface InstallWizardConfig {
  dbFilename: string;
  siteTitle: string;
  seedSampleData: boolean;
  adminUsername: string;
  adminPassword: string;
  adminPasswordConfirm: string;
  weekdayPlayMin: number;
  weekendPlayMin: number;
  breakMin: number;
  passRate: number;
  bayramTatilModu: boolean;
}

export const DEFAULT_INSTALL_CONFIG: InstallWizardConfig = {
  dbFilename: 'iyilikler_diyari.sqlite',
  siteTitle: 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu',
  seedSampleData: true,
  adminUsername: 'admin',
  adminPassword: '',
  adminPasswordConfirm: '',
  weekdayPlayMin: 30,
  weekendPlayMin: 60,
  breakMin: 10,
  passRate: 0.8,
  bayramTatilModu: false,
};

export interface FilenameValidationResult {
  ok: boolean;
  filename: string;
  error?: string;
}

/**
 * Validates and confines a user-supplied SQLite file name so it stays safely
 * inside the designated database directory without traversal or dangerous extensions.
 */
export function sanitizeSqliteFilename(raw: string): FilenameValidationResult {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      filename: 'iyilikler_diyari.sqlite',
      error: 'Veritabanı dosya adı boş bırakılamaz.',
    };
  }
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('\0')) {
    return {
      ok: false,
      filename: 'iyilikler_diyari.sqlite',
      error: 'Dosya adında klasör yolu veya geçersiz karakter kullanılamaz.',
    };
  }

  let normalized = trimmed;
  if (!normalized.toLowerCase().endsWith('.sqlite') && !normalized.toLowerCase().endsWith('.db')) {
    normalized = `${normalized}.sqlite`;
  }

  if (!/^[a-zA-Z0-9_-]{3,48}\.(sqlite|db)$/i.test(normalized)) {
    return {
      ok: false,
      filename: 'iyilikler_diyari.sqlite',
      error: 'Dosya adı 3-48 karakter olmalı, yalnızca harf, rakam, tire (-) veya alt çizgi (_) içermelidir.',
    };
  }

  return { ok: true, filename: normalized };
}

export interface StepValidationResult {
  ok: boolean;
  errors: Record<string, string>;
}

export function validateInstallStep(
  step: 1 | 2 | 3 | 4,
  cfg: InstallWizardConfig
): StepValidationResult {
  const errors: Record<string, string> = {};

  if (step === 2) {
    const dbCheck = sanitizeSqliteFilename(cfg.dbFilename);
    if (!dbCheck.ok && dbCheck.error) {
      errors.dbFilename = dbCheck.error;
    }
    if (!cfg.siteTitle || cfg.siteTitle.trim().length < 3) {
      errors.siteTitle = 'Platform başlığı en az 3 karakter olmalıdır.';
    }
  }

  if (step === 3) {
    const user = (cfg.adminUsername || '').trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(user)) {
      errors.adminUsername =
        'Kullanıcı adı 3-32 karakter olmalı (yalnızca harf, rakam, nokta, tire veya alt çizgi).';
    }
    if (!cfg.adminPassword || cfg.adminPassword.length < 8) {
      errors.adminPassword = 'Yönetici şifresi güvenliğiniz için en az 8 karakter olmalıdır.';
    }
    if (cfg.adminPassword !== cfg.adminPasswordConfirm) {
      errors.adminPasswordConfirm = 'Şifreler birbiriyle eşleşmiyor.';
    }
  }

  if (step === 4) {
    if (!Number.isFinite(cfg.weekdayPlayMin) || cfg.weekdayPlayMin < 5 || cfg.weekdayPlayMin > 240) {
      errors.weekdayPlayMin = 'Hafta içi oyun süresi 5 ile 240 dakika arasında olmalıdır.';
    }
    if (!Number.isFinite(cfg.weekendPlayMin) || cfg.weekendPlayMin < 5 || cfg.weekendPlayMin > 300) {
      errors.weekendPlayMin = 'Hafta sonu oyun süresi 5 ile 300 dakika arasında olmalıdır.';
    }
    if (!Number.isFinite(cfg.breakMin) || cfg.breakMin < 0 || cfg.breakMin > 60) {
      errors.breakMin = 'Zorunlu mola süresi 0 ile 60 dakika arasında olmalıdır.';
    }
    if (!Number.isFinite(cfg.passRate) || cfg.passRate < 0.5 || cfg.passRate > 1) {
      errors.passRate = 'Test geçme oranı %50 ile %100 arasında olmalıdır.';
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
  };
}
