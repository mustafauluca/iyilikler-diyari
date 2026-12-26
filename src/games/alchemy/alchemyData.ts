/**
 * Endülüs Kaşifleri: 56 Öğeli İslam Altın Çağı Simya & Bilim Atölyesi
 * Pure Node-testable dataset & discovery engine.
 */

export type AlchemyGroup = 'base' | 'nature' | 'craft' | 'science';

export interface AlchemyItem {
  id: string;
  name: string;
  group: AlchemyGroup;
  scholar?: string;
  fact: string;
  accent: string;
  bgTint: string;
}

export interface AlchemyRecipe {
  a: string;
  b: string;
  result: string;
}

export const ALCHEMY_ITEMS: AlchemyItem[] = [
  // === 4 TEMEL UNSUR ===
  {
    id: 'su',
    name: 'Su',
    group: 'base',
    fact: 'Her canlıya hayat veren berrak su; şadırvanların ve bahçelerin kaynağıdır.',
    accent: '#0284C7',
    bgTint: '#E0F2FE',
  },
  {
    id: 'ates',
    name: 'Ateş',
    group: 'base',
    fact: 'Işık, sıcaklık ve madenleri eriten enerji kaynağı.',
    accent: '#EA580C',
    bgTint: '#FFEDD5',
  },
  {
    id: 'toprak',
    name: 'Toprak',
    group: 'base',
    fact: 'Tohumları besleyen, çini ve kerpicin ham maddesi bereketli toprak.',
    accent: '#92400E',
    bgTint: '#FEF3C7',
  },
  {
    id: 'hava',
    name: 'Hava',
    group: 'base',
    fact: 'Rüzgarları estiren, yelkenleri ve uçuş kanatlarını taşıyan nefes.',
    accent: '#0EA5E9',
    bgTint: '#F0F9FF',
  },

  // === GRUP A: DOĞA VE MADDELER (12 adet -> 16) ===
  {
    id: 'camur',
    name: 'Çamur',
    group: 'nature',
    fact: 'Su ve toprağın buluşmasıyla yoğrulan çömlek ve yapı harcı.',
    accent: '#78350F',
    bgTint: '#FDE68A',
  },
  {
    id: 'buhar',
    name: 'Buhar',
    group: 'nature',
    fact: 'Ateşle ısınan suyun göğe yükselen gücü; El-Cezeri ve Takiuyyiddin makinelerinde kullanıldı.',
    accent: '#64748B',
    bgTint: '#F1F5F9',
  },
  {
    id: 'ruzgar',
    name: 'Rüzgar',
    group: 'nature',
    fact: 'Havanın hareketiyle oluşan güç; yel değirmenlerini ve gemileri yürütür.',
    accent: '#0369A1',
    bgTint: '#E0F2FE',
  },
  {
    id: 'lav',
    name: 'Kor Ateş',
    group: 'nature',
    fact: 'Toprağın derinliklerinden gelen yoğun ısı ve eriyik kaya.',
    accent: '#DC2626',
    bgTint: '#FEE2E2',
  },
  {
    id: 'yagmur',
    name: 'Yağmur',
    group: 'nature',
    fact: 'Gökyüzünden inen rahmet damlaları; toprağı yeşertir.',
    accent: '#2563EB',
    bgTint: '#DBEAFE',
  },
  {
    id: 'tas',
    name: 'Taş',
    group: 'nature',
    fact: 'Soğuyan lavın sertleşmesiyle oluşan sağlam yapı taşı.',
    accent: '#475569',
    bgTint: '#E2E8F0',
  },
  {
    id: 'kum',
    name: 'Kum',
    group: 'nature',
    fact: 'Rüzgarın taşı ince ince oymasıyla oluşan çöl ve cam kumu.',
    accent: '#D97706',
    bgTint: '#FEF3C7',
  },
  {
    id: 'kerpic',
    name: 'Kerpiç Tuğla',
    group: 'nature',
    fact: 'Fırınlanmış çamurdan yapılan dayanıklı Endülüs yapı tuğlası.',
    accent: '#B45309',
    bgTint: '#FFEDD5',
  },
  {
    id: 'cam',
    name: 'Kristal Cam',
    group: 'nature',
    scholar: 'Abbas İbn Firnas',
    fact: 'İbn Firnas kumdan şeffaf kristal cam üretme yöntemini geliştirerek tarihe geçti.',
    accent: '#06B6D4',
    bgTint: '#CFFAFE',
  },
  {
    id: 'bitki',
    name: 'Fidan',
    group: 'nature',
    fact: 'Yağmurla buluşan topraktan filizlenen taze bitki.',
    accent: '#16A34A',
    bgTint: '#DCFCE7',
  },
  {
    id: 'agac',
    name: 'Ağaç',
    group: 'nature',
    fact: 'Gölgesiyle serinleten, odunu ve meyvesiyle şifa sunan ağaç.',
    accent: '#15803D',
    bgTint: '#DCFCE7',
  },
  {
    id: 'enerji',
    name: 'Kıvılcım',
    group: 'nature',
    fact: 'Ateş ve havanın buluşmasıyla ortaya çıkan parlak güç.',
    accent: '#EAB308',
    bgTint: '#FEF9C3',
  },

  // === GRUP B: ZANAAT VE GÜNLÜK YAŞAM (16 adet -> 32) ===
  {
    id: 'komur',
    name: 'Odun Kömürü',
    group: 'craft',
    fact: 'Yüksek ısı veren kömür; demiri çeliğe dönüştürmek için kullanıldı.',
    accent: '#334155',
    bgTint: '#E2E8F0',
  },
  {
    id: 'metal',
    name: 'Maden',
    group: 'craft',
    fact: 'Taşın ateşte eritilmesiyle elde edilen işlenebilir metal.',
    accent: '#475569',
    bgTint: '#F1F5F9',
  },
  {
    id: 'celik',
    name: 'Şam Çeliği',
    group: 'craft',
    fact: 'Dayanıklılığı ve ince desenleriyle dünyaca ünlü İslam metalurji sanatı.',
    accent: '#1E293B',
    bgTint: '#E2E8F0',
  },
  {
    id: 'hurma',
    name: 'Medine Hurması',
    group: 'craft',
    fact: 'Kumluk vahada yetişen bereketli ve enerji dolu hurma meyvesi.',
    accent: '#92400E',
    bgTint: '#FEF3C7',
  },
  {
    id: 'zeytin',
    name: 'Endülüs Zeytini',
    group: 'craft',
    fact: 'Kurtuba ve Gırnata bahçelerinin bereketli zeytin ağacı meyvesi.',
    accent: '#4D7C0F',
    bgTint: '#ECFCCB',
  },
  {
    id: 'zeytinyagi',
    name: 'Zeytinyağı',
    group: 'craft',
    fact: 'Taş değirmende sıkılan altın renkli yağ; hem şifa hem kandil yakıtıdır.',
    accent: '#CA8A04',
    bgTint: '#FEF9C3',
  },
  {
    id: 'kagit',
    name: 'Semerkant Kâğıdı',
    group: 'craft',
    fact: 'İslam dünyasında kurulan kâğıthanelerle bilgi tüm dünyaya yayıldı.',
    accent: '#B45309',
    bgTint: '#FFFBEB',
  },
  {
    id: 'murekkep',
    name: 'İs Mürekkebi',
    group: 'craft',
    fact: 'Yüzyıllarca solmayan doğal bitkisel ve kömür bazlı yazı mürekkebi.',
    accent: '#1E1B4B',
    bgTint: '#E0E7FF',
  },
  {
    id: 'kalem',
    name: 'Kamış Kalem',
    group: 'craft',
    fact: 'Hattatların ve bilim insanlarının kitap yazdığı özenle yontulmuş kalem.',
    accent: '#78350F',
    bgTint: '#FEF3C7',
  },
  {
    id: 'kitap',
    name: 'Yazma Kitap',
    group: 'craft',
    fact: 'Kâğıt ve mürekkebin buluşmasıyla doğan ilim hazinesi.',
    accent: '#1B4D3E',
    bgTint: '#D1FAE5',
  },
  {
    id: 'kandil',
    name: 'Yağ Kandili',
    group: 'craft',
    fact: 'Cam hazneli zeytinyağı kandili kütüphaneleri ve camileri aydınlatırdı.',
    accent: '#F59E0B',
    bgTint: '#FEF3C7',
  },
  {
    id: 'gulsuyu',
    name: 'Gül Suyu',
    group: 'craft',
    scholar: 'El-Kindi',
    fact: 'Damıtma yöntemiyle elde edilen ferahlatıcı gül esansı.',
    accent: '#E11D48',
    bgTint: '#FFE4E6',
  },
  {
    id: 'sabun',
    name: 'Doğal Sabun',
    group: 'craft',
    fact: 'Zeytinyağı ve sudan üretilen mis kokulu temizlik sabunu.',
    accent: '#059669',
    bgTint: '#D1FAE5',
  },
  {
    id: 'cini',
    name: 'Sırlı Çini',
    group: 'craft',
    fact: 'Cam sırrı ile fırınlanan rengârenk geometrik seramik sanatı.',
    accent: '#0284C7',
    bgTint: '#E0F2FE',
  },
  {
    id: 'kumas',
    name: 'Dokuma Kumaş',
    group: 'craft',
    fact: 'Bitki liflerinden dokunan hafif ve sağlam kumaş.',
    accent: '#7C3AED',
    bgTint: '#EDE9FE',
  },
  {
    id: 'miknatis',
    name: 'Mıknatıs İğne',
    group: 'craft',
    fact: 'Kuzeyi gösteren manyetik iğne; pusulanın kalbidir.',
    accent: '#DC2626',
    bgTint: '#FEE2E2',
  },

  // === GRUP C: ALTIN ÇAĞ BİLİM, SANAT VE KEŞİFLERİ (24 adet -> 56) ===
  {
    id: 'mercek',
    name: 'Optik Mercek',
    group: 'science',
    scholar: 'İbn-i Heysem',
    fact: 'Işığı kırıp büyüten mercek çalışmaları modern optik biliminin temelidir.',
    accent: '#0891B2',
    bgTint: '#CFFAFE',
  },
  {
    id: 'kamera_obscura',
    name: 'Karanlık Kutu',
    group: 'science',
    scholar: 'İbn-i Heysem',
    fact: 'Işığın düz yayıldığını kanıtlayan, fotoğraf makinesinin atası olan deney düzeneği.',
    accent: '#312E81',
    bgTint: '#E0E7FF',
  },
  {
    id: 'teleskop',
    name: 'Gök Dürbünü',
    group: 'science',
    fact: 'Yıldızları ve ayı yakından incelemeyi sağlayan mercekli gök aracı.',
    accent: '#1D4ED8',
    bgTint: '#DBEAFE',
  },
  {
    id: 'usturlab',
    name: 'Usturlab',
    group: 'science',
    scholar: 'Meryem el-Usturlabi',
    fact: 'Güneş ve yıldızların konumuna göre vakit ve yön hesaplayan gökyüzü bilgisayarı.',
    accent: '#B45309',
    bgTint: '#FEF3C7',
  },
  {
    id: 'rasathane',
    name: 'Rasathane',
    group: 'science',
    scholar: 'Uluğ Bey',
    fact: 'Gökyüzünü ve gezegen hareketlerini yıl boyu gözlemleyen bilim merkezi.',
    accent: '#1E3A8A',
    bgTint: '#DBEAFE',
  },
  {
    id: 'pusula',
    name: 'Denizci Pusulası',
    group: 'science',
    fact: 'Su içinde serbest dönen iğneyle okyanuslarda yön bulmayı sağlar.',
    accent: '#0369A1',
    bgTint: '#E0F2FE',
  },
  {
    id: 'su_carki',
    name: 'Su Çarkı',
    group: 'science',
    scholar: 'El-Cezeri',
    fact: 'Akan suyun enerjisini mekanik dönme hareketine çeviren düzenek.',
    accent: '#0284C7',
    bgTint: '#E0F2FE',
  },
  {
    id: 'fil_saati',
    name: 'Fil Saati',
    group: 'science',
    scholar: 'El-Cezeri',
    fact: 'Su düzenekli çalışan, her yarım saatte zili çalan ünlü mekanik saat.',
    accent: '#D97706',
    bgTint: '#FEF3C7',
  },
  {
    id: 'otomat',
    name: 'Su Otomatı',
    group: 'science',
    scholar: 'El-Cezeri',
    fact: 'Sibernetik ve robotiğin öncüsü El-Cezeri’nin kendi kendine çalışan su düzeneği.',
    accent: '#0F766E',
    bgTint: '#CCFBF1',
  },
  {
    id: 'kanat',
    name: 'Uçuş Kanadı',
    group: 'science',
    scholar: 'Abbas İbn Firnas',
    fact: 'Kuşların kanat yapısını inceleyerek kumaş ve ağaçtan tasarlanan ilk kanatlar.',
    accent: '#7C3AED',
    bgTint: '#F3E8FF',
  },
  {
    id: 'ucan_makine',
    name: 'Firnas Planörü',
    group: 'science',
    scholar: 'Abbas İbn Firnas',
    fact: 'Kurtuba’da gökyüzünde başarıyla süzülen tarihin ilk insanlı uçuş denemesi.',
    accent: '#4338CA',
    bgTint: '#E0E7FF',
  },
  {
    id: 'ansiklopedi',
    name: 'İlim Hazinesi',
    group: 'science',
    scholar: 'El-Biruni',
    fact: 'Coğrafyadan matematiğe bütün keşiflerin toplandığı büyük ansiklopedi.',
    accent: '#047857',
    bgTint: '#D1FAE5',
  },
  {
    id: 'beytulhikme',
    name: 'Beytülhikme',
    group: 'science',
    fact: 'Bilginlerin bir araya gelip eserler ürettiği görkemli bilgelik kütüphanesi.',
    accent: '#1B4D3E',
    bgTint: '#D1FAE5',
  },
  {
    id: 'harita',
    name: 'Dünya Haritası',
    group: 'science',
    scholar: 'El-İdrisi & Piri Reis',
    fact: 'Kıtaları, denizleri ve şehirleri büyük bir doğrulukla gösteren ünlü harita.',
    accent: '#B45309',
    bgTint: '#FEF3C7',
  },
  {
    id: 'yelkenli',
    name: 'Keşif Gemisi',
    group: 'science',
    fact: 'Pusula ve harita eşliğinde uzak denizlere ilim taşıyan Endülüs gemisi.',
    accent: '#0369A1',
    bgTint: '#E0F2FE',
  },
  {
    id: 'sifahane',
    name: 'Şifahane',
    group: 'science',
    fact: 'Hastaların temizlik, su sesi ve güzel kokularla iyileştirildiği şifa yurdu.',
    accent: '#059669',
    bgTint: '#D1FAE5',
  },
  {
    id: 'macun',
    name: 'Şifa Macunu',
    group: 'science',
    scholar: 'İbn-i Sina',
    fact: 'Hurma ve gül suyu gibi doğal bitkilerden hazırlanan şifalı karışım.',
    accent: '#BE123C',
    bgTint: '#FFE4E6',
  },
  {
    id: 'tip_kanunu',
    name: 'Tıp Kanunu',
    group: 'science',
    scholar: 'İbn-i Sina',
    fact: 'Yüzyıllarca tıp fakültelerinde okutulan El-Kanun fi’t-Tıb eseri.',
    accent: '#9F1239',
    bgTint: '#FFE4E6',
  },
  {
    id: 'kubbe',
    name: 'Selçuklu Kubbesi',
    group: 'science',
    fact: 'Sırlı çini ve kerpiçle örülen akustik ve zarif mimari kubbe.',
    accent: '#0284C7',
    bgTint: '#E0F2FE',
  },
  {
    id: 'elhamra',
    name: 'Elhamra Sarayı',
    group: 'science',
    fact: 'Endülüs’ün geometrik sanat ve ışık mühendisliği harikası sarayı.',
    accent: '#B45309',
    bgTint: '#FFEDD5',
  },
  {
    id: 'sadirvan',
    name: 'Avlu Şadırvanı',
    group: 'science',
    fact: 'Su mühendisliğiyle avluya huzur ve serinlik veren mermer çeşme.',
    accent: '#0284C7',
    bgTint: '#E0F2FE',
  },
  {
    id: 'pergel',
    name: 'Geometri Pergeli',
    group: 'science',
    fact: 'Kusursuz daireler ve yıldız motifleri çizen hassas çelik alet.',
    accent: '#334155',
    bgTint: '#E2E8F0',
  },
  {
    id: 'cebir',
    name: 'Cebir Kitabı',
    group: 'science',
    scholar: 'El-Harezmi',
    fact: 'Algoritma ve cebirin kurucusu Harezmi’nin matematik bilimine armağanı.',
    accent: '#4338CA',
    bgTint: '#E0E7FF',
  },
  {
    id: 'medrese',
    name: 'Kurtuba Bilim Merkezi',
    group: 'science',
    fact: 'Endülüs’te bilim, sanat ve kardeşliğin parladığı büyük akademi!',
    accent: '#D97706',
    bgTint: '#FEF3C7',
  },
];

