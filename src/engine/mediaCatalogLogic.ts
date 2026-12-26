export type VideoSourceType = 'server' | 'youtube' | 'vimeo' | 'direct';

export type TvStreamType = 'auto' | 'youtube' | 'vimeo' | 'direct' | 'hls' | 'embed';

export type AgeGroupId = 'tumu' | '3-5' | '6-8' | '9-12' | '13+';

export type TimeSlotId = 'tumu' | 'sabah' | 'ogle' | 'aksam' | 'gece';

export interface VideoPlaylist {
  id: string;
  title: string;
  description: string;
  emoji: string;
  ageGroup: AgeGroupId;
  timeSlot: TimeSlotId;
  startHour?: string; // "HH:MM"
  endHour?: string;   // "HH:MM"
  enabled: boolean;
  order: number;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  sourceType: VideoSourceType;
  url: string;
  thumbnailUrl?: string;
  durationLabel?: string;
  playlistId?: string;
  ageGroup: AgeGroupId;
  timeSlot: TimeSlotId;
  startHour?: string; // "HH:MM"
  endHour?: string;   // "HH:MM"
  enabled: boolean;
  order: number;
}

export interface VideoCatalogSettings {
  playlists: VideoPlaylist[];
  videos: VideoItem[];
}

export interface TvBroadcastSettings {
  enabled: boolean;
  channelTitle: string;
  description: string;
  streamUrl: string;
  backupUrl?: string;
  posterUrl?: string;
  streamType: TvStreamType;
  scheduleNote?: string;
}

export interface ResolvedMediaSource {
  kind: 'iframe' | 'video' | 'hls' | 'invalid';
  embedUrl: string;
  playableUrl: string;
  providerLabel: string;
  thumbnailUrl?: string;
  error?: string;
}

export interface OptionMeta<T extends string> {
  id: T;
  label: string;
  shortLabel: string;
  desc?: string;
  emoji?: string;
}

export const VIDEO_SOURCE_OPTIONS: OptionMeta<VideoSourceType>[] = [
  { id: 'server', label: 'Sunucu Dosyası', shortLabel: 'Sunucu', emoji: '🗂️', desc: 'uploads/videolar/ veya yüklenen MP4/WebM' },
  { id: 'youtube', label: 'YouTube', shortLabel: 'YouTube', emoji: '▶️', desc: 'YouTube video, shorts veya canlı bağlantı' },
  { id: 'vimeo', label: 'Vimeo', shortLabel: 'Vimeo', emoji: '🎞️', desc: 'Vimeo video bağlantısı' },
  { id: 'direct', label: 'Doğrudan URL', shortLabel: 'Doğrudan', emoji: '🔗', desc: '.mp4, .webm, .ogg veya .m3u8 akış URL’si' },
];

export const TV_STREAM_TYPE_OPTIONS: OptionMeta<TvStreamType>[] = [
  { id: 'auto', label: 'Otomatik Algıla', shortLabel: 'Oto' },
  { id: 'youtube', label: 'YouTube Canlı', shortLabel: 'YouTube' },
  { id: 'vimeo', label: 'Vimeo Canlı', shortLabel: 'Vimeo' },
  { id: 'hls', label: 'HLS (.m3u8)', shortLabel: 'HLS' },
  { id: 'direct', label: 'Doğrudan Video (.mp4/.webm)', shortLabel: 'Video' },
  { id: 'embed', label: 'Harici Yayın (Iframe)', shortLabel: 'Iframe' },
];

export const AGE_GROUP_OPTIONS: OptionMeta<AgeGroupId>[] = [
  { id: 'tumu', label: 'Tüm Yaşlar', shortLabel: 'Tümü', emoji: '👨‍👩‍👧‍👦' },
  { id: '3-5', label: '3–5 Yaş', shortLabel: '3–5', emoji: '🌱' },
  { id: '6-8', label: '6–8 Yaş', shortLabel: '6–8', emoji: '🌿' },
  { id: '9-12', label: '9–12 Yaş', shortLabel: '9–12', emoji: '🌳' },
  { id: '13+', label: '13+ Yaş', shortLabel: '13+', emoji: '🌟' },
];

