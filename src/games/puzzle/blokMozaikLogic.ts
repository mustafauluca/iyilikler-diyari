/**
 * Pure decoupled 10x10 Mosaic Block Puzzle (1010! / Block Blast style) rules.
 * Zero DOM/React imports so placement, line clearing, combo scoring, and legal-move
 * detection are 100% deterministically unit-tested in Node.
 */

export const MOSAIC_GRID_SIZE = 10;

export interface MosaicPieceSpec {
  uid: number;
  id: string;
  label: string;
  cells: Array<[number, number]>; // [rowOffset, colOffset] normalized to (0,0) top-left
  colorHex: string;
  borderHex: string;
}

export type MosaicBoard = Array<Array<string | null>>; // hex color or null

const PIECE_TEMPLATES: Array<{
  id: string;
  label: string;
  cells: Array<[number, number]>;
  colorHex: string;
  borderHex: string;
}> = [
  { id: 'dot', label: 'Tek Taş', cells: [[0, 0]], colorHex: '#10B981', borderHex: '#047857' },
  { id: 'bar2h', label: '2’li Yatay', cells: [[0, 0], [0, 1]], colorHex: '#0EA5E9', borderHex: '#0369A1' },
  { id: 'bar2v', label: '2’li Dikey', cells: [[0, 0], [1, 0]], colorHex: '#0EA5E9', borderHex: '#0369A1' },
  { id: 'bar3h', label: '3’lü Yatay', cells: [[0, 0], [0, 1], [0, 2]], colorHex: '#F59E0B', borderHex: '#B45309' },
  { id: 'bar3v', label: '3’lü Dikey', cells: [[0, 0], [1, 0], [2, 0]], colorHex: '#F59E0B', borderHex: '#B45309' },
  { id: 'bar4h', label: '4’lü Yatay', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], colorHex: '#14B8A6', borderHex: '#0F766E' },
  { id: 'bar4v', label: '4’lü Dikey', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], colorHex: '#14B8A6', borderHex: '#0F766E' },
  { id: 'sq2', label: '2×2 Çini', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], colorHex: '#D4AF37', borderHex: '#92400E' },
  {
    id: 'l3a',
    label: 'Köşe L',
    cells: [[0, 0], [1, 0], [1, 1]],
    colorHex: '#8B5CF6',
    borderHex: '#5B21B6',
  },
  {
    id: 'l3b',
    label: 'Ters L',
    cells: [[0, 1], [1, 0], [1, 1]],
    colorHex: '#8B5CF6',
    borderHex: '#5B21B6',
  },
  {
    id: 'l4',
    label: 'Büyük L',
    cells: [[0, 0], [1, 0], [2, 0], [2, 1]],
    colorHex: '#EC4899',
    borderHex: '#9D174D',
  },
  {
    id: 't4',
    label: 'Kemer T',
    cells: [[0, 0], [0, 1], [0, 2], [1, 1]],
    colorHex: '#EF4444',
    borderHex: '#991B1B',
  },
  {
    id: 'sq3',
    label: '3×3 Kubbe',
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
    ],
    colorHex: '#0D9488',
    borderHex: '#115E59',
  },
];

export function createEmptyMosaicBoard(size: number = MOSAIC_GRID_SIZE): MosaicBoard {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

export function getMosaicTargetScore(level: number): number {
  const lv = Math.max(1, Math.min(10, Math.round(level)));
  return 180 + (lv - 1) * 95;
}

export function generateMosaicTray(
  level: number,
  batchIndex: number
): MosaicPieceSpec[] {
  let s = ((level * 73856093) ^ (batchIndex * 19349663) ^ 0x51f23) >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Early levels avoid spamming giant 3x3 too often
  const maxPool = level <= 3 ? PIECE_TEMPLATES.length - 1 : PIECE_TEMPLATES.length;
  const out: MosaicPieceSpec[] = [];
  for (let i = 0; i < 3; i++) {
    const tpl = PIECE_TEMPLATES[Math.floor(rand() * maxPool)];
    out.push({
      uid: batchIndex * 10 + i + 1,
      id: tpl.id,
      label: tpl.label,
      cells: tpl.cells.map(([r, c]) => [r, c]),
      colorHex: tpl.colorHex,
      borderHex: tpl.borderHex,
    });
  }
  return out;
}

export function canPlaceMosaicPiece(
  board: MosaicBoard,
  piece: Pick<MosaicPieceSpec, 'cells'>,
  anchorRow: number,
  anchorCol: number
): boolean {
  const size = board.length;
  for (const [dr, dc] of piece.cells) {
    const r = anchorRow + dr;
    const c = anchorCol + dc;
    if (r < 0 || r >= size || c < 0 || c >= board[r].length) {
      return false;
    }
    if (board[r][c] !== null) {
      return false;
    }
  }
  return true;
}

export function placeMosaicPiece(
  board: MosaicBoard,
  piece: MosaicPieceSpec,
  anchorRow: number,
  anchorCol: number
): {
  placed: boolean;
  nextBoard: MosaicBoard;
  clearedRows: number[];
  clearedCols: number[];
  pointsEarned: number;
} {
  if (!canPlaceMosaicPiece(board, piece, anchorRow, anchorCol)) {
    return {
      placed: false,
      nextBoard: board,
      clearedRows: [],
      clearedCols: [],
      pointsEarned: 0,
    };
  }

  const size = board.length;
  const nextBoard: MosaicBoard = board.map((r) => [...r]);

  for (const [dr, dc] of piece.cells) {
    nextBoard[anchorRow + dr][anchorCol + dc] = piece.colorHex;
  }

  const clearedRows: number[] = [];
  for (let r = 0; r < size; r++) {
    if (nextBoard[r].every((cell) => cell !== null)) {
      clearedRows.push(r);
    }
  }

  const clearedCols: number[] = [];
  for (let c = 0; c < size; c++) {
    let full = true;
    for (let r = 0; r < size; r++) {
      if (nextBoard[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) clearedCols.push(c);
  }

  for (const r of clearedRows) {
    for (let c = 0; c < size; c++) nextBoard[r][c] = null;
  }
  for (const c of clearedCols) {
    for (let r = 0; r < size; r++) nextBoard[r][c] = null;
  }

  const lineCount = clearedRows.length + clearedCols.length;
  const lineBonus = lineCount > 0 ? lineCount * 28 + (lineCount - 1) * 20 : 0;
  const pointsEarned = piece.cells.length * 4 + lineBonus;

  return {
    placed: true,
    nextBoard,
    clearedRows,
    clearedCols,
    pointsEarned,
  };
}

export function hasAnyLegalMosaicMove(
  board: MosaicBoard,
  tray: MosaicPieceSpec[]
): boolean {
  const size = board.length;
  for (const piece of tray) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (canPlaceMosaicPiece(board, piece, r, c)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function rescueClearCenterCross(board: MosaicBoard): MosaicBoard {
  const size = board.length;
  const mid1 = Math.floor(size / 2) - 1;
  const mid2 = Math.floor(size / 2);
  const next = board.map((r) => [...r]);
  for (let i = 0; i < size; i++) {
    next[mid1][i] = null;
    next[mid2][i] = null;
    next[i][mid1] = null;
    next[i][mid2] = null;
  }
  return next;
}