export const ALCHEMY_RECIPES: AlchemyRecipe[] = [
  // Grup A (12)
  { a: 'su', b: 'toprak', result: 'camur' },
  { a: 'su', b: 'ates', result: 'buhar' },
  { a: 'hava', b: 'hava', result: 'ruzgar' },
  { a: 'ates', b: 'toprak', result: 'lav' },
  { a: 'su', b: 'hava', result: 'yagmur' },
  { a: 'lav', b: 'su', result: 'tas' },
  { a: 'tas', b: 'ruzgar', result: 'kum' },
  { a: 'camur', b: 'ates', result: 'kerpic' },
  { a: 'kum', b: 'ates', result: 'cam' },
  { a: 'toprak', b: 'yagmur', result: 'bitki' },
  { a: 'bitki', b: 'yagmur', result: 'agac' },
  { a: 'ates', b: 'hava', result: 'enerji' },

  // Grup B (16)
  { a: 'agac', b: 'ates', result: 'komur' },
  { a: 'tas', b: 'ates', result: 'metal' },
  { a: 'metal', b: 'komur', result: 'celik' },
  { a: 'agac', b: 'kum', result: 'hurma' },
  { a: 'agac', b: 'toprak', result: 'zeytin' },
  { a: 'zeytin', b: 'tas', result: 'zeytinyagi' },
  { a: 'bitki', b: 'su', result: 'kagit' },
  { a: 'komur', b: 'su', result: 'murekkep' },
  { a: 'bitki', b: 'metal', result: 'kalem' },
  { a: 'kagit', b: 'murekkep', result: 'kitap' },
  { a: 'cam', b: 'zeytinyagi', result: 'kandil' },
  { a: 'bitki', b: 'buhar', result: 'gulsuyu' },
  { a: 'zeytinyagi', b: 'su', result: 'sabun' },
  { a: 'kerpic', b: 'cam', result: 'cini' },
  { a: 'bitki', b: 'bitki', result: 'kumas' },
  { a: 'metal', b: 'enerji', result: 'miknatis' },

  // Grup C (24)
  { a: 'cam', b: 'cam', result: 'mercek' },
  { a: 'mercek', b: 'agac', result: 'kamera_obscura' },
  { a: 'mercek', b: 'metal', result: 'teleskop' },
  { a: 'metal', b: 'kandil', result: 'usturlab' },
  { a: 'teleskop', b: 'tas', result: 'rasathane' },
  { a: 'miknatis', b: 'su', result: 'pusula' },
  { a: 'metal', b: 'su', result: 'su_carki' },
  { a: 'su_carki', b: 'metal', result: 'fil_saati' },
  { a: 'su_carki', b: 'buhar', result: 'otomat' },
  { a: 'kumas', b: 'ruzgar', result: 'kanat' },
  { a: 'kanat', b: 'agac', result: 'ucan_makine' },
  { a: 'kagit', b: 'kitap', result: 'ansiklopedi' },
  { a: 'kitap', b: 'cini', result: 'beytulhikme' },
  { a: 'kagit', b: 'pusula', result: 'harita' },
  { a: 'agac', b: 'pusula', result: 'yelkenli' },
  { a: 'gulsuyu', b: 'sabun', result: 'sifahane' },
  { a: 'hurma', b: 'gulsuyu', result: 'macun' },
  { a: 'macun', b: 'kitap', result: 'tip_kanunu' },
  { a: 'cini', b: 'kerpic', result: 'kubbe' },
  { a: 'kubbe', b: 'mercek', result: 'elhamra' },
  { a: 'cini', b: 'su', result: 'sadirvan' },
  { a: 'celik', b: 'kalem', result: 'pergel' },
  { a: 'pergel', b: 'kagit', result: 'cebir' },
  { a: 'elhamra', b: 'sadirvan', result: 'medrese' },
];