export const TIME_SLOT_OPTIONS: OptionMeta<TimeSlotId>[] = [
  { id: 'tumu', label: 'Tüm Gün', shortLabel: 'Tüm Gün', emoji: '🕰️', desc: '00:00 – 24:00' },
  { id: 'sabah', label: 'Sabah', shortLabel: 'Sabah', emoji: '🌅', desc: '06:00 – 12:00' },
  { id: 'ogle', label: 'Öğle', shortLabel: 'Öğle', emoji: '☀️', desc: '12:00 – 17:00' },
  { id: 'aksam', label: 'Akşam', shortLabel: 'Akşam', emoji: '🌇', desc: '17:00 – 21:00' },
  { id: 'gece', label: 'Gece', shortLabel: 'Gece', emoji: '🌙', desc: '21:00 – 06:00' },
];

export const DEFAULT_VIDEO_PLAYLISTS: VideoPlaylist[] = [
  {
    id: 'pl-sabah',
    title: 'Sabah Bereketi & Elif-Ba',
    description: 'Güne neşeyle başlarken harf, dua ve temel ahlâk videoları.',
    emoji: '🌅',
    ageGroup: '3-5',
    timeSlot: 'sabah',
    startHour: '06:00',
    endHour: '12:00',
    enabled: true,
    order: 1,
  },
  {
    id: 'pl-ogle',
    title: 'Öğle İlim ve Bilim Kuşağı',
    description: 'İslam tarihi, keşifler ve düşündüren eğitici belgeseller.',
    emoji: '☀️',
    ageGroup: '6-8',
    timeSlot: 'ogle',
    startHour: '12:00',
    endHour: '17:00',
    enabled: true,
    order: 2,
  },
  {
    id: 'pl-aksam',
    title: 'Akşam Kıssaları & Aile Saati',
    description: 'Ailecek izlenebilecek peygamber kıssaları ve değerler eğitimi.',
    emoji: '🌇',
    ageGroup: '9-12',
    timeSlot: 'aksam',
    startHour: '17:00',
    endHour: '21:00',
    enabled: true,
    order: 3,
  },
  {
    id: 'pl-gece',
    title: 'Gece Huzuru & Tefekkür',
    description: 'Uyku öncesi sakin sure dinletileri ve kısa tefekkür kayıtları.',
    emoji: '🌙',
    ageGroup: 'tumu',
    timeSlot: 'gece',
    startHour: '21:00',
    endHour: '06:00',
    enabled: true,
    order: 4,
  },
];

export const DEFAULT_VIDEO_CATALOG: VideoCatalogSettings = {
  playlists: DEFAULT_VIDEO_PLAYLISTS.map((p) => ({ ...p })),
  videos: [],
};

export const DEFAULT_TV_BROADCAST: TvBroadcastSettings = {
  enabled: false,
  channelTitle: 'İyilikler Diyarı Canlı TV',
  description: 'Yönetici panelinden canlı yayın bağlantısı (YouTube Live, Vimeo, HLS .m3u8 veya doğrudan video URL) eklendiğinde yayın burada otomatik başlar.',
  streamUrl: '',
  backupUrl: '',
  posterUrl: '',
  streamType: 'auto',
  scheduleNote: 'Yayın akışı yönetici tarafından belirlenir.',
};

const VALID_AGE_GROUPS = new Set<AgeGroupId>(['tumu', '3-5', '6-8', '9-12', '13+']);
const VALID_TIME_SLOTS = new Set<TimeSlotId>(['tumu', 'sabah', 'ogle', 'aksam', 'gece']);
const VALID_SOURCE_TYPES = new Set<VideoSourceType>(['server', 'youtube', 'vimeo', 'direct']);
const VALID_TV_TYPES = new Set<TvStreamType>(['auto', 'youtube', 'vimeo', 'direct', 'hls', 'embed']);

const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidHourMinute(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  return TIME_HHMM_RE.test(raw.trim());
}

export function parseHourMinuteToMinutes(raw?: string): number | null {
  if (!isValidHourMinute(raw)) return null;
  const [h, m] = raw!.trim().split(':').map(Number);
  return h * 60 + m;
}

export function isSafeMediaUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  // Block ASCII control characters
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:') ||
    lower.startsWith('blob:') ||
    lower.startsWith('//')
  ) {
    return false;
  }

  // Absolute http(s) URL
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    try {
      const u = new URL(trimmed);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      if (!u.hostname) return false;
      return true;
    } catch {
      return false;
    }
  }

  // Reject any other explicit URL scheme (e.g., ftp:, custom:)
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return false;
  }

  // Relative server path: forbid path traversal & backslashes
  if (trimmed.includes('..') || trimmed.includes('\\')) {
    return false;
  }

  // Allow safe local relative paths like uploads/videolar/a.mp4 or ./uploads/...
  return /^[a-zA-Z0-9._/\- %]+$/.test(trimmed);
}

