import React, { useMemo, useState, useEffect } from 'react';
import {
  AGE_GROUP_OPTIONS,
  TIME_SLOT_OPTIONS,
  AgeGroupId,
  TimeSlotId,
  VideoCatalogSettings,
  VideoItem,
  detectTimeSlotForHour,
  filterVideosAndPlaylists,
  getAgeGroupMeta,
  getTimeSlotMeta,
  resolveMediaSource,
} from '../engine/mediaCatalogLogic';
import { Play, Clock, Users, Search, Film, X, ExternalLink, ListVideo, Settings2 } from 'lucide-react';

interface VideosViewProps {
  catalog: VideoCatalogSettings;
  onOpenAdmin: () => void;
}

export const VideosView: React.FC<VideosViewProps> = ({ catalog, onOpenAdmin }) => {
  const [selectedAge, setSelectedAge] = useState<AgeGroupId>('tumu');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotId | 'simdi'>('simdi');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // Refresh clock once a minute so time-of-day scheduling stays accurate
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const currentSlotId = detectTimeSlotForHour(now.getHours());
  const currentSlotMeta = getTimeSlotMeta(currentSlotId);

  const filtered = useMemo(
    () =>
      filterVideosAndPlaylists(
        catalog,
        {
          ageGroup: selectedAge,
          timeSlot: selectedSlot,
          playlistId: selectedPlaylistId || undefined,
          query: searchQuery,
        },
        now
      ),
    [catalog, selectedAge, selectedSlot, selectedPlaylistId, searchQuery, now]
  );

  const allVideosCount = catalog.videos.filter((v) => v.enabled).length;

  const activeSource = useMemo(() => {
    if (!activeVideo) return null;
    return resolveMediaSource(activeVideo.url, activeVideo.sourceType);
  }, [activeVideo]);

  const timeFormatted = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <section className="portal-surface border-2 border-[#D4AF37]/45 rounded-3xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black text-[#D4AF37] mb-1">
              <span>{currentSlotMeta.emoji}</span>
              <span>
                Şu an: {currentSlotMeta.label} Kuşağı ({timeFormatted})
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black portal-heading flex items-center gap-2">
              <Film className="w-6 h-6 text-[#D4AF37]" />
              <span>Eğitici Videolar ve Playlistler</span>
            </h2>
            <p className="text-xs sm:text-sm portal-muted mt-1 max-w-2xl">
              Sunucuya yüklenen, YouTube, Vimeo veya doğrudan bağlantı ile eklenen videolar; yaş grubuna ve günün saatlerine göre otomatik sıralanır.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://uluca.net/video"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#1A1C20] hover:bg-[#252830] text-[#F3E5AB] border border-[#D4AF37]/40 text-xs font-black inline-flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Video Arşivi</span>
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              data-testid="videos-open-admin-btn"
              className="px-3.5 py-2 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/50 text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Yönet</span>
            </button>
          </div>
        </div>

        {/* Filter Bar: Time-of-Day + Age Group + Search */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 space-y-1.5">
            <label className="text-[11px] font-black portal-muted flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Günün Saati</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                data-testid="video-slot-simdi"
                onClick={() => setSelectedSlot('simdi')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer ${
                  selectedSlot === 'simdi'
                    ? 'bg-[#D4AF37] text-[#121316] border-[#D4AF37]'
                    : 'bg-[#1A1C20]/80 text-[#F3E5AB] border-[#D4AF37]/30 hover:border-[#D4AF37]'
                }`}
              >
                ✨ Şimdi ({currentSlotMeta.shortLabel})
              </button>
              {TIME_SLOT_OPTIONS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  data-testid={`video-slot-${slot.id}`}
                  onClick={() => setSelectedSlot(slot.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer ${
                    selectedSlot === slot.id
                      ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]'
                      : 'bg-[#1A1C20]/80 text-slate-300 border-slate-700 hover:border-[#D4AF37]/60'
                  }`}
                >
                  {slot.emoji} {slot.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-1.5">
            <label className="text-[11px] font-black portal-muted flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Yaş Grubu</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AGE_GROUP_OPTIONS.map((age) => (
                <button
                  key={age.id}
                  type="button"
                  data-testid={`video-age-${age.id}`}
                  onClick={() => setSelectedAge(age.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer ${
                    selectedAge === age.id
                      ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]'
                      : 'bg-[#1A1C20]/80 text-slate-300 border-slate-700 hover:border-[#D4AF37]/60'
                  }`}
                >
                  {age.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <label className="text-[11px] font-black portal-muted flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Ara</span>
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Video veya playlist ara..."
              className="w-full px-3 py-1.5 rounded-xl bg-[#121316]/90 text-[#F3E5AB] placeholder:text-slate-500 border border-[#D4AF37]/35 focus:border-[#D4AF37] outline-none text-xs font-bold"
            />
          </div>
        </div>
      </section>

      {/* Playlists Row */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-black portal-heading flex items-center gap-2">
            <ListVideo className="w-4 h-4 text-[#D4AF37]" />
            <span>Oynatma Listeleri (Playlist)</span>
          </h3>
          {selectedPlaylistId && (
            <button
              type="button"
              onClick={() => setSelectedPlaylistId('')}
              className="text-xs font-black text-[#D4AF37] hover:underline cursor-pointer"
            >
              Filtreyi Temizle
            </button>
          )}
        </div>

        {filtered.playlists.length === 0 ? (
          <div className="portal-surface border border-[#D4AF37]/25 rounded-2xl p-4 text-xs portal-muted">
            Bu saat ve yaş filtresinde playlist bulunamadı.{' '}
            <button
              type="button"
              onClick={() => {
                setSelectedSlot('tumu');
                setSelectedAge('tumu');
                setSearchQuery('');
              }}
              className="text-[#D4AF37] font-black underline cursor-pointer"
            >
              Tümünü göster
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filtered.playlists.map((pl) => {
              const isSelected = selectedPlaylistId === pl.id;
              const ageMeta = getAgeGroupMeta(pl.ageGroup);
              const slotMeta = getTimeSlotMeta(pl.timeSlot);
              const count = catalog.videos.filter((v) => v.enabled && v.playlistId === pl.id).length;
              return (
                <button
                  key={pl.id}
                  type="button"
                  data-testid={`playlist-card-${pl.id}`}
                  onClick={() => setSelectedPlaylistId(isSelected ? '' : pl.id)}
                  className={`text-left rounded-2xl p-4 border-2 transition cursor-pointer shadow-md ${
                    isSelected
                      ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]'
                      : 'portal-surface border-[#D4AF37]/30 hover:border-[#D4AF37]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-2xl">{pl.emoji || '🎬'}</span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-[#121316]/70 text-[#F3E5AB] border border-[#D4AF37]/35">
                      {count} video
                    </span>
                  </div>
                  <h4 className="text-sm font-black leading-snug">{pl.title}</h4>
                  {pl.description && (
                    <p className={`text-[11px] mt-1 line-clamp-2 ${isSelected ? 'text-slate-200' : 'portal-muted'}`}>
                      {pl.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-3 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded-md bg-black/25 border border-[#D4AF37]/25">
                      {ageMeta.shortLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/25 border border-[#D4AF37]/25">
                      {pl.startHour && pl.endHour ? `${pl.startHour}–${pl.endHour}` : slotMeta.shortLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Video Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-black portal-heading">
            Videolar ({filtered.videos.length})
          </h3>
          {allVideosCount > 0 && filtered.videos.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedSlot('tumu');
                setSelectedAge('tumu');
                setSelectedPlaylistId('');
                setSearchQuery('');
              }}
              className="text-xs font-black text-[#D4AF37] hover:underline cursor-pointer"
            >
              Tüm Videoları Göster
            </button>
          )}
        </div>

        {filtered.videos.length === 0 ? (
          <div className="portal-surface border-2 border-dashed border-[#D4AF37]/40 rounded-3xl p-8 text-center">
            <div className="text-4xl mb-2">🎬</div>
            <h4 className="text-base font-black portal-heading">
              {allVideosCount === 0
                ? 'Henüz video eklenmedi'
                : 'Seçili filtrelere uygun video bulunamadı'}
            </h4>
            <p className="text-xs portal-muted mt-1.5 max-w-md mx-auto leading-relaxed">
              {allVideosCount === 0
                ? 'Yönetici Paneli → Videolar & Playlist sekmesinden sunucuya video yükleyebilir veya YouTube, Vimeo ve doğrudan URL ekleyebilirsiniz.'
                : 'Farklı bir yaş grubu veya saat dilimi seçebilir ya da tüm gün listesine dönebilirsiniz.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {allVideosCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSlot('tumu');
                    setSelectedAge('tumu');
                    setSelectedPlaylistId('');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1A1C20] text-[#F3E5AB] border border-[#D4AF37]/40 text-xs font-black cursor-pointer"
                >
                  Tüm Videoları Göster
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-4 py-2 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] text-xs font-black cursor-pointer"
              >
                Yönetici Panelinden Video Ekle
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.videos.map((video) => {
              const resolved = resolveMediaSource(video.url, video.sourceType);
              const thumb = video.thumbnailUrl || resolved.thumbnailUrl || '';
              const ageMeta = getAgeGroupMeta(video.ageGroup);
              const slotMeta = getTimeSlotMeta(video.timeSlot);
              return (
                <article
                  key={video.id}
                  className="portal-surface border border-[#D4AF37]/35 rounded-2xl overflow-hidden shadow-lg flex flex-col group"
                >
                  <button
                    type="button"
                    data-testid={`video-play-${video.id}`}
                    onClick={() => setActiveVideo(video)}
                    className="relative aspect-video w-full bg-[#121316] flex items-center justify-center overflow-hidden cursor-pointer"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="text-4xl opacity-80">🎬</div>
                    )}
                    <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition flex items-center justify-center">
                      <span className="w-12 h-12 rounded-full bg-[#D4AF37] text-[#121316] flex items-center justify-center shadow-xl group-hover:scale-110 transition">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </div>
                    {video.durationLabel && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-[#F3E5AB] text-[10px] font-black">
                        {video.durationLabel}
                      </span>
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1B4D3E]/90 text-[#F3E5AB] text-[10px] font-black border border-[#D4AF37]/40">
                      {resolved.providerLabel}
                    </span>
                  </button>
                  <div className="p-4 flex-1 flex flex-col">
                    <h4 className="text-sm font-black portal-heading leading-snug">{video.title}</h4>
                    {video.description && (
                      <p className="text-xs portal-muted mt-1 line-clamp-2 flex-1">{video.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-3 text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-[#1A1C20]/80 text-[#F3E5AB] border border-[#D4AF37]/30">
                        {ageMeta.shortLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#1A1C20]/80 text-[#F3E5AB] border border-[#D4AF37]/30">
                        {video.startHour && video.endHour ? `${video.startHour}–${video.endHour}` : slotMeta.shortLabel}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Video Player Modal */}
      {activeVideo && activeSource && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
        >
          <div className="w-full max-w-4xl bg-[#121316] border-2 border-[#D4AF37]/60 rounded-3xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#1A1C20] border-b border-[#D4AF37]/35">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-[#F3E5AB] truncate">
                  {activeVideo.title}
                </h3>
                <p className="text-[11px] text-[#D4AF37]/85 font-bold">
                  {activeSource.providerLabel} • {getAgeGroupMeta(activeVideo.ageGroup).label}
                </p>
              </div>
              <button
                type="button"
                data-testid="video-modal-close"
                onClick={() => setActiveVideo(null)}
                className="p-2 rounded-xl bg-[#121316] hover:bg-rose-900/70 text-[#F3E5AB] border border-[#D4AF37]/40 cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-video bg-black flex items-center justify-center">
              {activeSource.kind === 'iframe' ? (
                <iframe
                  src={activeSource.embedUrl}
                  title={activeVideo.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : activeSource.kind === 'video' || activeSource.kind === 'hls' ? (
                <video
                  src={activeSource.playableUrl}
                  poster={activeVideo.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full"
                >
                  Tarayıcınız bu video formatını desteklemiyor.
                </video>
              ) : (
                <div className="p-6 text-center text-rose-300 text-xs font-bold">
                  {activeSource.error || 'Video bağlantısı oynatılamadı.'}
                </div>
              )}
            </div>

            {(activeVideo.description || activeSource.kind === 'hls') && (
              <div className="px-5 py-3 text-xs text-slate-300 bg-[#1A1C20] border-t border-[#D4AF37]/25 space-y-1">
                {activeVideo.description && <p>{activeVideo.description}</p>}
                {activeSource.kind === 'hls' && (
                  <p className="text-[11px] text-[#D4AF37]">
                    HLS (.m3u8) akışı Safari / mobil WebView üzerinde doğrudan oynar. Farklı masaüstü tarayıcılarda desteklenmezse doğrudan bağlantıyı MP4 olarak girebilirsiniz.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