export const BASE_ALCHEMY_IDS = ['su', 'ates', 'toprak', 'hava'];

const RECIPE_MAP = new Map<string, string>();
for (const r of ALCHEMY_RECIPES) {
  const key = [r.a, r.b].sort().join('::');
  RECIPE_MAP.set(key, r.result);
}

const ITEM_MAP = new Map<string, AlchemyItem>(ALCHEMY_ITEMS.map((it) => [it.id, it]));

export function getAlchemyItemById(id: string): AlchemyItem | undefined {
  return ITEM_MAP.get(id);
}

export function tryCombineAlchemy(idA: string, idB: string): AlchemyItem | null {
  const key = [idA, idB].sort().join('::');
  const resId = RECIPE_MAP.get(key);
  if (!resId) return null;
  return ITEM_MAP.get(resId) ?? null;
}

export function findHintPair(discoveredIds: Iterable<string>): { a: AlchemyItem; b: AlchemyItem; result: AlchemyItem } | null {
  const unlocked = new Set(discoveredIds);
  for (const r of ALCHEMY_RECIPES) {
    if (unlocked.has(r.a) && unlocked.has(r.b) && !unlocked.has(r.result)) {
      const a = ITEM_MAP.get(r.a);
      const b = ITEM_MAP.get(r.b);
      const result = ITEM_MAP.get(r.result);
      if (a && b && result) return { a, b, result };
    }
  }
  return null;
}

export function getAlchemyMilestoneLevel(discoveredCount: number): number {
  const thresholds = [8, 14, 20, 26, 32, 38, 44, 49, 53, 56];
  let lv = 0;
  for (let i = 0; i < thresholds.length; i++) {
    if (discoveredCount >= thresholds[i]) lv = i + 1;
  }
  return lv;
}

const STORAGE_KEY = 'iyilik_endulus_alchemy_v1';

export function loadDiscoveredIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [...BASE_ALCHEMY_IDS];
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...BASE_ALCHEMY_IDS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...BASE_ALCHEMY_IDS];
    const valid = new Set(BASE_ALCHEMY_IDS);
    for (const id of parsed) {
      if (typeof id === 'string' && ITEM_MAP.has(id)) valid.add(id);
    }
    return Array.from(valid);
  } catch {
    return [...BASE_ALCHEMY_IDS];
  }
}

export function saveDiscoveredIds(ids: Iterable<string>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const valid = new Set(BASE_ALCHEMY_IDS);
    for (const id of ids) {
      if (ITEM_MAP.has(id)) valid.add(id);
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(valid)));
  } catch {
    // ignore storage quota errors
  }
}