export function extractYouTubeId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!isSafeMediaUrl(trimmed)) return null;
  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./i, '').replace(/^m\./i, '').toLowerCase();
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = u.pathname.replace(/^\/+/, '').split('/')[0] || null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const parts = u.pathname.split('/').filter(Boolean);
    if (u.pathname === '/watch') {
      candidate = u.searchParams.get('v');
    } else if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
      candidate = parts[1] || null;
    }
  }

  if (candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

export function extractVimeoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!isSafeMediaUrl(trimmed)) return null;
  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./i, '').toLowerCase();
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;
  const parts = u.pathname.split('/').filter(Boolean);
  // Walk from end for numeric video ID (supports /123456, /video/123456, /channels/x/123456)
  for (let i = parts.length - 1; i >= 0; i--) {
    if (/^\d{5,12}$/.test(parts[i])) {
      return parts[i];
    }
  }
  return null;
}

export function isHlsUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim().split('?')[0].split('#')[0].toLowerCase();
  return clean.endsWith('.m3u8');
}

export function resolveMediaSource(
  rawUrl: string,
  explicitType: VideoSourceType | TvStreamType = 'auto'
): ResolvedMediaSource {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !isSafeMediaUrl(trimmed)) {
    return {
      kind: 'invalid',
      embedUrl: '',
      playableUrl: '',
      providerLabel: 'Geçersiz',
      error: trimmed
        ? 'Geçersiz veya güvenli olmayan bağlantı. Yalnızca https://, http:// veya güvenli sunucu yolu kullanın.'
        : 'Bağlantı adresi girilmedi.',
    };
  }

  const ytId = extractYouTubeId(trimmed);
  const vimeoId = extractVimeoId(trimmed);

  if (explicitType === 'youtube' || (explicitType === 'auto' && ytId)) {
    if (ytId) {
      return {
        kind: 'iframe',
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
        playableUrl: trimmed,
        providerLabel: 'YouTube',
        thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      };
    }
    // Support already-embed YouTube URL without ID failure only if hostname matches
    if (trimmed.toLowerCase().includes('youtube-nocookie.com/embed/')) {
      return {
        kind: 'iframe',
        embedUrl: trimmed,
        playableUrl: trimmed,
        providerLabel: 'YouTube',
      };
    }
    return {
      kind: 'invalid',
      embedUrl: '',
      playableUrl: '',
      providerLabel: 'YouTube',
      error: 'Geçerli bir YouTube video veya canlı yayın bağlantısı girin.',
    };
  }

  if (explicitType === 'vimeo' || (explicitType === 'auto' && vimeoId)) {
    if (vimeoId) {
      return {
        kind: 'iframe',
        embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
        playableUrl: trimmed,
        providerLabel: 'Vimeo',
      };
    }
    return {
      kind: 'invalid',
      embedUrl: '',
      playableUrl: '',
      providerLabel: 'Vimeo',
      error: 'Geçerli bir Vimeo video bağlantısı girin.',
    };
  }

  if (explicitType === 'embed') {
    if (!/^https?:\/\//i.test(trimmed)) {
      return {
        kind: 'invalid',
        embedUrl: '',
        playableUrl: '',
        providerLabel: 'Iframe',
        error: 'Iframe canlı yayın için https:// veya http:// ile başlayan adres girin.',
      };
    }
    return {
      kind: 'iframe',
      embedUrl: trimmed,
      playableUrl: trimmed,
      providerLabel: 'Canlı Yayın',
    };
  }

  if (explicitType === 'hls' || (explicitType !== 'server' && isHlsUrl(trimmed))) {
    return {
      kind: 'hls',
      embedUrl: '',
      playableUrl: trimmed,
      providerLabel: 'HLS Akış',
    };
  }

  return {
    kind: 'video',
    embedUrl: '',
    playableUrl: trimmed,
    providerLabel: explicitType === 'server' ? 'Sunucu' : 'Doğrudan Video',
  };
}

export function detectTimeSlotForHour(hour: number): Exclude<TimeSlotId, 'tumu'> {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 6 && h < 12) return 'sabah';
  if (h >= 12 && h < 17) return 'ogle';
  if (h >= 17 && h < 21) return 'aksam';
  return 'gece';
}

export function getTimeSlotMeta(slot: TimeSlotId): OptionMeta<TimeSlotId> {
  return TIME_SLOT_OPTIONS.find((s) => s.id === slot) || TIME_SLOT_OPTIONS[0];
}

