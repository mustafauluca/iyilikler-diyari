/**
 * Pure decoupled simulation rules for:
 * 1) Mekke'nin Fethi: Barış Yürüyüşü 3D (Run Master gate multipliers & barricade penalties)
 * 2) Sağlıklı Koşu: İyilik ve Şifa Parkuru 3D (Healthy boost + Pursuing Doctor distance)
 * Zero DOM/Three.js imports so all rules are deterministically unit-tested in Node.
 */

export interface MekkeRunState {
  squadCount: number;
  speedMultiplier: number;
  progressPct: number;
  score: number;
  stopped: boolean;
}

export interface MekkeGateSpec {
  op: 'add' | 'mul';
  value: number;
  label: string;
}

export function applyMekkeGate(state: MekkeRunState, gate: MekkeGateSpec): MekkeRunState {
  if (state.stopped) return state;
  const rawSquad =
    gate.op === 'mul'
      ? Math.max(1, state.squadCount) * gate.value
      : state.squadCount + gate.value;
  const squadCount = Math.max(1, Math.min(60, Math.round(rawSquad)));
  const speedBoost = gate.op === 'mul' ? 0.06 : 0.04;
  const speedMultiplier = Number(
    Math.min(1.22, state.speedMultiplier + speedBoost).toFixed(3)
  );
  const score = state.score + (gate.op === 'mul' ? 95 : gate.value * 25);
  return {
    ...state,
    squadCount,
    speedMultiplier,
    score,
  };
}

export function applyMekkeObstacle(state: MekkeRunState, penalty: number): MekkeRunState {
  if (state.stopped) return state;
  const nextSquad = Math.max(0, state.squadCount - Math.max(1, Math.round(penalty)));
  const nextSpeed = Number(Math.max(0.75, state.speedMultiplier - 0.1).toFixed(3));
  return {
    ...state,
    squadCount: nextSquad,
    speedMultiplier: nextSpeed,
    stopped: nextSquad <= 0,
  };
}

export interface MekkeQuestionSpec {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  rewardPeople: number;
  explanation: string;
}

export const MEKKAH_PEACE_QUESTIONS: MekkeQuestionSpec[] = [
  {
    id: 'mq_year',
    question: 'Mekke’nin Fethi tarihte hangi yıl gerçekleşmiştir?',
    options: ['622 yılında', '630 yılında', '632 yılında', '610 yılında'],
    correctIndex: 1,
    rewardPeople: 5,
    explanation: 'Mekke 630 yılında (Hicri 8. yıl) kan dökülmeden, büyük bir huzur ve barış içinde fethedildi.',
  },
  {
    id: 'mq_af',
    question: 'Peygamber Efendimiz (s.a.v.) Mekke fethinde halka nasıl hitap etmiştir?',
    options: [
      'Kimse evinden çıkmasın, herkes cezalanacak',
      'Kervanları şehirden uzaklaştırın',
      'Bugün merhamet günüdür; gidin hepiniz serbestsiniz!',
      'Sadece zenginler affedilecektir',
    ],
    correctIndex: 2,
    rewardPeople: 6,
    explanation: 'Efendimiz (s.a.v.) "Bugün kınama yoktur, hepiniz serbestsiniz" diyerek tarihe eşsiz bir Genel Af örneği bıraktı.',
  },
  {
    id: 'mq_kabe',
    question: 'Fetih günü Kâbe-i Muazzama’da ilk olarak hangi temizlik yapıldı?',
    options: [
      'Kâbe taşları boyandı',
      'Kâbe’nin duvarları yıkıldı',
      'Avluya büyük çadırlar kuruldu',
      'Kâbe’nin içindeki ve çevresindeki putlar temizlendi',
    ],
    correctIndex: 3,
    rewardPeople: 5,
    explanation: 'Kâbe putlardan arındırıldı ve Bilal-i Habeşî (r.a.) Kâbe’nin damından ilk ezanı okudu.',
  },
  {
    id: 'mq_ezan',
    question: 'Mekke’nin Fethi günü Kâbe’nin üzerinde ilk ezanı kim okumuştur?',
    options: [
      'Hz. Bilal-i Habeşî (r.a.)',
      'Hz. Zeyd bin Harise (r.a.)',
      'Hz. Enes bin Malik (r.a.)',
      'Hz. Mus’ab bin Umeyr (r.a.)',
    ],
    correctIndex: 0,
    rewardPeople: 6,
    explanation: 'Hz. Bilal-i Habeşî (r.a.) gür ve güzel sesiyle Kâbe’nin damından fetih ezanını okudu.',
  },
  {
    id: 'mq_emniyet',
    question: 'Mekke’ye barış yürüyüşüyle girerken kime güvence verilmişti?',
    options: [
      'Sadece kale nöbetçilerine',
      'Kâbe’ye sığınan, evine giren veya silahını bırakan herkese',
      'Yalnızca ticaret yolundaki kervanlara',
      'Sadece şehrin dışına çıkanlara',
    ],
    correctIndex: 1,
    rewardPeople: 5,
    explanation: 'Evine giren, Mescid-i Haram’a sığınan ve barışa uyan herkes tam bir emniyet içindeydi.',
  },
  {
    id: 'mq_animal',
    question: 'Kutlu barış yürüyüşüne çıkan kervanımızda yolda hangi binekler ve yük hayvanları eşlik ederdi?',
    options: [
      'Büyük demir vagonlar',
      'Uçan sıcak hava balonları',
      'Çöle dayanıklı develer ve asil Arap atları',
      'Deniz yelkenlileri',
    ],
    correctIndex: 2,
    rewardPeople: 6,
    explanation: 'Develer su ve hurma taşır, atlar ise kervana düzen ve rehberlik sağlardı.',
  },
];

