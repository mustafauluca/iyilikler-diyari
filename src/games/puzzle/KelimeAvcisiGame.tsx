import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  WordSearchLevelData,
  generateWordSearchLevel,
  getStraightLineCells,
  matchWordSelection,
} from './kelimeAvcisiLogic';
import {
  TOTAL_ARCADE_LEVELS,
  isLevelUnlocked,
  loadGameProgress,
  saveGameLevelWin,
} from '../../engine/levelProgressionLogic';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';

interface KelimeAvcisiGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

export const KelimeAvcisiGame: React.FC<KelimeAvcisiGameProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen({ targetRef: containerRef });

  const [progress, setProgress] = useState(() => loadGameProgress('kelime-avcisi'));
  const [level, setLevel] = useState<number>(() =>
    Math.min(TOTAL_ARCADE_LEVELS, Math.max(1, loadGameProgress('kelime-avcisi').highestCompleted + 1))
  );
  const [roundSeed, setRoundSeed] = useState<number>(1);
  const [levelData, setLevelData] = useState<WordSearchLevelData>(() =>
    generateWordSearchLevel(level, 1)
  );
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [dragStart, setDragStart] = useState<{ row: number; col: number } | null>(null);
  const [dragEnd, setDragEnd] = useState<{ row: number; col: number } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [hintCellKey, setHintCellKey] = useState<string | null>(null);
  const [lastFoundMeaning, setLastFoundMeaning] = useState<string>(
    'Bir kelimenin ilk harfine dokun veya sürükle, son harfte bırak!'
  );
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [score, setScore] = useState<number>(0);
  const [finishState, setFinishState] = useState<{
    won: boolean;
    title: string;
    subtitle: string;
  } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  const startLevel = useCallback((targetLv: number, nextSeed: number) => {
    const data = generateWordSearchLevel(targetLv, nextSeed);
    setLevel(targetLv);
    setRoundSeed(nextSeed);
    setLevelData(data);
    setFoundWords([]);
    setDragStart(null);
    setDragEnd(null);
    setIsDragging(false);
    setHintCellKey(null);
    setHealth(100);
    setLives(3);
    setFinishState(null);
    setLastFoundMeaning(`${data.title}: ${data.words.length} güzel kelimeyi keşfet!`);
  }, []);

  useEffect(() => {
    document.body.dataset.state = finishState ? 'gameover' : 'playing';
    if (!finishState && !isMuted) {
      arcadeSfx.startGameMusic('kelime-avcisi', 'focus');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
    return () => {
      delete document.body.dataset.state;
      arcadeSfx.stopAmbientMusic();
    };
  }, [finishState, isMuted]);

  const activeCells = useMemo(() => {
    if (!dragStart || !dragEnd) return [];
    return getStraightLineCells(dragStart.row, dragStart.col, dragEnd.row, dragEnd.col);
  }, [dragStart, dragEnd]);

  const activeCellKeys = useMemo(
    () => new Set(activeCells.map((c) => `${c.row},${c.col}`)),
    [activeCells]
  );

  const foundCellKeys = useMemo(() => {
    const keys = new Set<string>();
    const foundSet = new Set(foundWords);
    for (const w of levelData.words) {
      if (foundSet.has(w.word)) {
        for (const c of w.cells) keys.add(`${c.row},${c.col}`);
      }
    }
    return keys;
  }, [levelData.words, foundWords]);

  const finalizeSelection = useCallback(
    (cells: Array<{ row: number; col: number }>) => {
      if (cells.length < 2 || finishState) return;
      const matched = matchWordSelection(levelData.grid, levelData.words, foundWords, cells);
      if (matched) {
        const nextFound = [...foundWords, matched.word];
        setFoundWords(nextFound);
        setHintCellKey(null);
        setScore((s) => s + matched.word.length * 25);
        setLastFoundMeaning(`✨ ${matched.word}: ${matched.meaning}`);
        arcadeSfx.playCollect();

        if (nextFound.length >= levelData.words.length) {
          arcadeSfx.playVictoryFanfare();
          saveGameLevelWin('kelime-avcisi', level);
          setProgress(loadGameProgress('kelime-avcisi'));
          onAddStars(3);
          setFinishState({
            won: true,
            title: `${level}. Kelime Panosu Tamamlandı!`,
            subtitle: `Tüm kelimeleri buldun! +3 Yıldız kazandın.`,
          });
        }
      } else {
        arcadeSfx.playGentleHit();
        setHealth((hp) => {
          const nextHp = hp - 20;
          if (nextHp > 0) return nextHp;
          setLives((lv) => {
            const nextLv = Math.max(0, lv - 1);
            if (nextLv <= 0) {
              setFinishState({
                won: false,
                title: '3 Can Tamamlandı',
                subtitle: 'Kelimeleri dikkatlice inceleyip tekrar deneyebilirsin!',
              });
              return 0;
            }
            return nextLv;
          });
          return 100;
        });
      }
    },
    [finishState, levelData, foundWords, level, onAddStars]
  );

  const handleCellDown = (row: number, col: number) => {
    if (finishState) return;
    if (!isDragging && dragStart && (dragStart.row !== row || dragStart.col !== col)) {
      const twoTapLine = getStraightLineCells(dragStart.row, dragStart.col, row, col);
      if (twoTapLine.length >= 2) {
        finalizeSelection(twoTapLine);
        setDragStart(null);
        setDragEnd(null);
        return;
      }
    }
    setDragStart({ row, col });
    setDragEnd({ row, col });
    setIsDragging(true);
  };

  const handleCellUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (activeCells.length >= 2) {
      finalizeSelection(activeCells);
      setDragStart(null);
      setDragEnd(null);
    }
  };

  const handleHint = () => {
    if (finishState) return;
    const foundSet = new Set(foundWords);
    const next = levelData.words.find((w) => !foundSet.has(w.word));
    if (!next) return;
    const first = next.cells[0];
    setHintCellKey(`${first.row},${first.col}`);
    setLastFoundMeaning(`💡 İpucu: "${next.word}" kelimesinin baş harfi işaretlendi!`);
    arcadeSfx.playSpecialPower();
  };

  const toggleMute = () => {
    const next = !isMuted;
    sound.setMuted(next);
    setIsMuted(next);
  };

  return (
    <div
      ref={containerRef}
      data-testid="kelime-avcisi-game"
      onMouseUp={handleCellUp}
      onTouchEnd={handleCellUp}
      className={`w-full max-w-5xl mx-auto flex flex-col gap-3 bg-[#101815] text-white rounded-3xl border-2 border-[#D4AF37]/50 p-3 sm:p-5 shadow-2xl ${
        isFullscreen ? 'min-h-screen rounded-none max-w-none justify-center' : ''
      }`}
    >
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#16221D] border border-[#D4AF37]/40 rounded-2xl px-3 py-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onBackToMenu}
            className="flex items-center gap-1.5 bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/50 px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Çıkış</span>
          </button>
          <span className="text-xs sm:text-sm font-black text-[#F3E5AB] flex items-center gap-1.5">
            <span>🔤</span>
            <span>İyilik Kelime Bulmaca</span>
          </span>
          <span className="text-xs font-black bg-[#101815] border border-[#D4AF37]/40 px-2.5 py-1 rounded-xl text-[#D4AF37]">
            Sv.{level}/10
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-[#101815] border border-[#D4AF37]/30 px-2.5 py-1 rounded-xl text-xs">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < lives ? 'opacity-100' : 'opacity-25'}>
                🌙
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 bg-[#101815] border border-[#D4AF37]/30 px-2.5 py-1 rounded-xl text-xs">
            <span>💚</span>
            <div className="w-16 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${health}%` }} />
            </div>
          </div>
          <span className="bg-[#101815] border border-[#D4AF37]/30 px-2.5 py-1 rounded-xl text-xs font-black text-[#F3E5AB] tabular-nums">
            ⭐ {score}
          </span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="p-2 rounded-xl bg-[#101815] border border-[#D4AF37]/40 text-[#F3E5AB] cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className="p-2 rounded-xl bg-[#101815] border border-[#D4AF37]/40 text-[#F3E5AB] cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Board & Word Bank */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Letter Grid */}
        <div className="lg:col-span-7 flex flex-col items-center gap-2">
          <div
            data-testid="word-search-grid"
            style={{ gridTemplateColumns: `repeat(${levelData.gridSize}, minmax(0, 1fr))` }}
            className="grid gap-1.5 bg-[#EADCC2] p-3 rounded-2xl border-[3px] border-[#D4AF37] w-full max-w-[460px] select-none shadow-xl"
          >
            {levelData.grid.map((rowArr, r) =>
              rowArr.map((ch, c) => {
                const key = `${r},${c}`;
                const isActive = activeCellKeys.has(key);
                const isFound = foundCellKeys.has(key);
                const isHint = hintCellKey === key;

                return (
                  <button
                    key={key}
                    type="button"
                    onMouseDown={() => handleCellDown(r, c)}
                    onMouseEnter={() => {
                      if (isDragging) setDragEnd({ row: r, col: c });
                    }}
                    onTouchStart={() => handleCellDown(r, c)}
                    className={`aspect-square rounded-xl font-black text-base sm:text-xl flex items-center justify-center border-2 cursor-pointer transition-all ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#121316] border-[#1B4D3E] scale-105'
                        : isFound
                        ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]'
                        : isHint
                        ? 'bg-amber-200 text-[#121316] border-amber-600'
                        : 'bg-[#FAF6EC] text-[#121316] border-[#C8B898] hover:border-[#D4AF37]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })
            )}
          </div>

          <div className="w-full max-w-[460px] bg-[#16221D] border border-[#D4AF37]/35 rounded-xl px-3 py-2 text-xs text-[#F3E5AB] font-bold text-center">
            {lastFoundMeaning}
          </div>
        </div>

        {/* Right: Words List + Tools + Level Selector */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="bg-[#16221D] border border-[#D4AF37]/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#D4AF37] uppercase tracking-wide">
                Bulunacak Kelimeler ({foundWords.length}/{levelData.words.length})
              </span>
              <button
                type="button"
                onClick={handleHint}
                className="flex items-center gap-1 bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/50 px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>İpucu</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {levelData.words.map((w) => {
                const done = foundWords.includes(w.word);
                return (
                  <div
                    key={w.word}
                    className={`rounded-xl px-3 py-2 border text-xs font-black flex items-center justify-between ${
                      done
                        ? 'bg-[#1B4D3E]/80 border-emerald-400 text-emerald-200 line-through'
                        : 'bg-[#101815] border-[#D4AF37]/35 text-[#F3E5AB]'
                    }`}
                  >
                    <span>{w.word}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 10-Level Selector */}
          <div className="bg-[#16221D] border border-[#D4AF37]/30 rounded-2xl p-3">
            <div className="flex items-center justify-between text-[11px] font-black text-[#D4AF37] mb-2">
              <span>Seviyeler</span>
              <button
                type="button"
                onClick={() => startLevel(level, roundSeed + 1)}
                className="flex items-center gap-1 text-[#F3E5AB] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Karıştır</span>
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 10 }, (_, idx) => {
                const lv = idx + 1;
                const unlocked = isLevelUnlocked(lv, progress.highestCompleted);
                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => startLevel(lv, 1)}
                    className={`py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                      level === lv
                        ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7]'
                        : unlocked
                        ? 'bg-[#101815] text-[#F3E5AB] border-[#D4AF37]/40'
                        : 'bg-[#0C120F] text-slate-600 border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? lv : '🔒'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {finishState && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#16221D] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-md w-full text-center shadow-2xl space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center text-4xl">
              {finishState.won ? '🏆' : '📖'}
            </div>
            <h3 className="text-xl font-black text-[#F3E5AB]">{finishState.title}</h3>
            <p className="text-sm text-slate-200">{finishState.subtitle}</p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => startLevel(level, roundSeed + 1)}
                className="bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/60 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tekrar Oyna</span>
              </button>
              {finishState.won && level < 10 && (
                <button
                  type="button"
                  onClick={() => startLevel(level + 1, 1)}
                  className="bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] px-5 py-2.5 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{level + 1}. Seviye</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
