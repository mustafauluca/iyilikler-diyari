/**
 * Pure decoupled logic for upgraded 2D Arcade mechanics:
 * - Bedir dynamic sandstorm intensity & desert zone shifts
 * - Uhud strictly stage-locked visual & terrain presets (never per-arrow)
 * - Medine Postacısı: Zeyd Mario-style horizontal platformer generation & AABB checks
 * - Elif-Ba Hafıza Vahası memory card deck + Arabic letter pronunciation table
 *
 * Zero DOM/Canvas dependencies so all helpers are Node-testable.
 */

export interface BedirStormProfile {
  desertStage: 0 | 1 | 2;
  stageName: string;
  density: number; // particle count 18..88
  windSpeed: number; // px/sec horizontal grain velocity
  arrowDriftX: number; // subtle wind deflection on incoming arrows
  visibilityAlpha: number; // subtle warm sand haze opacity 0.08..0.28
}

export function getBedirStormProfile(
  progress: number,
  level: number,
  rainTimer: number
): BedirStormProfile {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const desertStage: 0 | 1 | 2 = clamped < 34 ? 0 : clamped < 68 ? 1 : 2;
  const stageNames: Record<0 | 1 | 2, string> = {
    0: 'Sabah Kum Tepeleri',
    1: 'Kızıl Rüzgar Vadisi',
    2: 'Gece Yıldızlı Vaha',
  };

  if (rainTimer > 0) {
    return {
      desertStage,
      stageName: 'Bereket Yağmuru',
      density: 16,
      windSpeed: 90,
      arrowDriftX: 0,
      visibilityAlpha: 0.04,
    };
  }

  const ratio = clamped / 100;
  const lvBoost = Math.max(0, level - 1) * 3;
  return {
    desertStage,
    stageName: stageNames[desertStage],
    density: Math.round(20 + ratio * 56 + lvBoost),
    windSpeed: Math.round(135 + ratio * 230 + lvBoost * 8),
    arrowDriftX: Math.round((-18 - ratio * 42) * (desertStage === 2 ? -1 : 1)),
    visibilityAlpha: Number((0.08 + ratio * 0.2).toFixed(3)),
  };
}

export interface UhudStageConfig {
  stageKey: number;
  name: string;
  skyColors: [string, string, string];
  mountainColor: string;
  groundColor: string;
  hillColor: string;
  hillTopY: number;
  fortressWall: boolean;
  sunOrMoon: 'dawn' | 'noon' | 'sunset';
  elevationLabel: string;
}

export function getUhudStageConfig(level: number, stage: number): UhudStageConfig {
  const idx = ((Math.max(1, stage) - 1) + Math.max(0, level - 1)) % 3;
  if (idx === 1) {
    return {
      stageKey: 1,
      name: 'Ayneyn Kayalık Geçidi (Yüksek Burç)',
      skyColors: ['#0F172A', '#0284C7', '#BAE6FD'],
      mountainColor: '#334155',
      groundColor: '#C2B280',
      hillColor: '#475569',
      hillTopY: 168,
      fortressWall: true,
      sunOrMoon: 'noon',
      elevationLabel: 'Yüksek Kale Tepesi',
    };
  }
  if (idx === 2) {
    return {
      stageKey: 2,
      name: 'Kızıl Vadi Akşamı (Alt Siper)',
      skyColors: ['#3B0764', '#C2410C', '#FDBA74'],
      mountainColor: '#581C87',
      groundColor: '#9A6B42',
      hillColor: '#44403C',
      hillTopY: 302,
      fortressWall: true,
      sunOrMoon: 'sunset',
      elevationLabel: 'Vadi Gözcü Siperi',
    };
  }
  return {
    stageKey: 0,
    name: 'Uhud Şafak Tepesi',
    skyColors: ['#1E1B4B', '#B45309', '#FDE68A'],
    mountainColor: '#7C2D12',
    groundColor: '#D2A679',
    hillColor: '#57534E',
    hillTopY: 232,
    fortressWall: false,
    sunOrMoon: 'dawn',
    elevationLabel: 'Orta Tepe Noktası',
  };
}

/* ============================================================================
 * Medine Postacısı: Zeyd (Mario-Style Side-Scrolling Platformer)
 * ============================================================================ */

export interface MedinePlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'brick' | 'wood';
}

export interface MedineQuestionBlock {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hit: boolean;
  reward: 'dates' | 'heart' | 'star';
}

