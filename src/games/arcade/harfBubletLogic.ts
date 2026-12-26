/**
 * Pure decoupled hex-grid Bubble Shooter rules for Harf Bublet: Elif-Ba Baloncuk.
 * Zero DOM/Canvas imports so trajectory, snap, match-3, and floating-cluster logic
 * are 100% deterministically unit-tested in Node.
 */

export interface BubbleLetterKind {
  id: number;
  letter: string;
  name: string;
  soundId: string;
  color: string;
  highlight: string;
  border: string;
}

export const ELIFBA_BUBBLE_PALETTE: BubbleLetterKind[] = [
  { id: 0, letter: 'ا', name: 'Elif', soundId: 'elif', color: '#0EA5E9', highlight: '#BAE6FD', border: '#0369A1' },
  { id: 1, letter: 'ب', name: 'Be', soundId: 'be', color: '#10B981', highlight: '#A7F3D0', border: '#047857' },
  { id: 2, letter: 'ت', name: 'Te', soundId: 'te', color: '#F59E0B', highlight: '#FDE68A', border: '#B45309' },
  { id: 3, letter: 'ج', name: 'Cim', soundId: 'cim', color: '#EC4899', highlight: '#FBCFE8', border: '#9D174D' },
  { id: 4, letter: 'س', name: 'Sin', soundId: 'sin', color: '#8B5CF6', highlight: '#DDD6FE', border: '#5B21B6' },
  { id: 5, letter: 'م', name: 'Mim', soundId: 'mim', color: '#EF4444', highlight: '#FECACA', border: '#991B1B' },
];

export interface BubbleCell {
  kindId: number; // 0..5
}

export type BubbleGrid = Array<Array<BubbleCell | null>>;

export const BUBLET_COLS = 12;
export const BUBLET_MAX_ROWS = 11;
export const BUBLET_RADIUS = 22;
export const BUBLET_BOARD_LEFT = 190;
export const BUBLET_BOARD_RIGHT = 766;
export const BUBLET_TOP_Y = 58;
export const BUBLET_DANGER_Y = 445;

export function getRowColCount(row: number, baseCols: number = BUBLET_COLS): number {
  return row % 2 === 1 ? baseCols - 1 : baseCols;
}

export function getHexBubbleCenter(
  row: number,
  col: number,
  radius: number = BUBLET_RADIUS,
  boardLeft: number = BUBLET_BOARD_LEFT,
  topY: number = BUBLET_TOP_Y
): { x: number; y: number } {
  const diameter = radius * 2 + 2;
  const rowHeight = radius * 1.74;
  const startX = boardLeft + radius + 13 + (row % 2 === 1 ? diameter * 0.5 : 0);
  return {
    x: startX + col * diameter,
    y: topY + row * rowHeight,
  };
}

export function generateBubletLevelGrid(level: number): {
  grid: BubbleGrid;
  activeKindsCount: number;
  initialCount: number;
} {
  const lv = Math.max(1, Math.min(10, Math.round(level)));
  const activeKindsCount = Math.min(ELIFBA_BUBBLE_PALETTE.length, 3 + Math.floor((lv - 1) / 2));
  const initialRows = Math.min(7, 3 + Math.floor(lv / 2));

  let s = (lv * 2654435761) >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const grid: BubbleGrid = [];
  let initialCount = 0;

  for (let r = 0; r < BUBLET_MAX_ROWS; r++) {
    const cols = getRowColCount(r);
    const rowArr: Array<BubbleCell | null> = Array(cols).fill(null);
    if (r < initialRows) {
      for (let c = 0; c < cols; c++) {
        // Leave friendly side notch in deeper rows for trick shots
        if (r >= 2 && lv <= 4 && (c === 0 || c === cols - 1) && r % 2 === 0) {
          continue;
        }
        // Group adjacent pairs cleanly so matches feel rewarding
        const leftSame = c > 0 && rowArr[c - 1] && rand() < 0.42;
        const kindId = leftSame
          ? rowArr[c - 1]!.kindId
          : Math.floor(rand() * activeKindsCount);
        rowArr[c] = { kindId };
        initialCount++;
      }
    }
    grid.push(rowArr);
  }

  return { grid, activeKindsCount, initialCount };
}

export function getHexNeighbors(row: number, col: number, grid: BubbleGrid): Array<[number, number]> {
  const isOdd = row % 2 === 1;
  const deltas = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const out: Array<[number, number]> = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[nr].length) {
      out.push([nr, nc]);
    }
  }
  return out;
}

export function findClosestOpenSnapCell(
  x: number,
  y: number,
  grid: BubbleGrid,
  radius: number = BUBLET_RADIUS,
  boardLeft: number = BUBLET_BOARD_LEFT,
  topY: number = BUBLET_TOP_Y
): { row: number; col: number } {
  let bestRow = 0;
  let bestCol = 0;
  let bestDistSq = Infinity;

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null) continue;
      // Must be top row or adjacent to at least one existing bubble
      const neighbors = getHexNeighbors(r, c, grid);
      const hasSupport = r === 0 || neighbors.some(([nr, nc]) => grid[nr][nc] !== null);
      if (!hasSupport) continue;

      const center = getHexBubbleCenter(r, c, radius, boardLeft, topY);
      const dSq = (center.x - x) ** 2 + (center.y - y) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestRow = r;
        bestCol = c;
      }
    }
  }

  return { row: bestRow, col: bestCol };
}

