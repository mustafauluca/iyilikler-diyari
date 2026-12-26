import { ScoreRecord, GameSessionState, SystemSettings } from '../types';
import { apiClient } from './apiClient';
import { clampQualityLevel } from '../engine/qualitySettingsLogic';
import {
  buildDefaultGameAudioSettings,
  normalizeGameAudioSettings,
  normalizePortalThemeMode,
} from '../engine/portalPreferencesLogic';
import {
  DEFAULT_VIDEO_CATALOG,
  DEFAULT_TV_BROADCAST,
  normalizeVideoCatalog,
  normalizeTvBroadcast,
} from '../engine/mediaCatalogLogic';
import {
  DEFAULT_KIOSK_SETTINGS,
  normalizeKioskSettings,
} from '../engine/kioskLogic';

const STORAGE_KEYS = {
  CHILD_NAME: 'elifba_child_name',
  TOTAL_STARS: 'elifba_total_stars',
  COMPLETED_LESSONS: 'elifba_completed_lessons',
  SCORE_HISTORY: 'elifba_score_history',
  MISTAKES: 'elifba_mistakes',
  SESSION_STATE: 'elifba_session_state',
  SETTINGS: 'elifba_system_settings',
};

const DEFAULT_SETTINGS: SystemSettings = {
  bayram_tatil_modu: false,
  hafta_ici_oyun_suresi_dk: 30,
  hafta_sonu_oyun_suresi_dk: 60,
  mola_suresi_dk: 10,
  gecme_orani: 0.8,
  duyuru: {
    aktif: true,
    baslik: '📢 Önemli Duyuru: Harf Sınavı',
    metin: 'Sevgili öğrencilerimiz, Çarşamba günü saat 14:00\'te 1. Ders Harfler sınavı yapılacaktır. Hepinize başarılar dileriz!',
    tarih: new Date().toLocaleDateString('tr-TR'),
    oncelik: 'onemli',
  },
  ses_ayarlari: {
    voiceVolume: 1.0,
    sfxVolume: 0.22,
    celebrationVolume: 0.48,
  },
  oyun_sesleri: buildDefaultGameAudioSettings(),
  tema_modu: 'acik',
  deneysel_sensorler: {
    gyroscopeEnabled: false,
    shakeEnabled: false,
  },
  grafik_fizik_kalitesi: 4,
  video_katalogu: DEFAULT_VIDEO_CATALOG,
  tv_yayini: DEFAULT_TV_BROADCAST,
  ebeveyn_kiosk: DEFAULT_KIOSK_SETTINGS,
};

const isWeekend = (): boolean => {
  const day = new Date().getDay();
  return day === 0 || day === 6; // Sunday = 0, Saturday = 6
};