export function applyMekkeQuestionAnswer(
  state: MekkeRunState,
  correct: boolean,
  rewardPeople: number
): MekkeRunState {
  if (state.stopped) return state;
  const gain = correct ? Math.max(3, rewardPeople) : 1;
  const squadCount = Math.min(60, state.squadCount + gain);
  const score = state.score + (correct ? gain * 45 : 20);
  return {
    ...state,
    squadCount,
    score,
  };
}

export interface MekkeCameraRig {
  posX: number;
  posY: number;
  posZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  pitchDeg: number;
  distance: number;
}

/**
 * Crowd-reactive peaceful walk camera:
 * - As squadCount increases (2 -> 60), smoothly zooms back (distance 9.4 -> 22.5) and lifts pitch angle (23° -> 52°).
 * - Approaching and entering the Mekke finale plaza (>= 84%), smoothly elevates to an 80° overhead panoramic view!
 */
export function computeMekkeCameraRig(
  squadCount: number,
  progressPct: number,
  playerX: number,
  lookPan: number,
  titleIdleOffsetX: number = 0,
  isTitle: boolean = false
): MekkeCameraRig {
  const crowdT = Math.max(0, Math.min(1, (squadCount - 2) / 36));
  const finaleT =
    progressPct <= 84 ? 0 : Math.max(0, Math.min(1, (progressPct - 84) / 14));
  // Smoothstep for serene glide into the 80-degree overhead finale view
  const finaleEase = finaleT * finaleT * (3 - 2 * finaleT);

  const crowdPitch = 24 + crowdT * 28; // 24° .. 52°
  const pitchDeg = Number((crowdPitch + (80 - crowdPitch) * finaleEase).toFixed(2));
  const pitchRad = (pitchDeg * Math.PI) / 180;

  const baseDistance = 9.4 + crowdT * 11.8; // 9.4 .. 21.2
  const distance = Number((baseDistance + (27.5 - baseDistance) * finaleEase).toFixed(2));

  const targetX = isTitle ? titleIdleOffsetX * 0.45 : playerX * 0.55 + lookPan * 2.8 * (1 - finaleEase * 0.85);
  const targetY = 1.15 * (1 - finaleEase) + 0.6 * finaleEase;
  const targetZ = -3.8 - crowdT * 2.2 - finaleEase * 3.8;

  const posX = isTitle
    ? titleIdleOffsetX
    : playerX * 0.55 + lookPan * 1.45 * (1 - finaleEase * 0.8);
  const posY = Number((targetY + distance * Math.sin(pitchRad)).toFixed(3));
  const posZ = Number((targetZ + distance * Math.cos(pitchRad)).toFixed(3));

  return {
    posX: Number(posX.toFixed(3)),
    posY,
    posZ,
    lookX: Number(targetX.toFixed(3)),
    lookY: Number(targetY.toFixed(3)),
    lookZ: Number(targetZ.toFixed(3)),
    pitchDeg,
    distance,
  };
}

