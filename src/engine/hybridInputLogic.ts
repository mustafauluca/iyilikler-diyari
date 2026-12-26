export type PortalCategory = 'all' | 'tarih' | 'kultur' | '3d';

export type GameEngineId =
  | '01_hicret'
  | '02_muezza'
  | '03_kitmir'
  | '04_abdest'
  | '05_zeka'
  | '06_sartlar'
  | 'arcade_ebabil'
  | 'arcade_sahi_topu'
  | 'arcade_bedir'
  | 'arcade_uhud'
  | 'arcade_mekke_fethi'
  | 'arcade_tavaf_yardimcisi'
  | 'arcade_kizildeniz'
  | 'arcade_yunus'
  | 'arcade_medine_postacisi'
  | 'arcade_endulus'
  | 'arcade_beytulhikme'
  | 'arcade_vaha'
  | 'arcade_hezarfen'
  | 'arcade_cini_cezeri'
  | 'arcade_kedi_sudoku'
  | 'arcade_harf_bublet'
  | 'arcade_kelime_avcisi'
  | 'arcade_blok_mozaik'
  | 'tavaf_macerasi'
  | 'saglikli_kosu';

export interface PortalGameMeta {
  id: GameEngineId;
  slug: string;
  orderLabel: string;
  category: Exclude<PortalCategory, 'all'>;
  categoryLabel: string;
  genreLabel: string;
  title: string;
  subtitle: string;
  icon: string;
  desc: string;
  actionLabel: string;
  specialLabel: string;
  accentGradient: string;
  coverKey: string;
  isFlagship?: boolean;
}

export interface JoystickVector {
  x: number; // -1..1
  y: number; // -1..1 (positive down in screen coords, negative up)
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  magnitude: number;
}

/**
 * Computes normalized analog joystick vector and 4-way digital flags
 * from pointer delta relative to joystick center.
 * Uses a PUBG-grade snappy curve (low deadzone + responsive sub-linear ramp)
 * so short thumb flicks register immediately without sluggish lag.
 */
export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number = 32,
  deadzone: number = 0.05
): JoystickVector {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || maxRadius <= 0) {
    return { x: 0, y: 0, up: false, down: false, left: false, right: false, magnitude: 0 };
  }
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 0.001) {
    return { x: 0, y: 0, up: false, down: false, left: false, right: false, magnitude: 0 };
  }
  const clamped = Math.min(dist, maxRadius);
  const normMag = clamped / maxRadius;
  if (normMag < deadzone) {
    return { x: 0, y: 0, up: false, down: false, left: false, right: false, magnitude: 0 };
  }
  const adjusted = Math.max(0, Math.min(1, (normMag - deadzone) / Math.max(0.01, 1 - deadzone)));
  // Sub-linear snappy curve (PUBG-style fast initial acceleration while staying smooth)
  const curved = Math.min(1, Math.pow(adjusted, 0.65));
  const ux = dx / dist;
  const uy = dy / dist;
  const x = Math.max(-1, Math.min(1, ux * curved));
  const y = Math.max(-1, Math.min(1, uy * curved));
  const dirThresh = 0.22;
  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    up: y < -dirThresh,
    down: y > dirThresh,
    left: x < -dirThresh,
    right: x > dirThresh,
    magnitude: Number(curved.toFixed(4)),
  };
}

/**
 * Pure helper for direct screen touch steering outside the virtual joystick.
 * Converts drag delta from touch anchor into a responsive directional vector.
 */
export function computeCanvasTouchVector(
  dx: number,
  dy: number,
  maxRadius: number = 36
): JoystickVector {
  return computeJoystickVector(dx, dy, maxRadius, 0.08);
}

/**
 * Protects against accidental game exit when a game is running in fullscreen.
 * Single tap on Back/Exit warns the user to exit fullscreen via the top-right
 * Fullscreen button (or confirm with a second tap within 3.5 seconds).
 */
export function evaluateBackExitAttempt(opts: {
  isFullscreen: boolean;
  nowMs: number;
  pendingUntilMs: number;
}): { shouldExitGame: boolean; nextPendingUntilMs: number; showWarning: boolean } {
  if (!opts.isFullscreen) {
    return { shouldExitGame: true, nextPendingUntilMs: 0, showWarning: false };
  }
  if (opts.nowMs < opts.pendingUntilMs) {
    return { shouldExitGame: true, nextPendingUntilMs: 0, showWarning: false };
  }
  return {
    shouldExitGame: false,
    nextPendingUntilMs: opts.nowMs + 3500,
    showWarning: true,
  };
}

