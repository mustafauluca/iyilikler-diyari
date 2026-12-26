import { TAVAF_CATEGORIES } from '../data/questionBank';
import {
  ActivePilgrimAgent,
  TavafCategoryId,
  TavafSaveState,
  TavafSimulationState,
  WaitingGroupSpec,
} from '../types';

export const MATAF_LANE_RADII = [9.4, 11.7, 14.0, 16.3] as const;
export const WAITING_RING_MIN_RADIUS = 21.8;

const ROBE_PALETTE = [0x1b4d3e, 0x2c5282, 0x7c5e3c, 0x334155, 0x0f766e, 0xdbe4ea];
const SKIN_PALETTE = [0xebc3a1, 0xd9a780, 0xf1cfb3, 0xc9936d];

export const TAVA_ACHIEVEMENTS = [
  { id: 'ilk-katilim', title: 'İlk Adım: Tavaf Başladı', minPilgrims: 1 },
  { id: 'tavaf-halkasi', title: 'Tavaf Halkası Büyüyor', minPilgrims: 20 },
  { id: 'bilgi-kasifi', title: 'Bilgi Kaşifi (10+ Doğru)', minCorrect: 10 },
  { id: 'harem-senlendi', title: 'Harem Meydanı Şenlendi', minPilgrims: 60 },
  { id: 'ilim-elcisi', title: 'İlim ve Sevgi Elçisi', minPilgrims: 110 },
] as const;

export function getUnlockedCategoriesForLevel(level: number): TavafCategoryId[] {
  return TAVAF_CATEGORIES.filter((c) => c.unlockLevel <= Math.max(1, level)).map((c) => c.id);
}

export function buildWaitingWaveForLevel(
  level: number,
  completedGroupIds: string[] = [],
  waveIndex: number = 0
): WaitingGroupSpec[] {
  const unlocked = getUnlockedCategoriesForLevel(level);
  const completedSet = new Set(completedGroupIds);
  const groups: WaitingGroupSpec[] = [];

  // Place up to 9 category waiting stations outside the Mataf perimeter
  const stationCount = Math.min(TAVAF_CATEGORIES.length, Math.max(4, unlocked.length + 1));
  for (let i = 0; i < stationCount; i++) {
    const cat = TAVAF_CATEGORIES[i % TAVAF_CATEGORIES.length];
    const id = `wg-w${waveIndex}-${cat.id}`;
    const angle = (i / stationCount) * Math.PI * 2 + 0.32;
    const radius = WAITING_RING_MIN_RADIUS + (i % 2) * 2.1;
    const groupSize = 4 + ((level + i) % 4); // 4..7 people per correct answer
    groups.push({
      id,
      categoryId: cat.id,
      label: cat.shortTitle,
      groupSize,
      angleRad: angle,
      radius,
      admitted: completedSet.has(id),
    });
  }
  return groups;
}

/**
 * Creates the initial simulation state.
 * CRITICAL RULE: At start, Mataf around Kaaba starts EMPTY (0 circling pilgrims),
 * and waiting groups stand outside the Mataf perimeter ready to join as questions are answered.
 */
export function createInitialTavafSimulationState(
  initialLevel: number = 1
): TavafSimulationState {
  const level = Math.max(1, initialLevel);
  return {
    level,
    score: 0,
    correctAnswers: 0,
    activePilgrimCount: 0,
    completedGroupIds: [],
    answeredQuestionIds: [],
    unlockedCategories: getUnlockedCategoriesForLevel(level),
    achievements: [],
    waitingGroups: buildWaitingWaveForLevel(level, [], 0),
    agents: [],
  };
}