export function getMekkeBiomeIndex(progressPct: number): 0 | 1 | 2 | 3 {
  if (progressPct < 25) return 0; // Çöl Geçidi
  if (progressPct < 55) return 1; // Hurma Vahası
  if (progressPct < 82) return 2; // Sütunlu Vadi
  return 3; // Mekke Kapısı & Kâbe Avlusu
}

export type HealthyItemKind =
  | 'apple'
  | 'carrot'
  | 'broccoli'
  | 'dates'
  | 'water'
  | 'sport'
  | 'sleep';

export type UnhealthyItemKind = 'sugar' | 'soda' | 'chips' | 'screen';

export interface SaglikRunState {
  distance: number;
  targetDistance: number;
  speedMultiplier: number; // 0.6 .. 1.6
  doctorGap: number; // 0 = Doctor caught player, 100 = safely far behind
  score: number;
  healthyCount: number;
  unhealthyHits: number;
  caughtByDoctor: boolean;
  won: boolean;
}

export function createInitialSaglikState(targetDistance: number): SaglikRunState {
  return {
    distance: 0,
    targetDistance: Math.max(80, targetDistance),
    speedMultiplier: 1.0,
    doctorGap: 72,
    score: 0,
    healthyCount: 0,
    unhealthyHits: 0,
    caughtByDoctor: false,
    won: false,
  };
}

export function isHealthyPickup(
  kind: HealthyItemKind | UnhealthyItemKind
): kind is HealthyItemKind {
  return (
    kind === 'apple' ||
    kind === 'carrot' ||
    kind === 'broccoli' ||
    kind === 'dates' ||
    kind === 'water' ||
    kind === 'sport' ||
    kind === 'sleep'
  );
}

export function stepSaglikPickup(
  state: SaglikRunState,
  kind: HealthyItemKind | UnhealthyItemKind
): SaglikRunState {
  if (state.caughtByDoctor || state.won) return state;

  if (isHealthyPickup(kind)) {
    const speedMultiplier = Number(Math.min(1.6, state.speedMultiplier + 0.1).toFixed(3));
    const doctorGap = Math.min(100, state.doctorGap + 14);
    return {
      ...state,
      speedMultiplier,
      doctorGap,
      score: state.score + 40,
      healthyCount: state.healthyCount + 1,
    };
  }

  const speedMultiplier = Number(Math.max(0.6, state.speedMultiplier - 0.18).toFixed(3));
  const doctorGap = Math.max(0, state.doctorGap - 28);
  return {
    ...state,
    speedMultiplier,
    doctorGap,
    unhealthyHits: state.unhealthyHits + 1,
    caughtByDoctor: doctorGap <= 0,
  };
}

export function stepSaglikTick(
  state: SaglikRunState,
  dt: number,
  baseSpeed: number = 14
): SaglikRunState {
  if (state.caughtByDoctor || state.won || dt <= 0) return state;

  const nextDistance = Math.min(
    state.targetDistance,
    state.distance + baseSpeed * state.speedMultiplier * dt
  );

  // Gradually relax extreme speeds back toward 1.0 over time
  const relax = state.speedMultiplier + (1.0 - state.speedMultiplier) * Math.min(1, dt * 0.25);
  const nextSpeed = Number(Math.max(0.6, Math.min(1.6, relax)).toFixed(4));

  // Fast healthy pace gently increases distance from the pursuing doctor; sluggish pace slowly narrows it
  const gapDrift =
    nextSpeed >= 1.1
      ? 2.2 * dt
      : nextSpeed <= 0.8
      ? -3.5 * dt
      : 0;
  const nextGap = Math.max(0, Math.min(100, state.doctorGap + gapDrift));
  const caughtByDoctor = nextGap <= 0;
  const won = !caughtByDoctor && nextDistance >= state.targetDistance;

  return {
    ...state,
    distance: nextDistance,
    speedMultiplier: nextSpeed,
    doctorGap: Number(nextGap.toFixed(2)),
    caughtByDoctor,
    won,
  };
}

export function getSaglikBiomeIndex(distancePct: number): 0 | 1 | 2 | 3 {
  if (distancePct < 25) return 0; // Park Yolu
  if (distancePct < 55) return 1; // Çiftlik Sebze Bahçesi
  if (distancePct < 82) return 2; // Okul Yolu
  return 3; // Şifa Meydanı
}