export function getAgeGroupMeta(ageGroup: AgeGroupId): OptionMeta<AgeGroupId> {
  return AGE_GROUP_OPTIONS.find((a) => a.id === ageGroup) || AGE_GROUP_OPTIONS[0];
}

export function matchesHourRange(
  nowMinutes: number,
  startHour?: string,
  endHour?: string
): boolean {
  const startMin = parseHourMinuteToMinutes(startHour);
  const endMin = parseHourMinuteToMinutes(endHour);
  if (startMin === null || endMin === null) return true;
  if (startMin === endMin) return true;

  const cur = ((Math.floor(nowMinutes) % 1440) + 1440) % 1440;
  if (startMin < endMin) {
    return cur >= startMin && cur < endMin;
  }
  // Overnight wrap (e.g., 21:00 – 06:00)
  return cur >= startMin || cur < endMin;
}

export function isScheduleActive(
  item: { enabled?: boolean; timeSlot: TimeSlotId; startHour?: string; endHour?: string },
  now: Date = new Date()
): boolean {
  if (item.enabled === false) return false;

  const hasCustomRange = isValidHourMinute(item.startHour) && isValidHourMinute(item.endHour);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (hasCustomRange) {
    return matchesHourRange(nowMinutes, item.startHour, item.endHour);
  }
  if (item.timeSlot === 'tumu') return true;
  return detectTimeSlotForHour(now.getHours()) === item.timeSlot;
}

export interface VideoCatalogFilter {
  ageGroup?: AgeGroupId;
  timeSlot?: TimeSlotId | 'simdi';
  playlistId?: string;
  query?: string;
}

export function matchesAgeFilter(itemAge: AgeGroupId, filterAge: AgeGroupId): boolean {
  if (filterAge === 'tumu') return true;
  if (itemAge === 'tumu') return true;
  return itemAge === filterAge;
}

