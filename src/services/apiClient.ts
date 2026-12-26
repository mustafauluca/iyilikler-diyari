import { InstallWizardConfig } from '../engine/installLogic';
import { ScoreRecord, SystemSettings } from '../types';

export interface EnvCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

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

export interface InstallStatusPayload {
  ok: boolean;
  installed: boolean;
  db_engine: string;
  db_file: string;
  db_size_bytes: number;
  checks: EnvCheckItem[];
  stats?: DbTableStats | null;
}

// Held strictly in JS memory (never localStorage or sessionStorage)
let adminBearerToken: string | null = null;
let adminUsername: string | null = null;

class ApiClient {
  public setSession(token: string | null, user: string | null = null) {
    adminBearerToken = token;
    adminUsername = user;
  }

  public clearSession() {
    adminBearerToken = null;
    adminUsername = null;
  }

  public getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (adminBearerToken) {
      headers.Authorization = `Bearer ${adminBearerToken}`;
    }
    return headers;
  }

  public getLoggedInUser(): string | null {
    return adminUsername;
  }

  private async requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      ...this.getAuthHeaders(),
      ...(init.headers as Record<string, string> | undefined),
    };
    if (init.body && !(init.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, {
      ...init,
      credentials: 'include',
      headers,
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Sunucu yanıtı çözümlenemedi (${res.status}).`);
    }
    if (!res.ok || data?.ok === false) {
      throw new Error(data?.error || `İstek başarısız (${res.status}).`);
    }
    return data as T;
  }

  public async getInstallStatus(): Promise<InstallStatusPayload> {
    return this.requestJson<InstallStatusPayload>('api/install.php?action=status');
  }

  public async runInstall(config: InstallWizardConfig): Promise<{
    ok: boolean;
    db_file: string;
    db_size_bytes: number;
    token?: string;
    user?: string;
    message?: string;
  }> {
    const data = await this.requestJson<{
      ok: boolean;
      db_file: string;
      db_size_bytes: number;
      token?: string;
      user?: string;
      message?: string;
    }>('api/install.php?action=install', {
      method: 'POST',
      body: JSON.stringify(config),
    });
    if (data.token) {
      this.setSession(data.token, data.user || config.adminUsername);
    }
    return data;
  }

  public async resetInstallLock(): Promise<{ ok: boolean; message?: string }> {
    return this.requestJson('api/install.php?action=reset', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset' }),
    });
  }

  public async checkAdminSession(): Promise<{
    ok: boolean;
    authenticated: boolean;
    installed: boolean;
    user: string | null;
  }> {
    return this.requestJson('api/auth.php?action=check');
  }

  public async loginAdmin(username: string, password: string): Promise<{
    ok: boolean;
    user: string;
    token?: string;
  }> {
    const data = await this.requestJson<{
      ok: boolean;
      user: string;
      token?: string;
    }>('api/auth.php?action=login', {
      method: 'POST',
      body: JSON.stringify({ action: 'login', username, password }),
    });
    this.setSession(data.token || null, data.user || username);
    return data;
  }

  public async logoutAdmin(): Promise<void> {
    try {
      await this.requestJson('api/auth.php?action=logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    } finally {
      this.clearSession();
    }
  }

  public async fetchSettings(): Promise<{
    ok: boolean;
    installed: boolean;
    settings: Partial<SystemSettings>;
  }> {
    return this.requestJson('api/settings.php');
  }

  public async saveSettings(settings: SystemSettings): Promise<{ ok: boolean; message?: string }> {
    const { admin_sifre: _ignored, ...safePayload } = settings;
    return this.requestJson('api/settings.php', {
      method: 'POST',
      body: JSON.stringify(safePayload),
    });
  }

  public async fetchDbStats(): Promise<{
    ok: boolean;
    stats: {
      db_engine: string;
      db_file: string;
      db_size_bytes: number;
      installed: boolean;
      tables: DbTableStats | null;
    };
  }> {
    return this.requestJson('api/stats.php');
  }

  public async downloadSqliteBackup(suggestedFilename = 'iyilikler_diyari.sqlite'): Promise<void> {
    const res = await fetch('api/backup.php', {
      method: 'GET',
      credentials: 'include',
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error('SQLite yedeği indirilemedi.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  public async syncStudentProgress(name: string, stars: number, completedLessons: string[]): Promise<void> {
    try {
      await this.requestJson('api/students.php', {
        method: 'POST',
        body: JSON.stringify({
          name,
          stars,
          completed_lessons: completedLessons,
        }),
      });
    } catch {
      // Non-blocking fallback when offline
    }
  }

  public async syncScoreRecord(record: Omit<ScoreRecord, 'id' | 'tarih'>): Promise<void> {
    try {
      await this.requestJson('api/scores.php', {
        method: 'POST',
        body: JSON.stringify({
          student_name: record.ad,
          lesson_slug: record.lessonSlug,
          stage_id: record.asamaId,
          test_no: record.testNo,
          correct_count: record.dogru,
          total_count: record.toplam,
          percentage: record.yuzde,
          passed: record.gecti,
          duration_sec: record.sureSn,
          hatalar: record.hatalar,
        }),
      });
    } catch {
      // Non-blocking fallback when offline
    }
  }

  public async uploadVideoFile(file: File): Promise<{
    ok: boolean;
    url: string;
    filename: string;
    size_bytes: number;
  }> {
    const form = new FormData();
    form.append('video', file);
    return this.requestJson('api/video_upload.php', {
      method: 'POST',
      body: form,
    });
  }
}

export const apiClient = new ApiClient();
