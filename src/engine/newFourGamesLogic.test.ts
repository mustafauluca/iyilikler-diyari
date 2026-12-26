import test from 'node:test';
import assert from 'node:assert/strict';

import {
  generateSolvedSudokuBoard,
  generateSudokuPuzzle,
  isValidSolvedSudoku,
  findBoardConflicts,
  isPuzzleCompleted,
  findSudokuHint,
} from '../games/puzzle/kediSudokuLogic';
import {
  generateBubletLevelGrid,
  findClosestOpenSnapCell,
  resolveBubbleSnapAndPop,
  computeAimTrajectory,
} from '../games/arcade/harfBubletLogic';
import {
  generateWordSearchLevel,
  getStraightLineCells,
  matchWordSelection,
} from '../games/puzzle/kelimeAvcisiLogic';
import {
  createEmptyMosaicBoard,
  generateMosaicTray,
  placeMosaicPiece,
  hasAnyLegalMosaicMove,
  rescueClearCenterCross,
  MOSAIC_GRID_SIZE,
} from '../games/puzzle/blokMozaikLogic';

test('kediSudokuLogic generates valid 9x9 solutions, balanced clues, conflict detection, and hints', () => {
  const solved1 = generateSolvedSudokuBoard(101);
  const solved10 = generateSolvedSudokuBoard(999);
  assert.equal(isValidSolvedSudoku(solved1), true);
  assert.equal(isValidSolvedSudoku(solved10), true);

  const lv1 = generateSudokuPuzzle(1, 1);
  const lv10 = generateSudokuPuzzle(10, 1);
  assert.ok(lv1.givensCount > lv10.givensCount, 'Level 1 must start with more clues than Level 10');
  assert.equal(isValidSolvedSudoku(lv1.solution), true);
  assert.equal(isPuzzleCompleted(lv1.solution, lv1.solution), true);
  assert.equal(isPuzzleCompleted(lv1.initial, lv1.solution), false);

  // Conflict check
  const broken = lv1.solution.map((r) => [...r]);
  broken[0][0] = broken[0][1];
  const conflicts = findBoardConflicts(broken);
  assert.ok(conflicts.has('0,0') && conflicts.has('0,1'));

  const hint = findSudokuHint(lv1.initial, lv1.solution);
  assert.ok(hint !== null);
  assert.equal(hint!.value, lv1.solution[hint!.row][hint!.col]);
});

test('harfBubletLogic snaps bubbles, pops 3-matches, drops floating islands, and bounces aim rays', () => {
  const { grid } = generateBubletLevelGrid(1);
  // Build deterministic small test grid: two matching bubbles at (0,0) and (0,1), plus orphan below at (1,0)
  const cleanGrid = grid.map((r) => r.map(() => null as { kindId: number } | null));
  cleanGrid[0][0] = { kindId: 2 };
  cleanGrid[0][1] = { kindId: 2 };
  cleanGrid[1][0] = { kindId: 4 }; // connected only through (0,0) & (0,1)!

  const snap = findClosestOpenSnapCell(308, 58, cleanGrid);
  assert.equal(snap.row, 0);
  assert.equal(snap.col, 2);

  // Snap matching bubble (kindId 2) at (0,2) right next to (0,1)
  const outcome = resolveBubbleSnapAndPop(cleanGrid, 0, 2, 2);
  assert.equal(outcome.popped.length, 3);
  assert.equal(outcome.dropped.length, 1, 'Detached bubble (1,0) should drop as bonus');
  assert.equal(outcome.remainingCount, 0);

  const ray = computeAimTrajectory(480, 485, -Math.PI * 0.8, 190, 770, 58);
  assert.ok(ray.length >= 2);
  assert.ok(ray[ray.length - 1].y <= 485);
});

test('kelimeAvcisiLogic places Turkish words on grid and matches straight forward/reverse selections', () => {
  const lvl = generateWordSearchLevel(2, 1);
  assert.equal(lvl.gridSize, 7);
  assert.ok(lvl.words.length >= 4);

  const first = lvl.words[0];
  const firstCell = first.cells[0];
  const lastCell = first.cells[first.cells.length - 1];
  const line = getStraightLineCells(firstCell.row, firstCell.col, lastCell.row, lastCell.col);
  assert.equal(line.length, first.word.length);

  const matchedForward = matchWordSelection(lvl.grid, lvl.words, [], line);
  assert.equal(matchedForward?.word, first.word);

  const matchedReverse = matchWordSelection(lvl.grid, lvl.words, [], [...line].reverse());
  assert.equal(matchedReverse?.word, first.word);

  // Non-8-way diagonal returns empty
  assert.deepEqual(getStraightLineCells(0, 0, 2, 1), []);
});

test('blokMozaikLogic places pieces, clears full rows/cols with bonus, and verifies legal moves', () => {
  let board = createEmptyMosaicBoard();
  const tray = generateMosaicTray(1, 1);
  assert.equal(tray.length, 3);
  assert.equal(hasAnyLegalMosaicMove(board, tray), true);

  // Fill row 0 except columns 8 and 9
  for (let c = 0; c < MOSAIC_GRID_SIZE - 2; c++) {
    board[0][c] = '#10B981';
  }
  const bar2h = {
    uid: 99,
    id: 'bar2h',
    label: '2li',
    cells: [[0, 0], [0, 1]] as Array<[number, number]>,
    colorHex: '#0EA5E9',
    borderHex: '#0369A1',
  };
  const res = placeMosaicPiece(board, bar2h, 0, 8);
  assert.equal(res.placed, true);
  assert.deepEqual(res.clearedRows, [0]);
  assert.ok(res.pointsEarned >= 36);
  assert.equal(res.nextBoard[0].every((c) => c === null), true);

  // Rescue cross clears center rows & cols
  const full = board.map((r) => r.map(() => '#10B981' as string | null));
  assert.equal(hasAnyLegalMosaicMove(full, tray), false);
  const rescued = rescueClearCenterCross(full);
  assert.equal(hasAnyLegalMosaicMove(rescued, tray), true);
});
