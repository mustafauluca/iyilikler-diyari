import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countConnectedGears,
  createGearPuzzle,
  createSequencePuzzle,
  createSymmetryPuzzle,
  getChiniStageKind,
  getExpectedMirrorIndex,
  isGearPuzzleSolved,
  isSymmetrySolved,
} from './chiniPuzzleLogic';

test('getChiniStageKind alternates cleanly across 3 distinct intelligence puzzle types', () => {
  assert.equal(getChiniStageKind(1), 'symmetry');
  assert.equal(getChiniStageKind(2), 'gears');
  assert.equal(getChiniStageKind(3), 'sequence');
});

test('Symmetry mosaic starts unsolved and solves when mirrored left-to-right', () => {
  const sym = createSymmetryPuzzle(1);
  assert.equal(isSymmetrySolved(sym), false);

  for (let i = 0; i < sym.rightCells.length; i++) {
    const src = getExpectedMirrorIndex(i, sym.rows, sym.colsPerSide);
    sym.rightCells[i] = sym.leftPattern[src];
  }
  assert.equal(isSymmetrySolved(sym), true);
});

test('El-Cezeri gear chain powers sequentially and solves when target sizes match', () => {
  const gear = createGearPuzzle(2);
  assert.equal(isGearPuzzleSolved(gear), false);
  assert.equal(countConnectedGears(gear), 0);

  gear.currentSizes[0] = gear.targetSizes[0];
  assert.equal(countConnectedGears(gear), 1);

  for (let i = 0; i < gear.targetSizes.length; i++) {
    gear.currentSizes[i] = gear.targetSizes[i];
  }
  assert.equal(isGearPuzzleSolved(gear), true);
  assert.equal(countConnectedGears(gear), gear.targetSizes.length);
});

test('Geometric IQ sequence creates valid multi-choice logic questions', () => {
  const seq1 = createSequencePuzzle(1);
  assert.equal(seq1.questions.length, 1);
  assert.equal(seq1.questions[0].items.length, 4);
  assert.equal(seq1.questions[0].options.length, 4);
  assert.ok(seq1.questions[0].correctOptionIndex >= 0 && seq1.questions[0].correctOptionIndex < 4);

  const seq5 = createSequencePuzzle(5);
  assert.equal(seq5.questions.length, 2);
});
