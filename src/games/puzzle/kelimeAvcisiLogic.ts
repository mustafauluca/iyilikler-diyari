/**
 * Pure decoupled Word Search rules for İyilik Kelime Bulmaca.
 * Zero DOM/React imports so grid generation and 8-way straight selection
 * are 100% deterministically unit-tested in Node.
 */

export interface WordEntry {
  word: string; // Uppercase Turkish word (no spaces)
  meaning: string;
}

export interface PlacedWord {
  word: string;
  meaning: string;
  cells: Array<{ row: number; col: number }>;
}

export interface WordSearchLevelData {
  level: number;
  title: string;
  gridSize: number;
  grid: string[][];
  words: PlacedWord[];
}

const TURKISH_FILL_LETTERS = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

const WORD_BANK: WordEntry[] = [
  { word: 'SEVGİ', meaning: 'Kalpleri birbirine bağlayan en güzel duygu' },
  { word: 'SABIR', meaning: 'Zorluklar karşısında metanetle beklemek' },
  { word: 'ŞÜKÜR', meaning: 'Verilen nimetlere teşekkür etmek' },
  { word: 'SELAM', meaning: 'Barış, esenlik ve hayır dileği' },
  { word: 'ADALET', meaning: 'Herkese hakkını vermek, doğru davranmak' },
  { word: 'NAMAZ', meaning: 'Günde beş vakit kılınan ibadet' },
  { word: 'ORUÇ', meaning: 'Ramazan ayında tutulan sabır ibadeti' },
  { word: 'ZEKAT', meaning: 'İhtiyaç sahiplerine verilen paylaşma ibadeti' },
  { word: 'HİCRET', meaning: 'Mekke’den Medine’ye kutlu yolculuk' },
  { word: 'İHSAN', meaning: 'Her işi en güzel ve özenli şekilde yapmak' },
  { word: 'RAHMET', meaning: 'Şefkat, merhamet ve iyilik yağmuru' },
  { word: 'BİLGİ', meaning: 'Okuyarak ve düşünerek kazanılan nur' },
  { word: 'KURAN', meaning: 'Müslümanların kutsal kitabı' },
  { word: 'KABE', meaning: 'Mekke’deki kutsal kıblemiz' },
  { word: 'MEDİNE', meaning: 'Peygamber Efendimizin nurlu şehri' },
  { word: 'HURMA', meaning: 'İftar sofralarının bereketli meyvesi' },
  { word: 'ZEMZEM', meaning: 'Kâbe yanındaki şifalı ve bereketli su' },
  { word: 'MESCİD', meaning: 'Müslümanların ibadet ettiği huzur yeri' },
  { word: 'ZİKİR', meaning: 'Allah’ı güzel isimleriyle anmak' },
  { word: 'AHLAK', meaning: 'Güzel huy, nezaket ve doğruluk' },
  { word: 'VEFA', meaning: 'Verilen sözde durmak ve dostu unutmamak' },
  { word: 'İLİM', meaning: 'Hakikati arayan faydalı bilgi' },
  { word: 'DUA', meaning: 'Yüce Rabbimizle gönülden konuşmak' },
  { word: 'TEBESSÜM', meaning: 'Gülümseyerek kalplere neşe vermek' },
];

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 444444;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateWordSearchLevel(
  level: number,
  roundSeed: number = 1
): WordSearchLevelData {
  const lv = Math.max(1, Math.min(10, Math.round(level)));
  const gridSize = lv <= 3 ? 7 : lv <= 7 ? 8 : 9;
  const targetWordCount = Math.min(8, 4 + Math.floor(lv / 2));

  const rand = createRng(lv * 3137 + roundSeed * 9973);

  // Pick words that fit cleanly inside gridSize
  const pool = [...WORD_BANK].filter((w) => w.word.length <= gridSize);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const grid: string[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill('')
  );

  // Directions: right, down, diagonal down-right, diagonal up-right
  const dirs: Array<[number, number]> =
    lv >= 3
      ? [
          [0, 1],
          [1, 0],
          [1, 1],
          [-1, 1],
        ]
      : [
          [0, 1],
          [1, 0],
        ];

  const placed: PlacedWord[] = [];

  for (const entry of pool) {
    if (placed.length >= targetWordCount) break;
    const w = entry.word;

    let didPlace = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      const [dr, dc] = dirs[Math.floor(rand() * dirs.length)];
      const r0 = Math.floor(rand() * gridSize);
      const c0 = Math.floor(rand() * gridSize);

      const endR = r0 + dr * (w.length - 1);
      const endC = c0 + dc * (w.length - 1);
      if (endR < 0 || endR >= gridSize || endC < 0 || endC >= gridSize) continue;

      let fits = true;
      const candidateCells: Array<{ row: number; col: number }> = [];
      for (let k = 0; k < w.length; k++) {
        const rr = r0 + dr * k;
        const cc = c0 + dc * k;
        const existing = grid[rr][cc];
        if (existing !== '' && existing !== w[k]) {
          fits = false;
          break;
        }
        candidateCells.push({ row: rr, col: cc });
      }

      if (fits) {
        for (let k = 0; k < w.length; k++) {
          grid[candidateCells[k].row][candidateCells[k].col] = w[k];
        }
        placed.push({
          word: w,
          meaning: entry.meaning,
          cells: candidateCells,
        });
        didPlace = true;
        break;
      }
    }

    if (!didPlace) continue;
  }

  // Fill blank cells with Turkish alphabet letters
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === '') {
        grid[r][c] =
          TURKISH_FILL_LETTERS[Math.floor(rand() * TURKISH_FILL_LETTERS.length)];
      }
    }
  }

  return {
    level: lv,
    title: `${lv}. Kelime Panosu (${gridSize}×${gridSize})`,
    gridSize,
    grid,
    words: placed,
  };
}

/**
 * Returns straight horizontal, vertical, or 45-degree diagonal cell coordinates
 * from `(r1, c1)` to `(r2, c2)`, or empty array if not aligned on an 8-way axis.
 */
export function getStraightLineCells(
  r1: number,
  c1: number,
  r2: number,
  c2: number
): Array<{ row: number; col: number }> {
  const dr = r2 - r1;
  const dc = c2 - c1;
  if (dr === 0 && dc === 0) return [{ row: r1, col: c1 }];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) {
    return [];
  }
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
  const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
  const cells: Array<{ row: number; col: number }> = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({ row: r1 + stepR * i, col: c1 + stepC * i });
  }
  return cells;
}

export function matchWordSelection(
  grid: string[][],
  words: PlacedWord[],
  alreadyFound: string[],
  selectedCells: Array<{ row: number; col: number }>
): PlacedWord | null {
  if (selectedCells.length < 2) return null;
  const forward = selectedCells.map(({ row, col }) => grid[row]?.[col] ?? '').join('');
  const backward = [...forward].reverse().join('');
  const foundSet = new Set(alreadyFound);

  for (const w of words) {
    if (foundSet.has(w.word)) continue;
    if (w.word === forward || w.word === backward) {
      return w;
    }
  }
  return null;
}