export interface MedineHouseTarget {
  id: number;
  x: number;
  y: number; // roof / bumper window height
  w: number;
  h: number;
  delivered: boolean;
  variant: 0 | 1 | 2;
}

export interface MedineHazard {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'mine' | 'thorn' | 'fire';
  patrolMinX: number;
  patrolMaxX: number;
  vx: number;
}

export interface MedineCollectible {
  id: number;
  x: number;
  y: number;
  kind: 'dates' | 'letter';
  taken: boolean;
}

export interface MedinePlatformWorld {
  worldWidth: number;
  groundY: number;
  targetDeliveries: number;
  platforms: MedinePlatform[];
  qBlocks: MedineQuestionBlock[];
  houses: MedineHouseTarget[];
  hazards: MedineHazard[];
  collectibles: MedineCollectible[];
}

export function createMedinePlatformWorld(
  level: number,
  goalScale: number,
  speedScale: number
): MedinePlatformWorld {
  const groundY = 468;
  const numHouses = Math.max(5, Math.min(12, Math.round(5 * goalScale + level * 0.4)));
  const segmentW = 420;
  const worldWidth = 520 + numHouses * segmentW;

  const platforms: MedinePlatform[] = [];
  const qBlocks: MedineQuestionBlock[] = [];
  const houses: MedineHouseTarget[] = [];
  const hazards: MedineHazard[] = [];
  const collectibles: MedineCollectible[] = [];

  for (let i = 0; i < numHouses; i++) {
    const baseX = 360 + i * segmentW;
    // Elevated stepping platforms
    const p1Y = i % 2 === 0 ? 348 : 322;
    platforms.push({
      x: baseX - 30,
      y: p1Y,
      w: 145,
      h: 24,
      kind: i % 2 === 0 ? 'brick' : 'wood',
    });

    // Mario '?' Question Block above stepping stone
    qBlocks.push({
      id: i + 1,
      x: baseX + 22,
      y: p1Y - 108,
      w: 44,
      h: 44,
      hit: false,
      reward: i % 3 === 2 ? 'heart' : i % 2 === 0 ? 'star' : 'dates',
    });

    // Collectible date palm parcel above platform
    collectibles.push({
      id: i + 1,
      x: baseX + 128,
      y: p1Y - 46,
      kind: i % 2 === 0 ? 'dates' : 'letter',
      taken: false,
    });

    // Medine House whose delivery lantern/awning is bumped by jumping up from below (or touching)
    const houseY = i % 3 === 1 ? 265 : 292;
    houses.push({
      id: i + 1,
      x: baseX + 195,
      y: houseY,
      w: 96,
      h: 46,
      delivered: false,
      variant: (i % 3) as 0 | 1 | 2,
    });

    // Ground hazard (thorn bush, desert mine or ember) patrolling between houses
    const hKind: MedineHazard['kind'] = i % 3 === 0 ? 'mine' : i % 3 === 1 ? 'thorn' : 'fire';
    hazards.push({
      id: i + 1,
      x: baseX + 115,
      y: groundY - 30,
      w: 32,
      h: 30,
      kind: hKind,
      patrolMinX: baseX + 60,
      patrolMaxX: baseX + 260,
      vx: (i % 2 === 0 ? 1 : -1) * (42 + level * 5) * Math.min(1.4, speedScale),
    });
  }

  return {
    worldWidth,
    groundY,
    targetDeliveries: numHouses,
    platforms,
    qBlocks,
    houses,
    hazards,
    collectibles,
  };
}

export function checkPlayerHitFromBelow(
  playerX: number,
  playerTopY: number,
  playerVy: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
): boolean {
  if (playerVy >= 60) return false;
  const horizOverlap = playerX + 16 > boxX && playerX - 16 < boxX + boxW;
  const vertHit = playerTopY <= boxY + boxH + 10 && playerTopY >= boxY - 8;
  return horizOverlap && vertHit;
}

/* ============================================================================
 * Elif-Ba Hafıza Vahası (Memory Cards with Large Arabic Letters & Hazards)
 * ============================================================================ */

export interface ElifBaLetterMeta {
  id: string;
  arabic: string;
  nameTr: string;
}

