import React, { useState, useEffect, useMemo } from 'react';
import { GameSessionState, GameModuleId } from '../types';
import { resolveGameSlug, cycleMenuIndex } from '../engine/gameLogic';
import {
  PORTAL_GAMES_CATALOG,
  PortalCategory,
} from '../engine/hybridInputLogic';
import {
  GameLevelProgress,
  TOTAL_ARCADE_LEVELS,
  isLevelUnlocked,
  loadAllGamesProgress,
} from '../engine/levelProgressionLogic';
import { GameRenderer } from './GameRenderer';
import { getGameCoverUrl } from './coverArt';
import {
  Lock,
  Clock,
  BookOpen,
  Play,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Cog,
} from 'lucide-react';

interface GamesHubProps {
  sessionState: GameSessionState;
  onGoToLessons: () => void;
  onAddStars: (count: number) => void;
  initialGameSlug?: string | null;
  onExitStandalone?: () => void;
}

interface ActiveGameSelection {
  engineId: GameModuleId;
  variant?: string;
}

const CATEGORY_TABS: Array<{ id: PortalCategory; label: string; count: number }> = [
  { id: 'all', label: 'Tüm Çarklar', count: PORTAL_GAMES_CATALOG.length },
  {
    id: 'tarih',
    label: 'İslam Tarihi & Kıssalar',
    count: PORTAL_GAMES_CATALOG.filter((g) => g.category === 'tarih').length,
  },
  {
    id: 'kultur',
    label: 'Kültür, Bilim & Coğrafya',
    count: PORTAL_GAMES_CATALOG.filter((g) => g.category === 'kultur').length,
  },
  {
    id: '3d',
    label: '3D Medrese Dünyası',
    count: PORTAL_GAMES_CATALOG.filter((g) => g.category === '3d').length,
  },
];

/**
 * Generates an SVG gear path centered at (cx, cy) with `teeth` interlocking cogs.
 */
function buildGearSvgPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number
): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const p = [
      [cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR],
      [cx + Math.cos(a1) * innerR, cy + Math.sin(a1) * innerR],
      [cx + Math.cos(a2) * outerR, cy + Math.sin(a2) * outerR],
      [cx + Math.cos(a3) * outerR, cy + Math.sin(a3) * outerR],
      [cx + Math.cos(a4) * innerR, cy + Math.sin(a4) * innerR],
    ];
    p.forEach(([x, y], idx) => {
      pts.push(`${i === 0 && idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    });
  }
  pts.push('Z');
  return pts.join(' ');
}

const MASTER_GEAR_PATH = buildGearSvgPath(130, 130, 122, 106, 20);
const SECONDARY_GEAR_PATH = buildGearSvgPath(80, 80, 74, 62, 14);
const PINION_GEAR_PATH = buildGearSvgPath(50, 50, 45, 36, 10);

export const GamesHub: React.FC<GamesHubProps> = ({
  sessionState,
  onGoToLessons,
  onAddStars,
  initialGameSlug,
  onExitStandalone,
}) => {
  const [activeGame, setActiveGame] = useState<ActiveGameSelection | null>(() => {
    if (initialGameSlug) {
      const resolved = resolveGameSlug(initialGameSlug);
      return { engineId: resolved.engineId, variant: resolved.variant };
    }
    return null;
  });

  const [activeCategory, setActiveCategory] = useState<PortalCategory>('all');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [wheelStepCount, setWheelStepCount] = useState<number>(0);
  const [progressMap, setProgressMap] = useState<Record<string, GameLevelProgress>>(() =>
    loadAllGamesProgress()
  );

  const visibleGames = useMemo(() => {
    if (activeCategory === 'all') return PORTAL_GAMES_CATALOG;
    return PORTAL_GAMES_CATALOG.filter((g) => g.category === activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    setSelectedIdx(0);
    setWheelStepCount((s) => s + 1);
  }, [activeCategory]);

  useEffect(() => {
    if (!activeGame) {
      setProgressMap(loadAllGamesProgress());
    }
  }, [activeGame]);

  useEffect(() => {
    if (initialGameSlug) {
      const resolved = resolveGameSlug(initialGameSlug);
      setActiveGame({ engineId: resolved.engineId, variant: resolved.variant });
    }
  }, [initialGameSlug]);

  const handleExitGame = () => {
    if (onExitStandalone) {
      onExitStandalone();
    } else {
      setActiveGame(null);
    }
  };

  const rotateSelection = (delta: number) => {
    if (visibleGames.length === 0) return;
    setSelectedIdx((i) => cycleMenuIndex(i, delta, visibleGames.length));
    setWheelStepCount((s) => s + delta);
  };

  const selectIndexDirect = (idx: number) => {
    const diff = idx - selectedIdx;
    setSelectedIdx(idx);
    setWheelStepCount((s) => s + (diff === 0 ? 1 : diff));
  };

  useEffect(() => {
    if (activeGame || !sessionState.gameUnlocked || visibleGames.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        rotateSelection(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        rotateSelection(-1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const chosen = visibleGames[selectedIdx];
        if (chosen) {
          setActiveGame({ engineId: chosen.id });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (activeGame) {
    return (
      <GameRenderer
        engineId={activeGame.engineId}
        variant={activeGame.variant}
        onBackToMenu={handleExitGame}
        onAddStars={onAddStars}
      />
    );
  }

  const playMins = Math.floor(sessionState.playTimeRemainingSeconds / 60);
  const playSecs = sessionState.playTimeRemainingSeconds % 60;
  const timeFormatted = `${playMins.toString().padStart(2, '0')}:${playSecs.toString().padStart(2, '0')}`;

  const selectedGame = visibleGames[selectedIdx] || visibleGames[0];
  const selectedProg = selectedGame ? progressMap[selectedGame.slug] : undefined;
  const isSelectedTenLevel = selectedGame
    ? selectedGame.id.startsWith('arcade_') || selectedGame.id === 'saglikli_kosu'
    : false;
  const selectedCompleted = selectedProg?.highestCompleted || 0;
  const selectedTier2Open = isLevelUnlocked(6, selectedCompleted);
  const tenLevelGames = PORTAL_GAMES_CATALOG.filter(
    (g) => g.id.startsWith('arcade_') || g.id === 'saglikli_kosu'
  );
  const totalTrophies = tenLevelGames.filter(
    (g) => progressMap[g.slug]?.grandRewardAwarded
  ).length;

  const masterDeg = wheelStepCount * 18;
  const secondaryDeg = -wheelStepCount * 25.7;
  const pinionDeg = wheelStepCount * 36;

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-5">
      {/* Top Portal Header */}
      <div className="bg-[#121316] text-white rounded-3xl p-4 sm:p-5 shadow-xl border-2 border-[#D4AF37]/50 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center shadow-inner text-[#D4AF37] shrink-0">
            <Cog
              style={{ transform: `rotate(${masterDeg}deg)` }}
              className="w-6 h-6 transition-transform duration-300"
            />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#F3E5AB]">
              Keşif Çarkları: İslami Tarih &amp; Kültür Oyunları
            </h2>
            <p className="text-xs text-[#D4AF37]/85 mt-0.5">
              {PORTAL_GAMES_CATALOG.length} Oyun · Dişli çarkları çevir, 1–5 ve 6–10. seviyeleri aşarak Büyük Ödülü kazan!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap justify-center">
          <div className="bg-[#1A1C20] border border-[#D4AF37]/40 px-3 py-2 rounded-2xl text-xs font-black text-[#F3E5AB] flex items-center gap-1.5 tabular-nums whitespace-nowrap">
            <Trophy className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Ödül: {totalTrophies}/{tenLevelGames.length}</span>
          </div>

          <div
            className={`px-3.5 py-2 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 border shadow-sm tabular-nums whitespace-nowrap ${
              sessionState.playTimeRemainingSeconds <= 300
                ? 'bg-rose-950/90 text-rose-200 border-rose-500 ring-2 ring-rose-500/40'
                : 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]/50'
            }`}
          >
            <Clock className="w-4 h-4 text-[#D4AF37]" />
            <span>Süre: {timeFormatted}</span>
          </div>
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <nav aria-label="Oyun Kategorileri" className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`cat-tab-${tab.id}`}
              onClick={() => setActiveCategory(tab.id)}
              className={`px-3.5 sm:px-4 py-2 rounded-2xl text-xs font-black border-2 transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37] shadow-md'
                  : 'portal-card portal-text hover:border-[#D4AF37]'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </nav>

      {/* Locked Warning */}
      {!sessionState.gameUnlocked && (
        <div className="portal-surface mushaf-page-frame border-2 rounded-3xl p-6 text-center shadow-lg flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-[#121316] border-2 border-[#D4AF37] flex items-center justify-center text-3xl mb-3 shadow">
            <Lock className="w-8 h-8 text-[#D4AF37]" />
          </div>
          <h3 className="text-xl font-black portal-text mb-2">Oyun Portalı Kilitli 🔒</h3>
          <p className="text-xs sm:text-sm portal-muted max-w-md mb-4 leading-relaxed font-medium">
            Oyun alanının açılması için günlük <strong>en az 1 ders ve 1 test</strong> tamamlaman gerekiyor.
          </p>
          <div className="portal-card flex items-center gap-4 px-4 py-2.5 rounded-2xl border mb-5 text-xs font-bold portal-text">
            <span>Ders: {sessionState.completedLessonsInSession >= 1 ? '✅ 1/1 Tamam' : '⏳ 0/1'}</span>
            <span>·</span>
            <span>Test: {sessionState.completedTestsInSession >= 1 ? '✅ 1/1 Tamam' : '⏳ 0/1'}</span>
          </div>
          <button
            type="button"
            onClick={onGoToLessons}
            className="bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border-2 border-[#D4AF37] font-extrabold text-sm px-7 py-3.5 rounded-2xl shadow-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <BookOpen className="w-4 h-4 text-[#D4AF37]" />
            <span>Derslere Git ve Testi Çöz</span>
          </button>
        </div>
      )}

      {/* INTERLOCKING MECHANICAL GEAR DISCOVERY PANEL */}
      {selectedGame && (
        <section
          data-testid="gear-discovery-mechanism"
          aria-label="Keşif Dişli Mekanizması"
          className="relative rounded-3xl bg-gradient-to-br from-[#121316] via-[#172121] to-[#0E1815] border-2 border-[#D4AF37]/70 p-4 sm:p-6 shadow-2xl overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left / Top: Interlocking Brass & Emerald Gears Assembly */}
            <div className="lg:col-span-5 flex items-center justify-center relative min-h-[260px] sm:min-h-[280px]">
              {/* Pinion Gear (Top-Right meshed) */}
              <div
                style={{ transform: `rotate(${pinionDeg}deg)` }}
                className="absolute right-2 sm:right-6 top-1 w-24 h-24 transition-transform duration-300 ease-out pointer-events-none opacity-85"
              >
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
                  <path d={PINION_GEAR_PATH} fill="#1B4D3E" stroke="#D4AF37" strokeWidth="2.5" />
                  <circle cx="50" cy="50" r="14" fill="#121316" stroke="#D4AF37" strokeWidth="2" />
                </svg>
              </div>

              {/* Secondary Counter-Rotating Meshed Gear (Bottom-Right meshed) */}
              <div
                data-testid="secondary-gear"
                style={{ transform: `rotate(${secondaryDeg}deg)` }}
                onClick={() => rotateSelection(1)}
                className="absolute right-1 sm:right-4 bottom-2 w-36 h-36 transition-transform duration-300 ease-out cursor-pointer"
                title="Dişliyi Çevir"
              >
                <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-xl">
                  <path d={SECONDARY_GEAR_PATH} fill="#1F2937" stroke="#D4AF37" strokeWidth="3" />
                  <circle cx="80" cy="80" r="46" fill="#121316" stroke="#D4AF37" strokeWidth="2" strokeDasharray="5 5" />
                  <circle cx="80" cy="80" r="22" fill="#1B4D3E" stroke="#F3E5AB" strokeWidth="2" />
                </svg>
                <div
                  style={{ transform: `rotate(${-secondaryDeg}deg)` }}
                  className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none transition-transform duration-300"
                >
                  <span className="text-[10px] font-black text-[#D4AF37] tabular-nums">
                    {selectedIdx + 1}/{visibleGames.length}
                  </span>
                  <span className="text-[9px] font-bold text-[#F3E5AB]">ÇARK</span>
                </div>
              </div>

              {/* Primary Master Selection Gear */}
              <div
                data-testid="master-gear"
                className="relative w-60 h-60 sm:w-64 sm:h-64 -translate-x-6 sm:-translate-x-8 flex items-center justify-center"
              >
                <svg
                  viewBox="0 0 260 260"
                  style={{ transform: `rotate(${masterDeg}deg)` }}
                  className="w-full h-full drop-shadow-2xl transition-transform duration-300 ease-out"
                >
                  <path d={MASTER_GEAR_PATH} fill="#1B4D3E" stroke="#D4AF37" strokeWidth="3.5" />
                  <circle cx="130" cy="130" r="88" fill="#121316" stroke="#D4AF37" strokeWidth="2.5" />
                  <circle cx="130" cy="130" r="68" fill="#16221E" stroke="#F3E5AB" strokeWidth="1.5" strokeDasharray="6 6" />
                </svg>

                {/* Center Medallion Hub (stays upright!) */}
                <button
                  type="button"
                  onClick={() => setActiveGame({ engineId: selectedGame.id })}
                  className="absolute w-32 h-32 rounded-full bg-[#0F2C23] border-[3px] border-[#D4AF37] shadow-2xl overflow-hidden flex flex-col items-center justify-center text-center cursor-pointer hover:scale-105 active:scale-95 transition-transform group"
                >
                  <img
                    src={getGameCoverUrl(selectedGame.id)}
                    alt={selectedGame.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </button>
              </div>
            </div>

            {/* Right: Active Gear Hub Details & Level Telemetry */}
            <div className="lg:col-span-7 flex flex-col gap-3.5 text-white">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold tracking-wide text-[#D4AF37]">
                  {selectedGame.orderLabel} · {selectedGame.genreLabel}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="gear-prev-btn"
                    onClick={() => rotateSelection(-1)}
                    aria-label="Önceki Oyun Çarkı"
                    className="w-10 h-10 rounded-xl bg-[#1A1C20] hover:bg-[#252830] border border-[#D4AF37]/60 text-[#F3E5AB] flex items-center justify-center cursor-pointer active:scale-95"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    data-testid="gear-next-btn"
                    onClick={() => rotateSelection(1)}
                    aria-label="Sonraki Oyun Çarkı"
                    className="w-10 h-10 rounded-xl bg-[#1A1C20] hover:bg-[#252830] border border-[#D4AF37]/60 text-[#F3E5AB] flex items-center justify-center cursor-pointer active:scale-95"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-xl sm:text-2xl font-black text-[#F3E5AB] leading-tight">
                  {selectedGame.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {selectedGame.desc}
                </p>
              </div>

              {/* 10-Level Gear Progress Bar */}
              {isSelectedTenLevel ? (
                <div className="bg-[#121316]/80 border border-[#D4AF37]/35 rounded-2xl p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#F3E5AB] tabular-nums">
                      İlerleme: {selectedCompleted}/{TOTAL_ARCADE_LEVELS} Seviye
                    </span>
                    <span className={selectedTier2Open ? 'text-emerald-300' : 'text-amber-300'}>
                      {selectedProg?.grandRewardAwarded
                        ? '🏆 10. Seviye Büyük Ödül Kazanıldı!'
                        : selectedTier2Open
                        ? '🔓 6–10. İleri Seviyeler Açık'
                        : '1–5 Açık · 5. Seviyede 6–10 Açılır'}
                    </span>
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }, (_, idx) => {
                      const lv = idx + 1;
                      const done = selectedCompleted >= lv;
                      const open = isLevelUnlocked(lv, selectedCompleted);
                      return (
                        <div
                          key={lv}
                          className={`h-6 rounded-md text-[10px] font-black flex items-center justify-center tabular-nums border ${
                            done
                              ? 'bg-[#22C55E] text-[#052E16] border-emerald-200'
                              : open
                              ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]/50'
                              : 'bg-[#1A1C20] text-slate-500 border-slate-700'
                          }`}
                        >
                          {lv === 10 && !done && open ? '🏆' : lv}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bg-[#121316]/80 border border-[#D4AF37]/35 rounded-2xl p-3 text-xs font-bold text-emerald-300">
                  🕌 3D Medrese Keşif Dünyası · Tam Etkileşimli Sahne &amp; Sesli Rehber
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-xs font-bold text-[#D4AF37]">
                  ⚡ Özel Güç: {selectedGame.specialLabel}
                </div>
                <button
                  type="button"
                  data-testid="gear-launch-selected"
                  onClick={() => setActiveGame({ engineId: selectedGame.id })}
                  disabled={!sessionState.gameUnlocked}
                  className="bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm px-6 py-3 rounded-2xl border-2 border-[#FFF8E7] shadow-xl flex items-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Oyunu Başlat</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Cover + Title Only Game Grid */}
      <div
        data-testid="games-cover-grid"
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${
          !sessionState.gameUnlocked ? 'opacity-65 pointer-events-none' : ''
        }`}
      >
        {visibleGames.map((g, idx) => {
          const isSelected = sessionState.gameUnlocked && selectedIdx === idx;
          return (
            <button
              key={g.id}
              type="button"
              data-testid={`game-card-${g.slug}`}
              data-selected={isSelected ? 'true' : 'false'}
              disabled={!sessionState.gameUnlocked}
              onClick={() => {
                selectIndexDirect(idx);
                setActiveGame({ engineId: g.id });
              }}
              className={`bg-[#121316] rounded-3xl overflow-hidden shadow-md hover:shadow-xl border-2 flex flex-col text-left transition-all group cursor-pointer active:scale-[0.99] ${
                isSelected
                  ? 'border-[#D4AF37] ring-4 ring-[#D4AF37]/30 -translate-y-0.5'
                  : 'border-[#D4AF37]/35 hover:border-[#D4AF37]'
              }`}
            >
              <div className="w-full aspect-[4/3] bg-[#0E1815] overflow-hidden">
                <img
                  src={getGameCoverUrl(g.id)}
                  alt={g.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="px-4 py-3.5 bg-[#121316] border-t border-[#D4AF37]/30 flex items-center justify-center min-h-[3.5rem]">
                <h3 className="text-sm sm:text-base font-black text-[#F3E5AB] text-center leading-snug line-clamp-2">
                  {g.title}
                </h3>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
