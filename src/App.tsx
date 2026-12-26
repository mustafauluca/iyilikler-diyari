import React, { useState, useEffect } from 'react';
import { ALL_LESSONS } from './data/lessonsData';
import { storage } from './services/storageService';
import { sound } from './services/soundService';
import { Lesson, GameSessionState, SystemSettings } from './types';
import { Header } from './components/Header';
import { LessonsList } from './components/LessonsList';
import { LessonView } from './components/LessonView';
import { GamesHub } from './games/GamesHub';
import { VideosView } from './components/VideosView';
import { TvView } from './components/TvView';
import { KioskGateModal } from './components/KioskGateModal';
import { ParentReportModal } from './components/ParentReportModal';
import { BreakModal } from './components/BreakModal';
import { AdminModal } from './components/AdminModal';
import { InstallWizard } from './components/InstallWizard';
import { apiClient, InstallStatusPayload } from './services/apiClient';
import { resolveGameSlug } from './engine/gameLogic';
import { GameRenderer } from './games/GameRenderer';
import {
  PortalThemeMode,
  PortalTabId,
  normalizePortalThemeMode,
} from './engine/portalPreferencesLogic';
import {
  DEFAULT_VIDEO_CATALOG,
  DEFAULT_TV_BROADCAST,
  normalizeVideoCatalog,
  normalizeTvBroadcast,
} from './engine/mediaCatalogLogic';
import {
  DEFAULT_KIOSK_SETTINGS,
  detectRuntimePlatform,
  getNativeKioskBridge,
  normalizeKioskSettings,
  shouldPromptKioskOnStartup,
  KioskSettings,
} from './engine/kioskLogic';

declare global {
  interface Window {
    __STANDALONE_GAME_ID__?: string;
  }
}

function getInitialStandaloneGameSlug(): string | null {
  if (typeof window === 'undefined') return null;
  if (window.__STANDALONE_GAME_ID__) return window.__STANDALONE_GAME_ID__;
  const params = new URLSearchParams(window.location.search);
  return params.get('oyun');
}