export function hydrateSimulationFromSave(save: TavafSaveState): TavafSimulationState {
  const count = Math.max(0, Math.min(240, save.activePilgrimCount));
  const agents: ActivePilgrimAgent[] = [];
  for (let i = 0; i < count; i++) {
    const laneIndex = i % MATAF_LANE_RADII.length;
    const laneRadius = MATAF_LANE_RADII[laneIndex];
    agents.push({
      id: `hydrated-${i}`,
      laneIndex,
      radius: laneRadius,
      startRadius: laneRadius,
      angleRad: ((i / Math.max(1, count)) * Math.PI * 2 + laneIndex * 0.41) % (Math.PI * 2),
      angularSpeed: 0.24 - laneIndex * 0.025,
      robeTint: ROBE_PALETTE[i % ROBE_PALETTE.length],
      headTint: SKIN_PALETTE[i % SKIN_PALETTE.length],
      phaseOffset: (i * 0.73) % (Math.PI * 2),
      entryProgress: 1,
    });
  }

  const waveIdx = Math.floor(save.completedGroupIds.length / 6);
  let waitingGroups = buildWaitingWaveForLevel(save.level, save.completedGroupIds, waveIdx);
  if (waitingGroups.every((g) => g.admitted)) {
    waitingGroups = buildWaitingWaveForLevel(save.level, save.completedGroupIds, waveIdx + 1);
  }

  return {
    level: Math.max(1, save.level),
    score: Math.max(0, save.score),
    correctAnswers: Math.max(0, save.correctAnswers),
    activePilgrimCount: count,
    completedGroupIds: [...save.completedGroupIds],
    answeredQuestionIds: [...save.answeredQuestionIds],
    unlockedCategories: getUnlockedCategoriesForLevel(save.level),
    achievements: [...save.achievements],
    waitingGroups,
    agents,
  };
}

/**
 * Computes counter-clockwise XZ world coordinates around Kaaba center (0, 0).
 * As theta increases, (r*cos(theta), -r*sin(theta)) travels East -> North -> West -> South,
 * which is strictly counter-clockwise when viewed from above (+Y looking down).
 */
export function polarToMatafXZ(radius: number, angleRad: number): { x: number; z: number; yaw: number } {
  const x = radius * Math.cos(angleRad);
  const z = -radius * Math.sin(angleRad);
  // Tangent vector d/dTheta = (-r sin θ, -r cos θ)
  const tx = -Math.sin(angleRad);
  const tz = -Math.cos(angleRad);
  return {
    x,
    z,
    yaw: Math.atan2(tx, tz),
  };
}

