import React, { useMemo, useState } from 'react';
import { TvBroadcastSettings, resolveMediaSource } from '../engine/mediaCatalogLogic';
import { Tv, Radio, RefreshCw, Settings2, ExternalLink } from 'lucide-react';

interface TvViewProps {
  broadcast: TvBroadcastSettings;
  onOpenAdmin: () => void;
}

export const TvView: React.FC<TvViewProps> = ({ broadcast, onOpenAdmin }) => {
  const [useBackup, setUseBackup] = useState(false);

  const selectedUrl = useBackup && broadcast.backupUrl ? broadcast.backupUrl : broadcast.streamUrl;

  const resolved = useMemo(() => {
    if (!selectedUrl) return null;
    return resolveMediaSource(selectedUrl, useBackup ? 'auto' : broadcast.streamType);
  }, [selectedUrl, useBackup, broadcast.streamType]);

  const isLive = broadcast.enabled && Boolean(resolved && resolved.kind !== 'invalid');

  return (
    <div className="space-y-5">
      <section className="portal-surface border-2 border-[#D4AF37]/50 rounded-3xl overflow-hidden shadow-2xl">
        {/* Top Channel Header */}
        <div className="px-5 py-4 bg-[#121316] border-b border-[#D4AF37]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-black border ${
                  isLive
                    ? 'bg-rose-700 text-white border-rose-400'
                    : 'bg-[#1A1C20] text-slate-300 border-slate-600'
                }`}
              >
                <Radio className={`w-3 h-3 ${isLive ? 'animate-pulse' : ''}`} />
                <span>{isLive ? 'CANLI YAYIN' : 'YAYIN BEKLENİYOR'}</span>
              </span>
              {resolved && resolved.kind !== 'invalid' && (
                <span className="text-[10px] font-bold text-[#D4AF37] bg-[#1A1C20] px-2 py-0.5 rounded-lg border border-[#D4AF37]/30">
                  {resolved.providerLabel}
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#F3E5AB] flex items-center gap-2">
              <Tv className="w-5 h-5 text-[#D4AF37]" />
              <span>{broadcast.channelTitle || 'İyilikler Diyarı Canlı TV'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {broadcast.backupUrl && (
              <button
                type="button"
                onClick={() => setUseBackup((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#1A1C20] hover:bg-[#252830] text-[#F3E5AB] border border-[#D4AF37]/40 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{useBackup ? 'Ana Yayına Dön' : 'Yedek Yayın'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdmin}
              data-testid="tv-open-admin-btn"
              className="px-3 py-1.5 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/50 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Yayın Ayarları</span>
            </button>
          </div>
        </div>

        {/* Player Stage */}
        <div className="aspect-video bg-[#0B0C0E] flex items-center justify-center relative">
          {isLive && resolved ? (
            resolved.kind === 'iframe' ? (
              <iframe
                src={resolved.embedUrl}
                title={broadcast.channelTitle}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <video
                src={resolved.playableUrl}
                poster={broadcast.posterUrl || undefined}
                controls
                autoPlay
                playsInline
                className="w-full h-full"
              >
                Tarayıcınız bu yayın formatını desteklemiyor.
              </video>
            )
          ) : (
            <div className="max-w-lg text-center px-6 py-10 space-y-3">
              <div className="text-5xl">📺</div>
              <h3 className="text-base sm:text-lg font-black text-[#F3E5AB]">
                {!broadcast.enabled
                  ? 'Canlı yayın şu an kapalı'
                  : 'Geçerli yayın bağlantısı tanımlanmadı'}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {resolved?.error ||
                  broadcast.description ||
                  'Yönetici Paneli → Canlı TV sekmesinden YouTube Live, Vimeo Live, HLS (.m3u8) veya doğrudan canlı yayın URL’sini girip yayını başlatabilirsiniz.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="px-4 py-2 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] text-xs font-black cursor-pointer"
                >
                  Yönetici Panelinden Yayın Ekle
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Channel Description & Schedule Footer */}
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#D4AF37]/25">
          <div className="space-y-1 text-xs">
            {broadcast.description && <p className="portal-muted leading-relaxed">{broadcast.description}</p>}
            {broadcast.scheduleNote && (
              <p className="font-bold text-[#D4AF37]">{broadcast.scheduleNote}</p>
            )}
          </div>
          {isLive && resolved && /^https?:\/\//i.test(resolved.playableUrl) && (
            <a
              href={resolved.playableUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-[#1A1C20] text-[#F3E5AB] border border-[#D4AF37]/35 text-[11px] font-black inline-flex items-center gap-1.5 shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Kaynağı Aç</span>
            </a>
          )}
        </div>
      </section>
    </div>
  );
};