// ============================================================================
// SAĞLIKLI KOŞU 3D – PARKOUR OVERHAUL CATALOGS & RULES
// ============================================================================

export type HealthyFoodId =
  | 'elma'
  | 'muz'
  | 'armut'
  | 'havuc'
  | 'brokoli'
  | 'salatalik'
  | 'domates'
  | 'sut'
  | 'su'
  | 'peynir'
  | 'ceviz'
  | 'tam_ekmek'
  | 'bal';

export type UnhealthyFoodId =
  | 'kola'
  | 'sekerleme'
  | 'pasta'
  | 'cips'
  | 'hamburger'
  | 'kizartma';

export interface HealthyFoodSpec {
  id: HealthyFoodId;
  name: string;
  icon: string;
  points: number;
  healthBoost: number;
  badgeText: string;
  colorHex: number;
  accentHex: number;
}

export interface UnhealthyFoodSpec {
  id: UnhealthyFoodId;
  name: string;
  icon: string;
  damage: number;
  gapPenalty: number;
  badgeText: string;
  colorHex: number;
  accentHex: number;
}

export const HEALTHY_FOOD_CATALOG: HealthyFoodSpec[] = [
  { id: 'elma', name: 'Kırmızı Elma', icon: '🍎', points: 25, healthBoost: 12, badgeText: '+12 Sağlık! 🍎', colorHex: 0xe11d48, accentHex: 0x22c55e },
  { id: 'muz', name: 'Taze Muz', icon: '🍌', points: 25, healthBoost: 12, badgeText: '+12 Enerji! 🍌', colorHex: 0xfacc15, accentHex: 0x854d0e },
  { id: 'armut', name: 'Suluca Armut', icon: '🍐', points: 25, healthBoost: 12, badgeText: '+12 Vitamin! 🍐', colorHex: 0x84cc16, accentHex: 0x4d7c0f },
  { id: 'havuc', name: 'Çıtır Havuç', icon: '🥕', points: 30, healthBoost: 14, badgeText: '+14 Göz Gücü! 🥕', colorHex: 0xf97316, accentHex: 0x16a34a },
  { id: 'brokoli', name: 'Yeşil Brokoli', icon: '🥦', points: 30, healthBoost: 15, badgeText: '+15 Bağışıklık! 🥦', colorHex: 0x15803d, accentHex: 0x86efac },
  { id: 'salatalik', name: 'Taze Salatalık', icon: '🥒', points: 20, healthBoost: 10, badgeText: '+10 Ferahlık! 🥒', colorHex: 0x16a34a, accentHex: 0xbbf7d0 },
  { id: 'domates', name: 'Bahçe Domatesi', icon: '🍅', points: 25, healthBoost: 12, badgeText: '+12 Sağlık! 🍅', colorHex: 0xef4444, accentHex: 0x15803d },
  { id: 'sut', name: 'Ilık Süt', icon: '🥛', points: 30, healthBoost: 15, badgeText: '+15 Kemik Gücü! 🥛', colorHex: 0xf8fafc, accentHex: 0x38bdf8 },
  { id: 'su', name: 'Zemzem & Saf Su', icon: '💧', points: 30, healthBoost: 16, badgeText: '+16 Canlılık! 💧', colorHex: 0x38bdf8, accentHex: 0x0284c7 },
  { id: 'peynir', name: 'Beyaz Peynir', icon: '🧀', points: 25, healthBoost: 12, badgeText: '+12 Kalsiyum! 🧀', colorHex: 0xfde047, accentHex: 0xf59e0b },
  { id: 'ceviz', name: 'Beyin Dostu Ceviz', icon: '🌰', points: 35, healthBoost: 16, badgeText: '+16 Zihin Gücü! 🌰', colorHex: 0x92400e, accentHex: 0xd97706 },
  { id: 'tam_ekmek', name: 'Tam Buğday Ekmeği', icon: '🍞', points: 25, healthBoost: 12, badgeText: '+12 Dayanıklılık! 🍞', colorHex: 0xb45309, accentHex: 0xfde68a },
  { id: 'bal', name: 'Şifa Balı', icon: '🍯', points: 40, healthBoost: 20, badgeText: '+20 Şifa Balı! 🍯', colorHex: 0xf59e0b, accentHex: 0xfef08a },
];

