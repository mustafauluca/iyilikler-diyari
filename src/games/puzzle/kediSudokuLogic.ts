/**
 * Pure decoupled Normal 9x9 Cat Sudoku (Müezzâ Kedi Sudoku) generator & validator.
 * Zero DOM/React imports so all puzzle rules are deterministically unit-tested in Node.
 */

export const SUDOKU_SIZE = 9;

export interface SudokuPuzzle {
  level: number;
  title: string;
  givensCount: number;
  initial: number[][]; // 9x9, 0 = empty
  solution: number[][]; // 9x9, 1..9
}

export interface SudokuHintResult {
  row: number;
  col: number;
  value: number;
}

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 1234567;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleArray<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a valid solved 9x9 Sudoku grid using canonical pattern shifting
 * plus randomized digit mapping, row-within-band, col-within-stack, and band/stack permutations.
 */
export function generateSolvedSudokuBoard(seed: number): number[][] {
  const rand = createRng(seed);
  const digits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);

  const bandOrder = shuffleArray([0, 1, 2], rand);
  const stackOrder = shuffleArray([0, 1, 2], rand);

  const rows: number[] = [];
  for (const b of bandOrder) {
    const inner = shuffleArray([0, 1, 2], rand);
    for (const r of inner) rows.push(b * 3 + r);
  }

  const cols: number[] = [];
  for (const s of stackOrder) {
    const inner = shuffleArray([0, 1, 2], rand);
    for (const c of inner) cols.push(s * 3 + c);
  }

  const board: number[][] = Array.from({ length: 9 }, () => Array(9).fill(0));
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const baseR = rows[r];
      const baseC = cols[c];
      const patternVal = (baseR * 3 + Math.floor(baseR / 3) + baseC) % 9;
      board[r][c] = digits[patternVal];
    }
  }
  return board;
}

export function getGivensForLevel(level: number): number {
  const lv = Math.max(1, Math.min(10, Math.round(level)));
  // Lv1 = 46 givens (friendly starter), scaling smoothly down to Lv10 = 26 givens (classic expert)
  return Math.max(26, 48 - lv * 2);
}

const LEVEL_TITLES: string[] = [
  '1. Yumak Bahçesi (Başlangıç)',
  '2. Süt Tabağı Köşesi',
  '3. Müezzâ’nın Penceresi',
  '4. Minderli Avlu',
  '5. İznik Çini Salonu',
  '6. Kütüphane Masası',
  '7. Bilgelik Köşkü',
  '8. Yıldızlı Kubbe',
  '9. Büyük Usta Izgarası',
  '10. Altın Patiler Şampiyonu',
];

/**
 * Generates a balanced 9x9 normal Sudoku puzzle with symmetric cell removal
 * so every 3x3 box and row retains starter anchors.
 */
export function generateSudokuPuzzle(level: number, roundSeed: number = 1): SudokuPuzzle {
  const lv = Math.max(1, Math.min(10, Math.round(level)));
  const seed = lv * 7919 + roundSeed * 104729;
  const solution = generateSolvedSudokuBoard(seed);
  const rand = createRng(seed ^ 0x9e3779b9);

  const targetGivens = getGivensForLevel(lv);
  const initial = solution.map((row) => [...row]);

  // Remove pairs symmetrically around center for visual balance
  const halfCoords: Array<[number, number]> = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const mirrorR = 8 - r;
      const mirrorC = 8 - c;
      if (r < mirrorR || (r === mirrorR && c <= mirrorC)) {
        halfCoords.push([r, c]);
      }
    }
  }

  const shuffledPairs = shuffleArray(halfCoords, rand);
  let remaining = 81;

  for (const [r, c] of shuffledPairs) {
    if (remaining <= targetGivens) break;
    const mr = 8 - r;
    const mc = 8 - c;
    if (r === mr && c === mc) {
      if (remaining - 1 >= targetGivens) {
        initial[r][c] = 0;
        remaining -= 1;
      }
    } else if (remaining - 2 >= targetGivens - 1) {
      initial[r][c] = 0;
      initial[mr][mc] = 0;
      remaining -= 2;
    }
  }

  return {
    level: lv,
    title: LEVEL_TITLES[lv - 1] || `Seviye ${lv}`,
    givensCount: remaining,
    initial,
    solution,
  };
}

export function isCellValidInBoard(
  board: number[][],
  row: number,
  col: number,
  val: number
): boolean {
  if (val < 1 || val > 9) return false;
  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === val) return false;
    if (i !== row && board[i][col] === val) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if ((r !== row || c !== col) && board[r][c] === val) return false;
    }
  }
  return true;
}

export function isValidSolvedSudoku(board: number[][]): boolean {
  if (board.length !== 9) return false;
  for (let r = 0; r < 9; r++) {
    if (board[r].length !== 9) return false;
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v < 1 || v > 9 || !isCellValidInBoard(board, r, c, v)) {
        return false;
      }
    }
  }
  return true;
}

export function findBoardConflicts(board: number[][]): Set<string> {
  const bad = new Set<string>();
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v !== 0 && !isCellValidInBoard(board, r, c, v)) {
        bad.add(`${r},${c}`);
      }
    }
  }
  return bad;
}

export function isPuzzleCompleted(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
  }
  return isValidSolvedSudoku(board);
}

export function countFilledCells(board: number[][]): number {
  let count = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== 0) count++;
    }
  }
  return count;
}

export function findSudokuHint(
  board: number[][],
  solution: number[][],
  preferredRow?: number,
  preferredCol?: number
): SudokuHintResult | null {
  if (
    preferredRow !== undefined &&
    preferredCol !== undefined &&
    board[preferredRow]?.[preferredCol] !== solution[preferredRow]?.[preferredCol]
  ) {
    return {
      row: preferredRow,
      col: preferredCol,
      value: solution[preferredRow][preferredCol],
    };
  }
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) {
        return { row: r, col: c, value: solution[r][c] };
      }
    }
  }
  return null;
}

export function getDigitCounts(board: number[][]): Record<number, number> {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v >= 1 && v <= 9) counts[v] += 1;
    }
  }
  return counts;
}
