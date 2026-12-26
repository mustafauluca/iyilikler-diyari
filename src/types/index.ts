export interface LessonItem {
  id?: string;
  yazi: string;
  ad?: string;
  okunus: string;
  ses_dosya?: string;
  ses?: string;
  sekil?: string;
  benzer?: string;
  ornek?: string;
  grup?: string;
  parcalar?: string[];
  anlam?: string;
  harf?: string;
  hareke?: string;
  celdirici?: Array<{ okunus?: string; yazi?: string; parcalar?: string[] }>;
}

export interface Stage {
  id: string;
  ad: string;
  alt_ad: string;
  emoji: string;
  aciklama: string;
  test_sayisi: number;
  soru_sayisi: number;
  tip: 'dinle_yazi' | 'oku_okunus' | 'heceleme';
  yazim: 'tek' | 'ayrik' | 'bitisik';
  celdirici: 'harf' | 'karma' | 'kendi';
  hareke_izin?: string[];
  havuz: string[];
  yeni: string[];
  tanitim: string[];
}

export interface Lesson {
  slug: string;
  baslik: string;
  emoji: string;
  sira: number;
  kisa: string;
  renk: [string, string];
  kapak_yazi: string;
  kapak?: string;
  efektler?: Record<string, string[]>;
  info: string;
  metinler?: Record<string, any>;
  ogeler: Record<string, LessonItem>;
  asamalar: Stage[];
}

export interface ScoreRecord {
  id: string;
  tarih: string;
  ad: string;
  lessonSlug: string;
  asamaId: string;
  testNo: number;
  dogru: number;
  toplam: number;
  yuzde: number;
  gecti: boolean;
  sureSn: number;
  hatalar: string[];
}

export interface StageStatus {
  gecen: number;
  gerekli: number;
  tamam: boolean;
  deneme: number;
  en_iyi: number;
  kilitli: boolean;
  sonraki_test: number;
}

export interface LessonStatus {
  asamalar: Record<string, StageStatus>;
  tamam: boolean;
}

export interface GameSessionState {
  gameUnlocked: boolean; // unlocked when completedLessonsCount >= 1 and completedTestsCount >= 1
  completedLessonsInSession: number;
  completedTestsInSession: number;
  playTimeRemainingSeconds: number; // 30 minutes = 1800s
  isBreakActive: boolean;
  breakRemainingSeconds: number; // 10 minutes = 600s
  lastSessionResetDate: string;
}

export interface Announcement {
  aktif: boolean;
  baslik: string;
  metin: string;
  tarih: string;
  oncelik?: 'normal' | 'onemli';
}

export interface AudioVolumeSettings {
  voiceVolume: number;       // 0..1 (Dua, Harf, Yönerge)
  sfxVolume: number;         // 0..1 (Oyun efekt & uyarı sesleri)
  celebrationVolume: number; // 0..1 (Kutlama ezgisi)
}

export interface ExperimentalSensorSettings {
  gyroscopeEnabled: boolean; // Eğim ile yönlendirme (deneysel)
  shakeEnabled: boolean;     // Sallama hareketi ile aksiyon/özel güç (deneysel)
}

export type {
  GameAudioStyle,
  GameAudioTrackConfig,
  PortalThemeMode,
} from '../engine/portalPreferencesLogic';

export type {
  VideoSourceType,
  TvStreamType,
  AgeGroupId,
  TimeSlotId,
  VideoPlaylist,
  VideoItem,
  VideoCatalogSettings,
  TvBroadcastSettings,
} from '../engine/mediaCatalogLogic';

export type {
  KioskSettings,
  NativeKioskStatus,
} from '../engine/kioskLogic';

import type {
  GameAudioTrackConfig,
  PortalThemeMode,
} from '../engine/portalPreferencesLogic';
import type {
  VideoCatalogSettings,
  TvBroadcastSettings,
} from '../engine/mediaCatalogLogic';
import type { KioskSettings } from '../engine/kioskLogic';

export interface SystemSettings {
  admin_sifre?: string;
  bayram_tatil_modu: boolean;
  hafta_ici_oyun_suresi_dk: number;
  hafta_sonu_oyun_suresi_dk: number;
  mola_suresi_dk: number;
  gecme_orani: number;
  duyuru: Announcement;
  ses_ayarlari?: AudioVolumeSettings;
  oyun_sesleri?: Record<string, GameAudioTrackConfig>;
  tema_modu?: PortalThemeMode;
  deneysel_sensorler?: ExperimentalSensorSettings;
  grafik_fizik_kalitesi?: 1 | 2 | 3 | 4 | 5;
  video_katalogu?: VideoCatalogSettings;
  tv_yayini?: TvBroadcastSettings;
  ebeveyn_kiosk?: KioskSettings;
}

import type { GameEngineId } from '../engine/hybridInputLogic';

export type GameModuleId = GameEngineId;
