import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectOptimalQualityTier,
  isSoftwareWebGLRenderer,
  isPlayerInScoutCone,
  isBehindCover,
  computeFollowerStep,
  resolveObstacleCollisions,
  isHicretStageComplete,
  resolveGameSlug,
  clampDt,
  projectInputToWorldXZ,
  computeCompassYaw,
  cycleMenuIndex,
  computeGentleKnockbackZ,
  computeJumpArcY,
  dampAngleYaw,
  computeCatIdleOrbit,
  computeDogIdlePatrol,
  raycastGroundPlaneXZ,
  stepClickToMoveXZ,
} from './gameLogic';
import {
  AUDIO_VOLUME_POLICY,
  DEFAULT_AUDIO_VOLUME_POLICY,
  classifyEffectChannel,
  getVolumeForChannel,
  decideAudioTransition,
  setAudioVolumePolicy,
} from '../services/audioPolicy';

test('detectOptimalQualityTier selects low on software WebGL or mobile devices', () => {
  assert.equal(isSoftwareWebGLRenderer('Google SwiftShader'), true);
  assert.equal(
    detectOptimalQualityTier({
      isMobileUserAgent: false,
      hardwareConcurrency: 16,
      deviceMemoryGb: 16,
      rendererString: 'ANGLE (Google, SwiftShader, OpenGL)',
    }),
    'low'
  );
  assert.equal(
    detectOptimalQualityTier({
      isMobileUserAgent: true,
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
    }),
    'low'
  );
  assert.equal(
    detectOptimalQualityTier({
      isMobileUserAgent: false,
      hardwareConcurrency: 8,
      deviceMemoryGb: 16,
      rendererString: 'NVIDIA GeForce RTX 4070',
    }),
    'high'
  );
});

test('clampDt caps frame step to <= 0.05s', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(-1), 0);
});

test('stealth vision cone detects exposed player in range & angle, ignores hidden player', () => {
  const base = {
    scoutPos: { x: 0, z: 0 },
    scoutForwardAngleRad: 0, // facing +Z
    playerPos: { x: 0, z: 5 },
    visionRange: 10,
    visionHalfAngleRad: Math.PI / 4,
    isPlayerHiddenInCover: false,
  };
  assert.equal(isPlayerInScoutCone(base), true);

  // Behind cover rock/cave -> hidden
  assert.equal(isPlayerInScoutCone({ ...base, isPlayerHiddenInCover: true }), false);

  // Behind the scout -> outside cone
  assert.equal(isPlayerInScoutCone({ ...base, playerPos: { x: 0, z: -5 } }), false);

  // Far away -> outside range
  assert.equal(isPlayerInScoutCone({ ...base, playerPos: { x: 0, z: 15 } }), false);
});

test('isBehindCover detects cover rock or cave proximity', () => {
  const covers = [{ x: 10, z: -4, radius: 2.5 }];
  assert.equal(isBehindCover({ x: 11, z: -4 }, covers), true);
  assert.equal(isBehindCover({ x: 20, z: -4 }, covers), false);
});

test('computeFollowerStep maintains caravan camel spacing', () => {
  const step = computeFollowerStep({ x: 0, z: 10 }, { x: 0, z: 0 }, 3, 2);
  assert.equal(step.moved, true);
  assert.ok(Math.abs(step.z - 2) < 0.001);

  const stationary = computeFollowerStep({ x: 0, z: 3 }, { x: 0, z: 0 }, 3, 2);
  assert.equal(stationary.moved, false);
});

test('resolveObstacleCollisions prevents player from clipping inside canyon boulders', () => {
  const res = resolveObstacleCollisions(
    { x: 0, z: 0.5 },
    0.6,
    [{ x: 0, z: 0, radius: 1.0 }],
    { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }
  );
  const d = Math.sqrt(res.x * res.x + res.z * res.z);
  assert.ok(d >= 1.59, `Expected pushed distance >= 1.6, got ${d}`);
});

test('Hicret 4 stages enforce exact completion criteria', () => {
  assert.equal(
    isHicretStageComplete({
      stage: 1,
      suppliesCollected: 4,
      suppliesTotal: 4,
      camelsConnected: 3,
      camelsRequired: 3,
      webWoven: false,
      dovesFed: false,
      catWatered: false,
      goodDeedsDone: 0,
      goodDeedsTotal: 4,
      reachedMedinaGate: false,
    }),
    true
  );

  assert.equal(
    isHicretStageComplete({
      stage: 2,
      suppliesCollected: 4,
      suppliesTotal: 4,
      camelsConnected: 3,
      camelsRequired: 3,
      webWoven: true,
      dovesFed: true,
      catWatered: false,
      goodDeedsDone: 0,
      goodDeedsTotal: 4,
      reachedMedinaGate: false,
    }),
    false
  );
});