class StorageService {
  public getSettings(): SystemSettings {
    if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!data) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(data);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        duyuru: { ...DEFAULT_SETTINGS.duyuru, ...(parsed.duyuru || {}) },
        ses_ayarlari: { ...DEFAULT_SETTINGS.ses_ayarlari!, ...(parsed.ses_ayarlari || {}) },
        oyun_sesleri: normalizeGameAudioSettings(parsed.oyun_sesleri),
        tema_modu: normalizePortalThemeMode(parsed.tema_modu),
        deneysel_sensorler: {
          ...DEFAULT_SETTINGS.deneysel_sensorler!,
          ...(parsed.deneysel_sensorler || {}),
        },
        grafik_fizik_kalitesi: clampQualityLevel(parsed.grafik_fizik_kalitesi),
        video_katalogu: normalizeVideoCatalog(parsed.video_katalogu),
        tv_yayini: normalizeTvBroadcast(parsed.tv_yayini),
        ebeveyn_kiosk: normalizeKioskSettings(parsed.ebeveyn_kiosk),
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  public saveSettings(settings: SystemSettings) {
    if (typeof window === 'undefined') return;
    const { admin_sifre: _ignored, ...safe } = settings;
    const normalized: SystemSettings = {
      ...safe,
      oyun_sesleri: normalizeGameAudioSettings(safe.oyun_sesleri),
      tema_modu: normalizePortalThemeMode(safe.tema_modu),
      video_katalogu: normalizeVideoCatalog(safe.video_katalogu),
      tv_yayini: normalizeTvBroadcast(safe.tv_yayini),
      ebeveyn_kiosk: normalizeKioskSettings(safe.ebeveyn_kiosk),
    };
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(normalized));
    // Re-check unlock if holiday mode changed
    const session = this.getSessionState();
    this.checkSessionUnlock(session);
    this.saveSessionState(session);
    window.dispatchEvent(new CustomEvent('iyilikler:settings-updated', { detail: normalized }));
  }

  public async hydrateSettingsFromServer(): Promise<SystemSettings> {
    const local = this.getSettings();
    try {
      const res = await apiClient.fetchSettings();
      if (res?.ok && res.settings) {
        const merged: SystemSettings = {
          ...DEFAULT_SETTINGS,
          ...local,
          ...res.settings,
          duyuru: {
            ...DEFAULT_SETTINGS.duyuru,
            ...(res.settings.duyuru || {}),
          },
          ses_ayarlari: {
            ...DEFAULT_SETTINGS.ses_ayarlari!,
            ...(res.settings.ses_ayarlari || {}),
          },
          oyun_sesleri: normalizeGameAudioSettings(
            res.settings.oyun_sesleri ?? local.oyun_sesleri
          ),
          tema_modu: normalizePortalThemeMode(res.settings.tema_modu ?? local.tema_modu),
          deneysel_sensorler: {
            ...DEFAULT_SETTINGS.deneysel_sensorler!,
            ...(res.settings.deneysel_sensorler || {}),
          },
          grafik_fizik_kalitesi: clampQualityLevel(res.settings.grafik_fizik_kalitesi),
          video_katalogu: normalizeVideoCatalog(
            res.settings.video_katalogu ?? local.video_katalogu
          ),
          tv_yayini: normalizeTvBroadcast(
            res.settings.tv_yayini ?? local.tv_yayini
          ),
          ebeveyn_kiosk: normalizeKioskSettings(
            res.settings.ebeveyn_kiosk ?? local.ebeveyn_kiosk
          ),
        };
        this.saveSettings(merged);
        return merged;
      }
    } catch {
      // Offline / static fallback
    }
    return local;
  }

  public getChildName(): string {
    if (typeof window === 'undefined') return 'Misafir';
    return localStorage.getItem(STORAGE_KEYS.CHILD_NAME) || 'Misafir';
  }

  public setChildName(name: string) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.CHILD_NAME, name.trim() || 'Misafir');
  }

  public getTotalStars(): number {
    if (typeof window === 'undefined') return 0;
    const val = localStorage.getItem(STORAGE_KEYS.TOTAL_STARS);
    return val ? parseInt(val, 10) : 0;
  }

  public addStars(count: number): number {
    const current = this.getTotalStars();
    const updated = current + count;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.TOTAL_STARS, updated.toString());
    }
    void apiClient.syncStudentProgress(
      this.getChildName(),
      updated,
      this.getCompletedLessons()
    );
    return updated;
  }

  public getCompletedLessons(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COMPLETED_LESSONS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public markLessonCompleted(slug: string) {
    const list = this.getCompletedLessons();
    if (!list.includes(slug)) {
      list.push(slug);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.COMPLETED_LESSONS, JSON.stringify(list));
      }
      void apiClient.syncStudentProgress(this.getChildName(), this.getTotalStars(), list);
    }
    this.recordSessionLessonCompleted();
  }

  public getScoreHistory(): ScoreRecord[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SCORE_HISTORY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public saveScore(record: Omit<ScoreRecord, 'id' | 'tarih'>): ScoreRecord {
    const history = this.getScoreHistory();
    const newRecord: ScoreRecord = {
      ...record,
      id: Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6),
      tarih: new Date().toLocaleString('tr-TR'),
    };
    history.unshift(newRecord);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.SCORE_HISTORY, JSON.stringify(history.slice(0, 100)));
    }

    if (record.hatalar && record.hatalar.length > 0) {
      this.recordMistakes(record.hatalar);
    }

    if (record.gecti) {
      this.recordSessionTestCompleted();
    }

    void apiClient.syncScoreRecord(record);

    return newRecord;
  }

  private recordMistakes(mistakes: string[]) {
    if (typeof window === 'undefined') return;
    try {
      const existing = this.getMistakes();
      for (const m of mistakes) {
        if (!m) continue;
        existing[m] = (existing[m] || 0) + 1;
      }
      localStorage.setItem(STORAGE_KEYS.MISTAKES, JSON.stringify(existing));
    } catch {}
  }

  public getMistakes(): Record<string, number> {
    if (typeof window === 'undefined') return {};
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MISTAKES);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  // Session & Daily Limit Management
  public getSessionState(): GameSessionState {
    const settings = this.getSettings();
    const defaultPlaySecs =
      (isWeekend() ? settings.hafta_sonu_oyun_suresi_dk : settings.hafta_ici_oyun_suresi_dk) * 60;
    const defaultBreakSecs = settings.mola_suresi_dk * 60;

    const baseSession: GameSessionState = {
      gameUnlocked: settings.bayram_tatil_modu, // Holiday mode frees games immediately
      completedLessonsInSession: 0,
      completedTestsInSession: 0,
      playTimeRemainingSeconds: defaultPlaySecs,
      isBreakActive: false,
      breakRemainingSeconds: defaultBreakSecs,
      lastSessionResetDate: new Date().toDateString(),
    };

    if (typeof window === 'undefined') return baseSession;
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SESSION_STATE);
      if (!data) {
        this.saveSessionState(baseSession);
        return baseSession;
      }
      const parsed: GameSessionState = JSON.parse(data);

      const today = new Date().toDateString();
      if (parsed.lastSessionResetDate !== today) {
        this.saveSessionState(baseSession);
        return baseSession;
      }

      // Check if holiday mode unlocks it
      if (settings.bayram_tatil_modu && !parsed.gameUnlocked) {
        parsed.gameUnlocked = true;
        this.saveSessionState(parsed);
      }

      return parsed;
    } catch {
      return baseSession;
    }
  }

  public saveSessionState(state: GameSessionState) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.SESSION_STATE, JSON.stringify(state));
  }

  public recordSessionLessonCompleted() {
    const state = this.getSessionState();
    state.completedLessonsInSession += 1;
    this.checkSessionUnlock(state);
    this.saveSessionState(state);
  }

  public recordSessionTestCompleted() {
    const state = this.getSessionState();
    state.completedTestsInSession += 1;
    this.checkSessionUnlock(state);
    this.saveSessionState(state);
  }

  public checkSessionUnlock(state: GameSessionState) {
    const settings = this.getSettings();
    if (settings.bayram_tatil_modu) {
      state.gameUnlocked = true;
      return;
    }
    if (state.completedLessonsInSession >= 1 && state.completedTestsInSession >= 1) {
      state.gameUnlocked = true;
    }
  }

  public decrementPlayTime(seconds: number): GameSessionState {
    const state = this.getSessionState();
    const settings = this.getSettings();
    if (!state.gameUnlocked || state.isBreakActive) return state;

    state.playTimeRemainingSeconds = Math.max(0, state.playTimeRemainingSeconds - seconds);
    if (state.playTimeRemainingSeconds === 0) {
      state.isBreakActive = true;
      state.breakRemainingSeconds = settings.mola_suresi_dk * 60;
      state.gameUnlocked = false;
    }
    this.saveSessionState(state);
    return state;
  }

  public decrementBreakTime(seconds: number): GameSessionState {
    const state = this.getSessionState();
    const settings = this.getSettings();
    if (!state.isBreakActive) return state;

    state.breakRemainingSeconds = Math.max(0, state.breakRemainingSeconds - seconds);
    if (state.breakRemainingSeconds === 0) {
      state.isBreakActive = false;
      state.playTimeRemainingSeconds =
        (isWeekend() ? settings.hafta_sonu_oyun_suresi_dk : settings.hafta_ici_oyun_suresi_dk) * 60;
      state.completedLessonsInSession = 0;
      state.completedTestsInSession = 0;
      state.gameUnlocked = settings.bayram_tatil_modu;
    }
    this.saveSessionState(state);
    return state;
  }

  public resetSessionForDev() {
    const settings = this.getSettings();
    const fresh: GameSessionState = {
      gameUnlocked: true,
      completedLessonsInSession: 1,
      completedTestsInSession: 1,
      playTimeRemainingSeconds: settings.hafta_ici_oyun_suresi_dk * 60,
      isBreakActive: false,
      breakRemainingSeconds: settings.mola_suresi_dk * 60,
      lastSessionResetDate: new Date().toDateString(),
    };
    this.saveSessionState(fresh);
    return fresh;
  }
}

export const storage = new StorageService();
