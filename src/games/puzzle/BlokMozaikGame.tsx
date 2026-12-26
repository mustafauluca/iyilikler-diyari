import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MOSAIC_GRID_SIZE,
  MosaicBoard,
  MosaicPieceSpec,
  canPlaceMosaicPiece,
  createEmptyMosaicBoard,
  generateMosaicTray,
  getMosaicTargetScore,
  hasAnyLegalMosaicMove,
  placeMosaicPiece,
  rescueClearCenterCross,
} from './blokMozaikLogic';
import {
  TOTAL_ARCADE_LEVELS,
  isLevelUnlocked,
  loadGameProgress,
  saveGameLevelWin,
} from '../../engine/levelProgressionLogic';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';

interface BlokMozaikGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

export const BlokMozaikGame: React.FC<BlokMozaikGameProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen({ targetRef: containerRef });

  const [progress, setProgress] = useState(() => loadGameProgress('blok-mozaik'));
  const [level, setLevel] = useState<number>(() =>
    Math.min(TOTAL_ARCADE_LEVELS, Math.max(1, loadGameProgress('blok-mozaik').highestCompleted + 1))
  );
  const [board, setBoard] = useState<MosaicBoard>(() => createEmptyMosaicBoard());
  const [batchIdx, setBatchIdx] = useState<number>(1);
  const [tray, setTray] = useState<MosaicPieceSpec[]>(() => generateMosaicTray(level, 1));
  const [selectedPieceUid, setSelectedPieceUid] = useState<number | null>(() => tray[0]?.uid ?? null);
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);
  const [score, setScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [banner, setBanner] = useState<string>('Çini bloklardan birini seç ve 10×10 panoya yerleştir!');
  const [finishState, setFinishState] = useState<{
    won: boolean;
    title: string;
    subtitle: string;
  } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  const targetScore = getMosaicTargetScore(level);
  const activePiece = useMemo(
    () => tray.find((p) => p.uid === selectedPieceUid) ?? tray[0] ?? null,
    [tray, selectedPieceUid]
  );

  const startLevel = useCallback((targetLv: number) => {
    const initialTray = generateMosaicTray(targetLv, 1);
    setLevel(targetLv);
    setBoard(createEmptyMosaicBoard());
    setBatchIdx(1);
    setTray(initialTray);
    setSelectedPieceUid(initialTray[0]?.uid ?? null);
    setHoverCell(null);
    setScore(0);
    setHealth(100);
    setLives(3);
    setFinishState(null);
    setBanner(`${targetLv}. Seviye: Tam satır veya sütunları doldurarak ${getMosaicTargetScore(targetLv)} puana ulaş!`);
  }, []);

  useEffect(() => {
    document.body.dataset.state = finishState ? 'gameover' : 'playing';
    if (!finishState && !isMuted) {
      arcadeSfx.startGameMusic('blok-mozaik', 'calm');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
    return () => {
      delete document.body.dataset.state;
      arcadeSfx.stopAmbientMusic();
    };
  }, [finishState, isMuted]);

  const previewKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!activePiece || !hoverCell) return { keys, valid: false };
    const valid = canPlaceMosaicPiece(board, activePiece, hoverCell.row, hoverCell.col);
    for (const [dr, dc] of activePiece.cells) {
      const r = hoverCell.row + dr;
      const c = hoverCell.col + dc;
      if (r >= 0 && r < MOSAIC_GRID_SIZE && c >= 0 && c < MOSAIC_GRID_SIZE) {
        keys.add(`${r},${c}`);
      }
    }
    return { keys, valid };
  }, [activePiece, hoverCell, board]);

  const handlePlaceAt = (row: number, col: number) => {
    if (finishState || !activePiece) return;
    const outcome = placeMosaicPiece(board, activePiece, row, col);
    if (!outcome.placed) {
      arcadeSfx.playGentleHit();
      setBanner('Buraya sığmıyor! Boş bir alan seçebilir veya başka bir parça deneyebilirsin.');
      return;
    }

    let nextBoard = outcome.nextBoard;
    const nextScore = score + outcome.pointsEarned;
    setScore(nextScore);

    const clearedTotal = outcome.clearedRows.length + outcome.clearedCols.length;
    if (clearedTotal > 0) {
      arcadeSfx.playCollect();
      setBanner(`✨ ${clearedTotal} sıra temizlendi! +${outcome.pointsEarned} puan!`);
    } else {
      arcadeSfx.playDropStone();
    }

    if (nextScore >= targetScore) {
      setBoard(nextBoard);
      arcadeSfx.playVictoryFanfare();
      saveGameLevelWin('blok-mozaik', level);
      setProgress(loadGameProgress('blok-mozaik'));
      onAddStars(3);
      setFinishState({
        won: true,
        title: `${level}. Mozaik Tamamlandı!`,
        subtitle: `${nextScore} puana ulaştın! +3 Yıldız kazandın.`,
      });
      return;
    }

    let remainingTray = tray.filter((p) => p.uid !== activePiece.uid);
    let nextBatch = batchIdx;
    if (remainingTray.length === 0) {
      nextBatch += 1;
      remainingTray = generateMosaicTray(level, nextBatch);
      setBatchIdx(nextBatch);
    }

    if (!hasAnyLegalMosaicMove(nextBoard, remainingTray)) {
      arcadeSfx.playGentleHit();
      if (lives <= 1) {
        setBoard(nextBoard);
        setTray(remainingTray);
        setLives(0);
        setHealth(0);
        setFinishState({
          won: false,
          title: 'Panoda Yer Kalmadı',
          subtitle: 'Satır ve sütunları daha erken temizleyerek tekrar dene!',
        });
        return;
      }
      nextBoard = rescueClearCenterCross(nextBoard);
      setLives((l) => Math.max(0, l - 1));
      setHealth((h) => Math.max(25, h - 34));
      setBanner('🛡️ Kurtarma! Merkez artı alanı açıldı (-1 Can).');
    }

    setBoard(nextBoard);
    setTray(remainingTray);
    setSelectedPieceUid(remainingTray[0]?.uid ?? null);
  };

  const toggleMute = () => {
    const next = !isMuted;
    sound.setMuted(next);
    setIsMuted(next);
  };

  const progressPct = Math.min(100, Math.round((score / targetScore) * 100));

  return (
    <div
      ref={containerRef}
      data-testid="blok-mozaik-game"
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
            <span>🧩</span>
            <span>Yıldız Blok Bulmaca</span>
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
            ⭐ {score}/{targetScore}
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

      {/* Main Board & Tray */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 flex flex-col items-center gap-2">
          {/* 10x10 Mosaic Grid */}
          <div
            data-testid="mosaic-grid-10x10"
            onMouseLeave={() => setHoverCell(null)}
            className="grid grid-cols-10 gap-1 bg-[#16221D] p-2.5 rounded-2xl border-[3px] border-[#D4AF37] w-full max-w-[440px] aspect-square shadow-xl"
          >
            {board.map((rowArr, r) =>
              rowArr.map((color, c) => {
                const isPreview = previewKeys.keys.has(`${r},${c}`);
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    data-testid={`mosaic-cell-${r}-${c}`}
                    onMouseEnter={() => setHoverCell({ row: r, col: c })}
                    onClick={() => handlePlaceAt(r, c)}
                    style={
                      color
                        ? { backgroundColor: color }
                        : isPreview
                        ? {
                            backgroundColor: previewKeys.valid
                              ? activePiece?.colorHex || '#D4AF37'
                              : '#EF4444',
                            opacity: 0.55,
                          }
                        : undefined
                    }
                    className={`rounded-md border cursor-pointer transition-colors ${
                      color
                        ? 'border-white/50 shadow-inner'
                        : isPreview
                        ? 'border-white'
                        : 'bg-[#0C1411] border-[#263C33] hover:border-[#D4AF37]/60'
                    }`}
                  />
                );
              })
            )}
          </div>
          <div className="w-full max-w-[440px] bg-[#16221D] border border-[#D4AF37]/35 rounded-xl px-3 py-2 text-xs text-[#F3E5AB] font-bold text-center">
            {banner}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Target Progress */}
          <div className="bg-[#16221D] border border-[#D4AF37]/40 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-[#D4AF37] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Hedef Puan İlerlemesi</span>
              </span>
              <span className="text-[#F3E5AB] tabular-nums">{progressPct}%</span>
            </div>
            <div className="w-full h-3 bg-[#0C1411] rounded-full overflow-hidden border border-[#D4AF37]/30">
              <div
                className="h-full bg-[#D4AF37] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* 3-Piece Tray */}
          <div className="bg-[#16221D] border border-[#D4AF37]/40 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-black text-[#D4AF37]">
              Seçilebilir Çini Bloklar (Birini seçip panoya tıkla)
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {tray.map((piece) => {
                const isSelected = activePiece?.uid === piece.uid;
                const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
                const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
                const cellSet = new Set(piece.cells.map(([r, c]) => `${r},${c}`));

                return (
                  <button
                    key={piece.uid}
                    type="button"
                    data-testid={`mosaic-piece-${piece.id}`}
                    onClick={() => setSelectedPieceUid(piece.uid)}
                    className={`rounded-2xl p-3 border-2 flex flex-col items-center justify-center gap-2 min-h-[104px] cursor-pointer transition ${
                      isSelected
                        ? 'bg-[#1B4D3E] border-[#D4AF37] ring-2 ring-[#D4AF37]/40'
                        : 'bg-[#101815] border-[#D4AF37]/30 hover:border-[#D4AF37]'
                    }`}
                  >
                    <div
                      style={{
                        gridTemplateColumns: `repeat(${maxC}, 16px)`,
                        gridTemplateRows: `repeat(${maxR}, 16px)`,
                      }}
                      className="grid gap-0.5"
                    >
                      {Array.from({ length: maxR }, (_, r) =>
                        Array.from({ length: maxC }, (_, c) => (
                          <div
                            key={`${r}-${c}`}
                            style={
                              cellSet.has(`${r},${c}`)
                                ? { backgroundColor: piece.colorHex }
                                : undefined
                            }
                            className={`w-4 h-4 rounded-sm ${
                              cellSet.has(`${r},${c}`) ? 'border border-white/60' : 'opacity-0'
                            }`}
                          />
                        ))
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-[#F3E5AB]">{piece.label}</span>
                  </button>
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
                onClick={() => startLevel(level)}
                className="flex items-center gap-1 text-[#F3E5AB] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Sıfırla</span>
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
                    onClick={() => startLevel(lv)}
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
              {finishState.won ? '🏆' : '🧩'}
            </div>
            <h3 className="text-xl font-black text-[#F3E5AB]">{finishState.title}</h3>
            <p className="text-sm text-slate-200">{finishState.subtitle}</p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => startLevel(level)}
                className="bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37]/60 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tekrar Oyna</span>
              </button>
              {finishState.won && level < 10 && (
                <button
                  type="button"
                  onClick={() => startLevel(level + 1)}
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