test('resolveGameSlug maps standalone dist slugs to 3D engines cleanly', () => {
  assert.equal(resolveGameSlug('hac-macerasi').engineId, '01_hicret');
  assert.equal(resolveGameSlug('elifba').engineId, '02_muezza');
  assert.equal(resolveGameSlug('namaz').engineId, '04_abdest');
  assert.equal(resolveGameSlug('islamin-sartlari').engineId, '06_sartlar');
});

test('projectInputToWorldXZ aligns screen input with camera horizontal alpha', () => {
  // Looking straight along +Z (alpha = -PI/2): Up (moveZ=1) => +Z, Right (moveX=1) => +X
  const straight = projectInputToWorldXZ(1, 0, -Math.PI / 2);
  assert.ok(Math.abs(straight.x - 1) < 0.001 && Math.abs(straight.z) < 0.001);

  const forward = projectInputToWorldXZ(0, 1, -Math.PI / 2);
  assert.ok(Math.abs(forward.x) < 0.001 && Math.abs(forward.z - 1) < 0.001);

  // Diagonal camera (alpha = -3*PI/4): Up (moveZ=1) points toward (+X, +Z) equally
  const diag = projectInputToWorldXZ(0, 1, (-3 * Math.PI) / 4);
  assert.ok(diag.x > 0.65 && diag.z > 0.65);
});

test('computeCompassYaw and cycleMenuIndex return valid yaw and wrapped indices', () => {
  const res = computeCompassYaw({ x: 0, z: 0 }, { x: 10, z: 0 });
  assert.ok(Math.abs(res.distance - 10) < 0.001);
  assert.ok(Math.abs(res.yaw - Math.PI / 2) < 0.001);

  assert.equal(cycleMenuIndex(0, -1, 3), 2);
  assert.equal(cycleMenuIndex(2, 1, 3), 0);
  assert.equal(cycleMenuIndex(1, 1, 3), 2);
});

test('computeGentleKnockbackZ and computeJumpArcY produce kid-friendly bounds and bounce peak', () => {
  assert.equal(computeGentleKnockbackZ(-5.0, -18.0, 3.2), -8.2);
  assert.equal(computeGentleKnockbackZ(-16.5, -18.0, 3.2), -18.0);

  assert.equal(computeJumpArcY(0, 0.7, 2.6), 0);
  assert.ok(Math.abs(computeJumpArcY(0.35, 0.7, 2.6) - 2.6) < 0.001);
  assert.equal(computeJumpArcY(0.7, 0.7, 2.6), 0);
});

test('audioPolicy enforces quieter SFX and higher Dua/Harf voice without overlap', () => {
  const sfxVol = getVolumeForChannel(classifyEffectChannel('dogru'));
  const warnVol = getVolumeForChannel(classifyEffectChannel('yanlis'));
  const celVol = getVolumeForChannel(classifyEffectChannel('talaal'));
  const voiceVol = getVolumeForChannel('voice');

  assert.ok(sfxVol <= 0.3 && warnVol <= 0.3, 'Action & warning SFX must stay soft');
  assert.ok(voiceVol > celVol && celVol > sfxVol, 'Voice must be louder than melody and SFX');
  assert.equal(voiceVol, AUDIO_VOLUME_POLICY.voiceVolume);

  // Minor UI SFX ('secim', 'gecis') must never interrupt active Dua/Harf speech
  const uiWhileSpeaking = decideAudioTransition(classifyEffectChannel('secim'), {
    isSpeechActive: true,
    isSfxActive: false,
    activeSfxKind: null,
  });
  assert.equal(uiWhileSpeaking.suppress, true);

  // Incoming voice after a feedback SFX ('dogru'/'yanlis') waits sequentially instead of overlapping
  const voiceAfterFeedback = decideAudioTransition('voice', {
    isSpeechActive: false,
    isSfxActive: true,
    activeSfxKind: 'sfx_feedback',
  });
  assert.equal(voiceAfterFeedback.waitPendingSfxBeforeStart, true);
  assert.equal(voiceAfterFeedback.stopActiveSfx, false);

  // Feedback SFX interrupts earlier stale speech cleanly so they never overlap
  const feedbackWhileSpeaking = decideAudioTransition(classifyEffectChannel('yanlis'), {
    isSpeechActive: true,
    isSfxActive: false,
    activeSfxKind: null,
  });
  assert.equal(feedbackWhileSpeaking.suppress, false);
  assert.equal(feedbackWhileSpeaking.cancelActiveSpeech, true);
});

