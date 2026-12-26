import React, { useState } from 'react';
import { sound } from '../services/soundService';
import { storage } from '../services/storageService';
import { GameSessionState } from '../types';
import {
  PORTAL_NAV_SECTIONS,
  PORTAL_THEME_OPTIONS,
  PortalThemeMode,
  PortalTabId,
} from '../engine/portalPreferencesLogic';
import { useFullscreen } from '../utils/useFullscreen';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  BarChart2,
  Star,
  User,
  Lock,
  Key,
  Phone,
  Shield,
} from 'lucide-react';

interface HeaderProps {
  childName: string;
  totalStars: number;
  sessionState: GameSessionState;
  activeTab: PortalTabId;
  themeMode: PortalThemeMode;
  kioskActive?: boolean;
  allowPhoneCalls?: boolean;
  onChangeThemeMode: (mode: PortalThemeMode) => void;
  onTabChange: (tab: PortalTabId) => void;
  onOpenReport: () => void;
  onOpenAdmin: () => void;
  onOpenKioskGate?: () => void;
  onOpenPhone?: () => void;
  onChangeName: (newName: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  childName,
  totalStars,
  sessionState,
  activeTab,
  themeMode,
  kioskActive,
  allowPhoneCalls,
  onChangeThemeMode,
  onTabChange,
  onOpenReport,
  onOpenAdmin,
  onOpenKioskGate,
  onOpenPhone,
  onChangeName,
}) => {
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [tempName, setTempName] = useState<string>(childName);

  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    sound.setMuted(next);
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      onChangeName(tempName.trim());
      setIsEditingName(false);
    }
  };

  return (
    <header className="w-full bg-[#121316] text-white border-b-2 border-[#D4AF37]/50 shadow-xl sticky top-0 z-40 px-2.5 sm:px-4 py-2 sm:py-2.5">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Brand & Child Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className="flex items-center gap-2 cursor-pointer group"
            onClick={() => onTabChange('lessons')}
          >
            <span className="text-xl sm:text-2xl group-hover:scale-110 transition-transform">📖</span>
            <div>
              <h1 className="text-xs sm:text-base font-black text-[#F3E5AB] tracking-wide leading-none flex items-center gap-1.5">
                <span>İyilikler Diyarı</span>
              </h1>
              <span className="text-[9px] sm:text-[10px] text-[#D4AF37]/80 font-bold block mt-0.5">
                Elif-Ba &amp; İslami Macera
              </span>
            </div>
          </div>

          <div className="hidden sm:block h-6 w-px bg-[#D4AF37]/30" />

          {/* Child Name Badge */}
          {!isEditingName ? (
            <button
              onClick={() => {
                setTempName(childName);
                setIsEditingName(true);
              }}
              className="hidden sm:flex items-center gap-1.5 bg-[#1A1C20] hover:bg-[#252830] text-[#F3E5AB] text-xs px-3 py-1 rounded-xl font-bold border border-[#D4AF37]/40 transition shadow-inner"
              title="Öğrenci Adını Değiştir"
            >
              <User className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{childName}</span>
              <span className="text-[10px] text-[#D4AF37]/60">✎</span>
            </button>
          ) : (
            <form onSubmit={handleNameSubmit} className="flex items-center gap-1">
              <input
                type="text"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                maxLength={20}
                className="bg-[#1A1C20] border border-[#D4AF37] rounded-lg px-2 py-0.5 text-xs text-[#F3E5AB] w-24 outline-none font-bold"
                autoFocus
              />
              <button
                type="submit"
                className="bg-[#1B4D3E] text-[#F3E5AB] text-[10px] px-2 py-1 rounded-lg font-bold border border-[#D4AF37]/40"
              >
                Tamam
              </button>
            </form>
          )}
        </div>

        {/* Navigation Sections (Dersler / Oyunlar / Videolar / TV / Tuval) */}
        <nav
          aria-label="Ana Bölümler"
          className="grid grid-cols-5 sm:flex bg-[#1A1C20] p-1 rounded-2xl border border-[#D4AF37]/30 text-[10px] sm:text-xs font-black shadow-inner order-3 md:order-2 w-full md:w-auto justify-center gap-0.5 sm:gap-1"
        >
          {PORTAL_NAV_SECTIONS.map((sec) => {
            if (sec.href) {
              return (
                <a
                  key={sec.id}
                  href={sec.href}
                  data-testid={`nav-${sec.id}`}
                  title={sec.title}
                  className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 px-1.5 sm:px-3 py-1.5 rounded-xl text-[#D4AF37]/85 hover:text-[#F3E5AB] hover:bg-[#252830] transition whitespace-nowrap"
                >
                  <span>{sec.emoji}</span>
                  <span>{sec.label}</span>
                </a>
              );
            }

            const isActive = activeTab === sec.id;
            const isGames = sec.id === 'games';
            const isTv = sec.id === 'tv';
            return (
              <button
                key={sec.id}
                type="button"
                data-testid={`nav-${sec.id}`}
                onClick={() => onTabChange(sec.id as PortalTabId)}
                title={sec.title}
                className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 px-1.5 sm:px-3 py-1.5 rounded-xl transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? isGames
                      ? 'bg-[#D4AF37] text-[#121316] font-black shadow-sm'
                      : isTv
                        ? 'bg-rose-700 text-white border border-rose-300/60 shadow-sm'
                        : 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/40 shadow-sm'
                    : 'text-[#D4AF37]/75 hover:text-[#F3E5AB] hover:bg-[#252830]/60'
                }`}
              >
                <span>{sec.emoji}</span>
                <span>{sec.label}</span>
                {isGames && !sessionState.gameUnlocked && (
                  <Lock className={`hidden sm:inline w-3 h-3 ${isActive ? 'text-[#121316]' : 'text-[#D4AF37]'}`} />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Tools (Theme Switcher, Stars, Report, Audio, Fullscreen) */}
        <div className="flex items-center gap-1.5 sm:gap-2 order-2 md:order-3">
          {/* 3-Mode Theme Switcher: Açık / Koyu / Kur'an Sayfaları */}
          <div
            role="group"
            aria-label="Görünüm Teması"
            className="flex items-center bg-[#1A1C20] border border-[#D4AF37]/40 rounded-xl p-0.5 shadow-inner"
          >
            {PORTAL_THEME_OPTIONS.map((t) => {
              const active = themeMode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`theme-switcher-${t.id}`}
                  onClick={() => onChangeThemeMode(t.id)}
                  title={`${t.label}: ${t.desc}`}
                  className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-black transition flex items-center gap-1 cursor-pointer ${
                    active
                      ? t.id === 'mushaf'
                        ? 'bg-[#F5ECD7] text-[#1B4D3E] shadow-sm'
                        : 'bg-[#D4AF37] text-[#121316] shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{t.emoji}</span>
                  <span className="hidden lg:inline">{t.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Stars Pill in Gold Varak */}
          <div className="flex items-center gap-1 bg-[#1A1C20] border border-[#D4AF37] text-[#F3E5AB] px-2.5 py-1 rounded-xl text-xs font-black shadow-sm tabular-nums">
            <Star className="w-3.5 h-3.5 text-[#D4AF37] fill-[#D4AF37]" />
            <span>{totalStars}</span>
          </div>

          {/* Report Button */}
          <button
            onClick={onOpenReport}
            className="p-1.5 rounded-xl text-[#F3E5AB] bg-[#1B4D3E] hover:bg-[#2D6A53] border border-[#D4AF37]/50 transition shadow"
            title="Ebeveyn & Öğretmen Karnesi"
          >
            <BarChart2 className="w-4 h-4 text-[#D4AF37]" />
          </button>

          {/* Quick Phone Button (Always allowed in Kiosk mode) */}
          {allowPhoneCalls && onOpenPhone && (
            <button
              type="button"
              data-testid="header-phone-btn"
              onClick={onOpenPhone}
              className="p-1.5 rounded-xl text-white bg-emerald-700 hover:bg-emerald-600 border border-emerald-400/60 transition shadow cursor-pointer"
              title="Telefon Araması Aç"
            >
              <Phone className="w-4 h-4" />
            </button>
          )}

          {/* Kiosk Lock Button */}
          {onOpenKioskGate && (
            <button
              type="button"
              data-testid="header-kiosk-btn"
              onClick={onOpenKioskGate}
              className={`p-1.5 rounded-xl border transition shadow cursor-pointer ${
                kioskActive
                  ? 'text-[#121316] bg-[#D4AF37] border-[#F3E5AB]'
                  : 'text-[#F3E5AB] bg-[#1A1C20] hover:bg-[#252830] border-[#D4AF37]/40'
              }`}
              title={kioskActive ? 'Ebeveyn Kiosk Kilidi Açık' : 'Ebeveyn Kiosk Kilidi'}
            >
              <Shield className="w-4 h-4" />
            </button>
          )}

          {/* Admin Panel Button */}
          <button
            onClick={onOpenAdmin}
            className="p-1.5 rounded-xl text-[#F3E5AB] bg-[#1A1C20] hover:bg-[#252830] border border-[#D4AF37]/50 transition shadow"
            title="Öğretmen & Yönetici Paneli"
          >
            <Key className="w-4 h-4 text-[#D4AF37]" />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            className={`p-1.5 rounded-xl border transition ${
              isMuted
                ? 'bg-rose-950/80 border-rose-500 text-rose-300'
                : 'bg-[#1A1C20] border-[#D4AF37]/40 text-[#F3E5AB] hover:bg-[#252830]'
            }`}
            title={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#D4AF37]" />}
          </button>

          {/* Fullscreen Toggle (Top-Right across Mobile, Tablet & Desktop) */}
          <button
            type="button"
            data-testid="header-fullscreen-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className={`p-1.5 rounded-xl border transition cursor-pointer ${
              isFullscreen
                ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB]'
                : 'bg-[#1A1C20] border-[#D4AF37]/40 text-[#F3E5AB] hover:bg-[#252830]'
            }`}
            title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-[#D4AF37]" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
