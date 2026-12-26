export type GameAudioStyle = 'calm' | 'cheerful' | 'epic' | 'mystic' | 'focus';

export type PortalThemeMode = 'acik' | 'koyu' | 'mushaf';

export interface GameAudioTrackConfig {
  enabled: boolean;
  volume: number; // 0..1
  style: GameAudioStyle;
}

export interface GameAudioCatalogItem {
  slug: string;
  engineId: string;
  title: string;
  icon: string;
  category: 'tarih' | 'kultur' | '3d';
  defaultStyle: GameAudioStyle;
}

export const GAME_AUDIO_STYLE_OPTIONS: Array<{
  value: GameAudioStyle;
  label: string;
  desc: string;
}> = [
  { value: 'calm', label: 'Sakin', desc: 'Yumuşak ney ve dingin aralıklar' },
  { value: 'cheerful', label: 'Neşeli', desc: 'Canlı ve pozitif ritimli melodi' },
  { value: 'epic', label: 'Destansı', desc: 'Tarihi yürüyüş ve mehter dörtlüleri' },
  { value: 'mystic', label: 'Tasavvufi', desc: 'Huzurlu Hicaz / Rast makamı tınısı' },
  { value: 'focus', label: 'Odak', desc: 'Zekâ ve hafıza için berrak kalimba' },
];

export const PORTAL_THEME_OPTIONS: Array<{
  id: PortalThemeMode;
  label: string;
  shortLabel: string;
  desc: string;
  emoji: string;
}> = [
  {
    id: 'acik',
    label: 'Açık Tema',
    shortLabel: 'Açık',
    desc: 'Ferah fildişi ve zümrüt eğitim arayüzü',
    emoji: '☀️',
  },
  {
    id: 'koyu',
    label: 'Koyu Tema',
    shortLabel: 'Koyu',
    desc: 'Göz yormayan gece abanoz & altın görünüm',
    emoji: '🌙',
  },
  {
    id: 'mushaf',
    label: 'Kur’an Sayfaları',
    shortLabel: 'Kur’an Sayfaları',
    desc: 'Sıcak parşömen kağıt & tezhip çerçeveli Mushaf modu',
    emoji: '📖',
  },
];

export const GAME_AUDIO_CATALOG: GameAudioCatalogItem[] = [
  { slug: 'ebabil', engineId: 'arcade_ebabil', title: 'Ebabil: Kabe Muhafızları', icon: '🐦', category: 'tarih', defaultStyle: 'epic' },
  { slug: 'sahi-topu', engineId: 'arcade_sahi_topu', title: 'Şahi Topu: İstanbul’un Fethi', icon: '💣', category: 'tarih', defaultStyle: 'epic' },
  { slug: 'bedir', engineId: 'arcade_bedir', title: 'Bedir: Kum Fırtınası ve Kalkan', icon: '🛡️', category: 'tarih', defaultStyle: 'epic' },
  { slug: 'uhud', engineId: 'arcade_uhud', title: 'Uhud: Okçular Tepesi Muhafızı', icon: '🏹', category: 'tarih', defaultStyle: 'epic' },
  { slug: 'mekke-fethi', engineId: 'arcade_mekke_fethi', title: 'Mekke’nin Fethi: Barış Yürüyüşü 3D', icon: '🕊️', category: 'tarih', defaultStyle: 'epic' },
  { slug: 'tavaf-yardimcisi', engineId: 'arcade_tavaf_yardimcisi', title: 'Kâbe ve Çevresi 3D Gezgin', icon: '🕋', category: 'tarih', defaultStyle: 'mystic' },
  { slug: 'kizildeniz', engineId: 'arcade_kizildeniz', title: 'Kızıldeniz Yolculuğu: Asa Mucizesi', icon: '🌊', category: 'tarih', defaultStyle: 'epic' },
  { slug: 'yunus', engineId: 'arcade_yunus', title: 'Yunus’un Deniz Yolculuğu', icon: '🐋', category: 'tarih', defaultStyle: 'calm' },
  { slug: 'medine-postacisi', engineId: 'arcade_medine_postacisi', title: 'Medine Postacısı: Zeyd', icon: '📜', category: 'kultur', defaultStyle: 'cheerful' },
  { slug: 'endulus', engineId: 'arcade_endulus', title: 'Endülüs Kaşifleri: Simya Atölyesi', icon: '⚗️', category: 'kultur', defaultStyle: 'mystic' },
  { slug: 'beytulhikme', engineId: 'arcade_beytulhikme', title: 'Beytülhikme Muhafızı', icon: '📚', category: 'kultur', defaultStyle: 'focus' },
  { slug: 'vaha', engineId: 'arcade_vaha', title: 'Elif-Ba Hafıza Vahası', icon: '🌴', category: 'kultur', defaultStyle: 'focus' },
  { slug: 'hezarfen', engineId: 'arcade_hezarfen', title: 'Hezarfen’in Kanatları', icon: '🪽', category: 'kultur', defaultStyle: 'cheerful' },
  { slug: 'cini-cezeri', engineId: 'arcade_cini_cezeri', title: 'Çini Ustası & El-Cezeri Atölyesi', icon: '⚙️', category: 'kultur', defaultStyle: 'focus' },
  { slug: 'kedi-sudoku', engineId: 'arcade_kedi_sudoku', title: 'Müezzâ Kedi Sudoku', icon: '🐱', category: 'kultur', defaultStyle: 'focus' },
  { slug: 'harf-bublet', engineId: 'arcade_harf_bublet', title: 'Harf Bublet: Elif-Ba Baloncuk', icon: '🫧', category: 'kultur', defaultStyle: 'cheerful' },
  { slug: 'kelime-avcisi', engineId: 'arcade_kelime_avcisi', title: 'İyilik Kelime Bulmaca', icon: '🔤', category: 'kultur', defaultStyle: 'focus' },
  { slug: 'blok-mozaik', engineId: 'arcade_blok_mozaik', title: 'Yıldız Blok Bulmaca', icon: '🧩', category: 'kultur', defaultStyle: 'calm' },
  { slug: '01_hicret', engineId: '01_hicret', title: 'Hicret: İyilik Kervanı 3D', icon: '🐪', category: '3d', defaultStyle: 'mystic' },
  { slug: '02_muezza', engineId: '02_muezza', title: 'Müezzâ ile Elif-Ba Avlusu 3D', icon: '🐱', category: '3d', defaultStyle: 'calm' },
  { slug: '03_kitmir', engineId: '03_kitmir', title: 'Kıtmir ile Dua Vahası 3D', icon: '🐶', category: '3d', defaultStyle: 'calm' },
  { slug: '04_abdest', engineId: '04_abdest', title: 'Şadırvan Abdest Macerası 3D', icon: '💧', category: '3d', defaultStyle: 'mystic' },
  { slug: '05_zeka', engineId: '05_zeka', title: 'İslami Hafıza Avlusu 3D', icon: '🧠', category: '3d', defaultStyle: 'focus' },
  { slug: '06_sartlar', engineId: '06_sartlar', title: 'İslam & İman Bahçesi 3D', icon: '🕌', category: '3d', defaultStyle: 'mystic' },
  { slug: 'tavaf-macerasi', engineId: 'tavaf_macerasi', title: 'Tavaf Macerası 3D: İlim Halkası', icon: '🕋', category: '3d', defaultStyle: 'mystic' },
  { slug: 'saglikli-kosu', engineId: 'saglikli_kosu', title: 'Sağlıklı Koşu: İyilik ve Şifa 3D', icon: '🥗', category: '3d', defaultStyle: 'cheerful' },
];

