import React, { useState, useEffect, useCallback } from 'react';
import { storage } from '../services/storageService';
import { sound } from '../services/soundService';
import { apiClient, DbTableStats } from '../services/apiClient';
import { SystemSettings, AudioVolumeSettings } from '../types';
import { AudioStudioTab } from './AudioStudioTab';
import { GameAudioAdminTab } from './GameAudioAdminTab';
import { VideoAdminTab, TvAdminTab, KioskAdminTab } from './MediaAdminTab';
import { DEFAULT_VIDEO_CATALOG, DEFAULT_TV_BROADCAST, normalizeVideoCatalog, normalizeTvBroadcast } from '../engine/mediaCatalogLogic';
import { DEFAULT_KIOSK_SETTINGS, normalizeKioskSettings } from '../engine/kioskLogic';
import { QUALITY_LEVEL_LIST, clampQualityLevel, getQualityProfile } from '../engine/qualitySettingsLogic';
import { PORTAL_THEME_OPTIONS, normalizePortalThemeMode } from '../engine/portalPreferencesLogic';
import { arcadeSfx } from '../services/arcadeSfx';
import {
  X,
  Key,
  Calendar,
  Megaphone,
  FolderTree,
  CheckCircle2,
  Lock,
  Unlock,
  Save,
  Sliders,
  Database,
  Download,
  RotateCcw,
  LogOut,
  RefreshCw,
  Compass,
  Smartphone,
  Sparkles,
  Music,
  Palette,
  Film,
  Tv,
  Shield,
} from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsUpdated: () => void;
  onResetInstall?: () => void;
}