export const UNHEALTHY_FOOD_CATALOG: UnhealthyFoodSpec[] = [
  { id: 'kola', name: 'Gazlı Kola', icon: '🥤', damage: 25, gapPenalty: 22, badgeText: '-25 Gazlı İçecek! ⚠️', colorHex: 0xdc2626, accentHex: 0xe2e8f0 },
  { id: 'sekerleme', name: 'Aşırı Şekerleme', icon: '🍬', damage: 22, gapPenalty: 20, badgeText: '-22 Fazla Şeker! ⚠️', colorHex: 0xec4899, accentHex: 0xfef08a },
  { id: 'pasta', name: 'Kremalı Pasta', icon: '🍰', damage: 22, gapPenalty: 18, badgeText: '-22 Ağır Tatlı! ⚠️', colorHex: 0xf472b6, accentHex: 0xfff1f2 },
  { id: 'cips', name: 'Tuzlu Cips', icon: '🍟', damage: 25, gapPenalty: 22, badgeText: '-25 Cips! ⚠️', colorHex: 0xeab308, accentHex: 0xef4444 },
  { id: 'hamburger', name: 'Hazır Burger', icon: '🍔', damage: 24, gapPenalty: 20, badgeText: '-24 Fast Food! ⚠️', colorHex: 0xd97706, accentHex: 0x991b1b },
  { id: 'kizartma', name: 'Ağır Kızartma', icon: '🍗', damage: 25, gapPenalty: 22, badgeText: '-25 Yağlı Kızartma! ⚠️', colorHex: 0xb45309, accentHex: 0xfbbf24 },
];

export interface SaglikStageSpec {
  id: number;
  name: string;
  icon: string;
  description: string;
  skyHex: number;
  fogHex: number;
  groundHex: number;
  roadHex: string;
  shoulderHex: string;
  stripeHex: string;
  lengthMeters: number;
  hazardDensity: number;
}

export const SAGLIK_STAGES: SaglikStageSpec[] = [
  {
    id: 1,
    name: '1. Mahalle Parkı',
    icon: '🌳',
    description: 'Çimenler, çiçek tarhları, salıncaklar ve engelli parkur başlangıcı!',
    skyHex: 0x93d5f7,
    fogHex: 0xbce6fb,
    groundHex: 0x5fb85c,
    roadHex: '#64748B',
    shoulderHex: '#22C55E',
    stripeHex: '#F8FAFC',
    lengthMeters: 185,
    hazardDensity: 0.36,
  },
  {
    id: 2,
    name: '2. Şehir Köprüsü',
    icon: '🌉',
    description: 'Ahşap köprüler, renkli tüneller ve üstten eğilme çubukları!',
    skyHex: 0xa5dff9,
    fogHex: 0xcbeeff,
    groundHex: 0x52a890,
    roadHex: '#7C624A',
    shoulderHex: '#EAB308',
    stripeHex: '#FEF3C7',
    lengthMeters: 215,
    hazardDensity: 0.44,
  },
  {
    id: 3,
    name: '3. Orman Koşusu',
    icon: '🌲',
    description: 'Yüksek ağaçlar, denge kütükleri ve hareketli orman platformları!',
    skyHex: 0xb3ead3,
    fogHex: 0xd1f4e5,
    groundHex: 0x3b8a47,
    roadHex: '#6D543D',
    shoulderHex: '#15803D',
    stripeHex: '#ECFCCB',
    lengthMeters: 245,
    hazardDensity: 0.5,
  },
  {
    id: 4,
    name: '4. Çiçekli Bahçe',
    icon: '🌷',
    description: 'Lale tarhları, gökkuşağı tünelleri ve şifa dolu meyve şeritleri!',
    skyHex: 0xfde2b8,
    fogHex: 0xfef0d4,
    groundHex: 0x74b856,
    roadHex: '#8B6D5C',
    shoulderHex: '#EC4899',
    stripeHex: '#FFFBEB',
    lengthMeters: 270,
    hazardDensity: 0.56,
  },
  {
    id: 5,
    name: '5. Altın Parkur',
    icon: '🏆',
    description: 'Büyük şifa finali! Anne ve babanın kucakladığı altın ödül meydanı!',
    skyHex: 0xd8f3dc,
    fogHex: 0xe6f9ea,
    groundHex: 0x4ca875,
    roadHex: '#475569',
    shoulderHex: '#D4AF37',
    stripeHex: '#FEF08A',
    lengthMeters: 300,
    hazardDensity: 0.62,
  },
];

