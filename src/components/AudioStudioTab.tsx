import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AUDIO_CATALOG,
  AudioCatalogEntry,
  AudioCueCategory,
} from '../data/audioCatalog';
import {
  AudioAvailabilityStatus,
  CustomAudioMeta,
  customAudioStore,
} from '../services/customAudioStore';
import { AudioVolumeSettings } from '../types';
import { sound } from '../services/soundService';
import {
  Volume2,
  Upload,
  Play,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileAudio,
  Sliders,
} from 'lucide-react';

interface AudioStudioTabProps {
  volumes: AudioVolumeSettings;
  onVolumesChange: (next: AudioVolumeSettings) => void;
}

interface EntryProbeState {
  status: AudioAvailabilityStatus;
  playableUrl: string | null;
  meta: CustomAudioMeta | null;
}

const CATEGORY_TABS: Array<{ id: 'all' | AudioCueCategory; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'dersler', label: 'Dersler' },
  { id: 'oyunlar', label: 'Oyunlar' },
  { id: 'ortak', label: 'Konuşmalar' },
  { id: 'efektler', label: 'Efektler' },
];

export const AudioStudioTab: React.FC<AudioStudioTabProps> = ({
  volumes,
  onVolumesChange,
}) => {
  const [availability, setAvailability] = useState<Record<string, EntryProbeState>>({});
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | AudioCueCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'missing' | 'ready'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadEntry = useRef<AudioCatalogEntry | null>(null);

  const scanCatalog = async () => {
    setIsScanning(true);
    await customAudioStore.init();
    const result: Record<string, EntryProbeState> = {};
    // Probe entries in small parallel batches so UI stays snappy
    const batchSize = 18;
    for (let i = 0; i < AUDIO_CATALOG.length; i += batchSize) {
      const slice = AUDIO_CATALOG.slice(i, i + batchSize);
      const probed = await Promise.all(
        slice.map(async (entry) => {
          const info = await customAudioStore.getEntryAvailability(entry);
          return [entry.id, info] as const;
        })
      );
      for (const [id, info] of probed) {
        result[id] = info;
      }
    }
    setAvailability(result);
    setIsScanning(false);
  };

  useEffect(() => {
    scanCatalog();
  }, []);

  const stats = useMemo(() => {
    let customCount = 0;
    let bundledCount = 0;
    let missingCount = 0;
    for (const entry of AUDIO_CATALOG) {
      const st = availability[entry.id]?.status;
      if (st === 'custom') customCount++;
      else if (st === 'bundled') bundledCount++;
      else missingCount++;
    }
    return {
      total: AUDIO_CATALOG.length,
      customCount,
      bundledCount,
      missingCount,
    };
  }, [availability]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return AUDIO_CATALOG.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      const st = availability[entry.id]?.status || 'missing_tts';
      if (statusFilter === 'missing' && st !== 'missing_tts') return false;
      if (statusFilter === 'ready' && st === 'missing_tts') return false;
      if (q) {
        const haystack = `${entry.label} ${entry.groupLabel} ${entry.targetUploadPath} ${entry.ttsFallbackText} ${entry.arabicText || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, statusFilter, searchQuery, availability]);

  const handleVolumeSlider = (key: keyof AudioVolumeSettings, pctValue: number) => {
    const unit = Math.max(0, Math.min(1, pctValue / 100));
    const next = { ...volumes, [key]: unit };
    onVolumesChange(next);
    sound.applyVolumeSettings(next);
  };

  const handleTestEntry = async (entry: AudioCatalogEntry) => {
    sound.warmup();
    setPlayingId(entry.id);
    if (entry.category === 'efektler') {
      const fxKey = entry.id.replace('efekt:', '') as any;
      await sound.playEffect(fxKey);
    } else {
      await sound.playVoiceCue(entry.id, entry.ttsFallbackText, entry.defaultPaths);
    }
    setPlayingId((prev) => (prev === entry.id ? null : prev));
  };

  const triggerUploadPicker = (entry: AudioCatalogEntry) => {
    pendingUploadEntry.current = entry;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const entry = pendingUploadEntry.current;
    if (!file || !entry) return;

    const { meta, serverSaved } = await customAudioStore.saveCustomAudio(
      entry.id,
      entry.targetUploadPath,
      file,
      file.name
    );

    setAvailability((prev) => ({
      ...prev,
      [entry.id]: {
        status: 'custom',
        playableUrl: customAudioStore.getCustomObjectUrl(entry.id),
        meta,
      },
    }));

    setStatusBanner(
      serverSaved
        ? `"${entry.label}" kaydı sunucuya (${entry.targetUploadPath}) ve tarayıcıya yüklendi!`
        : `"${entry.label}" özel ses kaydı yüklendi — artık TTS yerine bu kayıt çalacak.`
    );
    setTimeout(() => setStatusBanner(null), 4000);
  };

  const handleRemoveCustom = async (entry: AudioCatalogEntry) => {
    await customAudioStore.deleteCustomAudio(entry.id);
    const updated = await customAudioStore.getEntryAvailability(entry);
    setAvailability((prev) => ({ ...prev, [entry.id]: updated }));
    setStatusBanner(`"${entry.label}" özel kaydı kaldırıldı; varsayılan MP3/TTS durumuna dönüldü.`);
    setTimeout(() => setStatusBanner(null), 3000);
  };

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.webm"
        onChange={handleFileChosen}
        className="hidden"
        aria-label="Özel Ses Dosyası Seç"
      />

      {/* 1. SES SEVİYELERİ (Audio Volume Mixers) */}
      <div className="bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/40 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#D4AF37]" />
            <h4 className="text-xs font-black text-[#F3E5AB]">
              Ses Seviyeleri (Dua / Harf · Oyun Efektleri · Kutlama)
            </h4>
          </div>
          <span className="text-[10px] text-slate-400">Canlı uygulanır, Kaydet ile kalıcı olur</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Voice / Dua / Harf Volume */}
          <div className="bg-[#121316] p-2.5 rounded-xl border border-slate-700/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300">🎙️ Dua / Harf / Seslendirme</span>
              <span className="font-black text-[#F3E5AB] tabular-nums">
                %{Math.round(volumes.voiceVolume * 100)}
              </span>
            </div>
            <input
              type="range"
              aria-label="Dua ve Harf Ses Seviyesi"
              min={10}
              max={100}
              step={5}
              value={Math.round(volumes.voiceVolume * 100)}
              onChange={(e) => handleVolumeSlider('voiceVolume', Number(e.target.value))}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => {
                sound.warmup();
                sound.speakTurkish('Bismillâhirrahmânirrahîm. Ses seviyesi test ediliyor.');
              }}
              className="w-full py-1 rounded-lg bg-[#1B4D3E]/80 hover:bg-[#1B4D3E] text-[#F3E5AB] font-bold text-[10px] cursor-pointer"
            >
              🔊 Seslendirmeyi Test Et
            </button>
          </div>

          {/* Action / Warning SFX Volume */}
          <div className="bg-[#121316] p-2.5 rounded-xl border border-slate-700/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-300">🔔 Oyun Efekt & Uyarılar</span>
              <span className="font-black text-[#F3E5AB] tabular-nums">
                %{Math.round(volumes.sfxVolume * 100)}
              </span>
            </div>
            <input
              type="range"
              aria-label="Oyun Efekt ve Uyarı Ses Seviyesi"
              min={0}
              max={100}
              step={2}
              value={Math.round(volumes.sfxVolume * 100)}
              onChange={(e) => handleVolumeSlider('sfxVolume', Number(e.target.value))}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => {
                sound.warmup();
                sound.playEffect('dogru');
              }}
              className="w-full py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
            >
              🔔 Efekt Sesini Test Et
            </button>
          </div>

          {/* Celebration Melody Volume */}
          <div className="bg-[#121316] p-2.5 rounded-xl border border-slate-700/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300">🎶 Kutlama Ezgisi</span>
              <span className="font-black text-[#F3E5AB] tabular-nums">
                %{Math.round(volumes.celebrationVolume * 100)}
              </span>
            </div>
            <input
              type="range"
              aria-label="Kutlama Ezgisi Ses Seviyesi"
              min={0}
              max={100}
              step={4}
              value={Math.round(volumes.celebrationVolume * 100)}
              onChange={(e) => handleVolumeSlider('celebrationVolume', Number(e.target.value))}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => {
                sound.warmup();
                sound.playEffect('talaal');
              }}
              className="w-full py-1 rounded-lg bg-amber-900/60 hover:bg-amber-800/70 text-[#F3E5AB] font-bold text-[10px] cursor-pointer"
            >
              🎶 Kutlama Ezgisini Test Et
            </button>
          </div>
        </div>
      </div>

      {/* 2. SES ENVANTERİ & TTS KARŞILIK DURUMU */}
      <div className="bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/30 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-black text-[#F3E5AB] flex items-center gap-1.5">
              <FileAudio className="w-4 h-4 text-[#D4AF37]" />
              <span>Kullanılan Sesler & Gerçek Kayıt Yükleme Merkezi</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Sistemde kullanılan tüm ders, harf, dua ve oyun yönergelerinin gerçek ses kaydı durumunu görün ve anında kendi sesinizi yükleyin.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[10px] font-black">
            <span className="px-2.5 py-1 rounded-lg bg-[#121316] border border-slate-700 text-slate-200">
              Toplam: {stats.total}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
              Özel: {stats.customCount}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-950/70 border border-amber-500/40 text-amber-300">
              Hazır MP3: {stats.bundledCount}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-950/70 border border-rose-500/40 text-rose-300">
              Eksik (TTS): {stats.missingCount}
            </span>
          </div>
        </div>

        {statusBanner && (
          <div className="bg-emerald-950/90 border border-emerald-500 text-emerald-200 px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ses ara (örn: Elif, Bismillâh, Abdest, oyunlar/)..."
              className="w-full bg-[#121316] border border-slate-700 focus:border-[#D4AF37] rounded-xl pl-8 pr-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div className="flex gap-1 bg-[#121316] p-1 rounded-xl border border-slate-700">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                statusFilter === 'all' ? 'bg-[#D4AF37] text-[#121316]' : 'text-slate-300'
              }`}
            >
              Hepsi
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('missing')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                statusFilter === 'missing' ? 'bg-rose-600 text-white' : 'text-rose-300'
              }`}
            >
              Eksikler (TTS)
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ready')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                statusFilter === 'ready' ? 'bg-emerald-600 text-white' : 'text-emerald-300'
              }`}
            >
              Hazır / Yüklü
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]'
                  : 'bg-[#121316] text-slate-300 border border-slate-700 hover:border-slate-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Audio Entries List */}
        <div className="min-h-[240px] max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
          {isScanning ? (
            <div className="text-center py-6 text-slate-400 font-bold">
              Ses dosyaları taranıyor...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="text-center py-6 text-slate-400 font-bold">
              Filtreye uygun ses kaydı bulunamadı.
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const info = availability[entry.id];
              const status = info?.status || 'missing_tts';
              const isPlaying = playingId === entry.id;

              return (
                <div
                  key={entry.id}
                  data-testid={`audio-row-${entry.id}`}
                  className="bg-[#121316] border border-slate-800 hover:border-[#D4AF37]/40 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {entry.arabicText && (
                        <span className="bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 px-2 py-0.5 rounded-md font-serif text-sm font-bold">
                          {entry.arabicText}
                        </span>
                      )}
                      <span className="font-black text-white text-xs truncate">
                        {entry.label}
                      </span>
                      <span className="text-[10px] text-slate-400">{entry.groupLabel}</span>
                    </div>

                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {status === 'custom' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          Özel Kayıt Yüklü ({info?.meta?.fileName || 'Admin'})
                        </span>
                      ) : status === 'bundled' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-950 border border-amber-500/50 text-amber-300 text-[10px] font-bold">
                          <Volume2 className="w-3 h-3" />
                          Hazır MP3 Mevcut
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-950 border border-rose-500/50 text-rose-300 text-[10px] font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          Karşılığı Yok (TTS: &ldquo;{entry.ttsFallbackText.slice(0, 26)}&rdquo;)
                        </span>
                      )}
                      <code className="text-[10px] text-slate-500 truncate">
                        {entry.targetUploadPath}
                      </code>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTestEntry(entry)}
                      aria-label={`${entry.label} dinle`}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                        isPlaying
                          ? 'bg-[#D4AF37] text-[#121316]'
                          : 'bg-[#1A1C20] hover:bg-[#1B4D3E] text-[#F3E5AB] border border-slate-700'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Dinle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerUploadPicker(entry)}
                      aria-label={`${entry.label} için ses yükle`}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/60 text-[10px] font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{status === 'custom' ? 'Değiştir' : 'Ses Yükle'}</span>
                    </button>

                    {status === 'custom' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustom(entry)}
                        aria-label={`${entry.label} özel kaydını sil`}
                        title="Özel kaydı kaldır"
                        className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-800 text-rose-300 border border-rose-500/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