export function admitGroupToMataf(
  state: TavafSimulationState,
  groupId: string,
  questionId: string,
  isCorrect: boolean
): {
  nextState: TavafSimulationState;
  admittedCount: number;
  leveledUp: boolean;
  newlyUnlockedAchievements: string[];
} {
  if (!isCorrect) {
    return {
      nextState: state,
      admittedCount: 0,
      leveledUp: false,
      newlyUnlockedAchievements: [],
    };
  }

  const targetGroup = state.waitingGroups.find((g) => g.id === groupId);
  const groupSize = targetGroup && !targetGroup.admitted ? targetGroup.groupSize : 4;
  const startAngle = targetGroup ? targetGroup.angleRad : 0;
  const startRadius = targetGroup ? targetGroup.radius : WAITING_RING_MIN_RADIUS;

  const newAgents: ActivePilgrimAgent[] = [];
  const baseIdx = state.agents.length;
  for (let i = 0; i < groupSize; i++) {
    const idx = baseIdx + i;
    const laneIndex = idx % MATAF_LANE_RADII.length;
    const targetRadius = MATAF_LANE_RADII[laneIndex];
    newAgents.push({
      id: `agent-${Date.now()}-${idx}`,
      laneIndex,
      radius: startRadius,
      startRadius,
      angleRad: (startAngle + (i - groupSize / 2) * 0.14 + Math.PI * 2) % (Math.PI * 2),
      angularSpeed: 0.25 - laneIndex * 0.025,
      robeTint: ROBE_PALETTE[idx % ROBE_PALETTE.length],
      headTint: SKIN_PALETTE[idx % SKIN_PALETTE.length],
      phaseOffset: (idx * 0.67) % (Math.PI * 2),
      entryProgress: 0,
    });
  }

  const nextAnswered = state.answeredQuestionIds.includes(questionId)
    ? state.answeredQuestionIds
    : [...state.answeredQuestionIds, questionId];

  const nextCompletedGroups =
    targetGroup && !state.completedGroupIds.includes(groupId)
      ? [...state.completedGroupIds, groupId]
      : state.completedGroupIds;

  const nextCorrect = state.correctAnswers + 1;
  const nextActiveCount = Math.min(240, state.activePilgrimCount + groupSize);
  const nextScore = state.score + 50 + groupSize * 15;
  const nextLevel = Math.min(10, 1 + Math.floor(nextCorrect / 3));
  const leveledUp = nextLevel > state.level;
  const nextUnlocked = getUnlockedCategoriesForLevel(nextLevel);

  // Update waiting groups; spawn fresh wave if all waiting groups in wave are admitted
  let updatedWaiting = state.waitingGroups.map((g) =>
    g.id === groupId ? { ...g, admitted: true } : g
  );
  if (updatedWaiting.every((g) => g.admitted)) {
    const waveNumber = Math.max(1, Math.ceil(nextCompletedGroups.length / Math.max(1, updatedWaiting.length)));
    updatedWaiting = buildWaitingWaveForLevel(nextLevel, nextCompletedGroups, waveNumber);
  }

  const newlyUnlockedAchievements: string[] = [];
  const nextAchievements = [...state.achievements];
  for (const ach of TAVA_ACHIEVEMENTS) {
    if (nextAchievements.includes(ach.title)) continue;
    const metPilgrims = 'minPilgrims' in ach && nextActiveCount >= ach.minPilgrims;
    const metCorrect = 'minCorrect' in ach && nextCorrect >= ach.minCorrect;
    if (metPilgrims || metCorrect) {
      nextAchievements.push(ach.title);
      newlyUnlockedAchievements.push(ach.title);
    }
  }

  const nextState: TavafSimulationState = {
    level: nextLevel,
    score: nextScore,
    correctAnswers: nextCorrect,
    activePilgrimCount: nextActiveCount,
    completedGroupIds: nextCompletedGroups,
    answeredQuestionIds: nextAnswered,
    unlockedCategories: nextUnlocked,
    achievements: nextAchievements,
    waitingGroups: updatedWaiting,
    agents: [...state.agents, ...newAgents],
  };

  return {
    nextState,
    admittedCount: groupSize,
    leveledUp,
    newlyUnlockedAchievements,
  };
}

/**
 * Advances all Mataf pilgrims smoothly in counter-clockwise orbits,
 * handling perimeter-to-lane entry and lane spacing.
 */
export function stepMatafCrowdPositions(
  agents: ActivePilgrimAgent[],
  dt: number
): void {
  if (agents.length === 0 || dt <= 0) return;
  const densityFactor = Math.max(0.68, 1 - agents.length / 420);

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const targetR = MATAF_LANE_RADII[a.laneIndex];
    if (a.entryProgress < 1) {
      a.entryProgress = Math.min(1, a.entryProgress + dt * 0.48);
      const ease = 1 - Math.pow(1 - a.entryProgress, 2);
      a.radius = a.startRadius + (targetR - a.startRadius) * ease;
    } else {
      a.radius = targetR;
    }
    a.angleRad = (a.angleRad + a.angularSpeed * densityFactor * dt) % (Math.PI * 2);
  }

  // Soft angular spacing check per lane so agents do not overlap cleanly
  for (let lane = 0; lane < MATAF_LANE_RADII.length; lane++) {
    const laneAgents = agents.filter((a) => a.laneIndex === lane && a.entryProgress >= 0.9);
    if (laneAgents.length < 2) continue;
    laneAgents.sort((x, y) => x.angleRad - y.angleRad);
    const minSep = Math.min(0.24, (Math.PI * 1.75) / laneAgents.length);
    for (let i = 0; i < laneAgents.length; i++) {
      const curr = laneAgents[i];
      const next = laneAgents[(i + 1) % laneAgents.length];
      let diff = next.angleRad - curr.angleRad;
      if (diff < 0) diff += Math.PI * 2;
      if (diff < minSep) {
        curr.angleRad = (curr.angleRad - (minSep - diff) * 0.35 + Math.PI * 2) % (Math.PI * 2);
      }
    }
  }
}