export function filterVideosAndPlaylists(
  catalog: VideoCatalogSettings,
  filter: VideoCatalogFilter,
  now: Date = new Date()
): {
  activeTimeSlot: Exclude<TimeSlotId, 'tumu'>;
  playlists: VideoPlaylist[];
  videos: VideoItem[];
} {
  const activeTimeSlot = detectTimeSlotForHour(now.getHours());
  const ageFilter: AgeGroupId = filter.ageGroup || 'tumu';
  const slotFilter: TimeSlotId | 'simdi' = filter.timeSlot || 'tumu';
  const query = (filter.query || '').trim().toLocaleLowerCase('tr-TR');

  const sortedPlaylists = [...catalog.playlists]
    .filter((p) => p.enabled)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const matchedPlaylists = sortedPlaylists.filter((p) => {
    if (!matchesAgeFilter(p.ageGroup, ageFilter)) return false;
    if (slotFilter === 'simdi') {
      if (!isScheduleActive(p, now)) return false;
    } else if (slotFilter !== 'tumu' && p.timeSlot !== 'tumu' && p.timeSlot !== slotFilter) {
      return false;
    }
    if (query) {
      const hay = `${p.title} ${p.description}`.toLocaleLowerCase('tr-TR');
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const sortedVideos = [...catalog.videos]
    .filter((v) => v.enabled)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const matchedVideos = sortedVideos.filter((v) => {
    if (!matchesAgeFilter(v.ageGroup, ageFilter)) return false;
    if (filter.playlistId && v.playlistId !== filter.playlistId) return false;
    if (slotFilter === 'simdi') {
      if (!isScheduleActive(v, now)) return false;
    } else if (slotFilter !== 'tumu' && v.timeSlot !== 'tumu' && v.timeSlot !== slotFilter) {
      return false;
    }
    if (query) {
      const hay = `${v.title} ${v.description}`.toLocaleLowerCase('tr-TR');
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return {
    activeTimeSlot,
    playlists: matchedPlaylists,
    videos: matchedVideos,
  };
}

function safeId(raw: unknown, prefix: string, index: number): string {
  if (typeof raw === 'string' && /^[A-Za-z0-9_-]{2,64}$/.test(raw.trim())) {
    return raw.trim();
  }
  return `${prefix}-${index + 1}`;
}

export function normalizeVideoCatalog(raw: unknown): VideoCatalogSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      playlists: DEFAULT_VIDEO_PLAYLISTS.map((p) => ({ ...p })),
      videos: [],
    };
  }
  const src = raw as Partial<VideoCatalogSettings>;
  const playlists: VideoPlaylist[] = Array.isArray(src.playlists)
    ? src.playlists
        .filter((p): p is VideoPlaylist => Boolean(p && typeof p === 'object' && typeof p.title === 'string' && p.title.trim()))
        .slice(0, 80)
        .map((p, idx) => ({
          id: safeId(p.id, 'pl', idx),
          title: p.title.trim().slice(0, 120),
          description: typeof p.description === 'string' ? p.description.trim().slice(0, 320) : '',
          emoji: typeof p.emoji === 'string' && p.emoji.trim() ? p.emoji.trim().slice(0, 8) : '🎬',
          ageGroup: VALID_AGE_GROUPS.has(p.ageGroup) ? p.ageGroup : 'tumu',
          timeSlot: VALID_TIME_SLOTS.has(p.timeSlot) ? p.timeSlot : 'tumu',
          startHour: isValidHourMinute(p.startHour) ? p.startHour!.trim() : '',
          endHour: isValidHourMinute(p.endHour) ? p.endHour!.trim() : '',
          enabled: typeof p.enabled === 'boolean' ? p.enabled : true,
          order: typeof p.order === 'number' && Number.isFinite(p.order) ? p.order : idx + 1,
        }))
    : DEFAULT_VIDEO_PLAYLISTS.map((p) => ({ ...p }));

  const videos: VideoItem[] = Array.isArray(src.videos)
    ? src.videos
        .filter((v): v is VideoItem => Boolean(v && typeof v === 'object' && typeof v.title === 'string' && v.title.trim()))
        .slice(0, 300)
        .map((v, idx) => {
          const cleanUrl = typeof v.url === 'string' ? v.url.trim().slice(0, 2048) : '';
          const cleanThumb =
            typeof v.thumbnailUrl === 'string' && isSafeMediaUrl(v.thumbnailUrl)
              ? v.thumbnailUrl.trim().slice(0, 2048)
              : '';
          return {
            id: safeId(v.id, 'vid', idx),
            title: v.title.trim().slice(0, 140),
            description: typeof v.description === 'string' ? v.description.trim().slice(0, 480) : '',
            sourceType: VALID_SOURCE_TYPES.has(v.sourceType) ? v.sourceType : 'direct',
            url: isSafeMediaUrl(cleanUrl) ? cleanUrl : '',
            thumbnailUrl: cleanThumb,
            durationLabel: typeof v.durationLabel === 'string' ? v.durationLabel.trim().slice(0, 20) : '',
            playlistId: typeof v.playlistId === 'string' ? v.playlistId.trim().slice(0, 64) : '',
            ageGroup: VALID_AGE_GROUPS.has(v.ageGroup) ? v.ageGroup : 'tumu',
            timeSlot: VALID_TIME_SLOTS.has(v.timeSlot) ? v.timeSlot : 'tumu',
            startHour: isValidHourMinute(v.startHour) ? v.startHour!.trim() : '',
            endHour: isValidHourMinute(v.endHour) ? v.endHour!.trim() : '',
            enabled: typeof v.enabled === 'boolean' ? v.enabled : true,
            order: typeof v.order === 'number' && Number.isFinite(v.order) ? v.order : idx + 1,
          };
        })
    : [];

  return { playlists, videos };
}

export function normalizeTvBroadcast(raw: unknown): TvBroadcastSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_TV_BROADCAST };
  }
  const src = raw as Partial<TvBroadcastSettings>;
  const streamUrl = typeof src.streamUrl === 'string' && isSafeMediaUrl(src.streamUrl)
    ? src.streamUrl.trim().slice(0, 2048)
    : '';
  const backupUrl = typeof src.backupUrl === 'string' && isSafeMediaUrl(src.backupUrl)
    ? src.backupUrl.trim().slice(0, 2048)
    : '';
  const posterUrl = typeof src.posterUrl === 'string' && isSafeMediaUrl(src.posterUrl)
    ? src.posterUrl.trim().slice(0, 2048)
    : '';

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : false,
    channelTitle:
      typeof src.channelTitle === 'string' && src.channelTitle.trim()
        ? src.channelTitle.trim().slice(0, 120)
        : DEFAULT_TV_BROADCAST.channelTitle,
    description:
      typeof src.description === 'string'
        ? src.description.trim().slice(0, 480)
        : DEFAULT_TV_BROADCAST.description,
    streamUrl,
    backupUrl,
    posterUrl,
    streamType: src.streamType && VALID_TV_TYPES.has(src.streamType) ? src.streamType : 'auto',
    scheduleNote:
      typeof src.scheduleNote === 'string'
        ? src.scheduleNote.trim().slice(0, 240)
        : DEFAULT_TV_BROADCAST.scheduleNote,
  };
}

export function createClientItemId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