export function findConnectedSameKind(
  grid: BubbleGrid,
  startRow: number,
  startCol: number
): Array<[number, number]> {
  const startCell = grid[startRow]?.[startCol];
  if (!startCell) return [];
  const targetKind = startCell.kindId;
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [[startRow, startCol]];
  const cluster: Array<[number, number]> = [];
  visited.add(`${startRow},${startCol}`);

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    cluster.push([r, c]);
    for (const [nr, nc] of getHexNeighbors(r, c, grid)) {
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      const cell = grid[nr][nc];
      if (cell && cell.kindId === targetKind) {
        visited.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  return cluster;
}

export function findDisconnectedBubbles(grid: BubbleGrid): Array<[number, number]> {
  const anchored = new Set<string>();
  const queue: Array<[number, number]> = [];

  if (grid.length > 0) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[0][c] !== null) {
        anchored.add(`0,${c}`);
        queue.push([0, c]);
      }
    }
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    for (const [nr, nc] of getHexNeighbors(r, c, grid)) {
      const key = `${nr},${nc}`;
      if (anchored.has(key)) continue;
      if (grid[nr][nc] !== null) {
        anchored.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  const detached: Array<[number, number]> = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
        detached.push([r, c]);
      }
    }
  }
  return detached;
}

export function resolveBubbleSnapAndPop(
  grid: BubbleGrid,
  row: number,
  col: number,
  kindId: number
): {
  nextGrid: BubbleGrid;
  popped: Array<{ row: number; col: number; kindId: number }>;
  dropped: Array<{ row: number; col: number; kindId: number }>;
  remainingCount: number;
  reachedDangerRow: boolean;
} {
  const nextGrid: BubbleGrid = grid.map((r) => r.map((c) => (c ? { ...c } : null)));
  if (row >= 0 && row < nextGrid.length && col >= 0 && col < nextGrid[row].length) {
    nextGrid[row][col] = { kindId };
  }

  const popped: Array<{ row: number; col: number; kindId: number }> = [];
  const dropped: Array<{ row: number; col: number; kindId: number }> = [];

  const cluster = findConnectedSameKind(nextGrid, row, col);
  if (cluster.length >= 3) {
    for (const [pr, pc] of cluster) {
      const cell = nextGrid[pr][pc];
      if (cell) {
        popped.push({ row: pr, col: pc, kindId: cell.kindId });
        nextGrid[pr][pc] = null;
      }
    }
    const floating = findDisconnectedBubbles(nextGrid);
    for (const [fr, fc] of floating) {
      const cell = nextGrid[fr][fc];
      if (cell) {
        dropped.push({ row: fr, col: fc, kindId: cell.kindId });
        nextGrid[fr][fc] = null;
      }
    }
  }

  let remainingCount = 0;
  let reachedDangerRow = false;
  for (let r = 0; r < nextGrid.length; r++) {
    for (let c = 0; c < nextGrid[r].length; c++) {
      if (nextGrid[r][c] !== null) {
        remainingCount++;
        const center = getHexBubbleCenter(r, c);
        if (center.y >= BUBLET_DANGER_Y) {
          reachedDangerRow = true;
        }
      }
    }
  }

  return {
    nextGrid,
    popped,
    dropped,
    remainingCount,
    reachedDangerRow,
  };
}

export function computeAimTrajectory(
  startX: number,
  startY: number,
  angleRad: number,
  minX: number,
  maxX: number,
  topY: number,
  maxSegments: number = 2
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  let x = startX;
  let y = startY;
  let vx = Math.cos(angleRad);
  let vy = Math.sin(angleRad);
  if (vy > -0.15) vy = -0.15;

  for (let seg = 0; seg < maxSegments; seg++) {
    let tEdge = Infinity;
    let hitWall = false;
    if (vx < -0.001) {
      const tLeft = (minX - x) / vx;
      if (tLeft > 0 && tLeft < tEdge) {
        tEdge = tLeft;
        hitWall = true;
      }
    } else if (vx > 0.001) {
      const tRight = (maxX - x) / vx;
      if (tRight > 0 && tRight < tEdge) {
        tEdge = tRight;
        hitWall = true;
      }
    }
    const tTop = (topY - y) / vy;
    if (tTop > 0 && tTop < tEdge) {
      tEdge = tTop;
      hitWall = false;
    }
    if (!Number.isFinite(tEdge) || tEdge <= 0) break;

    x += vx * tEdge;
    y += vy * tEdge;
    pts.push({ x, y });
    if (!hitWall || y <= topY + 1) break;
    vx = -vx;
  }

  return pts;
}
