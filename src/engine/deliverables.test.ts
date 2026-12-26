import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GAME_AUDIO_CATALOG,
  normalizeGameAudioSettings,
  normalizePortalThemeMode,
  resolveGameAudioKey,
} from './portalPreferencesLogic';
import {
  applyMekkeGate,
  applyMekkeQuestionAnswer,
  computeDoctorPursuitPose,
  computeMekkeCameraRig,
  doesPlayerAvoidParkourObstacle,
  MEKKAH_PEACE_QUESTIONS,
  startSaglikEvacuation,
  stepSaglikEvacuation,
  type MekkeRunState,
} from '../games/threeCore/runnerLogic';
import { TAVAF_QUESTION_BANK } from '../games/tavaf3d/data/questionBank';

test('Tavaf question bank balances correct option indices across every category', () => {
  assert.ok(TAVAF_QUESTION_BANK.length >= 60);

  const byCategory = new Map<string, number[]>();
  const globalCounts = [0, 0, 0, 0];

  for (const q of TAVAF_QUESTION_BANK) {
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.equal(q.options.length, 4);
    assert.ok(q.options.every((opt) => typeof opt === 'string' && opt.trim().length > 0));
    globalCounts[q.correctIndex] += 1;
    const list = byCategory.get(q.categoryId) ?? [];
    list.push(q.correctIndex);
    byCategory.set(q.categoryId, list);
  }

  // Every answer slot (A/B/C/D) must appear regularly globally
  for (let i = 0; i < 4; i++) {
    assert.ok(globalCounts[i] >= 12, `Expected slot ${i} >= 12, got ${globalCounts[i]}`);
  }

  // No category may suffer from "always Option A" bias
  for (const [catId, indices] of byCategory.entries()) {
    const distinct = new Set(indices);
    assert.equal(distinct.size, 4, `Category ${catId} missing some option indices`);
  }
});

test('Mekke peaceful walk questions, gates, and 80-degree overhead finale camera', () => {
  assert.equal(MEKKAH_PEACE_QUESTIONS.length, 6);
  const optionIndices = new Set(MEKKAH_PEACE_QUESTIONS.map((q) => q.correctIndex));
  assert.equal(optionIndices.size, 4, 'Mekke questions should span all 4 option positions');

  const initial: MekkeRunState = {
    squadCount: 2,
    speedMultiplier: 1,
    progressPct: 10,
    score: 0,
    stopped: false,
  };

  const afterCorrect = applyMekkeQuestionAnswer(initial, true, 5);
  assert.equal(afterCorrect.squadCount, 7);
  assert.ok(afterCorrect.score > initial.score);

  const afterWrong = applyMekkeQuestionAnswer(initial, false, 5);
  assert.equal(afterWrong.squadCount, 3);
  assert.ok(afterWrong.score > 0);

  const afterGate = applyMekkeGate(afterCorrect, { op: 'mul', value: 2, label: 'x2' });
  assert.equal(afterGate.squadCount, 14);

  const smallCrowdRig = computeMekkeCameraRig(2, 20, 0, 0);
  const bigCrowdRig = computeMekkeCameraRig(38, 60, 0, 0);
  assert.ok(bigCrowdRig.distance > smallCrowdRig.distance, 'Camera must zoom back as crowd grows');
  assert.ok(bigCrowdRig.pitchDeg > smallCrowdRig.pitchDeg, 'Camera pitch must lift as crowd grows');
  assert.ok(bigCrowdRig.pitchDeg >= 50 && bigCrowdRig.pitchDeg <= 55);

  const finaleRig = computeMekkeCameraRig(30, 99, 0, 0);
  assert.equal(finaleRig.pitchDeg, 80, 'Final Mekke plaza view must look down at 80 degrees');
  assert.ok(finaleRig.posY > bigCrowdRig.posY);
});

test('Saglikli Kosu water puddles, stretcher evacuation phases, and desynchronized doctors', () => {
  assert.deepEqual(doesPlayerAvoidParkourObstacle('water_puddle', 0.1, false, true), {
    hit: true,
    bonus: false,
  });
  assert.deepEqual(doesPlayerAvoidParkourObstacle('water_puddle', 0.65, false, true), {
    hit: false,
    bonus: true,
  });

  let evac = startSaglikEvacuation(false, 'Su birikintisinde ayağın kaydı');
  assert.equal(evac.active, true);
  assert.equal(evac.phase, 'tripping');

  let res = stepSaglikEvacuation(evac, 0.55);
  evac = res.next;
  assert.equal(evac.phase, 'stretcher_arrive');
  assert.equal(res.completed, false);

  res = stepSaglikEvacuation(evac, 0.85);
  evac = res.next;
  assert.equal(evac.phase, 'stretcher_lift');

  res = stepSaglikEvacuation(evac, 0.75);
  evac = res.next;
  assert.equal(evac.phase, 'stretcher_carry_out');

  res = stepSaglikEvacuation(evac, 1.1);
  assert.equal(res.completed, true);
  assert.equal(res.next.active, false);

  const p1 = computeDoctorPursuitPose(1.2, 50, 0, 0, 0.016);
  const p2 = computeDoctorPursuitPose(2.4, 50, 0, p1.x, 0.016);
  assert.notEqual(p1.x, 0, 'Doctor lateral weave should avoid mirroring playerX directly');
  assert.notEqual(p1.stridePhase, p2.stridePhase);
});

test('Portal audio catalog and 3-mode theme normalization', () => {
  assert.equal(GAME_AUDIO_CATALOG.length, 26);
  assert.equal(resolveGameAudioKey('arcade_ebabil'), 'ebabil');
  assert.equal(resolveGameAudioKey('arcade_kedi_sudoku'), 'kedi-sudoku');
  assert.equal(resolveGameAudioKey('arcade_harf_bublet'), 'harf-bublet');
  assert.equal(resolveGameAudioKey('tavaf_macerasi'), 'tavaf-macerasi');
  assert.equal(resolveGameAudioKey('saglikli_kosu'), 'saglikli-kosu');
  assert.equal(resolveGameAudioKey('01_hicret'), '01_hicret');

  const normalizedAudio = normalizeGameAudioSettings({
    ebabil: { enabled: false, volume: 2.5, style: 'invalid' },
    tavaf_macerasi: { enabled: true, volume: 0.72, style: 'mystic' },
  });

  assert.equal(normalizedAudio['ebabil'].enabled, false);
  assert.equal(normalizedAudio['ebabil'].volume, 1);
  assert.equal(normalizedAudio['ebabil'].style, 'epic');
  assert.equal(normalizedAudio['tavaf-macerasi'].volume, 0.72);
  assert.equal(normalizedAudio['tavaf-macerasi'].style, 'mystic');
  assert.equal(normalizedAudio['saglikli-kosu'].enabled, true);

  assert.equal(normalizePortalThemeMode('acik'), 'acik');
  assert.equal(normalizePortalThemeMode('koyu'), 'koyu');
  assert.equal(normalizePortalThemeMode('mushaf'), 'mushaf');
  assert.equal(normalizePortalThemeMode('unknown'), 'acik');
});