type AdminTab =
  | 'holiday_time'
  | 'audio_studio'
  | 'game_audio'
  | 'videos'
  | 'tv'
  | 'kiosk'
  | 'announcements'
  | 'database'
  | 'folder_tree';

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  onSettingsUpdated,
  onResetInstall,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(false);
  const [adminUser, setAdminUser] = useState<string>('admin');
  const [usernameInput, setUsernameInput] = useState<string>('admin');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('holiday_time');

  // Form states
  const [settings, setSettings] = useState<SystemSettings>(storage.getSettings());
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // SQLite stats & maintenance states
  const [dbStats, setDbStats] = useState<{
    db_engine: string;
    db_file: string;
    db_size_bytes: number;
    installed: boolean;
    tables: DbTableStats | null;
  } | null>(null);
  const [loadingStats, setLoadingStats] = useState<boolean>(false);
  const [dbActionMsg, setDbActionMsg] = useState<string>('');
  const [dbActionErr, setDbActionErr] = useState<string>('');
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  const loadDbStats = useCallback(async () => {
    setLoadingStats(true);
    setDbActionErr('');
    try {
      const res = await apiClient.fetchDbStats();
      if (res.ok && res.stats) {
        setDbStats(res.stats);
      }
    } catch (err) {
      setDbActionErr(err instanceof Error ? err.message : 'Veritabanı istatistikleri alınamadı.');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSaveError('');
    setDbActionMsg('');
    setDbActionErr('');
    setConfirmResetOpen(false);
    setSettings(storage.getSettings());

    let cancelled = false;
    setCheckingSession(true);
    apiClient
      .checkAdminSession()
      .then((res) => {
        if (cancelled) return;
        setIsAuthenticated(Boolean(res.authenticated));
        if (res.user) {
          setAdminUser(res.user);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAuthenticated(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && isAuthenticated && activeTab === 'database') {
      loadDbStats();
    }
  }, [isOpen, isAuthenticated, activeTab, loadDbStats]);

  useEffect(() => {
    if (!isOpen) {
      arcadeSfx.stopAmbientMusic();
      return;
    }
    return () => {
      arcadeSfx.stopAmbientMusic();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const currentVolumes: AudioVolumeSettings = settings.ses_ayarlari ?? {
    voiceVolume: 1.0,
    sfxVolume: 0.22,
    celebrationVolume: 0.48,
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoggingIn(true);
    try {
      const res = await apiClient.loginAdmin(usernameInput.trim() || 'admin', passwordInput);
      setIsAuthenticated(true);
      setAdminUser(res.user || usernameInput.trim() || 'admin');
      setPasswordInput('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Giriş başarısız. Kullanıcı adı veya şifreyi kontrol ediniz.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await apiClient.logoutAdmin();
    setIsAuthenticated(false);
    setPasswordInput('');
    setDbStats(null);
  };

  const handleSave = async () => {
    setSaveSuccess(false);
    setSaveError('');
    setIsSaving(true);
    try {
      await apiClient.saveSettings(settings);
      storage.saveSettings(settings);
      sound.applyVolumeSettings(currentVolumes);
      setSaveSuccess(true);
      onSettingsUpdated();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Ayarlar SQLite veritabanına kaydedilemedi.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadBackup = async () => {
    setDbActionErr('');
    setDbActionMsg('');
    try {
      const base = (dbStats?.db_file || 'iyilikler_diyari.sqlite').split('/').pop() || 'iyilikler_diyari.sqlite';
      await apiClient.downloadSqliteBackup(base);
      setDbActionMsg('SQLite veritabanı yedeği indirildi.');
    } catch (err) {
      setDbActionErr(err instanceof Error ? err.message : 'Yedek indirilemedi.');
    }
  };

  const handleResetInstall = async () => {
    setIsResetting(true);
    setDbActionErr('');
    setDbActionMsg('');
    try {
      await apiClient.resetInstallLock();
      apiClient.clearSession();
      setIsAuthenticated(false);
      setConfirmResetOpen(false);
      onClose();
      onResetInstall?.();
    } catch (err) {
      setDbActionErr(err instanceof Error ? err.message : 'Kurulum kilidi sıfırlanamadı.');
    } finally {
      setIsResetting(false);
    }
  };

  const formatSizeKb = (bytes: number) => {
    if (!bytes) return '0 KB';
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#121316] text-white w-full max-w-4xl max-h-[92vh] rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-[#D4AF37] flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#D4AF37]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1A1C20] border border-[#D4AF37] flex items-center justify-center text-[#D4AF37]">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#F3E5AB]">
                Öğretmen & Yönetici Kontrol Paneli
              </h2>
              <p className="text-[11px] text-[#D4AF37]/80">
                SQLite Veritabanı · Ses Stüdyosu · Bayram/Tatil Kuralları · Duyurular
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                title="Oturumu Kapat"
                className="px-2.5 py-1.5 rounded-xl bg-[#1A1C20] hover:bg-rose-950/60 border border-[#D4AF37]/30 text-[11px] font-bold text-[#F3E5AB] flex items-center gap-1.5 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden sm:inline">{adminUser} · Çıkış</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        {checkingSession ? (
          <div className="py-16 text-center text-xs font-bold text-[#F3E5AB]">
            Yönetici oturumu kontrol ediliyor...
          </div>
        ) : !isAuthenticated ? (
          <div className="py-10 flex flex-col items-center justify-center text-center max-w-sm mx-auto w-full">
            <div className="w-16 h-16 rounded-full bg-[#1A1C20] border-2 border-[#D4AF37] flex items-center justify-center text-3xl mb-4 text-[#D4AF37]">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-base font-black text-[#F3E5AB] mb-1">Yönetici Girişi</h3>
            <p className="text-xs text-slate-400 mb-5">
              Kurulum sihirbazında belirlediğiniz yönetici kullanıcı adı ve şifreyi giriniz.
            </p>

            <form onSubmit={handleLogin} className="w-full flex flex-col gap-3">
              <input
                type="text"
                placeholder="Kullanıcı Adı"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                autoComplete="username"
                className="bg-[#1A1C20] border border-[#D4AF37]/50 rounded-2xl px-4 py-3 text-sm text-white outline-none text-center font-mono focus:border-[#D4AF37]"
              />
              <input
                type="password"
                placeholder="Yönetici Şifresi"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoComplete="current-password"
                className="bg-[#1A1C20] border border-[#D4AF37]/50 rounded-2xl px-4 py-3 text-sm text-white outline-none text-center font-mono focus:border-[#D4AF37]"
                autoFocus
              />
              <button
                type="submit"
                disabled={isLoggingIn}
                className="bg-[#1B4D3E] hover:bg-[#2D6A53] disabled:opacity-60 text-[#F3E5AB] border border-[#D4AF37] font-black text-xs py-3 rounded-2xl shadow transition cursor-pointer active:scale-95"
              >
                {isLoggingIn ? 'Doğrulanıyor...' : 'Giriş Yap'}
              </button>
              {errorMsg && <p className="text-xs text-rose-400 font-bold">{errorMsg}</p>}
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden py-4">
            {/* Nav Tabs */}
            <div className="flex flex-wrap gap-1.5 mb-4 bg-[#1A1C20] p-1.5 rounded-2xl border border-[#D4AF37]/30 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('holiday_time')}
                className={`flex-1 min-w-[120px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'holiday_time'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Bayram & Süreler</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audio_studio')}
                className={`flex-1 min-w-[130px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'audio_studio'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Ses Stüdyosu</span>
              </button>
              <button
                type="button"
                data-testid="admin-tab-game-audio"
                onClick={() => setActiveTab('game_audio')}
                className={`flex-1 min-w-[130px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'game_audio'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>Oyun Müzikleri</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('announcements')}
                className={`flex-1 min-w-[120px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'announcements'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Duyuru Panosu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('database')}
                className={`flex-1 min-w-[130px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'database'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>SQLite Veritabanı</span>
              </button>
              <button
                type="button"
                data-testid="admin-tab-videos"
                onClick={() => setActiveTab('videos')}
                className={`flex-1 min-w-[125px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'videos'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Videolar &amp; Playlist</span>
              </button>
              <button
                type="button"
                data-testid="admin-tab-tv"
                onClick={() => setActiveTab('tv')}
                className={`flex-1 min-w-[100px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'tv'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Canlı TV</span>
              </button>
              <button
                type="button"
                data-testid="admin-tab-kiosk"
                onClick={() => setActiveTab('kiosk')}
                className={`flex-1 min-w-[115px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'kiosk'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Kiosk Kilidi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('folder_tree')}
                className={`flex-1 min-w-[115px] py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'folder_tree'
                    ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50 shadow'
                    : 'text-[#D4AF37]/70 hover:text-white'
                }`}
              >
                <FolderTree className="w-3.5 h-3.5" />
                <span>Klasör Ağacı</span>
              </button>
            </div>

            {/* TAB 1: Holiday & Time Rules */}
            {activeTab === 'holiday_time' && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                <div className="bg-[#1A1C20] p-4 rounded-2xl border-2 border-[#D4AF37]/40 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🌙</span>
                      <h4 className="text-sm font-black text-[#F3E5AB]">
                        Bayram ve Tatil Modu (Oyunları Serbest Bırak)
                      </h4>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Bu mod açıkken çocukların oyun oynaması için <strong>ders/test çözme şartı aranmaz</strong>.
                      Oyunlar doğrudan serbest açılır.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        bayram_tatil_modu: !prev.bayram_tatil_modu,
                      }))
                    }
                    className={`px-5 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                      settings.bayram_tatil_modu
                        ? 'bg-emerald-600 text-white shadow-lg ring-2 ring-emerald-400'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {settings.bayram_tatil_modu ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    <span>{settings.bayram_tatil_modu ? 'Serbest (Açık)' : 'Normal Kural (Kapalı)'}</span>
                  </button>
                </div>

                {/* Duration Configs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-[#D4AF37] font-bold uppercase">Hafta İçi</span>
                      <h5 className="text-xs font-bold text-white mt-0.5">Oyun Süresi (Dk)</h5>
                    </div>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={settings.hafta_ici_oyun_suresi_dk}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hafta_ici_oyun_suresi_dk: Math.max(5, parseInt(e.target.value) || 30),
                        }))
                      }
                      className="mt-3 bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-3 py-2 text-center text-sm font-black text-[#F3E5AB] outline-none"
                    />
                  </div>

                  <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-[#D4AF37] font-bold uppercase">Hafta Sonu</span>
                      <h5 className="text-xs font-bold text-white mt-0.5">Oyun Süresi (Dk)</h5>
                    </div>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={settings.hafta_sonu_oyun_suresi_dk}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hafta_sonu_oyun_suresi_dk: Math.max(5, parseInt(e.target.value) || 60),
                        }))
                      }
                      className="mt-3 bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-3 py-2 text-center text-sm font-black text-[#F3E5AB] outline-none"
                    />
                  </div>

                  <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-[#D4AF37] font-bold uppercase">Dinlenme</span>
                      <h5 className="text-xs font-bold text-white mt-0.5">Zorunlu Mola (Dk)</h5>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={settings.mola_suresi_dk}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          mola_suresi_dk: Math.max(1, parseInt(e.target.value) || 10),
                        }))
                      }
                      className="mt-3 bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-3 py-2 text-center text-sm font-black text-[#F3E5AB] outline-none"
                    />
                  </div>
                </div>

                {/* Experimental Mobile & Tablet Sensors (Gyroscope & Shake) */}
                <div className="bg-[#1A1C20] p-4 rounded-2xl border border-amber-500/35 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-[#D4AF37]" />
                      <h4 className="text-xs sm:text-sm font-black text-[#F3E5AB]">
                        Deneysel Sensör Kontrolleri (Mobil &amp; Tablet)
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded-lg">
                      Deneysel
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Desteklenen cihazlarda oyunu eğerek yönlendirme (Jiroskop) veya sallayarak özel güç/aksiyon tetikleme özelliklerini açıp kapatabilirsiniz.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-[#121316] p-3 rounded-xl border border-[#D4AF37]/25 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-black text-[#F3E5AB]">
                          <Compass className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>Jiroskop (Eğim)</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Cihazı hafifçe eğerek karakteri yönlendir
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="toggle-experimental-gyro"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            deneysel_sensorler: {
                              gyroscopeEnabled: !(prev.deneysel_sensorler?.gyroscopeEnabled ?? false),
                              shakeEnabled: prev.deneysel_sensorler?.shakeEnabled ?? false,
                            },
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 cursor-pointer transition ${
                          settings.deneysel_sensorler?.gyroscopeEnabled
                            ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/70'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {settings.deneysel_sensorler?.gyroscopeEnabled ? 'Açık' : 'Kapalı'}
                      </button>
                    </div>

                    <div className="bg-[#121316] p-3 rounded-xl border border-[#D4AF37]/25 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-black text-[#F3E5AB]">
                          <Smartphone className="w-3.5 h-3.5 text-amber-300" />
                          <span>Sallama (Shake)</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Cihazı sallayarak aksiyon veya özel güç kullan
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="toggle-experimental-shake"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            deneysel_sensorler: {
                              gyroscopeEnabled: prev.deneysel_sensorler?.gyroscopeEnabled ?? false,
                              shakeEnabled: !(prev.deneysel_sensorler?.shakeEnabled ?? false),
                            },
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 cursor-pointer transition ${
                          settings.deneysel_sensorler?.shakeEnabled
                            ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/70'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {settings.deneysel_sensorler?.shakeEnabled ? 'Açık' : 'Kapalı'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Global 1-5 Grafik, Eklem & Fizik Kalitesi */}
                <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Grafik, Eklem & Fizik Kalitesi (1–5)</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Tüm 2D ve 3D oyunlarda karakter eklem sayısı, model detayı ve fizik alt adımlarını belirler.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-[#D4AF37]/20 text-[#F3E5AB] border border-[#D4AF37]/40 shrink-0">
                      Seviye {clampQualityLevel(settings.grafik_fizik_kalitesi)} · {getQualityProfile(settings.grafik_fizik_kalitesi).label}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {QUALITY_LEVEL_LIST.map((lvl) => {
                      const active = clampQualityLevel(settings.grafik_fizik_kalitesi) === lvl.level;
                      return (
                        <button
                          key={lvl.level}
                          type="button"
                          data-testid={`quality-level-${lvl.level}`}
                          onClick={() =>
                            setSettings((prev) => ({
                              ...prev,
                              grafik_fizik_kalitesi: lvl.level,
                            }))
                          }
                          className={`px-2 py-2.5 rounded-xl border text-center transition cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37] text-[#121316] border-[#F3E5AB] shadow-md ring-2 ring-[#D4AF37]/40 font-black'
                              : 'bg-[#121316] text-slate-300 border-slate-700 hover:border-[#D4AF37]/50 font-bold'
                          }`}
                        >
                          <div className="text-sm leading-none">{lvl.level}</div>
                          <div className="text-[10px] mt-1 leading-tight">{lvl.label}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121316] px-3 py-2 rounded-xl border border-white/10 text-[11px] text-slate-300">
                    <span>{getQualityProfile(settings.grafik_fizik_kalitesi).shortSummary}</span>
                    <span className="text-[#F3E5AB] font-bold">
                      {getQualityProfile(settings.grafik_fizik_kalitesi).jointSegments} Eklem · {getQualityProfile(settings.grafik_fizik_kalitesi).physicsSubsteps}x Fizik
                    </span>
                  </div>
                </div>

                {/* Portal Eğitim Modülü Tema Seçimi (Açık / Koyu / Kur'an Sayfaları) */}
                <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30 space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-amber-300" />
                      <span>Eğitim Modülü Tasarım Teması</span>
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Dersler, Elif-Ba çalışma alanı ve portal görünümünü Açık, Koyu veya Kur’an-ı Kerim Sayfaları (Mushaf) olarak ayarlayın.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PORTAL_THEME_OPTIONS.map((t) => {
                      const active = normalizePortalThemeMode(settings.tema_modu) === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-testid={`admin-theme-${t.id}`}
                          onClick={() =>
                            setSettings((prev) => ({
                              ...prev,
                              tema_modu: t.id,
                            }))
                          }
                          className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37] text-[#121316] border-[#F3E5AB] shadow-md ring-2 ring-[#D4AF37]/40'
                              : 'bg-[#121316] text-slate-200 border-slate-700 hover:border-[#D4AF37]/50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-black">
                            <span>{t.emoji}</span>
                            <span>{t.label}</span>
                          </div>
                          <p className={`text-[10px] mt-1 leading-snug ${active ? 'text-[#121316]/85 font-bold' : 'text-slate-400'}`}>
                            {t.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Audio Studio & Volume Mixer */}
            {activeTab === 'audio_studio' && (
              <AudioStudioTab
                volumes={currentVolumes}
                onVolumesChange={(nextVols) =>
                  setSettings((prev) => ({
                    ...prev,
                    ses_ayarlari: nextVols,
                  }))
                }
              />
            )}

            {/* TAB 2B: Per-Game Background Audio Controls */}
            {activeTab === 'game_audio' && (
              <GameAudioAdminTab
                gameAudioMap={settings.oyun_sesleri}
                onChange={(nextMap) =>
                  setSettings((prev) => ({
                    ...prev,
                    oyun_sesleri: nextMap,
                  }))
                }
              />
            )}

            {/* TAB 3: Announcements */}
            {activeTab === 'announcements' && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-[#F3E5AB]">Öğrenci Duyuru Yayın Durumu</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          duyuru: { ...prev.duyuru, aktif: !prev.duyuru.aktif },
                        }))
                      }
                      className={`px-4 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                        settings.duyuru.aktif
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {settings.duyuru.aktif ? '✅ Yayında (Aktif)' : '⏸️ Gizli (Pasif)'}
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] text-[#D4AF37] font-bold block mb-1">
                        Duyuru Başlığı (Örn: Sınav, Bayram Tebriği vb.):
                      </label>
                      <input
                        type="text"
                        value={settings.duyuru.baslik}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            duyuru: { ...prev.duyuru, baslik: e.target.value },
                          }))
                        }
                        className="w-full bg-[#121316] border border-[#D4AF37]/40 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-[#D4AF37] font-bold block mb-1">
                        Duyuru Metni:
                      </label>
                      <textarea
                        rows={3}
                        value={settings.duyuru.metin}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            duyuru: { ...prev.duyuru, metin: e.target.value },
                          }))
                        }
                        className="w-full bg-[#121316] border border-[#D4AF37]/40 rounded-xl p-3 text-xs text-white outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Local SQLite Database Management */}
            {activeTab === 'database' && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h4 className="text-sm font-black text-[#F3E5AB] flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#D4AF37]" />
                      <span>Yerel Dosya SQLite Veritabanı Durumu</span>
                    </h4>
                    <button
                      type="button"
                      onClick={loadDbStats}
                      disabled={loadingStats}
                      className="px-3 py-1.5 rounded-xl bg-[#121316] border border-[#D4AF37]/40 text-[11px] font-bold text-[#F3E5AB] flex items-center gap-1.5 hover:border-[#D4AF37] cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
                      <span>Yenile</span>
                    </button>
                  </div>

                  {dbStats ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-xs">
                        <div className="bg-[#121316] p-3 rounded-xl border border-slate-800">
                          <div className="text-[10px] uppercase text-[#D4AF37] font-bold">Motor</div>
                          <div className="font-mono font-bold text-emerald-300 mt-1">{dbStats.db_engine}</div>
                        </div>
                        <div className="bg-[#121316] p-3 rounded-xl border border-slate-800">
                          <div className="text-[10px] uppercase text-[#D4AF37] font-bold">Veritabanı Dosyası</div>
                          <div className="font-mono font-bold text-slate-200 mt-1 truncate">{dbStats.db_file}</div>
                        </div>
                        <div className="bg-[#121316] p-3 rounded-xl border border-slate-800">
                          <div className="text-[10px] uppercase text-[#D4AF37] font-bold">Dosya Boyutu</div>
                          <div className="font-mono font-bold text-[#F3E5AB] mt-1">
                            {formatSizeKb(dbStats.db_size_bytes)}
                          </div>
                        </div>
                      </div>

                      {dbStats.tables && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          {(
                            [
                              ['admins', 'Yöneticiler'],
                              ['settings', 'Sistem Ayarları'],
                              ['profiles', 'Süre Profilleri'],
                              ['calendar_rules', 'Takvim Kuralları'],
                              ['announcements', 'Duyurular'],
                              ['students', 'Öğrenciler'],
                              ['scores', 'Test Skorları'],
                              ['games', 'Oyun Kayıtları'],
                            ] as const
                          ).map(([key, label]) => (
                            <div
                              key={key}
                              className="bg-[#121316] px-3 py-2.5 rounded-xl border border-slate-800 flex items-center justify-between"
                            >
                              <span className="text-slate-300 text-[11px]">{label}</span>
                              <span className="font-mono font-black text-[#F3E5AB]">
                                {dbStats.tables?.[key] ?? 0}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-xs text-slate-400 py-4">
                      {loadingStats ? 'Veritabanı bilgileri yükleniyor...' : 'Bilgi alınamadı.'}
                    </div>
                  )}
                </div>

                {/* Backup & Install Reset Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30 flex flex-col justify-between gap-3">
                    <div>
                      <h5 className="text-xs font-black text-[#F3E5AB]">Veritabanı Yedeği Al</h5>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Tüm ayarları, duyuruları ve öğrenci skorlarını tek bir .sqlite dosyası olarak bilgisayarınıza indirin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadBackup}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] border border-[#D4AF37] text-[#F3E5AB] font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#D4AF37]" />
                      <span>SQLite Yedeği İndir (.sqlite)</span>
                    </button>
                  </div>

                  <div className="bg-[#1A1C20] p-4 rounded-2xl border border-rose-500/30 flex flex-col justify-between gap-3">
                    <div>
                      <h5 className="text-xs font-black text-rose-300">Kurulum Sihirbazını Yeniden Başlat</h5>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Kurulum kilidini kaldırır ve bir sonraki adımda Kurulum Sihirbazını tekrar açar (veritabanı silinmez).
                      </p>
                    </div>

                    {!confirmResetOpen ? (
                      <button
                        type="button"
                        onClick={() => setConfirmResetOpen(true)}
                        className="w-full py-2.5 px-4 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/50 text-rose-200 font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Kurulum Kilidini Sıfırla</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResetInstall}
                          disabled={isResetting}
                          className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
                        >
                          {isResetting ? 'Sıfırlanıyor...' : 'Evet, Sıfırla'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetOpen(false)}
                          className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {dbActionMsg && (
                  <p className="text-xs text-emerald-400 font-bold">{dbActionMsg}</p>
                )}
                {dbActionErr && (
                  <p className="text-xs text-rose-400 font-bold">{dbActionErr}</p>
                )}
              </div>
            )}

            {/* TAB: Videos & Playlists */}
            {activeTab === 'videos' && (
              <VideoAdminTab
                value={normalizeVideoCatalog(settings.video_katalogu ?? DEFAULT_VIDEO_CATALOG)}
                onChange={(next) =>
                  setSettings((prev) => ({ ...prev, video_katalogu: next }))
                }
              />
            )}

            {/* TAB: Live TV */}
            {activeTab === 'tv' && (
              <TvAdminTab
                value={normalizeTvBroadcast(settings.tv_yayini ?? DEFAULT_TV_BROADCAST)}
                onChange={(next) =>
                  setSettings((prev) => ({ ...prev, tv_yayini: next }))
                }
              />
            )}

            {/* TAB: Parental Kiosk Mode */}
            {activeTab === 'kiosk' && (
              <KioskAdminTab
                value={normalizeKioskSettings(settings.ebeveyn_kiosk ?? DEFAULT_KIOSK_SETTINGS)}
                onChange={(next) =>
                  setSettings((prev) => ({ ...prev, ebeveyn_kiosk: next }))
                }
              />
            )}

            {/* TAB 5: Folder Tree & Voice Dropping Guide */}
            {activeTab === 'folder_tree' && (
              <div className="flex-1 overflow-y-auto space-y-3 text-xs text-slate-300 pr-1">
                <div className="bg-[#1A1C20] p-4 rounded-2xl border border-[#D4AF37]/30">
                  <h4 className="text-xs font-black text-[#F3E5AB] mb-2">
                    📁 Kendi Ses Dosyalarınızı Yükleme Rehberi (FTP / Sunucu)
                  </h4>
                  <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                    Aşağıdaki klasör ağacı projede hazır olarak mevcuttur. İstediğiniz derse veya oyuna kendi stüdyo kayıtlarınızı (MP3) atabilirsiniz. Ses dosyası yoksa sistem otomatik olarak kadın TTS ile okur:
                  </p>

                  <div className="bg-[#121316] p-3 rounded-xl border border-slate-700 font-mono text-[11px] space-y-1 text-emerald-300">
                    <div>📂 <strong>dersler/</strong></div>
                    <div className="pl-4">├── 📂 01_elifba_harfler/ses/ (01.mp3 ... 28.mp3)</div>
                    <div className="pl-4">├── 📂 02_harekeler/ses/ (harekeli harf kayıtları)</div>
                    <div className="pl-4">├── 📂 03_uc_harfli/ses/ (kelime okunuşları)</div>
                    <div className="pl-4">├── 📂 04_cezm/ses/ (cezimli kelimeler)</div>
                    <div className="pl-4">├── 📂 05_sedde/ses/ (şeddeli kelimeler)</div>
                    <div className="pl-4">├── 📂 06_tenvin/ses/ (tenvinli kelimeler)</div>
                    <div className="pl-4">├── 📂 07_med/ses/ (uzatma harfleri)</div>
                    <div className="pl-4">└── 📂 08_kisa_sureler/ses/ (Fatiha, İhlas sureleri)</div>
                    <div className="mt-2">📂 <strong>oyunlar/</strong></div>
                    <div className="pl-4">├── 📂 01_hicret/ses/ (Talaal Bedru vb. ezgiler)</div>
                    <div className="pl-4">├── 📂 02_muezza/ses/ (Kedi Müezzâ sesleri)</div>
                    <div className="pl-4">└── 📂 03_kitmir/ses/ (Kıtmir dua sesleri)</div>
                    <div className="mt-2">📂 <strong>uploads/videolar/</strong> (MP4 / WebM / OGG video dosyaları)</div>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Save Button */}
            <div className="pt-4 border-t border-[#D4AF37]/30 flex flex-wrap items-center justify-between gap-2">
              {saveSuccess ? (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Ayarlar SQLite Veritabanına Kaydedildi!
                </span>
              ) : saveError ? (
                <span className="text-xs font-bold text-rose-400">{saveError}</span>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Değişiklikleri SQLite veritabanına işlemek için Kaydet butonuna basınız.
                </span>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="bg-[#1B4D3E] hover:bg-[#2D6A53] disabled:opacity-60 text-[#F3E5AB] border border-[#D4AF37] font-black text-xs px-6 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer shadow active:scale-95"
              >
                <Save className="w-4 h-4 text-[#D4AF37]" />
                <span>{isSaving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

