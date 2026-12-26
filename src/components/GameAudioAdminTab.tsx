import React, { useEffect, useMemo, useState } from 'react';
import {
  GAME_AUDIO_CATALOG,
  GAME_AUDIO_STYLE_OPTIONS,
  GameAudioStyle,
  GameAudioTrackConfig,
  buildDefaultGameAudioSettings,
  normalizeGameAudioSettings,
} from '../engine/portalPreferencesLogic';
import { arcadeSfx } from '../services/arcadeSfx';
import { Music, Play, RotateCcw, Search, Square, Volume2, VolumeX } from 'lucide-react';

interface GameAudioAdminTabProps {
  gameAudioMap?: Record<string, GameAudioTrackConfig>;
  onChange: (next: Record<string, GameAudioTrackConfig>) => void;
}

export const GameAudioAdminTab: React.FC<GameAudioAdminTabProps> = ({
  gameAudioMap,
  onChange,
}) => {
  const normalized = useMemo(() => normalizeGameAudioSettings(gameAudioMap), [gameAudioMap]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'tarih' | 'kultur' | '3d'>('all');
  const [previewSlug, setPreviewSlug] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      arcadeSfx.stopAmbientMusic();
    };
  }, []);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    return GAME_AUDIO_CATALOG.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q && !item.title.toLocaleLowerCase('tr').includes(q)) return false;
      return true;
    });
  }, [search, categoryFilter]);

  const enabledCount = useMemo(
    () => GAME_AUDIO_CATALOG.filter((g) => normalized[g.slug]?.enabled).length,
    [normalized]
  );

  const updateTrack = (slug: string, patch: Partial<GameAudioTrackConfig>) => {
    const current = normalized[slug];
    const nextMap = {
      ...normalized,
      [slug]: {
        ...current,
        ...patch,
      },
    };
    onChange(nextMap);
    if (previewSlug === slug) {
      const updated = nextMap[slug];
      if (!updated.enabled) {
        arcadeSfx.stopAmbientMusic();
        setPreviewSlug(null);
      } else {
        arcadeSfx.previewGameMusic(updated.style, updated.volume);
      }
    }
  };

  const handleToggleAll = (enabled: boolean) => {
    const nextMap: Record<string, GameAudioTrackConfig> = { ...normalized };
    for (const item of GAME_AUDIO_CATALOG) {
      nextMap[item.slug] = { ...nextMap[item.slug], enabled };
    }
    if (!enabled) {
      arcadeSfx.stopAmbientMusic();
      setPreviewSlug(null);
    }
    onChange(nextMap);
  };

  const handleResetDefaults = () => {
    arcadeSfx.stopAmbientMusic();
    setPreviewSlug(null);
    onChange(buildDefaultGameAudioSettings());
  };

  const togglePreview = (slug: string, track: GameAudioTrackConfig) => {
    if (previewSlug === slug) {
      arcadeSfx.stopAmbientMusic();
      setPreviewSlug(null);
      return;
    }
    arcadeSfx.warmup();
    arcadeSfx.previewGameMusic(track.style, Math.max(0.12, track.volume));
    setPreviewSlug(slug);
  };

  return (
    <div className="flex-1 overflow-y-auto space-y-3 pr-1" data-testid="admin-game-audio-panel">
      {/* Header & Bulk Actions */}
      <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/35 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs sm:text-sm font-black text-[#F3E5AB] flex items-center gap-2">
              <Music className="w-4 h-4 text-[#D4AF37]" />
              <span>Tüm Oyunlar Arka Plan Ses &amp; Müzik Yönetimi ({enabledCount}/{GAME_AUDIO_CATALOG.length} Açık)</span>
            </h4>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Her 2D ve 3D oyun için arka plan ezgisini ayrı ayrı açıp kapatabilir, ses seviyesini ve makam karakterini ayarlayabilirsiniz.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleToggleAll(true)}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
            >
              Tümünü Aç
            </button>
            <button
              type="button"
              onClick={() => handleToggleAll(false)}
              className="px-2.5 py-1.5 rounded-xl bg-rose-900/70 hover:bg-rose-800 text-rose-100 text-[11px] font-black cursor-pointer"
            >
              Tümünü Kapat
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-2.5 py-1.5 rounded-xl bg-[#121316] border border-[#D4AF37]/40 text-[#F3E5AB] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Varsayılan</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#D4AF37]/70 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Oyun ara (ör. Mekke, Sağlıklı Koşu, Tavaf)..."
              className="w-full bg-[#121316] border border-[#D4AF37]/35 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div className="flex items-center gap-1 bg-[#121316] p-1 rounded-xl border border-[#D4AF37]/25">
            {(
              [
                ['all', 'Tümü (22)'],
                ['tarih', 'Tarih'],
                ['kultur', 'Kültür & İlim'],
                ['3d', '3D Dünyalar'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition ${
                  categoryFilter === cat
                    ? 'bg-[#1B4D3E] text-[#F3E5AB]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Per-Game Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filteredGames.map((game) => {
          const track = normalized[game.slug];
          const pct = Math.round(track.volume * 100);
          const isPreviewing = previewSlug === game.slug;

          return (
            <div
              key={game.slug}
              data-testid={`game-audio-row-${game.slug}`}
              className={`bg-[#1A1C20] p-3 rounded-2xl border transition flex flex-col gap-2.5 ${
                track.enabled ? 'border-[#D4AF37]/35' : 'border-slate-800 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#121316] border border-[#D4AF37]/30 flex items-center justify-center text-lg shrink-0">
                    {game.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[#F3E5AB] truncate">{game.title}</div>
                    <div className="text-[10px] text-slate-400">
                      {game.category === 'tarih'
                        ? 'İslam Tarihi'
                        : game.category === 'kultur'
                        ? 'Kültür & Bilim'
                        : '3D Macera'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => togglePreview(game.slug, track)}
                    disabled={!track.enabled}
                    title={isPreviewing ? 'Önizlemeyi Durdur' : 'Müziği Dinle'}
                    className={`p-1.5 rounded-lg border text-[10px] font-black cursor-pointer disabled:opacity-40 ${
                      isPreviewing
                        ? 'bg-amber-400 text-[#121316] border-amber-200'
                        : 'bg-[#121316] text-[#F3E5AB] border-[#D4AF37]/40 hover:bg-[#1B4D3E]'
                    }`}
                  >
                    {isPreviewing ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  </button>

                  <button
                    type="button"
                    data-testid={`game-audio-toggle-${game.slug}`}
                    onClick={() => updateTrack(game.slug, { enabled: !track.enabled })}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                      track.enabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {track.enabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                    <span>{track.enabled ? 'Açık' : 'Kapalı'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`${game.title} Müzik Stili`}
                  value={track.style}
                  disabled={!track.enabled}
                  onChange={(e) =>
                    updateTrack(game.slug, { style: e.target.value as GameAudioStyle })
                  }
                  className="bg-[#121316] border border-[#D4AF37]/30 rounded-lg px-2 py-1 text-[11px] font-bold text-[#F3E5AB] outline-none disabled:opacity-45"
                >
                  {GAME_AUDIO_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  disabled={!track.enabled}
                  value={pct}
                  aria-label={`${game.title} Ses Seviyesi`}
                  onChange={(e) =>
                    updateTrack(game.slug, {
                      volume: Math.max(0, Math.min(1, Number(e.target.value) / 100)),
                    })
                  }
                  className="flex-1 accent-[#D4AF37] cursor-pointer disabled:opacity-40"
                />
                <span className="w-9 text-right font-mono text-[11px] font-black text-amber-300 tabular-nums">
                  %{pct}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