export type ParkourObstacleKind =
  | 'hurdle'
  | 'overhead_bar'
  | 'balance_beam'
  | 'bridge'
  | 'tunnel'
  | 'swing'
  | 'moving_platform'
  | 'water_puddle';

export function doesPlayerAvoidParkourObstacle(
  kind: ParkourObstacleKind,
  playerY: number,
  isDucking: boolean,
  laneMatched: boolean
): { hit: boolean; bonus: boolean } {
  if (!laneMatched) {
    return { hit: false, bonus: false };
  }
  switch (kind) {
    case 'hurdle':
      return playerY >= 0.48 ? { hit: false, bonus: true } : { hit: true, bonus: false };
    case 'water_puddle':
      return playerY >= 0.42 ? { hit: false, bonus: true } : { hit: true, bonus: false };
    case 'overhead_bar':
      return isDucking || playerY >= 1.55
        ? { hit: false, bonus: true }
        : { hit: true, bonus: false };
    case 'swing':
      return isDucking || playerY >= 0.48
        ? { hit: false, bonus: true }
        : { hit: true, bonus: false };
    case 'balance_beam':
    case 'bridge':
    case 'tunnel':
    case 'moving_platform':
      return { hit: false, bonus: true };
  }
}

export type SaglikEvacuationPhase =
  | 'none'
  | 'tripping'
  | 'stretcher_arrive'
  | 'stretcher_lift'
  | 'stretcher_carry_out';

export interface SaglikEvacuationState {
  active: boolean;
  phase: SaglikEvacuationPhase;
  timer: number;
  fatal: boolean;
  reason: string;
}

export function createInitialEvacuationState(): SaglikEvacuationState {
  return {
    active: false,
    phase: 'none',
    timer: 0,
    fatal: false,
    reason: '',
  };
}

export function startSaglikEvacuation(
  fatal: boolean,
  reason: string
): SaglikEvacuationState {
  return {
    active: true,
    phase: 'tripping',
    timer: 0,
    fatal,
    reason,
  };
}

export function stepSaglikEvacuation(
  state: SaglikEvacuationState,
  dt: number
): { next: SaglikEvacuationState; completed: boolean } {
  if (!state.active || dt <= 0) {
    return { next: state, completed: false };
  }
  const t = state.timer + dt;
  if (t < 0.48) {
    return { next: { ...state, phase: 'tripping', timer: t }, completed: false };
  }
  if (t < 1.25) {
    return { next: { ...state, phase: 'stretcher_arrive', timer: t }, completed: false };
  }
  if (t < 1.85) {
    return { next: { ...state, phase: 'stretcher_lift', timer: t }, completed: false };
  }
  if (t < 2.85) {
    return { next: { ...state, phase: 'stretcher_carry_out', timer: t }, completed: false };
  }
  return { next: createInitialEvacuationState(), completed: true };
}

export interface DoctorPursuitPose {
  x: number;
  z: number;
  vx: number;
  stridePhase: number;
  yawOffset: number;
}

/**
 * Desynchronized organic doctor pursuit: uses modulated stride cadence, surging chase waves,
 * and damped lateral steering so the doctor never mirrors the runner synchronously.
 */
export function computeDoctorPursuitPose(
  elapsed: number,
  doctorGap: number,
  playerX: number,
  prevDocX: number,
  dt: number
): DoctorPursuitPose {
  const safeDt = Math.max(0.008, Math.min(0.05, dt));
  const weaveX = Math.sin(elapsed * 2.15 + 0.9) * 0.44 + Math.cos(elapsed * 1.1) * 0.22;
  const targetX = playerX * 0.72 + weaveX;
  const nextX = prevDocX + (targetX - prevDocX) * Math.min(1, safeDt * 3.6);
  const vx = (nextX - prevDocX) / safeDt;

  const surgeWave = Math.sin(elapsed * 1.85 + 0.6) * 0.36;
  const z = Math.max(0.95, 1.2 + (doctorGap / 100) * 4.4 + surgeWave);
  // Modulated cadence avoids phase-lock with the runner's constant stride
  const stridePhase = elapsed * 9.65 + Math.sin(elapsed * 1.45) * 1.35 + 2.4;
  const yawOffset = Math.sin(elapsed * 1.8) * 0.08 - vx * 0.05;

  return { x: nextX, z, vx, stridePhase, yawOffset };
}