export const ELIF_BA_MEMORY_LETTERS: ElifBaLetterMeta[] = [
  { id: 'elif', arabic: 'ا', nameTr: 'Elif' },
  { id: 'be', arabic: 'ب', nameTr: 'Be' },
  { id: 'te', arabic: 'ت', nameTr: 'Te' },
  { id: 'se', arabic: 'ث', nameTr: 'Se' },
  { id: 'cim', arabic: 'ج', nameTr: 'Cim' },
  { id: 'ha', arabic: 'ح', nameTr: 'Ha' },
  { id: 'hi', arabic: 'خ', nameTr: 'Hı' },
  { id: 'dal', arabic: 'د', nameTr: 'Dal' },
  { id: 'zel', arabic: 'ذ', nameTr: 'Zel' },
  { id: 'ra', arabic: 'ر', nameTr: 'Ra' },
  { id: 'ze', arabic: 'ز', nameTr: 'Ze' },
  { id: 'sin', arabic: 'س', nameTr: 'Sin' },
  { id: 'sin2', arabic: 'ش', nameTr: 'Şın' },
  { id: 'sad', arabic: 'ص', nameTr: 'Sad' },
  { id: 'dad', arabic: 'ض', nameTr: 'Dad' },
  { id: 'ti', arabic: 'ط', nameTr: 'Tı' },
  { id: 'zi', arabic: 'ظ', nameTr: 'Zı' },
  { id: 'ayn', arabic: 'ع', nameTr: 'Ayn' },
  { id: 'gayn', arabic: 'غ', nameTr: 'Gayn' },
  { id: 'fe', arabic: 'ف', nameTr: 'Fe' },
  { id: 'kaf', arabic: 'ق', nameTr: 'Kaf' },
  { id: 'kef', arabic: 'ك', nameTr: 'Kef' },
  { id: 'lam', arabic: 'ل', nameTr: 'Lam' },
  { id: 'mim', arabic: 'م', nameTr: 'Mim' },
  { id: 'nun', arabic: 'ن', nameTr: 'Nun' },
  { id: 'vav', arabic: 'و', nameTr: 'Vav' },
  { id: 'he', arabic: 'ه', nameTr: 'He' },
  { id: 'ye', arabic: 'ي', nameTr: 'Ye' },
];

export interface ElifBaMemoryCard {
  index: number;
  kind: 'letter' | 'trap';
  letterId: string;
  arabic: string;
  nameTr: string;
  revealed: boolean;
  matched: boolean;
  trapTriggered: boolean;
}

export function getElifBaStageGrid(
  level: number,
  stage: number
): { cols: number; rows: number; pairsCount: number; trapCount: number } {
  if (stage === 1 && level <= 3) {
    return { cols: 4, rows: 2, pairsCount: 3, trapCount: 2 };
  }
  if (stage <= 2) {
    return { cols: 4, rows: 3, pairsCount: 5, trapCount: 2 };
  }
  return { cols: 4, rows: 4, pairsCount: 7, trapCount: 2 };
}

export function createElifBaMemoryDeck(
  level: number,
  stage: number,
  shuffleFn: <T>(arr: T[]) => T[] = (arr) => [...arr].sort(() => Math.random() - 0.5)
): ElifBaMemoryCard[] {
  const { pairsCount, trapCount } = getElifBaStageGrid(level, stage);
  const startOffset = ((level - 1) * 3 + (stage - 1) * 4) % ELIF_BA_MEMORY_LETTERS.length;
  const chosen: ElifBaLetterMeta[] = [];
  for (let i = 0; i < pairsCount; i++) {
    chosen.push(ELIF_BA_MEMORY_LETTERS[(startOffset + i) % ELIF_BA_MEMORY_LETTERS.length]);
  }

  const raw: Omit<ElifBaMemoryCard, 'index'>[] = [];
  for (const letter of chosen) {
    raw.push({
      kind: 'letter',
      letterId: letter.id,
      arabic: letter.arabic,
      nameTr: letter.nameTr,
      revealed: false,
      matched: false,
      trapTriggered: false,
    });
    raw.push({
      kind: 'letter',
      letterId: letter.id,
      arabic: letter.arabic,
      nameTr: letter.nameTr,
      revealed: false,
      matched: false,
      trapTriggered: false,
    });
  }

  for (let t = 0; t < trapCount; t++) {
    raw.push({
      kind: 'trap',
      letterId: `trap_${t}`,
      arabic: '💣',
      nameTr: 'Kum Mayını',
      revealed: false,
      matched: false,
      trapTriggered: false,
    });
  }

  return shuffleFn(raw).map((c, index) => ({ ...c, index }));
}