test('dampAngleYaw wraps smoothly across PI/-PI boundary', () => {
  const cur = Math.PI - 0.1;
  const target = -Math.PI + 0.1;
  const next = dampAngleYaw(cur, target, 20, 0.05);
  // Difference is +0.2 rad counter-clockwise (wrapping through PI), so next > cur
  assert.ok(next > cur && next < cur + 0.2, `Expected small positive wrap step, got ${next}`);
});

test('computeCatIdleOrbit circles stationary owner at fixed radius and tangent yaw', () => {
  const owner = { x: 2, z: -3 };
  const r = 1.85;
  const orbit = computeCatIdleOrbit(owner, 0, r, 2.0, 0.25);
  const dist = Math.hypot(orbit.x - owner.x, orbit.z - owner.z);
  assert.ok(Math.abs(dist - r) < 0.001, `Expected orbit radius ${r}, got ${dist}`);
  assert.ok(Math.abs(orbit.nextAngle - 0.5) < 0.001);
});

test('computeDogIdlePatrol oscillates playfully left and right around owner', () => {
  const owner = { x: 0, z: 0 };
  const rightSide = computeDogIdlePatrol(owner, 0, Math.PI / 2, 2.4, 1.35);
  const leftSide = computeDogIdlePatrol(owner, 0, (3 * Math.PI) / 2, 2.4, 1.35);
  assert.ok(rightSide.x > 2.0 && Math.abs(rightSide.z - 1.35) < 0.001);
  assert.ok(leftSide.x < -2.0 && Math.abs(leftSide.z - 1.35) < 0.001);
});

test('setAudioVolumePolicy updates and restores runtime volume sliders cleanly', () => {
  const updated = setAudioVolumePolicy({ voiceVolume: 0.9, sfxVolume: 0.15, celebrationVolume: 0.35 });
  assert.equal(updated.voiceVolume, 0.9);
  assert.equal(getVolumeForChannel('sfx_feedback'), 0.15);
  assert.equal(getVolumeForChannel('sfx_celebration'), 0.35);

  // Restore defaults
  setAudioVolumePolicy(DEFAULT_AUDIO_VOLUME_POLICY);
  assert.equal(getVolumeForChannel('voice'), DEFAULT_AUDIO_VOLUME_POLICY.voiceVolume);
});

test('raycastGroundPlaneXZ intersects ground plane and clamps bounds', () => {
  const hit = raycastGroundPlaneXZ(
    { x: 0, y: 10, z: -10 },
    { x: 0.5, y: -1, z: 0.5 },
    40
  );
  assert.ok(hit !== null);
  assert.ok(Math.abs(hit.x - 5) < 0.001 && Math.abs(hit.z - -5) < 0.001);

  // Ray pointing upward misses y=0 plane
  assert.equal(raycastGroundPlaneXZ({ x: 0, y: 10, z: 0 }, { x: 0, y: 0.5, z: 1 }), null);

  // Far hit gets clamped inside arena bounds
  const far = raycastGroundPlaneXZ({ x: 0, y: 10, z: 0 }, { x: 10, y: -1, z: 0 }, 35);
  assert.equal(far?.x, 35);
});

test('stepClickToMoveXZ walks toward clicked target and signals arrival inside radius', () => {
  const step = stepClickToMoveXZ({ x: 0, z: 0 }, { x: 3, z: 4 }, 0.5);
  assert.equal(step.arrived, false);
  assert.ok(Math.abs(step.moveX - 0.6) < 0.001 && Math.abs(step.moveZ - 0.8) < 0.001);

  const arrived = stepClickToMoveXZ({ x: 2.9, z: 3.9 }, { x: 3, z: 4 }, 0.5);
  assert.equal(arrived.arrived, true);
  assert.equal(arrived.moveX, 0);
  assert.equal(arrived.moveZ, 0);
});




