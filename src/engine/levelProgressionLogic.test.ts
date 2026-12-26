import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_ARCADE_LEVELS,
  INITIAL_UNLOCKED_MAX_LEVEL,
  LEVEL_10_GRAND_REWARD_STARS,
  TAVAF_FULL_RADIANS,
  getLevelDifficulty,
  getMaxUnlockedLevel,
  isLevelUnlocked,
  createInitialGameProgress,
  applyLevelCompletion,
  isTavafOrbitValid,
  stepTavafPilgrimAngle,
} from './levelProgressionLogic';

test('10-level difficulty ramps monotonically from very easy Lv1 to hard Lv10', () => {
  const lv1 = getLevelDifficulty(1);
  const lv5 = getLevelDifficulty(5);
  const lv10 = getLevelDifficulty(10);

  assert.equal(lv1.level, 1);
  assert.equal(lv1.tier, 1);
  assert.equal(lv1.label, 'Çok Kolay');
  assert.ok(lv1.speedScale < 0.7);

  assert.equal(lv5.tier, 1);
  assert.ok(lv5.speedScale > lv1.speedScale);

  assert.equal(lv10.level, TOTAL_ARCADE_LEVELS);
  assert.equal(lv10.tier, 2);
  assert.ok(lv10.speedScale > lv5.speedScale);
  assert.ok(lv10.spawnRateScale > lv1.spawnRateScale);
  assert.ok(lv10.goalScale > lv1.goalScale);
});

test('Levels 1-5 start unlocked, and completing Level 5 unlocks Levels 6-10', () => {
  assert.equal(getMaxUnlockedLevel(0), INITIAL_UNLOCKED_MAX_LEVEL);
  assert.equal(isLevelUnlocked(1, 0), true);
  assert.equal(isLevelUnlocked(5, 0), true);
  assert.equal(isLevelUnlocked(6, 0), false);
  assert.equal(isLevelUnlocked(6, 4), false);

  const init = createInitialGameProgress();
  const afterLv4 = applyLevelCompletion(init, 4);
  assert.equal(afterLv4.unlockedTier2Now, false);
  assert.equal(isLevelUnlocked(6, afterLv4.next.highestCompleted), false);

  const afterLv5 = applyLevelCompletion(afterLv4.next, 5);
  assert.equal(afterLv5.unlockedTier2Now, true);
  assert.equal(getMaxUnlockedLevel(afterLv5.next.highestCompleted), 10);
  assert.equal(isLevelUnlocked(6, afterLv5.next.highestCompleted), true);
  assert.equal(isLevelUnlocked(10, afterLv5.next.highestCompleted), true);
});

test('Completing Level 10 grants the Grand Reward bonus stars once', () => {
  const preLv10 = { highestCompleted: 9, grandRewardAwarded: false };
  const win10 = applyLevelCompletion(preLv10, 10);
  assert.equal(win10.wonGrandRewardNow, true);
  assert.equal(win10.bonusStars, LEVEL_10_GRAND_REWARD_STARS);
  assert.equal(win10.next.grandRewardAwarded, true);

  // Replaying level 10 does not re-award one-time grand trophy bonus
  const replay10 = applyLevelCompletion(win10.next, 10);
  assert.equal(replay10.wonGrandRewardNow, false);
  assert.equal(replay10.bonusStars, 0);
});

test('Tavaf orbit advances counter-clockwise and transitions to 7-lap completion only when in valid orbit', () => {
  assert.equal(isTavafOrbitValid(130, 140, 25), true);
  assert.equal(isTavafOrbitValid(190, 140, 25), false);

  // Decreases angle (counter-clockwise on canvas) and increments cumulative rad when valid
  const step1 = stepTavafPilgrimAngle(1.0, 1.0, 0.5, true, 0);
  assert.ok(step1.nextAngle < 1.0);
  assert.equal(step1.nextCumulativeRad, 0.5);
  assert.equal(step1.lapsCompleted, 0);
  assert.equal(step1.completedSevenLaps, false);

  // Off-orbit pilgrim moves around but does not earn lap progress
  const offOrbit = stepTavafPilgrimAngle(1.0, 1.0, 1.0, false, 2.0);
  assert.equal(offOrbit.nextCumulativeRad, 2.0);

  // Completing full 7 laps triggers green exit state
  const almostDone = TAVAF_FULL_RADIANS - 0.1;
  const lap7 = stepTavafPilgrimAngle(0, 1.0, 0.25, true, almostDone);
  assert.equal(lap7.lapsCompleted, 7);
  assert.equal(lap7.completedSevenLaps, true);
});
