import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampQualityLevel,
  getQualityProfile,
  QUALITY_LEVEL_LIST,
  stepSpring1D,
} from './qualitySettingsLogic.ts';

test('clampQualityLevel bounds values to 1..5 and defaults safely to 4', () => {
  assert.equal(clampQualityLevel(undefined), 4);
  assert.equal(clampQualityLevel(null), 4);
  assert.equal(clampQualityLevel('invalid'), 4);
  assert.equal(clampQualityLevel(-10), 1);
  assert.equal(clampQualityLevel(0), 1);
  assert.equal(clampQualityLevel('2'), 2);
  assert.equal(clampQualityLevel(3.4), 3);
  assert.equal(clampQualityLevel(4), 4);
  assert.equal(clampQualityLevel(99), 5);
});

test('quality profiles increase joint segments, detail scale, and physics substeps monotonically', () => {
  assert.equal(QUALITY_LEVEL_LIST.length, 5);
  assert.equal(QUALITY_LEVEL_LIST[0].label, 'Çok Az');
  assert.equal(QUALITY_LEVEL_LIST[1].label, 'Az');
  assert.equal(QUALITY_LEVEL_LIST[2].label, 'Orta');
  assert.equal(QUALITY_LEVEL_LIST[3].label, 'Yüksek');
  assert.equal(QUALITY_LEVEL_LIST[4].label, 'Çok Yüksek');

  for (let i = 1; i < QUALITY_LEVEL_LIST.length; i++) {
    const prev = QUALITY_LEVEL_LIST[i - 1];
    const curr = QUALITY_LEVEL_LIST[i];
    assert.ok(curr.jointSegments >= prev.jointSegments);
    assert.ok(curr.modelDetailScale > prev.modelDetailScale);
    assert.ok(curr.physicsSubsteps >= prev.physicsSubsteps);
    assert.ok(curr.springStiffness > prev.springStiffness);
    assert.ok(curr.squashStretchGain > prev.squashStretchGain);
  }
  assert.equal(getQualityProfile(5).enableMicroFootAnkleWave, true);
  assert.equal(getQualityProfile(1).enableElbowKneeFlex, false);
});

test('stepSpring1D settles smoothly toward target without NaN or explosion', () => {
  const spring = { value: 0, velocity: 0 };
  const profile = getQualityProfile(5);
  for (let i = 0; i < 120; i++) {
    stepSpring1D(spring, 1, profile.springStiffness, profile.springDamping, 1 / 60, profile.physicsSubsteps);
  }
  assert.ok(Math.abs(spring.value - 1) < 0.02);
  assert.ok(Number.isFinite(spring.velocity));
});
