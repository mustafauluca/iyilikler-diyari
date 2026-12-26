/**
 * Pure 10-level progressive difficulty, unlock rules (1-5 open initially;
 * completing level 5 unlocks 6-10; completing level 10 grants Grand Reward),
 * and Tavaf counter-clockwise 7-lap orbit helpers.
 * Zero DOM dependencies for full Node unit testing.
 */

export const TOTAL_ARCADE_LEVELS = 10;
export const INITIAL_UNLOCKED_MAX_LEVEL = 5;
export const LEVEL_10_GRAND_REWARD_STARS = 25;
export const TAVAF_TARGET_LAPS = 7;
export const TAVAF_FULL_RADIANS = TAVAF_TARGET_LAPS * Math.PI * 2;

export interface LevelDifficultyProfile {
  level: number;
  label: string;
  tier: 1 | 2;
  speedScale: number;
  spawnRateScale: number;
  goalScale: number;
  baseStars: number;
}

const LEVEL_LABELS: Record<number, string> = {
  1: 'Çok Kolay',
  2: 'Kolay',
  3: 'Rahat',
  4: 'Orta',
  5: 'Bölüm Sonu',
  6: 'İleri I',
  7: 'İleri II',
  8: 'Zor',
  9: 'Usta',
  10: 'Büyük Final',
};

export function clampArcadeLevel(level: number): number {
  if (!Number.isFinite(level)) return 1;
  return Math.max(1, Math.min(TOTAL_ARCADE_LEVELS, Math.round(level)));
}

export function getLevelDifficulty(rawLevel: number): LevelDifficultyProfile {
  const level = clampArcadeLevel(rawLevel);
  const t = (level - 1) / (TOTAL_ARCADE_LEVELS - 1); // 0..1
  return {
    level,
    label: LEVEL_LABELS[level] || `Seviye ${level}`,
    tier: level <= 5 ? 1 : 2,
    // Level 1 starts super gentle (0.58x) and climbs steadily to 1.78x at Level 10
    speedScale: Number((0.58 + t * 1.2).toFixed(3)),
    // Level 1 has fewer obstacles (0.55x); Level 10 has dense action (1.65x)
    spawnRateScale: Number((0.55 + t * 1.1).toFixed(3)),
    // Level 1 has a generous, unhurried stage duration (~2x previous); Level 10 scales to a full marathon
    goalScale: Number((1.1 + t * 1.15).toFixed(3)),
    baseStars: 4 + level,
  };
}

/**
 * Levels 1-5 are open from the start.
 * Completing Level 5 unlocks Levels 6-10!
 */
export function getMaxUnlockedLevel(highestCompleted: number): number {
  if (!Number.isFinite(highestCompleted)) return INITIAL_UNLOCKED_MAX_LEVEL;
  return highestCompleted >= 5 ? TOTAL_ARCADE_LEVELS : INITIAL_UNLOCKED_MAX_LEVEL;
}

export function isLevelUnlocked(level: number, highestCompleted: number): boolean {
  const lv = clampArcadeLevel(level);
  return lv <= getMaxUnlockedLevel(highestCompleted);
}

export interface GameLevelProgress {
  highestCompleted: number;
  grandRewardAwarded: boolean;
}

export function createInitialGameProgress(): GameLevelProgress {
  return {
    highestCompleted: 0,
    grandRewardAwarded: false,
  };
}

export function applyLevelCompletion(
  prev: GameLevelProgress,
  completedLevelRaw: number
): {
  next: GameLevelProgress;
  unlockedTier2Now: boolean;
  wonGrandRewardNow: boolean;
  bonusStars: number;
} {
  const completedLevel = clampArcadeLevel(completedLevelRaw);
  const nextHighest = Math.max(prev.highestCompleted, completedLevel);
  const unlockedTier2Now = prev.highestCompleted < 5 && nextHighest >= 5;
  const wonGrandRewardNow = completedLevel === TOTAL_ARCADE_LEVELS && !prev.grandRewardAwarded;
  const bonusStars = wonGrandRewardNow ? LEVEL_10_GRAND_REWARD_STARS : 0;

  return {
    next: {
      highestCompleted: nextHighest,
      grandRewardAwarded: prev.grandRewardAwarded || completedLevel === TOTAL_ARCADE_LEVELS,
    },
    unlockedTier2Now,
    wonGrandRewardNow,
    bonusStars,
  };
}

/* ============================================================================
 * Tavaf Yardımcısı Pure Counter-Clockwise Orbit & 7-Lap Logic
 * ============================================================================ */

export function isTavafOrbitValid(
  radius: number,
  targetLaneRadius: number,
  tolerance: number = 30
): boolean {
  if (!Number.isFinite(radius) || !Number.isFinite(targetLaneRadius)) return false;
  return Math.abs(radius - targetLaneRadius) <= tolerance;
}

/**
 * Advances a pilgrim along a counter-clockwise orbit around the Kaaba center
 * (decreasing angle in screen coordinates where +X is right, +Y is down).
 * Accumulates progress toward 7 full laps only while inside a valid orbit lane.
 */
export function stepTavafPilgrimAngle(
  angleRad: number,
  angularSpeedRad: number,
  dt: number,
  inValidOrbit: boolean,
  cumulativeRad: number
): {
  nextAngle: number;
  nextCumulativeRad: number;
  lapsCompleted: number;
  completedSevenLaps: boolean;
} {
  const delta = Math.max(0, angularSpeedRad) * Math.max(0, dt);
  // Screen coordinates: +x right, +y down -> decreasing theta moves counter-clockwise!
  const nextAngle = angleRad - delta;
  const nextCumulativeRad = inValidOrbit ? cumulativeRad + delta : cumulativeRad;
  const lapsCompleted = Math.min(
    TAVAF_TARGET_LAPS,
    Math.floor(nextCumulativeRad / (Math.PI * 2))
  );
  const completedSevenLaps = nextCumulativeRad >= TAVAF_FULL_RADIANS;

  return {
    nextAngle,
    nextCumulativeRad,
    lapsCompleted,
    completedSevenLaps,
  };
}

/* ============================================================================
 * Safe LocalStorage Persistence for 10-Level Progress
 * ============================================================================ */

const PROGRESS_STORAGE_KEY = 'iyilikler_arcade_levels_v1';

export function loadAllGamesProgress(): Record<string, GameLevelProgress> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<GameLevelProgress>>;
    const clean: Record<string, GameLevelProgress> = {};
    for (const [k, v] of Object.entries(parsed || {})) {
      if (v && typeof v === 'object') {
        clean[k] = {
          highestCompleted: Math.max(0, Math.min(10, Number(v.highestCompleted) || 0)),
          grandRewardAwarded: Boolean(v.grandRewardAwarded),
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function loadGameProgress(gameId: string): GameLevelProgress {
  const all = loadAllGamesProgress();
  return all[gameId] || createInitialGameProgress();
}

export function saveGameLevelWin(
  gameId: string,
  completedLevel: number
): {
  next: GameLevelProgress;
  unlockedTier2Now: boolean;
  wonGrandRewardNow: boolean;
  bonusStars: number;
} {
  const all = loadAllGamesProgress();
  const prev = all[gameId] || createInitialGameProgress();
  const result = applyLevelCompletion(prev, completedLevel);
  all[gameId] = result.next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {
    // ignore storage quota errors
  }
  return result;
}
