export type QualityPhysicsLevel = 1 | 2 | 3 | 4 | 5;

export interface QualityPhysicsProfile {
  level: QualityPhysicsLevel;
  label: 'Çok Az' | 'Az' | 'Orta' | 'Yüksek' | 'Çok Yüksek';
  shortSummary: string;
  jointMode: 'basic' | 'standard' | 'articulated' | 'full' | 'cinematic';
  jointSegments: number;
  enableElbowKneeFlex: boolean;
  enableSpineNeckTwist: boolean;
  enableSecondaryClothSpring: boolean;
  enableMicroFootAnkleWave: boolean;
  modelDetailScale: number;
  sphereSegments: number;
  cloudCountScale: number;
  particleScale: number;
  physicsSubsteps: number;
  springStiffness: number;
  springDamping: number;
  turnBankGain: number;
  squashStretchGain: number;
  threeDprCap: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  babylonHardwareScale: number;
}

export const DEFAULT_QUALITY_LEVEL: QualityPhysicsLevel = 4;

export const QUALITY_PROFILES: Record<QualityPhysicsLevel, QualityPhysicsProfile> = {
  1: {
    level: 1,
    label: 'Çok Az',
    shortSummary: 'Temel eklemler · Düşük model detayı · Hafif fizik',
    jointMode: 'basic',
    jointSegments: 2,
    enableElbowKneeFlex: false,
    enableSpineNeckTwist: false,
    enableSecondaryClothSpring: false,
    enableMicroFootAnkleWave: false,
    modelDetailScale: 0.6,
    sphereSegments: 8,
    cloudCountScale: 0.35,
    particleScale: 0.35,
    physicsSubsteps: 1,
    springStiffness: 95,
    springDamping: 18,
    turnBankGain: 0.35,
    squashStretchGain: 0.25,
    threeDprCap: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    babylonHardwareScale: 1.45,
  },
  2: {
    level: 2,
    label: 'Az',
    shortSummary: 'Dirsek/diz bükümü · Basit doku · 1x fizik',
    jointMode: 'standard',
    jointSegments: 3,
    enableElbowKneeFlex: true,
    enableSpineNeckTwist: false,
    enableSecondaryClothSpring: false,
    enableMicroFootAnkleWave: false,
    modelDetailScale: 0.78,
    sphereSegments: 10,
    cloudCountScale: 0.6,
    particleScale: 0.55,
    physicsSubsteps: 1,
    springStiffness: 125,
    springDamping: 16,
    turnBankGain: 0.6,
    squashStretchGain: 0.5,
    threeDprCap: 1.2,
    shadowsEnabled: false,
    shadowMapSize: 512,
    babylonHardwareScale: 1.25,
  },
  3: {
    level: 3,
    label: 'Orta',
    shortSummary: 'Çoklu eklem + gövde/boyun salınımı · 2x fizik alt adımı',
    jointMode: 'articulated',
    jointSegments: 5,
    enableElbowKneeFlex: true,
    enableSpineNeckTwist: true,
    enableSecondaryClothSpring: false,
    enableMicroFootAnkleWave: false,
    modelDetailScale: 0.92,
    sphereSegments: 12,
    cloudCountScale: 0.85,
    particleScale: 0.8,
    physicsSubsteps: 2,
    springStiffness: 160,
    springDamping: 14,
    turnBankGain: 0.85,
    squashStretchGain: 0.8,
    threeDprCap: 1.45,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    babylonHardwareScale: 1.05,
  },
  4: {
    level: 4,
    label: 'Yüksek',
    shortSummary: 'Tam eklem + kumaş/esneklik fiziği · Zengin mat doku',
    jointMode: 'full',
    jointSegments: 6,
    enableElbowKneeFlex: true,
    enableSpineNeckTwist: true,
    enableSecondaryClothSpring: true,
    enableMicroFootAnkleWave: false,
    modelDetailScale: 1.08,
    sphereSegments: 16,
    cloudCountScale: 1.0,
    particleScale: 1.0,
    physicsSubsteps: 2,
    springStiffness: 200,
    springDamping: 12,
    turnBankGain: 1.0,
    squashStretchGain: 1.0,
    threeDprCap: 1.75,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    babylonHardwareScale: 1.0,
  },
  5: {
    level: 5,
    label: 'Çok Yüksek',
    shortSummary: 'Sinematik 7+ eklem zinciri · 3x yay fiziği · En yüksek detay',
    jointMode: 'cinematic',
    jointSegments: 7,
    enableElbowKneeFlex: true,
    enableSpineNeckTwist: true,
    enableSecondaryClothSpring: true,
    enableMicroFootAnkleWave: true,
    modelDetailScale: 1.25,
    sphereSegments: 20,
    cloudCountScale: 1.35,
    particleScale: 1.35,
    physicsSubsteps: 3,
    springStiffness: 245,
    springDamping: 10.5,
    turnBankGain: 1.2,
    squashStretchGain: 1.25,
    threeDprCap: 2.0,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    babylonHardwareScale: 0.9,
  },
};

export const QUALITY_LEVEL_LIST: QualityPhysicsProfile[] = [
  QUALITY_PROFILES[1],
  QUALITY_PROFILES[2],
  QUALITY_PROFILES[3],
  QUALITY_PROFILES[4],
  QUALITY_PROFILES[5],
];

export function clampQualityLevel(raw: unknown): QualityPhysicsLevel {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(num)) return DEFAULT_QUALITY_LEVEL;
  const rounded = Math.round(num);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

export function getQualityProfile(level?: unknown): QualityPhysicsProfile {
  return QUALITY_PROFILES[clampQualityLevel(level)];
}

let cachedSettingsRaw: string | null | undefined;
let cachedQualityProfile: QualityPhysicsProfile = QUALITY_PROFILES[DEFAULT_QUALITY_LEVEL];

export function getActiveQualityProfile(): QualityPhysicsProfile {
  if (typeof window === 'undefined') return QUALITY_PROFILES[DEFAULT_QUALITY_LEVEL];
  try {
    const raw = window.localStorage.getItem('elifba_system_settings');
    if (raw === cachedSettingsRaw) {
      return cachedQualityProfile;
    }
    cachedSettingsRaw = raw;
    if (!raw) {
      cachedQualityProfile = QUALITY_PROFILES[DEFAULT_QUALITY_LEVEL];
      return cachedQualityProfile;
    }
    const parsed = JSON.parse(raw) as { grafik_fizik_kalitesi?: unknown };
    cachedQualityProfile = getQualityProfile(parsed?.grafik_fizik_kalitesi);
    return cachedQualityProfile;
  } catch {
    return QUALITY_PROFILES[DEFAULT_QUALITY_LEVEL];
  }
}

export interface Spring1DState {
  value: number;
  velocity: number;
}

/**
 * Real sub-stepped spring-damper physics solver used by articulated characters & vehicles
 */
export function stepSpring1D(
  state: Spring1DState,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
  substeps = 2
): number {
  const clampedDt = Math.max(0.0001, Math.min(0.06, dt));
  const steps = Math.max(1, Math.min(4, Math.round(substeps)));
  const h = clampedDt / steps;
  for (let i = 0; i < steps; i++) {
    const accel = (target - state.value) * stiffness - state.velocity * damping;
    state.velocity += accel * h;
    state.value += state.velocity * h;
  }
  return state.value;
}
