import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTtsNaturalTurkish } from '../data/arabicPronunciationMap';
import { computeMouseSteerVector, stepRollingScore } from './hybridInputLogic';
import {
  applyMekkeGate,
  applyMekkeObstacle,
  createInitialSaglikState,
  getMekkeBiomeIndex,
  getSaglikBiomeIndex,
  stepSaglikPickup,
  stepSaglikTick,
} from '../games/threeCore/runnerLogic';
import { TAVAF_CATEGORIES, TAVAF_QUESTION_BANK } from '../games/tavaf3d/data/questionBank';
import {
  admitGroupToMataf,
  createInitialTavafSimulationState,
  polarToMatafXZ,
  stepMatafCrowdPositions,
} from '../games/tavaf3d/progression/tavafLogic';

test('formatTtsNaturalTurkish eliminates uppercase letter-by-letter spelling in Turkish TTS', () => {
  assert.equal(formatTtsNaturalTurkish('BE'), 'Be');
  assert.equal(formatTtsNaturalTurkish('KE TE BE'), 'Ketebe');
  assert.equal(formatTtsNaturalTurkish('EL HAM DÜ'), 'Elhamdü');
  assert.equal(formatTtsNaturalTurkish('e'), 'ee');
  assert.equal(formatTtsNaturalTurkish('BİSMİLLAH 🌟'), 'Bismillah');
});

test('stepRollingScore counts upward smoothly without overshooting target', () => {
  const s1 = stepRollingScore(0, 240, 0.032);
  assert.ok(s1 > 0 && s1 < 240);
  let cur = 0;
  for (let i = 0; i < 60; i++) {
    cur = stepRollingScore(cur, 240, 0.032);
  }
  assert.equal(cur, 240);
});

test('computeMouseSteerVector respects deadzone and normalizes direction', () => {
  const still = computeMouseSteerVector(105, 102, 100, 100, 14, 120);
  assert.equal(still.magnitude, 0);

  const right = computeMouseSteerVector(220, 100, 100, 100, 14, 120);
  assert.equal(right.right, true);
  assert.ok(right.x > 0.9);
});

test('Mekke 3D runner gates multiply squad & boost speed while barricades penalize', () => {
  const start = { squadCount: 2, speedMultiplier: 1.0, progressPct: 0, score: 0, stopped: false };
  const afterMul = applyMekkeGate(start, { op: 'mul', value: 2, label: '×2' });
  assert.equal(afterMul.squadCount, 4);
  assert.ok(afterMul.speedMultiplier > 1.0);
  assert.ok(afterMul.score > 0);

  const afterHit = applyMekkeObstacle(afterMul, 2);
  assert.equal(afterHit.squadCount, 2);
  assert.equal(afterHit.stopped, false);

  const stopped = applyMekkeObstacle(afterHit, 2);
  assert.equal(stopped.stopped, true);
  assert.equal(getMekkeBiomeIndex(10), 0);
  assert.equal(getMekkeBiomeIndex(90), 3);
});

test('Saglikli Kosu 3D boosts on healthy items and lets doctor catch up on junk items', () => {
  let st = createInitialSaglikState(180);
  st = stepSaglikPickup(st, 'apple');
  assert.ok(st.doctorGap > 72);
  assert.equal(st.healthyCount, 1);

  st = stepSaglikPickup(st, 'sugar');
  st = stepSaglikPickup(st, 'soda');
  st = stepSaglikPickup(st, 'chips');
  assert.equal(st.doctorGap, 2);
  assert.equal(st.caughtByDoctor, false);
  st = stepSaglikPickup(st, 'screen');
  assert.equal(st.caughtByDoctor, true);

  let winSt = createInitialSaglikState(100);
  winSt = stepSaglikTick(winSt, 8, 15);
  assert.equal(winSt.won, true);
  assert.equal(getSaglikBiomeIndex(88), 3);
});

test('Tavaf Macerasi 3D starts with ZERO circling pilgrims in Mataf and grows counter-clockwise', () => {
  const sim = createInitialTavafSimulationState(1);
  // CRITICAL REQUIREMENT: Mataf MUST start empty!
  assert.equal(sim.activePilgrimCount, 0);
  assert.equal(sim.agents.length, 0);
  assert.ok(sim.waitingGroups.length >= 4);

  const firstGroup = sim.waitingGroups[0];
  // Wrong answer must NOT add any circling pilgrims
  const wrongRes = admitGroupToMataf(sim, firstGroup.id, 'q-1', false);
  assert.equal(wrongRes.admittedCount, 0);
  assert.equal(wrongRes.nextState.activePilgrimCount, 0);

  // Correct answer admits waiting group into Mataf
  const rightRes = admitGroupToMataf(sim, firstGroup.id, 'q-1', true);
  assert.ok(rightRes.admittedCount >= 4);
  assert.equal(rightRes.nextState.activePilgrimCount, rightRes.admittedCount);
  assert.equal(rightRes.nextState.agents.length, rightRes.admittedCount);

  // Counter-clockwise check: increasing theta from 0 -> PI/2 goes (+r, 0) -> (0, -r)
  const p0 = polarToMatafXZ(10, 0);
  const p90 = polarToMatafXZ(10, Math.PI / 2);
  assert.ok(p0.x > 9 && Math.abs(p0.z) < 0.01);
  assert.ok(Math.abs(p90.x) < 0.01 && p90.z < -9);

  const prevAngle = rightRes.nextState.agents[0].angleRad;
  stepMatafCrowdPositions(rightRes.nextState.agents, 0.5);
  assert.ok(rightRes.nextState.agents[0].angleRad !== prevAngle);
});

test('Tavaf Macerasi question bank provides 9 categories x 20 unique questions = 180+', () => {
  assert.equal(TAVAF_CATEGORIES.length, 9);
  assert.ok(TAVAF_QUESTION_BANK.length >= 180);

  const promptSet = new Set(TAVAF_QUESTION_BANK.map((q) => q.prompt));
  assert.equal(promptSet.size, TAVAF_QUESTION_BANK.length, 'All question prompts must be unique');

  for (const cat of TAVAF_CATEGORIES) {
    const count = TAVAF_QUESTION_BANK.filter((q) => q.categoryId === cat.id).length;
    assert.ok(count >= 20, `Category ${cat.id} should have >= 20 questions, got ${count}`);
  }
});
