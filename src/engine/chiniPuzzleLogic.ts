/**
 * Pure decoupled intelligence puzzle logic for Çini Ustası & El-Cezeri Atölyesi.
 * Stage 1: Mirror Symmetry Mosaic (Selçuklu Simetri Zekası)
 * Stage 2: El-Cezeri Interlocking Gear Chain (Mekanik Mantık)
 * Stage 3: Geometric Pattern & IQ Sequence (Örüntü & Mantık Dizisi)
 * Zero DOM/Canvas imports so 100% unit-testable in Node.
 */

export type ChiniStageKind = 'symmetry' | 'gears' | 'sequence';

export type SymmetrySymbolId = 0 | 1 | 2 | 3; // 0=Diamond, 1=Star, 2=Crescent, 3=Flower
export type GearSizeId = 0 | 1 | 2; // 0=Small (12 diş), 1=Medium (18 diş), 2=Large (24 diş)

export interface SymmetryPuzzleState {
  rows: number;
  colsPerSide: number;
  leftPattern: SymmetrySymbolId[]; // length = rows * colsPerSide
  rightCells: SymmetrySymbolId[]; // length = rows * colsPerSide
}

export interface GearPuzzleState {
  targetSizes: GearSizeId[];
  currentSizes: GearSizeId[];
}

export type SequenceTokenKind = 'diamond' | 'star' | 'crescent' | 'triangle' | 'square' | 'pentagon' | 'hexagon' | 'octagon';

export interface SequenceToken {
  kind: SequenceTokenKind;
  color: string;
  label: string;
}

export interface SequenceQuestion {
  prompt: string;
  items: SequenceToken[]; // 4 items shown before '?'
  options: SequenceToken[]; // 4 options
  correctOptionIndex: number;
}

export interface SequencePuzzleState {
  questions: SequenceQuestion[];
  currentIndex: number;
}

export function getChiniStageKind(stage: number): ChiniStageKind {
  const mod = ((stage - 1) % 3 + 3) % 3;
  if (mod === 0) return 'symmetry';
  if (mod === 1) return 'gears';
  return 'sequence';
}

/**
 * Stage 1: Mirror Symmetry Logic
 * Left grid (r, c) mirrors to Right grid (r, colsPerSide - 1 - c).
 */
export function getExpectedMirrorIndex(
  rightIdx: number,
  rows: number,
  colsPerSide: number
): number {
  const r = Math.floor(rightIdx / colsPerSide);
  const c = rightIdx % colsPerSide;
  const mirroredCol = colsPerSide - 1 - c;
  return Math.max(0, Math.min(rows * colsPerSide - 1, r * colsPerSide + mirroredCol));
}

export function createSymmetryPuzzle(level: number): SymmetryPuzzleState {
  const rows = level <= 3 ? 2 : 3;
  const colsPerSide = 2;
  const total = rows * colsPerSide;
  const leftPattern: SymmetrySymbolId[] = [];
  for (let i = 0; i < total; i++) {
    leftPattern.push(((i * 3 + level) % 4) as SymmetrySymbolId);
  }
  const rightCells: SymmetrySymbolId[] = [];
  for (let rIdx = 0; rIdx < total; rIdx++) {
    const mirrorSrc = getExpectedMirrorIndex(rIdx, rows, colsPerSide);
    const expected = leftPattern[mirrorSrc];
    // Guarantee at least half start mismatched while easy levels keep 1 pre-aligned
    if (level === 1 && rIdx === 0) {
      rightCells.push(expected);
    } else {
      rightCells.push(((expected + 1 + (rIdx % 2)) % 4) as SymmetrySymbolId);
    }
  }
  return { rows, colsPerSide, leftPattern, rightCells };
}

export function isSymmetryCellCorrect(state: SymmetryPuzzleState, rightIdx: number): boolean {
  const srcIdx = getExpectedMirrorIndex(rightIdx, state.rows, state.colsPerSide);
  return state.rightCells[rightIdx] === state.leftPattern[srcIdx];
}

export function isSymmetrySolved(state: SymmetryPuzzleState): boolean {
  for (let i = 0; i < state.rightCells.length; i++) {
    if (!isSymmetryCellCorrect(state, i)) return false;
  }
  return true;
}

