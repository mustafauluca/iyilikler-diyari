import React, { useState } from 'react';
import {
  AGE_GROUP_OPTIONS,
  TIME_SLOT_OPTIONS,
  VIDEO_SOURCE_OPTIONS,
  TV_STREAM_TYPE_OPTIONS,
  VideoCatalogSettings,
  VideoPlaylist,
  VideoItem,
  TvBroadcastSettings,
  createClientItemId,
  resolveMediaSource,
  normalizeVideoCatalog,
  normalizeTvBroadcast,
} from '../engine/mediaCatalogLogic';
import {
  KioskSettings,
  createKioskSettingsWithPin,
  detectRuntimePlatform,
  getNativeKioskBridge,
  normalizeKioskSettings,
  sanitizePhoneNumber,
} from '../engine/kioskLogic';
import { apiClient } from '../services/apiClient';
import {
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ListVideo,
  Film,
  Tv,
  Shield,
  Phone,
  Home,
} from 'lucide-react';

interface VideoAdminTabProps {
  value: VideoCatalogSettings;
  onChange: (next: VideoCatalogSettings) => void;
}

export const VideoAdminTab: React.FC<VideoAdminTabProps> = ({ value, onChange }) => {
  const catalog = normalizeVideoCatalog(value);
  const [subMode, setSubMode] = useState<'videos' | 'playlists'>('videos');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadMsg, setUploadMsg] = useState<string>('');
  const [uploadErr, setUploadErr] = useState<string>('');

  const addPlaylist = () => {
    const next: VideoPlaylist = {
      id: createClientItemId('pl'),
      title: 'Yeni Playlist',
      description: '',
      emoji: '🎬',
      ageGroup: 'tumu',
      timeSlot: 'tumu',
      startHour: '',
      endHour: '',
      enabled: true,
      order: catalog.playlists.length + 1,
    };
    onChange({ ...catalog, playlists: [...catalog.playlists, next] });
  };

  const updatePlaylist = (id: string, patch: Partial<VideoPlaylist>) => {
    onChange({
      ...catalog,
      playlists: catalog.playlists.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const removePlaylist = (id: string) => {
    onChange({
      playlists: catalog.playlists.filter((p) => p.id !== id),
      videos: catalog.videos.map((v) => (v.playlistId === id ? { ...v, playlistId: '' } : v)),
    });
  };

  const addVideo = () => {
    const next: VideoItem = {
      id: createClientItemId('vid'),
      title: 'Yeni Video',
      description: '',
      sourceType: 'youtube',
      url: '',
      thumbnailUrl: '',
      durationLabel: '',
      playlistId: catalog.playlists[0]?.id || '',
      ageGroup: 'tumu',
      timeSlot: 'tumu',
      startHour: '',
      endHour: '',
      enabled: true,
      order: catalog.videos.length + 1,
    };
    onChange({ ...catalog, videos: [next, ...catalog.videos] });
  };

  const updateVideo = (id: string, patch: Partial<VideoItem>) => {
    onChange({
      ...catalog,
      videos: catalog.videos.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    });
  };

  const removeVideo = (id: string) => {
    onChange({
      ...catalog,
      videos: catalog.videos.filter((v) => v.id !== id),
    });
  };

  const handleUploadFile = async (videoId: string, file: File | null) => {
    if (!file) return;
    setUploadingId(videoId);
    setUploadMsg('');
    setUploadErr('');
    try {
      const res = await apiClient.uploadVideoFile(file);
      if (res.ok && res.url) {
        updateVideo(videoId, { sourceType: 'server', url: res.url });
        setUploadMsg(`Sunucuya yüklendi: ${res.url}`);
      }
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Video dosyası yüklenemedi.');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/30">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('videos')}
            className={`px-3 py-1.5 rounded-xl font-black inline-flex items-center gap-1.5 cursor-pointer ${
              subMode === 'videos'
                ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/60'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5" /> Videolar ({catalog.videos.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('playlists')}
            className={`px-3 py-1.5 rounded-xl font-black inline-flex items-center gap-1.5 cursor-pointer ${
              subMode === 'playlists'
                ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/60'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ListVideo className="w-3.5 h-3.5" /> Playlistler ({catalog.playlists.length})
          </button>
        </div>

        <button
          type="button"
          onClick={subMode === 'videos' ? addVideo : addPlaylist}
          className="px-3 py-1.5 rounded-xl bg-[#D4AF37] text-[#121316] font-black inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{subMode === 'videos' ? 'Video Ekle' : 'Playlist Ekle'}</span>
        </button>
      </div>

      {uploadMsg && (
        <p className="text-emerald-400 font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" /> {uploadMsg}
        </p>
      )}
      {uploadErr && (
        <p className="text-rose-400 font-bold flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4" /> {uploadErr}
        </p>
      )}

      {subMode === 'playlists' ? (
        <div className="space-y-3">
          {catalog.playlists.map((pl) => (
            <div key={pl.id} className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-3.5 space-y-2.5">
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  value={pl.emoji}
                  onChange={(e) => updatePlaylist(pl.id, { emoji: e.target.value })}
                  className="col-span-2 sm:col-span-1 text-center px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                  aria-label="Emoji"
                />
                <input
                  type="text"
                  value={pl.title}
                  onChange={(e) => updatePlaylist(pl.id, { title: e.target.value })}
                  placeholder="Playlist adı"
                  className="col-span-8 sm:col-span-9 px-3 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB] font-bold"
                />
                <div className="col-span-2 flex items-center justify-end gap-1.5">
                  <input
                    type="checkbox"
                    checked={pl.enabled}
                    onChange={(e) => updatePlaylist(pl.id, { enabled: e.target.checked })}
                    title="Aktif"
                  />
                  <button
                    type="button"
                    onClick={() => removePlaylist(pl.id)}
                    className="p-1.5 rounded-lg bg-rose-950/70 text-rose-300 hover:bg-rose-900 cursor-pointer"
                    title="Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={pl.description}
                onChange={(e) => updatePlaylist(pl.id, { description: e.target.value })}
                placeholder="Kısa açıklama"
                className="w-full px-3 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-slate-200"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={pl.ageGroup}
                  onChange={(e) => updatePlaylist(pl.id, { ageGroup: e.target.value as any })}
                  className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                >
                  {AGE_GROUP_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
                <select
                  value={pl.timeSlot}
                  onChange={(e) => updatePlaylist(pl.id, { timeSlot: e.target.value as any })}
                  className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                >
                  {TIME_SLOT_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
                <input
                  type="time"
                  value={pl.startHour || ''}
                  onChange={(e) => updatePlaylist(pl.id, { startHour: e.target.value })}
                  className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                  title="Başlangıç saati"
                />
                <input
                  type="time"
                  value={pl.endHour || ''}
                  onChange={(e) => updatePlaylist(pl.id, { endHour: e.target.value })}
                  className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                  title="Bitiş saati"
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {catalog.videos.length === 0 ? (
            <div className="bg-[#1A1C20] border border-dashed border-[#D4AF37]/40 rounded-2xl p-6 text-center text-slate-300">
              Henüz video eklenmedi. Yukarıdaki <strong>Video Ekle</strong> butonuna basın ve sunucu, YouTube, Vimeo veya doğrudan URL girin.
            </div>
          ) : (
            catalog.videos.map((v) => {
              const resolved = v.url ? resolveMediaSource(v.url, v.sourceType) : null;
              return (
                <div key={v.id} className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={v.title}
                      onChange={(e) => updateVideo(v.id, { title: e.target.value })}
                      placeholder="Video başlığı"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB] font-bold"
                    />
                    <label className="flex items-center gap-1 text-[11px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={v.enabled}
                        onChange={(e) => updateVideo(v.id, { enabled: e.target.checked })}
                      />
                      Aktif
                    </label>
                    <button
                      type="button"
                      onClick={() => removeVideo(v.id)}
                      className="p-1.5 rounded-lg bg-rose-950/70 text-rose-300 hover:bg-rose-900 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <select
                      value={v.sourceType}
                      onChange={(e) => updateVideo(v.id, { sourceType: e.target.value as any })}
                      className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                    >
                      {VIDEO_SOURCE_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={v.url}
                      onChange={(e) => updateVideo(v.id, { url: e.target.value })}
                      placeholder="URL (YouTube, Vimeo, .mp4, .m3u8 veya uploads/videolar/...)"
                      className="sm:col-span-7 px-3 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-slate-100"
                    />
                    <label className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/40 font-black inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingId === v.id ? '...' : 'Yükle'}</span>
                      <input
                        type="file"
                        accept=".mp4,.webm,.ogg,.m4v,video/*"
                        className="hidden"
                        onChange={(e) => handleUploadFile(v.id, e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  {resolved && resolved.kind === 'invalid' && (
                    <p className="text-[11px] text-rose-400 font-bold">{resolved.error}</p>
                  )}

                  <input
                    type="text"
                    value={v.description}
                    onChange={(e) => updateVideo(v.id, { description: e.target.value })}
                    placeholder="Kısa açıklama"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-slate-200"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <select
                      value={v.playlistId || ''}
                      onChange={(e) => updateVideo(v.id, { playlistId: e.target.value })}
                      className="col-span-2 sm:col-span-2 px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                    >
                      <option value="">Playlist seçilmedi</option>
                      {catalog.playlists.map((pl) => (
                        <option key={pl.id} value={pl.id}>{pl.emoji} {pl.title}</option>
                      ))}
                    </select>
                    <select
                      value={v.ageGroup}
                      onChange={(e) => updateVideo(v.id, { ageGroup: e.target.value as any })}
                      className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                    >
                      {AGE_GROUP_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                    <select
                      value={v.timeSlot}
                      onChange={(e) => updateVideo(v.id, { timeSlot: e.target.value as any })}
                      className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                    >
                      {TIME_SLOT_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                    <input
                      type="time"
                      value={v.startHour || ''}
                      onChange={(e) => updateVideo(v.id, { startHour: e.target.value })}
                      className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                      title="Başlangıç saati"
                    />
                    <input
                      type="time"
                      value={v.endHour || ''}
                      onChange={(e) => updateVideo(v.id, { endHour: e.target.value })}
                      className="px-2 py-1.5 rounded-lg bg-[#121316] border border-slate-700 text-[#F3E5AB]"
                      title="Bitiş saati"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

interface TvAdminTabProps {
  value: TvBroadcastSettings;
  onChange: (next: TvBroadcastSettings) => void;
}

export const TvAdminTab: React.FC<TvAdminTabProps> = ({ value, onChange }) => {
  const tv = normalizeTvBroadcast(value);
  const preview = tv.streamUrl ? resolveMediaSource(tv.streamUrl, tv.streamType) : null;

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
      <div className="bg-[#1A1C20] border border-[#D4AF37]/35 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-black text-[#F3E5AB] flex items-center gap-2">
              <Tv className="w-4 h-4 text-[#D4AF37]" /> Canlı TV Yayını
            </h4>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Buraya girilen canlı yayın URL’si portalın üst menüsündeki TV sekmesinde açılır.
            </p>
          </div>
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121316] border border-[#D4AF37]/40 font-black text-[#F3E5AB] cursor-pointer">
            <input
              type="checkbox"
              checked={tv.enabled}
              onChange={(e) => onChange({ ...tv, enabled: e.target.checked })}
            />
            <span>{tv.enabled ? 'Yayında' : 'Kapalı'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Kanal Başlığı</label>
            <input
              type="text"
              value={tv.channelTitle}
              onChange={(e) => onChange({ ...tv, channelTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-[#F3E5AB] font-bold"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Yayın Türü</label>
            <select
              value={tv.streamType}
              onChange={(e) => onChange({ ...tv, streamType: e.target.value as any })}
              className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-[#F3E5AB]"
            >
              {TV_STREAM_TYPE_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Canlı Yayın URL’si</label>
          <input
            type="text"
            value={tv.streamUrl}
            onChange={(e) => onChange({ ...tv, streamUrl: e.target.value })}
            placeholder="https://youtube.com/live/... veya https://.../stream.m3u8 veya https://.../video.mp4"
            className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-slate-100"
          />
          {preview && preview.kind === 'invalid' && (
            <p className="text-[11px] text-rose-400 font-bold mt-1">{preview.error}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Yedek Yayın URL’si (opsiyonel)</label>
            <input
              type="text"
              value={tv.backupUrl || ''}
              onChange={(e) => onChange({ ...tv, backupUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-slate-100"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Kapak / Poster URL (opsiyonel)</label>
            <input
              type="text"
              value={tv.posterUrl || ''}
              onChange={(e) => onChange({ ...tv, posterUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Yayın Açıklaması</label>
          <textarea
            rows={2}
            value={tv.description}
            onChange={(e) => onChange({ ...tv, description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-slate-100"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Yayın Akışı Notu</label>
          <input
            type="text"
            value={tv.scheduleNote || ''}
            onChange={(e) => onChange({ ...tv, scheduleNote: e.target.value })}
            placeholder="Örn: Her gün 10:00 ve 19:00 canlı ders"
            className="w-full px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-slate-100"
          />
        </div>
      </div>

      {preview && preview.kind !== 'invalid' && (
        <div className="bg-[#121316] border border-[#D4AF37]/30 rounded-2xl p-3">
          <p className="text-[11px] font-black text-[#D4AF37] mb-2">
            Önizleme ({preview.providerLabel})
          </p>
          <div className="aspect-video bg-black rounded-xl overflow-hidden">
            {preview.kind === 'iframe' ? (
              <iframe
                src={preview.embedUrl}
                title="TV Önizleme"
                className="w-full h-full border-0"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <video src={preview.playableUrl} controls className="w-full h-full" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface KioskAdminTabProps {
  value: KioskSettings;
  onChange: (next: KioskSettings) => void;
}

export const KioskAdminTab: React.FC<KioskAdminTabProps> = ({ value, onChange }) => {
  const kiosk = normalizeKioskSettings(value);
  const platform = detectRuntimePlatform();
  const bridge = getNativeKioskBridge();
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [pinErr, setPinErr] = useState('');

  const handleSetPin = () => {
    setPinMsg('');
    setPinErr('');
    if (newPin !== confirmPin) {
      setPinErr('Girilen iki parola eşleşmiyor.');
      return;
    }
    const created = createKioskSettingsWithPin(kiosk, newPin);
    if (!created.ok || !created.settings) {
      setPinErr(created.error || 'Parola oluşturulamadı.');
      return;
    }
    onChange(created.settings);
    setNewPin('');
    setConfirmPin('');
    setPinMsg('Ebeveyn parolası güncellendi. Kaydetmek için "Ayarları Kaydet" butonuna basın.');
  };

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
      <div className="bg-[#1A1C20] border border-[#D4AF37]/35 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-black text-[#F3E5AB] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#D4AF37]" /> Ebeveyn Parolalı Tam Ekran Kiosk Modu
            </h4>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Telefon, tablet ve PC üzerinde açılışta tam ekran kilitlenir, diğer uygulamaları engeller; telefon aramalarına izin verir.
            </p>
          </div>
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121316] border border-[#D4AF37]/40 font-black text-[#F3E5AB] cursor-pointer">
            <input
              type="checkbox"
              checked={kiosk.enabled}
              onChange={(e) => onChange({ ...kiosk, enabled: e.target.checked })}
            />
            <span>{kiosk.enabled ? 'Aktif' : 'Kapalı'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-200">
          <label className="flex items-center gap-2 bg-[#121316] p-2.5 rounded-xl border border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={kiosk.requirePinOnStartup}
              onChange={(e) => onChange({ ...kiosk, requirePinOnStartup: e.target.checked })}
            />
            <span>Açılışta ebeveyn parolası sor</span>
          </label>
          <label className="flex items-center gap-2 bg-[#121316] p-2.5 rounded-xl border border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={kiosk.lockFullscreen}
              onChange={(e) => onChange({ ...kiosk, lockFullscreen: e.target.checked })}
            />
            <span>Her zaman tam ekran aç</span>
          </label>
          <label className="flex items-center gap-2 bg-[#121316] p-2.5 rounded-xl border border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={kiosk.blockOtherApps}
              onChange={(e) => onChange({ ...kiosk, blockOtherApps: e.target.checked })}
            />
            <span>Başka uygulamaya geçişi engelle</span>
          </label>
          <label className="flex items-center gap-2 bg-[#121316] p-2.5 rounded-xl border border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={kiosk.autoStartOnBoot}
              onChange={(e) => onChange({ ...kiosk, autoStartOnBoot: e.target.checked })}
            />
            <span>Cihaz açılışında otomatik başlat</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="flex items-center gap-2 bg-emerald-950/50 p-2.5 rounded-xl border border-emerald-500/40 text-emerald-200 cursor-pointer">
            <input
              type="checkbox"
              checked={kiosk.allowPhoneCalls}
              onChange={(e) => onChange({ ...kiosk, allowPhoneCalls: e.target.checked })}
            />
            <Phone className="w-3.5 h-3.5" />
            <span>Telefon aramalarına izin ver</span>
          </label>
          <div>
            <label className="text-[11px] font-bold text-[#D4AF37] block mb-1">Acil Arama Numarası</label>
            <input
              type="tel"
              value={kiosk.emergencyPhone}
              onChange={(e) => onChange({ ...kiosk, emergencyPhone: sanitizePhoneNumber(e.target.value) })}
              placeholder="112"
              className="w-full px-3 py-1.5 rounded-xl bg-[#121316] border border-slate-700 text-[#F3E5AB] font-bold"
            />
          </div>
        </div>
      </div>

      {/* Parent PIN Update Card */}
      <div className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black text-[#F3E5AB]">
            Ebeveyn Kiosk Parolası ({kiosk.pinSet ? 'Tanımlı ✓' : 'Henüz Tanımlanmadı'})
          </h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
            placeholder="Yeni PIN (4–8 rakam)"
            className="px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-[#F3E5AB]"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
            placeholder="PIN tekrar"
            className="px-3 py-2 rounded-xl bg-[#121316] border border-slate-700 text-[#F3E5AB]"
          />
          <button
            type="button"
            onClick={handleSetPin}
            className="px-3 py-2 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-black cursor-pointer"
          >
            Parolayı Oluştur / Güncelle
          </button>
        </div>
        {pinMsg && <p className="text-emerald-400 font-bold">{pinMsg}</p>}
        {pinErr && <p className="text-rose-400 font-bold">{pinErr}</p>}
        <p className="text-[11px] text-slate-400">
          Parola cihazda tuzlanmış SHA-256 özeti olarak saklanır; düz metin tutulmaz.
        </p>
      </div>

      {/* Native Permission Controls */}
      {bridge && (
        <div className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void bridge.requestKioskPermissions()}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#121316] font-black cursor-pointer"
          >
            {platform === 'android' ? 'Android Kiosk İzinlerini İste' : 'Windows Başlangıç & Kiosk İznini Etkinleştir'}
          </button>
          {platform === 'android' && bridge.openHomeChooser && (
            <button
              type="button"
              onClick={() => bridge.openHomeChooser?.()}
              className="px-4 py-2 rounded-xl bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/40 font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" /> Varsayılan Ana Ekran (Launcher) Seç
            </button>
          )}
        </div>
      )}
    </div>
  );
};