export function applySaglikHealthChange(
  health: number,
  lives: number,
  delta: number
): { health: number; lives: number; lifeLost: boolean; exhausted: boolean } {
  if (delta >= 0) {
    return {
      health: Math.min(100, Math.max(0, health + delta)),
      lives,
      lifeLost: false,
      exhausted: lives <= 0,
    };
  }
  const raw = health + delta;
  if (raw > 0) {
    return {
      health: raw,
      lives,
      lifeLost: false,
      exhausted: false,
    };
  }
  const nextLives = Math.max(0, lives - 1);
  return {
    health: nextLives > 0 ? 100 : 0,
    lives: nextLives,
    lifeLost: true,
    exhausted: nextLives <= 0,
  };
}

export interface DuaCardSpec {
  id: string;
  arabicTitle: string;
  turkishText: string;
  moral: string;
}

export const DUA_AND_GOOD_WORDS: DuaCardSpec[] = [
  {
    id: 'elhamdulillah',
    arabicTitle: 'الْحَمْدُ لِلَّهِ',
    turkishText: 'Elhamdülillah — Bizi helal ve güzel nimetlerle rızıklandıran Allah’a hamdolsun.',
    moral: 'Şükreden ve sağlığını koruyan çocuk her zaman güçlüdür!',
  },
  {
    id: 'bismillah',
    arabicTitle: 'بِسْمِ اللَّهِ',
    turkishText: 'Bismillahirrahmanirrahim — Her hayırlı işe ve yemeğe Allah’ın adıyla başlarım.',
    moral: 'Besmele ile başlanan her iş berekete dönüşür.',
  },
  {
    id: 'sifa',
    arabicTitle: 'الشَّافِي هُوَ اللَّهُ',
    turkishText: 'Şifa veren ancak Allah’tır; meyve, sebze ve su ile bedenimizi koruruz.',
    moral: 'Bedenimiz bize emanettir, ona iyi bakmak güzel bir ibadettir.',
  },
  {
    id: 'ebedua',
    arabicTitle: 'رَبِّ ارْحَمْهُمَا',
    turkishText: 'Rabbim! Beni küçükken şefkatle büyüten anneme ve babama merhamet eyle.',
    moral: 'Anne ve babanın duası hayatımızın en güzel hazinesidir.',
  },
  {
    id: 'salam',
    arabicTitle: 'السَّلَامُ عَلَيْكُمْ',
    turkishText: 'Güzel söz söylemek, gülümsemek ve paylaşmak kalpleri birleştirir.',
    moral: 'Hem bedenin hem kalbin iyilikle ışıldıyor!',
  },
];

export interface SurpriseGiftSpec {
  id: string;
  title: string;
  icon: string;
  description: string;
}

export const SURPRISE_GIFTS: SurpriseGiftSpec[] = [
  { id: 'kupa', title: 'Hayırlı Altın Kupa', icon: '🏆', description: 'Sağlıklı koşu parkurunun en parlak şampiyonluk kupası!' },
  { id: 'sepet', title: 'Bereket Meyve Sepeti', icon: '🧺', description: 'Elma, hurma, bal ve ceviz dolu şifa sepeti!' },
  { id: 'tac', title: 'Peygamber Gülleri Tacı', icon: '🌹', description: 'Güzel ahlak ve nezaketi simgeleyen gül rozeti!' },
  { id: 'madalya', title: 'Mekke Yıldızı Madalyası', icon: '🌟', description: 'Azim ve gayretle parkuru tamamlayanlara özel yıldız!' },
  { id: 'matara', title: 'Şifa Pınarı Matarası', icon: '💧', description: 'Su içmeyi hiç unutmayan sağlıklı sporcu hatırası!' },
  { id: 'pusula', title: 'İyilik Kaşifi Pusulası', icon: '🧭', description: 'Seni her zaman doğruya ve iyiliğe yönlendiren pusula!' },
];

const SAGLIK_REWARDS_KEY = 'iyilik_saglik_rewards_v1';

export function loadSaglikRewards(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAGLIK_REWARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSaglikReward(giftId: string): string[] {
  const existing = loadSaglikRewards();
  if (existing.includes(giftId)) return existing;
  const next = [...existing, giftId];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAGLIK_REWARDS_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}
