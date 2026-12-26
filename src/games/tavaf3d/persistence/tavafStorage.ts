import { TavafSaveState, TavafSettings, TavafSimulationState } from '../types';
import { getUnlockedCategoriesForLevel } from '../progression/tavafLogic';

const SAVE_KEY = 'tavaf_macerasi_save_v1';

export const DEFAULT_TAVAF_SETTINGS: TavafSettings = {
  voiceNarration: true,
  sfxEnabled: true,
  cameraPreset: 'courtyard',
};

export function loadTavafSave(): TavafSaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TavafSaveState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const level = Math.max(1, Number(parsed.level) || 1);
    return {
      version: 1,
      level,
      score: Math.max(0, Number(parsed.score) || 0),
      correctAnswers: Math.max(0, Number(parsed.correctAnswers) || 0),
      activePilgrimCount: Math.max(0, Number(parsed.activePilgrimCount) || 0),
      completedGroupIds: Array.isArray(parsed.completedGroupIds) ? parsed.completedGroupIds : [],
      answeredQuestionIds: Array.isArray(parsed.answeredQuestionIds) ? parsed.answeredQuestionIds : [],
      unlockedCategories: Array.isArray(parsed.unlockedCategories)
        ? parsed.unlockedCategories
        : getUnlockedCategoriesForLevel(level),
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      settings: {
        ...DEFAULT_TAVAF_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return null;
  }
}

export function saveTavafProgress(
  sim: TavafSimulationState,
  settings: TavafSettings
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: TavafSaveState = {
      version: 1,
      level: sim.level,
      score: sim.score,
      correctAnswers: sim.correctAnswers,
      activePilgrimCount: sim.activePilgrimCount,
      completedGroupIds: sim.completedGroupIds,
      answeredQuestionIds: sim.answeredQuestionIds,
      unlockedCategories: sim.unlockedCategories,
      achievements: sim.achievements,
      settings,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function resetTavafProgress(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