const KEY_ALIAS_MAP: Record<string, string> = {};
for (const item of GAME_AUDIO_CATALOG) {
  KEY_ALIAS_MAP[item.slug] = item.slug;
  KEY_ALIAS_MAP[item.engineId] = item.slug;
  KEY_ALIAS_MAP[item.slug.replace(/-/g, '_')] = item.slug;
}

const VALID_STYLES = new Set<GameAudioStyle>(['calm', 'cheerful', 'epic', 'mystic', 'focus']);

export function resolveGameAudioKey(idOrSlug: string): string {
  const cleaned = String(idOrSlug || '').trim();
  if (!cleaned) return 'ebabil';
  return KEY_ALIAS_MAP[cleaned] || KEY_ALIAS_MAP[cleaned.toLowerCase()] || cleaned;
}

export function clampTrackVolume(raw: unknown, fallback = 0.5): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Number(n.toFixed(2))));
}

export function normalizeGameAudioStyle(raw: unknown, fallback: GameAudioStyle = 'calm'): GameAudioStyle {
  if (typeof raw === 'string' && VALID_STYLES.has(raw as GameAudioStyle)) {
    return raw as GameAudioStyle;
  }
  return fallback;
}

export function buildDefaultGameAudioSettings(): Record<string, GameAudioTrackConfig> {
  const out: Record<string, GameAudioTrackConfig> = {};
  for (const item of GAME_AUDIO_CATALOG) {
    out[item.slug] = {
      enabled: true,
      volume: item.slug === 'mekke-fethi' || item.slug === 'tavaf-macerasi' || item.slug === 'saglikli-kosu' ? 0.55 : 0.48,
      style: item.defaultStyle,
    };
  }
  return out;
}

export function normalizeGameAudioSettings(
  raw: unknown
): Record<string, GameAudioTrackConfig> {
  const defaults = buildDefaultGameAudioSettings();
  if (!raw || typeof raw !== 'object') return defaults;
  const input = raw as Record<string, Partial<GameAudioTrackConfig> | undefined>;
  for (const item of GAME_AUDIO_CATALOG) {
    const candidate = input[item.slug] || input[item.engineId];
    if (candidate && typeof candidate === 'object') {
      defaults[item.slug] = {
        enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : defaults[item.slug].enabled,
        volume: clampTrackVolume(candidate.volume, defaults[item.slug].volume),
        style: normalizeGameAudioStyle(candidate.style, defaults[item.slug].style),
      };
    }
  }
  return defaults;
}

export function normalizePortalThemeMode(raw: unknown): PortalThemeMode {
  if (raw === 'acik' || raw === 'koyu' || raw === 'mushaf') {
    return raw;
  }
  return 'acik';
}

export type PortalTabId = 'lessons' | 'games' | 'videos' | 'tv';

export interface PortalNavSection {
  id: PortalTabId | 'art';
  label: string;
  emoji: string;
  href?: string;
  title: string;
}

export const PORTAL_NAV_SECTIONS: PortalNavSection[] = [
  { id: 'lessons', label: 'Dersler', emoji: '📚', title: 'Elif-Ba ve Kur’an Dersleri' },
  { id: 'games', label: 'Oyunlar', emoji: '🎮', title: 'Keşif Çarkları ve Oyun Portalı' },
  { id: 'videos', label: 'Videolar', emoji: '🎬', title: 'Yaş ve Saatlere Göre Eğitici Videolar & Playlistler' },
  { id: 'tv', label: 'TV', emoji: '📺', title: 'Canlı Yayın TV Kanalı' },
  {
    id: 'art',
    label: 'Tuval',
    emoji: '🎨',
    href: 'https://uluca.net/art',
    title: 'Uluca Tuval Bölümüne Git (uluca.net/art)',
  },
];