export function countSymmetrySolved(state: SymmetryPuzzleState): number {
  let count = 0;
  for (let i = 0; i < state.rightCells.length; i++) {
    if (isSymmetryCellCorrect(state, i)) count++;
  }
  return count;
}

/**
 * Stage 2: El-Cezeri Interlocking Gear Chain
 * Waterwheel powers slots sequentially from left to right.
 */
export function createGearPuzzle(level: number): GearPuzzleState {
  const count = level <= 2 ? 2 : 3;
  const presets: GearSizeId[][] = [
    [0, 2, 1],
    [2, 0, 1],
    [1, 2, 0],
    [0, 1, 2],
  ];
  const preset = presets[level % presets.length];
  const targetSizes = preset.slice(0, count);
  const currentSizes = targetSizes.map((t, idx) =>
    ((t + 1 + (idx % 2)) % 3) as GearSizeId
  );
  return { targetSizes, currentSizes };
}

export function countConnectedGears(state: GearPuzzleState): number {
  let connected = 0;
  for (let i = 0; i < state.targetSizes.length; i++) {
    if (state.currentSizes[i] === state.targetSizes[i]) {
      connected++;
    } else {
      break;
    }
  }
  return connected;
}

export function isGearPuzzleSolved(state: GearPuzzleState): boolean {
  return state.targetSizes.every((t, i) => state.currentSizes[i] === t);
}

/**
 * Stage 3: Geometric & Logic Sequence Bank
 */
const TOKENS: Record<SequenceTokenKind, SequenceToken> = {
  diamond: { kind: 'diamond', color: '#38BDF8', label: 'Turkuaz Karo' },
  star: { kind: 'star', color: '#FACC15', label: 'Altın Yıldız' },
  crescent: { kind: 'crescent', color: '#34D399', label: 'Zümrüt Hilal' },
  triangle: { kind: 'triangle', color: '#F472B6', label: '3 Kenar' },
  square: { kind: 'square', color: '#60A5FA', label: '4 Kenar' },
  pentagon: { kind: 'pentagon', color: '#FBBF24', label: '5 Kenar' },
  hexagon: { kind: 'hexagon', color: '#34D399', label: '6 Kenar' },
  octagon: { kind: 'octagon', color: '#A78BFA', label: '8 Kenar' },
};

const SEQUENCE_BANK: SequenceQuestion[] = [
  {
    prompt: 'Sıradaki çini hangisi? (İkili Örüntü)',
    items: [TOKENS.diamond, TOKENS.star, TOKENS.diamond, TOKENS.star],
    options: [TOKENS.diamond, TOKENS.crescent, TOKENS.star, TOKENS.square],
    correctOptionIndex: 0,
  },
  {
    prompt: 'Kenar sayısı artıyor: 3 → 4 → 5 → 6 → ?',
    items: [TOKENS.triangle, TOKENS.square, TOKENS.pentagon, TOKENS.hexagon],
    options: [TOKENS.triangle, TOKENS.octagon, TOKENS.diamond, TOKENS.star],
    correctOptionIndex: 1,
  },
  {
    prompt: 'Üçlü Selçuklu Dizisi: Sırada hangisi var?',
    items: [TOKENS.crescent, TOKENS.star, TOKENS.diamond, TOKENS.crescent],
    options: [TOKENS.crescent, TOKENS.square, TOKENS.star, TOKENS.hexagon],
    correctOptionIndex: 2,
  },
  {
    prompt: 'Azalan Kenar Kuralı: 8 → 6 → 5 → 4 → ?',
    items: [TOKENS.octagon, TOKENS.hexagon, TOKENS.pentagon, TOKENS.square],
    options: [TOKENS.octagon, TOKENS.triangle, TOKENS.star, TOKENS.crescent],
    correctOptionIndex: 1,
  },
];

export function createSequencePuzzle(level: number): SequencePuzzleState {
  const count = level <= 3 ? 1 : 2;
  const startIdx = level % SEQUENCE_BANK.length;
  const questions: SequenceQuestion[] = [];
  for (let i = 0; i < count; i++) {
    questions.push(SEQUENCE_BANK[(startIdx + i) % SEQUENCE_BANK.length]);
  }
  return { questions, currentIndex: 0 };
}