/**
 * Converts DeviceOrientation beta/gamma angles (relative to neutral calibration)
 * into normalized -1..1 steering axes for experimental gyroscope play.
 */
export function computeGyroTiltVector(opts: {
  betaDeg: number | null;
  gammaDeg: number | null;
  refBetaDeg: number;
  refGammaDeg: number;
  deadzoneDeg?: number;
  maxTiltDeg?: number;
}): { x: number; y: number } {
  const { betaDeg, gammaDeg, refBetaDeg, refGammaDeg, deadzoneDeg = 5.5, maxTiltDeg = 26 } = opts;
  if (betaDeg === null || gammaDeg === null || !Number.isFinite(betaDeg) || !Number.isFinite(gammaDeg)) {
    return { x: 0, y: 0 };
  }
  const mapAxis = (delta: number): number => {
    const abs = Math.abs(delta);
    if (abs <= deadzoneDeg) return 0;
    const norm = Math.min(1, (abs - deadzoneDeg) / Math.max(1, maxTiltDeg - deadzoneDeg));
    const curved = Math.pow(norm, 0.8);
    return Number((Math.sign(delta) * curved).toFixed(4));
  };
  const dGamma = gammaDeg - refGammaDeg;
  const dBeta = betaDeg - refBetaDeg;
  return {
    x: mapAxis(dGamma),
    y: mapAxis(dBeta),
  };
}

/**
 * Detects an intentional device shake impulse from accelerometer values with cooldown.
 */
export function detectShakeImpulse(opts: {
  ax: number;
  ay: number;
  az: number;
  includesGravity?: boolean;
  threshold?: number;
  nowMs: number;
  lastTriggerMs: number;
  cooldownMs?: number;
}): { triggered: boolean; magnitude: number } {
  const {
    ax,
    ay,
    az,
    includesGravity = false,
    threshold = 13.5,
    nowMs,
    lastTriggerMs,
    cooldownMs = 1100,
  } = opts;
  if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)) {
    return { triggered: false, magnitude: 0 };
  }
  const rawMag = Math.sqrt(ax * ax + ay * ay + az * az);
  const netMag = includesGravity ? Math.abs(rawMag - 9.81) : rawMag;
  const triggered = netMag >= threshold && nowMs - lastTriggerMs >= cooldownMs;
  return { triggered, magnitude: Number(netMag.toFixed(2)) };
}

/**
 * Determines whether on-screen touch joystick & dual action buttons should render.
 * Hidden automatically when playing on desktop with keyboard; visible on touch/mobile/tablet
 * or when user explicitly enables touch controls via HUD toggle.
 */
export function isTouchOverlayVisible(opts: {
  isTouchDevice: boolean;
  lastInputWasKeyboard: boolean;
  manualOverride: boolean | null;
}): boolean {
  if (opts.manualOverride !== null) {
    return opts.manualOverride;
  }
  if (!opts.isTouchDevice) return false;
  return !opts.lastInputWasKeyboard;
}

export function stepSpecialCharge(current: number, delta: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(delta)) return 0;
  return Math.max(0, Math.min(100, Math.round(current + delta)));
}

/**
 * Smoothly increments a displayed HUD/modal score toward its target value
 * so points visibly count upward instead of jumping abruptly.
 */
export function stepRollingScore(displayed: number, target: number, dt: number): number {
  if (!Number.isFinite(displayed) || !Number.isFinite(target)) return 0;
  const cleanTarget = Math.max(0, Math.round(target));
  const cleanDisplayed = Math.max(0, displayed);
  if (cleanDisplayed >= cleanTarget) return cleanTarget;
  const diff = cleanTarget - cleanDisplayed;
  const rate = Math.max(45, diff * 6.5);
  const step = Math.max(1, Math.ceil(rate * Math.max(0.016, dt)));
  return Math.min(cleanTarget, cleanDisplayed + step);
}

/**
 * Converts a desktop mouse cursor position relative to an entity/anchor
 * into a smooth -1..1 directional steering vector with deadzone.
 */