export default function App() {
  const [standaloneSlug, setStandaloneSlug] = useState<string | null>(
    getInitialStandaloneGameSlug
  );
  const [childName, setChildName] = useState<string>(storage.getChildName());
  const [totalStars, setTotalStars] = useState<number>(storage.getTotalStars());
  const [sessionState, setSessionState] = useState<GameSessionState>(storage.getSessionState());
  const [settings, setSettings] = useState<SystemSettings>(storage.getSettings());
  const [activeTab, setActiveTab] = useState<PortalTabId>(() =>
    standaloneSlug ? 'games' : 'lessons'
  );
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [checkingInstall, setCheckingInstall] = useState<boolean>(() => !standaloneSlug);
  const [installStatus, setInstallStatus] = useState<InstallStatusPayload | null>(null);
  const [kioskGateMode, setKioskGateMode] = useState<'startup' | 'parent_unlock' | null>(() => {
    const initialSettings = storage.getSettings();
    const kiosk = normalizeKioskSettings(initialSettings.ebeveyn_kiosk ?? DEFAULT_KIOSK_SETTINGS);
    return shouldPromptKioskOnStartup(kiosk, detectRuntimePlatform()) ? 'startup' : null;
  });
  const [kioskSessionUnlocked, setKioskSessionUnlocked] = useState<boolean>(false);

  const refreshInstallAndHydrate = React.useCallback(async () => {
    try {
      const status = await apiClient.getInstallStatus();
      setInstallStatus(status);
      if (status.installed) {
        const hydrated = await storage.hydrateSettingsFromServer();
        setSettings(hydrated);
        setSessionState(storage.getSessionState());
        if (hydrated.ses_ayarlari) {
          sound.applyVolumeSettings(hydrated.ses_ayarlari);
        }
      }
    } catch {
      // Static/offline fallback when no PHP/Node backend is active
      setInstallStatus(null);
    } finally {
      setCheckingInstall(false);
    }
  }, []);

  const themeMode = normalizePortalThemeMode(settings.tema_modu);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('dark', 'mushaf', 'theme-acik', 'theme-koyu', 'theme-mushaf');
    root.classList.add(`theme-${themeMode}`);
    if (themeMode === 'koyu') root.classList.add('dark');
    if (themeMode === 'mushaf') root.classList.add('mushaf');
    root.dataset.theme = themeMode;
  }, [themeMode]);

  const kioskSettings = normalizeKioskSettings(settings.ebeveyn_kiosk ?? DEFAULT_KIOSK_SETTINGS);
  const videoCatalog = normalizeVideoCatalog(settings.video_katalogu ?? DEFAULT_VIDEO_CATALOG);
  const tvBroadcast = normalizeTvBroadcast(settings.tv_yayini ?? DEFAULT_TV_BROADCAST);

  useEffect(() => {
    const bridge = getNativeKioskBridge();
    if (bridge) {
      bridge.setAutoStart(kioskSettings.autoStartOnBoot);
      bridge.setKioskLocked(kioskSettings.enabled && kioskSettings.blockOtherApps && !kioskSessionUnlocked);
    }
  }, [kioskSettings.enabled, kioskSettings.autoStartOnBoot, kioskSettings.blockOtherApps, kioskSessionUnlocked]);

  useEffect(() => {
    const onUpdated = () => {
      setSettings(storage.getSettings());
      setSessionState(storage.getSessionState());
    };
    const onNativePinRequest = () => {
      setKioskGateMode('parent_unlock');
    };
    window.addEventListener('iyilikler:settings-updated', onUpdated);
    window.addEventListener('iyilikler:kiosk-pin-request', onNativePinRequest);
    return () => {
      window.removeEventListener('iyilikler:settings-updated', onUpdated);
      window.removeEventListener('iyilikler:kiosk-pin-request', onNativePinRequest);
    };
  }, []);

  // Initial sound warmup, install check, and state hydration
  useEffect(() => {
    sound.syncVolumesFromStorage();
    sound.warmup();
    setChildName(storage.getChildName());
    setTotalStars(storage.getTotalStars());
    setSessionState(storage.getSessionState());
    if (!standaloneSlug) {
      refreshInstallAndHydrate();
    } else {
      setCheckingInstall(false);
    }
  }, [standaloneSlug, refreshInstallAndHydrate]);

  // Timer loop for Play Time & Break Time
  useEffect(() => {
    const timer = setInterval(() => {
      if (sessionState.isBreakActive) {
        const updated = storage.decrementBreakTime(1);
        setSessionState({ ...updated });
      } else if ((activeTab === 'games' || standaloneSlug) && sessionState.gameUnlocked) {
        const updated = storage.decrementPlayTime(1);
        setSessionState({ ...updated });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTab, standaloneSlug, sessionState.isBreakActive, sessionState.gameUnlocked]);

  const handleAddStars = (count: number) => {
    const updated = storage.addStars(count);
    setTotalStars(updated);
  };

  const handleChangeChildName = (newName: string) => {
    storage.setChildName(newName);
    setChildName(newName);
  };

  const handleChangeThemeMode = (nextTheme: PortalThemeMode) => {
    const nextSettings: SystemSettings = {
      ...storage.getSettings(),
      tema_modu: nextTheme,
    };
    setSettings(nextSettings);
    storage.saveSettings(nextSettings);
    void apiClient
      .checkAdminSession()
      .then((res) => {
        if (res.authenticated) {
          return apiClient.saveSettings(nextSettings);
        }
        return undefined;
      })
      .catch(() => {});
  };

  const handleTestCompleted = () => {
    const updatedSession = storage.getSessionState();
    setSessionState({ ...updatedSession });
  };

  const handleBypassBreak = () => {
    const updated = storage.decrementBreakTime(sessionState.breakRemainingSeconds);
    setSessionState({ ...updated });
  };

  const handleExitStandalone = () => {
    if (typeof window !== 'undefined' && window.__STANDALONE_GAME_ID__) {
      window.location.href = new URL('index.php', document.baseURI).toString();
      return;
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('oyun');
      url.searchParams.delete('autostart');
      window.history.replaceState({}, '', url.toString());
    }
    setStandaloneSlug(null);
    setActiveTab('games');
  };

  const handleOpenPhoneDialer = () => {
    const bridge = getNativeKioskBridge();
    if (bridge) {
      bridge.openPhoneDialer('');
      return;
    }
    window.location.href = `tel:${kioskSettings.emergencyPhone || '112'}`;
  };

  const handleOpenAdminGuarded = () => {
    if (kioskSettings.enabled && kioskSettings.pinSet && !kioskSessionUnlocked) {
      setKioskGateMode('parent_unlock');
      return;
    }
    setIsAdminOpen(true);
  };

  const handleSaveKioskSetup = (nextKiosk: KioskSettings) => {
    const nextSettings: SystemSettings = {
      ...storage.getSettings(),
      ebeveyn_kiosk: nextKiosk,
    };
    setSettings(nextSettings);
    storage.saveSettings(nextSettings);
  };

  // Dedicated Full-Viewport Standalone Game Launch (via ?oyun=<slug> or subfolder HTML)
  if (standaloneSlug) {
    const resolved = resolveGameSlug(standaloneSlug);
    return (
      <GameRenderer
        engineId={resolved.engineId}
        variant={resolved.variant}
        onBackToMenu={handleExitStandalone}
        onAddStars={handleAddStars}
      />
    );
  }

  if (!standaloneSlug && checkingInstall) {
    return (
      <div className="min-h-screen bg-[#121316] text-[#F3E5AB] flex items-center justify-center p-6">
        <div className="bg-[#1A1C20] border border-[#D4AF37]/40 rounded-3xl px-8 py-6 text-center shadow-2xl">
          <div className="text-2xl mb-2">✨</div>
          <p className="text-sm font-black">İyilikler Diyarı Başlatılıyor...</p>
          <p className="text-[11px] text-slate-400 mt-1">SQLite kurulum durumu kontrol ediliyor</p>
        </div>
      </div>
    );
  }

  if (!standaloneSlug && installStatus && !installStatus.installed) {
    return (
      <InstallWizard
        checks={installStatus.checks}
        dbEngine={installStatus.db_engine}
        initialDbFile={installStatus.db_file}
        onCompleted={() => {
          refreshInstallAndHydrate();
        }}
      />
    );
  }

  return (
    <div
      data-portal-theme={themeMode}
      className="min-h-screen bg-islamic-pattern portal-text flex flex-col font-sans selection:bg-[#D4AF37]/30 selection:text-[#121316] transition-colors duration-300"
    >
      {/* Top Application Header */}
      <Header
        childName={childName}
        totalStars={totalStars}
        sessionState={sessionState}
        activeTab={activeTab}
        themeMode={themeMode}
        kioskActive={kioskSettings.enabled && !kioskSessionUnlocked}
        allowPhoneCalls={kioskSettings.allowPhoneCalls}
        onChangeThemeMode={handleChangeThemeMode}
        onTabChange={(tab) => {
          setSelectedLesson(null);
          setActiveTab(tab);
        }}
        onOpenReport={() => setIsReportOpen(true)}
        onOpenAdmin={handleOpenAdminGuarded}
        onOpenKioskGate={() => setKioskGateMode('parent_unlock')}
        onOpenPhone={handleOpenPhoneDialer}
        onChangeName={handleChangeChildName}
      />

      {/* Student Announcement Bar (Controlled by Admin Panel) */}
      {settings.duyuru && settings.duyuru.aktif && (
        <div className="bg-[#1B4D3E] text-[#F3E5AB] border-b border-[#D4AF37]/60 px-4 py-2 text-xs shadow-md">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="text-sm shrink-0">📢</span>
              <span className="font-black text-[#D4AF37] shrink-0">
                {settings.duyuru.baslik.replace(/^📢\s*/u, '')}:
              </span>
              <span className="truncate text-slate-100">{settings.duyuru.metin}</span>
            </div>
            {settings.duyuru.tarih && (
              <span className="text-[10px] text-[#D4AF37]/80 shrink-0 font-bold bg-[#121316]/50 px-2 py-0.5 rounded-md border border-[#D4AF37]/30">
                {settings.duyuru.tarih}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main View Area */}
      <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
        {activeTab === 'lessons' ? (
          selectedLesson ? (
            <LessonView
              lesson={selectedLesson}
              childName={childName}
              onBackToMenu={() => setSelectedLesson(null)}
              onAddStars={handleAddStars}
              onTestCompleted={handleTestCompleted}
            />
          ) : (
            <LessonsList
              lessons={ALL_LESSONS}
              sessionState={sessionState}
              onSelectLesson={(lesson) => setSelectedLesson(lesson)}
              onGoToGames={() => setActiveTab('games')}
            />
          )
        ) : activeTab === 'games' ? (
          <GamesHub
            sessionState={sessionState}
            onGoToLessons={() => {
              setActiveTab('lessons');
              setSelectedLesson(null);
            }}
            onAddStars={handleAddStars}
          />
        ) : activeTab === 'videos' ? (
          <VideosView catalog={videoCatalog} onOpenAdmin={handleOpenAdminGuarded} />
        ) : (
          <TvView broadcast={tvBroadcast} onOpenAdmin={handleOpenAdminGuarded} />
        )}
      </main>

      {/* Mandatory Break Modal (Triggers when 30 min game time ends) */}
      {sessionState.isBreakActive && (
        <BreakModal
          remainingSeconds={sessionState.breakRemainingSeconds}
          onBypassBreak={handleBypassBreak}
        />
      )}

      {/* Parent & Teacher Analytics Report Modal */}
      <ParentReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        childName={childName}
      />

      {/* Admin & Teacher Management Modal */}
      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        onSettingsUpdated={() => {
          setSettings(storage.getSettings());
          setSessionState(storage.getSessionState());
        }}
        onResetInstall={() => {
          refreshInstallAndHydrate();
        }}
      />

      {/* Fullscreen Parental PIN & Kiosk Gate */}
      {kioskGateMode && (
        <KioskGateModal
          mode={kioskGateMode}
          settings={kioskSettings}
          onSetupPin={handleSaveKioskSetup}
          onCancel={() => setKioskGateMode(null)}
          onUnlockSuccess={(action) => {
            if (action === 'enter_child') {
              setKioskSessionUnlocked(false);
              setKioskGateMode(null);
            } else if (action === 'exit_kiosk') {
              setKioskSessionUnlocked(true);
              setKioskGateMode(null);
            } else if (action === 'open_admin') {
              setKioskSessionUnlocked(true);
              setKioskGateMode(null);
              setIsAdminOpen(true);
            } else if (action === 'close_app') {
              setKioskGateMode(null);
            }
          }}
        />
      )}
    </div>
  );
}