export function computeMouseSteerVector(
  pointerX: number,
  pointerY: number,
  anchorX: number,
  anchorY: number,
  deadzonePx: number = 14,
  maxDistPx: number = 120
): JoystickVector {
  if (
    !Number.isFinite(pointerX) ||
    !Number.isFinite(pointerY) ||
    !Number.isFinite(anchorX) ||
    !Number.isFinite(anchorY)
  ) {
    return { x: 0, y: 0, up: false, down: false, left: false, right: false, magnitude: 0 };
  }
  const dx = pointerX - anchorX;
  const dy = pointerY - anchorY;
  const dist = Math.hypot(dx, dy);
  if (dist <= deadzonePx) {
    return { x: 0, y: 0, up: false, down: false, left: false, right: false, magnitude: 0 };
  }
  const norm = Math.min(1, (dist - deadzonePx) / Math.max(1, maxDistPx - deadzonePx));
  const ux = dx / dist;
  const uy = dy / dist;
  const x = Number((ux * norm).toFixed(4));
  const y = Number((uy * norm).toFixed(4));
  return {
    x,
    y,
    up: y < -0.22,
    down: y > 0.22,
    left: x < -0.22,
    right: x > 0.22,
    magnitude: Number(norm.toFixed(4)),
  };
}

export const PORTAL_GAMES_CATALOG: PortalGameMeta[] = [
  // BÖLÜM A: İSLAM TARİHİ VE PEYGAMBER KISSALARI SERİSİ (1-8)
  {
    id: 'arcade_ebabil',
    slug: 'ebabil',
    orderLabel: '01 · Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: 'Dikey Uçuş Savunma',
    title: 'Ebabil: Kabe Muhafızları',
    subtitle: 'Mekke Gökyüzünde Nur Filosu',
    icon: '🐦',
    desc: 'Bulutlar arasında Ebabil kuşunu yönlendir, Nur Halkalarıyla filoyu büyüt, pişmiş taşlarla Kabe yolunu savun!',
    actionLabel: 'Siccil Bırak',
    specialLabel: 'Dua Parşömeni',
    accentGradient: 'from-[#1B4D3E] via-[#12372C] to-[#121316]',
    coverKey: 'cover_ebabil',
    isFlagship: true,
  },
  {
    id: 'arcade_sahi_topu',
    slug: 'sahi-topu',
    orderLabel: '02 · Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: 'Fizik & Kuşatma',
    title: 'Şahi Topu: İstanbul’un Fethi',
    subtitle: 'Boğaziçi Sırtları & Haliç Kadırgaları',
    icon: '💣',
    desc: 'Açı ve barut gücünü ayarla, taş güllelerle sur barikatlarını yık, gemileri Haliç’e indir ve sancak dik!',
    actionLabel: 'Ateşle',
    specialLabel: 'Mehter Ateşi',
    accentGradient: 'from-[#7C2D12] via-[#3F1D14] to-[#121316]',
    coverKey: 'cover_sahi_topu',
    isFlagship: true,
  },
  {
    id: 'arcade_bedir',
    slug: 'bedir',
    orderLabel: '03 · Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: 'Kalkan Stratejisi',
    title: 'Bedir: Kum Fırtınası ve Kalkan',
    subtitle: 'Bedir Kuyuları & Bereket Yağmuru',
    icon: '🛡️',
    desc: 'Su kuyularını kalkan duvarıyla koru, gelen okları geri sektir, Bereket Yağmuru ile rüzgar desteği çağır!',
    actionLabel: 'Kalkan Kur',
    specialLabel: 'Bereket Yağmuru',
    accentGradient: 'from-[#854D0E] via-[#3D2A10] to-[#121316]',
    coverKey: './covers/bedir.svg',
  },
  {
    id: 'arcade_uhud',
    slug: 'uhud',
    orderLabel: '04 · Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: 'Tepe Savunma & Nişan',
    title: 'Uhud: Okçular Tepesi Muhafızı',
    subtitle: 'Ayneyn Tepesi Gözcü Kulesi',
    icon: '🏹',
    desc: 'Tepeden ayrılmadan görüş açını ayarla, kalkan hedeflerini isabetle vurup geçidi koru!',
    actionLabel: 'Ok At',
    specialLabel: 'Altın Ok Yağmuru',
    accentGradient: 'from-[#4D3B1B] via-[#2B2314] to-[#121316]',
    coverKey: './covers/uhud.svg',
  },
  {
    id: 'arcade_mekke_fethi',
    slug: 'mekke-fethi',
    orderLabel: '05 · 3D Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: '3D İlerlemeli Koşu',
    title: 'Mekke’nin Fethi: Barış Yürüyüşü 3D',
    subtitle: '4 Bölgeden Kâbe Avlusuna',
    icon: '🕊️',
    desc: '+2 / ×2 bereket kapılarından geçerek kervanı büyüt ve hızlan, barikatlardan zıplayıp Genel Af Sancağı ile Kâbe avlusuna ulaş!',
    actionLabel: 'Zıpla / Yol Aç',
    specialLabel: 'Genel Af Sancağı',
    accentGradient: 'from-[#166534] via-[#134227] to-[#121316]',
    coverKey: 'cover_mekke_fethi',
    isFlagship: true,
  },
  {
    id: 'arcade_tavaf_yardimcisi',
    slug: 'tavaf-yardimcisi',
    orderLabel: '06 · 3D Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: '3D Keşif & İkram',
    title: 'Kâbe ve Çevresi 3D Gezgin',
    subtitle: 'Harem-i Şerif Noktaları, Dualar & Sürpriz Hediyeler',
    icon: '🕋',
    desc: 'Kâbe, Hacerü’l-Esved, Makam-ı İbrahim, Hicr-i İsmail ve Zemzem’i 3D gez; dua kartları, hurma ve sürpriz hediyeler topla!',
    actionLabel: 'İncele / Topla',
    specialLabel: 'Huzur Nuru',
    accentGradient: 'from-[#0F766E] via-[#134E4A] to-[#121316]',
    coverKey: './covers/tavaf-yardimcisi.svg',
    isFlagship: true,
  },
  {
    id: 'arcade_kizildeniz',
    slug: 'kizildeniz',
    orderLabel: '07 · Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: 'Hız & Kaçış',
    title: 'Kızıldeniz Yolculuğu: Asa Mucizesi',
    subtitle: 'İkiye Yarılan Deniz Geçidi',
    icon: '🌊',
    desc: 'Yüksek su duvarları arasındaki kum yolda kayalardan sıyrıl, balıkları topla, Asa ile Dalga göndererek karşı kıyıya var!',
    actionLabel: 'Asa Dalga',
    specialLabel: 'Işık Köprüsü',
    accentGradient: 'from-[#0369A1] via-[#0C4A6E] to-[#121316]',
    coverKey: './covers/kizildeniz.svg',
  },
  {
    id: 'arcade_yunus',
    slug: 'yunus',
    orderLabel: '08 · Tarih',
    category: 'tarih',
    categoryLabel: 'İslam Tarihi & Kıssalar',
    genreLabel: 'Deniz Altı Macera',
    title: 'Yunus’un Deniz Yolculuğu',
    subtitle: 'Mercan Tünelleri & İnci Kalkanı',
    icon: '🐋',
    desc: 'Minik balıkla mercan mağaralarında yüz, Hız Baloncuğu ile engellerden kaç, İncileri toplayıp sahile ulaş!',
    actionLabel: 'Hız Baloncuğu',
    specialLabel: 'Işık Parıltısı',
    accentGradient: 'from-[#0E7490] via-[#164E63] to-[#121316]',
    coverKey: './covers/yunus.svg',
    isFlagship: true,
  },

  // BÖLÜM B: İSLAM KÜLTÜRÜ, BİLİM VE COĞRAFYA SERİSİ (9-14)
  {
    id: 'arcade_medine_postacisi',
    slug: 'medine-postacisi',
    orderLabel: '09 · Kültür',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Mario Tarzı Platform',
    title: 'Medine Postacısı: Zeyd',
    subtitle: 'Platformlar, Evlere Zıplama & Emanet Teslimi',
    icon: '📜',
    desc: 'Medine sokaklarında platformlardan zıpla, soru bloklarına ve evlerin kapılarına zıplayarak vurup emanetleri teslim et!',
    actionLabel: 'Zıpla / Vur',
    specialLabel: 'Selamun Aleyküm',
    accentGradient: 'from-[#B45309] via-[#78350F] to-[#121316]',
    coverKey: './covers/medine-postacisi.svg',
  },
  {
    id: 'arcade_endulus',
    slug: 'endulus',
    orderLabel: '10 · Bilim',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'İslam Altın Çağı Simya',
    title: 'Endülüs Kaşifleri: Simya Atölyesi',
    subtitle: '4 Elementten 56 Tarihi İcat',
    icon: '⚗️',
    desc: 'Su, Ateş, Toprak ve Havayı birleştirerek Usturlab, Elhamra, Kâğıt, Cebir ve Robotik dâhil 56 İslam medeniyeti icadını keşfet!',
    actionLabel: 'Birleştir',
    specialLabel: 'İpucu',
    accentGradient: 'from-[#9A3412] via-[#431407] to-[#121316]',
    coverKey: './covers/endulus.svg',
  },
  {
    id: 'arcade_beytulhikme',
    slug: 'beytulhikme',
    orderLabel: '11 · Bilim',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Labirent Macera',
    title: 'Beytülhikme Muhafızı',
    subtitle: 'Bağdat Bilgelik Evi Kütüphanesi',
    icon: '📚',
    desc: 'Raflar arasında el yazması sayfaları topla, Kandil yakarak kitap kurtlarını rengarenk kelebeklere dönüştür!',
    actionLabel: 'Kandil Flaş',
    specialLabel: 'Bilgelik Nuru',
    accentGradient: 'from-[#4338CA] via-[#1E1B4B] to-[#121316]',
    coverKey: './covers/beytulhikme.svg',
  },
  {
    id: 'arcade_vaha',
    slug: 'vaha',
    orderLabel: '12 · İlim',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Elif-Ba Hafıza Kartları',
    title: 'Elif-Ba Hafıza Vahası',
    subtitle: 'Büyük Arapça Harfleri Sesli Eşleştir',
    icon: '🌴',
    desc: 'Büyük Elif-Ba harf kartlarını sesleriyle eşleştir, gizli tuzaklardan kaçın ve vahayı ilimle yeşert!',
    actionLabel: 'Kart Aç',
    specialLabel: 'Hafıza Nuru',
    accentGradient: 'from-[#15803D] via-[#14532D] to-[#121316]',
    coverKey: './covers/vaha.svg',
  },
  {
    id: 'arcade_hezarfen',
    slug: 'hezarfen',
    orderLabel: '13 · Bilim',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Çatı Platformu',
    title: 'Hezarfen’in Kanatları',
    subtitle: 'Galata Kulesi’nden Üsküdar’a',
    icon: '🪽',
    desc: 'İstanbul çatılarından zıpla, rüzgar akımlarında kanat açıp süzül, gül yapraklarıyla uçuşunu uzat!',
    actionLabel: 'Zıpla / Süzül',
    specialLabel: 'Lodos Yükselişi',
    accentGradient: 'from-[#1D4ED8] via-[#1E3A8A] to-[#121316]',
    coverKey: './covers/hezarfen.svg',
  },
  {
    id: 'arcade_cini_cezeri',
    slug: 'cini-cezeri',
    orderLabel: '14 · Sanat',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Çini & Dişli Bulmaca',
    title: 'Çini Ustası & El-Cezeri Atölyesi',
    subtitle: 'İznik Yıldızları & Fil Saati',
    icon: '⚙️',
    desc: 'Geometrik Selçuklu yıldız çinilerini tamamla ve El-Cezeri’nin su çarkı dişlilerini döndür!',
    actionLabel: 'Döndür / Yerleştir',
    specialLabel: 'Altın Çark',
    accentGradient: 'from-[#0F766E] via-[#1E293B] to-[#121316]',
    coverKey: './covers/cini-cezeri.svg',
  },
  {
    id: 'arcade_kedi_sudoku',
    slug: 'kedi-sudoku',
    orderLabel: '15 · Zekâ',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: '9×9 Normal Kedi Sudoku',
    title: 'Müezzâ Kedi Sudoku',
    subtitle: '9×9 Normal Sudoku & Kalem Notları',
    icon: '🐱',
    desc: 'Sevimli kedi Müezzâ eşliğinde klasik 9×9 Sudoku çöz; satır, sütun ve 3×3 kutuları 1–9 arası sayılarla tamamla!',
    actionLabel: 'Rakam Koy',
    specialLabel: 'İpucu Patisi',
    accentGradient: 'from-[#1B4D3E] via-[#12372C] to-[#121316]',
    coverKey: './covers/kedi-sudoku.svg',
  },
  {
    id: 'arcade_harf_bublet',
    slug: 'harf-bublet',
    orderLabel: '16 · Elif-Ba',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Elif-Ba Baloncuk Atıcı',
    title: 'Harf Bublet: Elif-Ba Baloncuk',
    subtitle: 'Renkli Harf Baloncukları Eşleştir',
    icon: '🫧',
    desc: 'Aynı Arapça harf ve renkteki baloncukları 3’lü gruplar halinde patlat, düşen baloncuklardan ekstra puan topla!',
    actionLabel: 'Baloncuk At',
    specialLabel: 'Nur Patlaması',
    accentGradient: 'from-[#0F766E] via-[#115E59] to-[#121316]',
    coverKey: './covers/harf-bublet.svg',
  },
  {
    id: 'arcade_kelime_avcisi',
    slug: 'kelime-avcisi',
    orderLabel: '17 · Kelime',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: 'Türkçe & İslami Kelime Avı',
    title: 'İyilik Kelime Bulmaca',
    subtitle: 'Harf Panosunda Gizli Değerleri Bul',
    icon: '🔤',
    desc: 'Sevgi, sabır, şükür, hicret ve adalet gibi güzel kelimeleri 8 yönlü harf tablosunda sürükleyerek keşfet!',
    actionLabel: 'Kelime Seç',
    specialLabel: 'Baş Harf İpucu',
    accentGradient: 'from-[#854D0E] via-[#452708] to-[#121316]',
    coverKey: './covers/kelime-avcisi.svg',
  },
  {
    id: 'arcade_blok_mozaik',
    slug: 'blok-mozaik',
    orderLabel: '18 · Zekâ',
    category: 'kultur',
    categoryLabel: 'Kültür, Bilim & Coğrafya',
    genreLabel: '10×10 Mozaik Blok Bulmaca',
    title: 'Yıldız Blok Bulmaca',
    subtitle: '10×10 Çini Blokları Yerleştir',
    icon: '🧩',
    desc: 'Renkli çini blokları 10×10 panoya yerleştir; tam satır veya sütunları doldurup patlatarak yüksek puana ulaş!',
    actionLabel: 'Blok Koy',
    specialLabel: 'Merkez Açıcı',
    accentGradient: 'from-[#0D9488] via-[#134E4A] to-[#121316]',
    coverKey: './covers/blok-mozaik.svg',
  },

  // BÖLÜM C: 3D MEDRESE & ELİF-BA DÜNYASI (Mevcut 6 Benzersiz 3D Sahne)
  {
    id: '01_hicret',
    slug: '01_hicret',
    orderLabel: '15 · 3D',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: 'Low-Poly 3D Macera',
    title: 'Hicret: İyilik Kervanı 3D',
    subtitle: '4 Aşamalı Çöl ve Sevr Macerası',
    icon: '🐪',
    desc: 'Develeri birbirine bağla, gözcülerden saklan, Sevr mağarasında örümcek ve güvercinlere yardım edip Medine’ye var!',
    actionLabel: 'Etkileşim',
    specialLabel: 'Kervan Işığı',
    accentGradient: 'from-[#1B4D3E] via-[#12352B] to-[#121316]',
    coverKey: 'cover_hicret',
  },
  {
    id: '02_muezza',
    slug: '02_muezza',
    orderLabel: '16 · 3D',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D Elif-Ba Avlusu',
    title: 'Müezzâ ile Elif-Ba Avlusu 3D',
    subtitle: 'Kedi Dostunla Arapça Harf Keşfi',
    icon: '🐱',
    desc: 'Sevimli kedi Müezzâ durduğunda etrafında koşar; yumakların arasından doğru Arapça harf anıtını bul!',
    actionLabel: 'Harf Seç',
    specialLabel: 'Harfi Dinle',
    accentGradient: 'from-[#1B4D3E] via-[#0F2F26] to-[#121316]',
    coverKey: './covers/02_muezza.svg',
  },
  {
    id: '03_kitmir',
    slug: '03_kitmir',
    orderLabel: '17 · 3D',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D Dua Vahası',
    title: 'Kıtmir ile Dua Vahası 3D',
    subtitle: 'Sadık Dostunla Günlük Dualar',
    icon: '🐶',
    desc: 'Kıtmir kemik engellerinden zıplayıp kuyruk sallar; yemek, şükür ve evden çıkış dua taşlarını sırayla topla!',
    actionLabel: 'Dua Taşı Al',
    specialLabel: 'Dua Dinle',
    accentGradient: 'from-[#2B4138] via-[#1B4D3E] to-[#121316]',
    coverKey: './covers/03_kitmir.svg',
  },
  {
    id: '04_abdest',
    slug: '04_abdest',
    orderLabel: '18 · 3D',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D İbadet Avlusu',
    title: 'Şadırvan Abdest Macerası 3D',
    subtitle: 'Sekizgen Şadırvan & 9 Adım',
    icon: '💧',
    desc: 'Sekizgen mermer şadırvan etrafında niyetten ayaklara kadar 9 abdest adımını sırayla tamamla!',
    actionLabel: 'Su Dök',
    specialLabel: 'Adım Işığı',
    accentGradient: 'from-[#155E63] via-[#1B4D3E] to-[#121316]',
    coverKey: './covers/04_abdest.svg',
  },
  {
    id: '05_zeka',
    slug: '05_zeka',
    orderLabel: '19 · 3D',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D Hafıza Tapınağı',
    title: 'İslami Hafıza Avlusu 3D',
    subtitle: 'Dönen 3D Taş Tablet Eşleştirme',
    icon: '🧠',
    desc: 'Avludaki 12 dönen taş tablete yaklaş veya dokunarak gizli harf ve İslami sembol çiftlerini eşleştir!',
    actionLabel: 'Tableti Çevir',
    specialLabel: 'Kısa İpucu',
    accentGradient: 'from-[#263849] via-[#1B4D3E] to-[#121316]',
    coverKey: './covers/05_zeka.svg',
  },
  {
    id: '06_sartlar',
    slug: '06_sartlar',
    orderLabel: '20 · 3D',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D Kubbe Bahçesi',
    title: 'İslam & İman Bahçesi 3D',
    subtitle: 'Altın Kubbe Şart Sütunları',
    icon: '🕌',
    desc: 'Altın kubbeli bahçedeki tüm İslam ve İman şartı sütunlarını ziyaret edip nur kristallerini aydınlat!',
    actionLabel: 'Sütunu Yak',
    specialLabel: 'Nur Kristali',
    accentGradient: 'from-[#1B4D3E] via-[#18392B] to-[#121316]',
    coverKey: './covers/06_sartlar.svg',
  },
  {
    id: 'tavaf_macerasi',
    slug: 'tavaf-macerasi',
    orderLabel: '21 · 3D Dev Oyun',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D Kalabalık & İlim',
    title: 'Tavaf Macerası 3D: İlim Halkası',
    subtitle: 'Sakin Avludan Büyüyen Tavafa',
    icon: '🕋',
    desc: 'Başlangıçta sakin Kâbe avlusunda bekleyen grupların sorularını çöz, saat yönünün tersine tavaf halkasını büyüt!',
    actionLabel: 'Grup Seç',
    specialLabel: 'İpucu / Sesli Oku',
    accentGradient: 'from-[#0F766E] via-[#1B4D3E] to-[#121316]',
    coverKey: 'cover_tavaf_macerasi',
    isFlagship: true,
  },
  {
    id: 'saglikli_kosu',
    slug: 'saglikli-kosu',
    orderLabel: '22 · 3D Koşu',
    category: '3d',
    categoryLabel: '3D Medrese Dünyası',
    genreLabel: '3D Şeritli Koşu',
    title: 'Sağlıklı Koşu: İyilik ve Şifa 3D',
    subtitle: 'Elma, Spor & Şifa Parkuru',
    icon: '🥗',
    desc: 'Meyve, sebze, su ve sporla hızlan! Fazla şeker ve abur cuburdan kaçarak arkadan yetişen Doktordan önce Şifa Meydanı’na var!',
    actionLabel: 'Zıpla',
    specialLabel: 'Şifa Kalkanı',
    accentGradient: 'from-[#15803D] via-[#0F766E] to-[#121316]',
    coverKey: 'cover_saglikli_kosu',
    isFlagship: true,
  },
];
