import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eraser,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pencil,
  RotateCcw,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  findBoardConflicts,
  findSudokuHint,
  generateSudokuPuzzle,
  getDigitCounts,
  isPuzzleCompleted,
  SudokuPuzzle,
} from './kediSudokuLogic';
import {
  TOTAL_ARCADE_LEVELS,
  isLevelUnlocked,
  loadGameProgress,
  saveGameLevelWin,
} from '../../engine/levelProgressionLogic';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';

interface KediSudokuGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface HistorySnapshot {
  board: number[][];
  notes: number[][][];
}

export const KediSudokuGame: React.FC<KediSudokuGameProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen({ targetRef: containerRef });

  const [progress, setProgress] = useState(() => loadGameProgress('kedi-sudoku'));
  const [level, setLevel] = useState<number>(() =>
    Math.min(TOTAL_ARCADE_LEVELS, Math.max(1, loadGameProgress('kedi-sudoku').highestCompleted + 1))
  );
  const [roundSeed, setRoundSeed] = useState<number>(1);
  const [puzzle, setPuzzle] = useState<SudokuPuzzle>(() => generateSudokuPuzzle(level, 1));
  const [board, setBoard] = useState<number[][]>(() =>
    puzzle.initial.map((r) => [...r])
  );
  const [notes, setNotes] = useState<number[][][]>(() =>
    Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []))
  );
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({
    row: 0,
    col: 0,
  });
  const [noteMode, setNoteMode] = useState<boolean>(false);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [score, setScore] = useState<number>(0);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [catMood, setCatMood] = useState<{ emoji: string; msg: string }>({
    emoji: '😺',
    msg: 'Mîyav! Her satır, sütun ve 3×3 kutuda 1’den 9’a sayıları yerleştir!',
  });
  const [finishState, setFinishState] = useState<{
    won: boolean;
    title: string;
    subtitle: string;
  } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  const startLevel = useCallback((targetLv: number, nextSeed: number) => {
    const nextPuzzle = generateSudokuPuzzle(targetLv, nextSeed);
    setLevel(targetLv);
    setRoundSeed(nextSeed);
    setPuzzle(nextPuzzle);
    setBoard(nextPuzzle.initial.map((r) => [...r]));
    setNotes(Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => [])));
    setHistory([]);
    setHealth(100);
    setLives(3);
    setHintsUsed(0);
    setFinishState(null);
    setCatMood({
      emoji: '😺',
      msg: `${nextPuzzle.title} hazır! Bir boş kare seç ve sayıyı yerleştir.`,
    });
    // Pick first empty cell automatically
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (nextPuzzle.initial[r][c] === 0) {
          setSelectedCell({ row: r, col: c });
          return;
        }
      }
    }
  }, []);

  useEffect(() => {
    document.body.dataset.state = finishState ? 'gameover' : 'playing';
    if (!finishState && !isMuted) {
      arcadeSfx.startGameMusic('kedi-sudoku', 'focus');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
    return () => {
      delete document.body.dataset.state;
      arcadeSfx.stopAmbientMusic();
    };
  }, [finishState, isMuted]);

  const conflicts = useMemo(() => findBoardConflicts(board), [board]);
  const digitCounts = useMemo(() => getDigitCounts(board), [board]);
  const selectedVal = board[selectedCell.row]?.[selectedCell.col] ?? 0;

  const pushHistory = (b: number[][], n: number[][][]) => {
    setHistory((prev) => [
      ...prev.slice(-24),
      {
        board: b.map((r) => [...r]),
        notes: n.map((r) => r.map((c) => [...c])),
      },
    ]);
  };

  const applyMistake = useCallback((reason: string) => {
    arcadeSfx.playGentleHit();
    setCatMood({ emoji: '😿', msg: reason });
    setHealth((prevHp) => {
      const nextHp = prevHp - 34;
      if (nextHp > 0) return nextHp;
      setLives((prevLives) => {
        const nextLives = Math.max(0, prevLives - 1);
        if (nextLives <= 0) {
          setFinishState({
            won: false,
            title: '3 Can Tamamlandı',
            subtitle: 'Üzülme! Müezzâ yeni bir temiz ızgarayla tekrar yanında.',
          });
          return 0;
        }
        return nextLives;
      });
      return 100;
    });
  }, []);

  const handleEnterDigit = useCallback(
    (num: number) => {
      if (finishState) return;
      const { row, col } = selectedCell;
      if (puzzle.initial[row][col] !== 0) {
        setCatMood({ emoji: '🐱', msg: 'Bu kare başlangıç ipucu taşıdır, değiştirilemez!' });
        return;
      }

      if (noteMode) {
        if (board[row][col] !== 0) return;
        pushHistory(board, notes);
        const nextNotes = notes.map((r) => r.map((c) => [...c]));
        const cellNotes = nextNotes[row][col];
        if (cellNotes.includes(num)) {
          nextNotes[row][col] = cellNotes.filter((x) => x !== num);
        } else {
          nextNotes[row][col] = [...cellNotes, num].sort((a, b) => a - b);
        }
        setNotes(nextNotes);
        arcadeSfx.playBubble();
        return;
      }

      if (board[row][col] === num) return;
      pushHistory(board, notes);
      const nextBoard = board.map((r) => [...r]);
      nextBoard[row][col] = num;
      const nextNotes = notes.map((r) => r.map((c) => [...c]));
      nextNotes[row][col] = [];
      setBoard(nextBoard);
      setNotes(nextNotes);

      if (puzzle.solution[row][col] === num) {
        arcadeSfx.playCollect();
        setScore((s) => s + 25);
        setCatMood({ emoji: '😻', msg: `Harika! ${num} tam yerine oturdu! Mîyav!` });
        if (isPuzzleCompleted(nextBoard, puzzle.solution)) {
          arcadeSfx.playVictoryFanfare();
          const starsEarned = Math.max(2, 4 - Math.min(2, hintsUsed));
          saveGameLevelWin('kedi-sudoku', level);
          setProgress(loadGameProgress('kedi-sudoku'));
          onAddStars(starsEarned);
          setFinishState({
            won: true,
            title: `${level}. Kedi Sudoku Tamamlandı!`,
            subtitle: `Müezzâ çok mutlu! +${starsEarned} Yıldız kazandın.`,
          });
        }
      } else {
        applyMistake(`Dikkat! ${num} bu kare için doğru değil — satır ve 3×3 kutuyu kontrol et.`);
      }
    },
    [
      finishState,
      selectedCell,
      puzzle,
      noteMode,
      board,
      notes,
      hintsUsed,
      level,
      onAddStars,
      applyMistake,
    ]
  );

  const handleErase = useCallback(() => {
    if (finishState) return;
    const { row, col } = selectedCell;
    if (puzzle.initial[row][col] !== 0) return;
    pushHistory(board, notes);
    const nextBoard = board.map((r) => [...r]);
    const nextNotes = notes.map((r) => r.map((c) => [...c]));
    nextBoard[row][col] = 0;
    nextNotes[row][col] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
    arcadeSfx.playDropStone();
  }, [finishState, selectedCell, puzzle, board, notes]);

  const handleUndo = useCallback(() => {
    if (finishState || history.length === 0) return;
    const last = history[history.length - 1];
    setBoard(last.board);
    setNotes(last.notes);
    setHistory((prev) => prev.slice(0, -1));
    arcadeSfx.playBubble();
  }, [finishState, history]);

  const handleHint = useCallback(() => {
    if (finishState) return;
    const hint = findSudokuHint(board, puzzle.solution, selectedCell.row, selectedCell.col);
    if (!hint) return;
    pushHistory(board, notes);
    const nextBoard = board.map((r) => [...r]);
    nextBoard[hint.row][hint.col] = hint.value;
    setBoard(nextBoard);
    setSelectedCell({ row: hint.row, col: hint.col });
    setHintsUsed((h) => h + 1);
    arcadeSfx.playSpecialPower();
    setCatMood({
      emoji: '🐾',
      msg: `Müezzâ patisiyle yardım etti: (${hint.row + 1}. satır, ${hint.col + 1}. sütun) = ${hint.value}`,
    });
    if (isPuzzleCompleted(nextBoard, puzzle.solution)) {
      arcadeSfx.playVictoryFanfare();
      saveGameLevelWin('kedi-sudoku', level);
      setProgress(loadGameProgress('kedi-sudoku'));
      onAddStars(2);
      setFinishState({
        won: true,
        title: `${level}. Kedi Sudoku Tamamlandı!`,
        subtitle: 'Tüm sayıları doğru yerleştirdin!',
      });
    }
  }, [finishState, board, notes, puzzle, selectedCell, level, onAddStars]);

  // Keyboard support: Arrows/WASD + 1..9 + Backspace + N
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finishState) return;
      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handleEnterDigit(Number(e.key));
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleErase();
        return;
      }
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setNoteMode((m) => !m);
        return;
      }
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        setSelectedCell((c) => ({ row: (c.row + 8) % 9, col: c.col }));
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSelectedCell((c) => ({ row: (c.row + 1) % 9, col: c.col }));
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedCell((c) => ({ row: c.row, col: (c.col + 8) % 9 }));
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setSelectedCell((c) => ({ row: c.row, col: (c.col + 1) % 9 }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishState, handleEnterDigit, handleErase]);

  const toggleMute = () => {
    const next = !isMuted;
    sound.setMuted(next);
    setIsMuted(next);
  };

  return (
    <div
      ref={containerRef}
      data-testid="kedi-sudoku-game"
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
            <span>🐱</span>
            <span>Müezzâ Kedi Sudoku</span>
          </span>

          <span className="text-xs font-black bg-[#101815] border border-[#D4AF37]/40 px-2.5 py-1 rounded-xl text-[#D4AF37]">
            Sv.{level}/10
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* 3 Lives */}
          <div
            className="flex items-center gap-1 bg-[#101815] border border-[#D4AF37]/30 px-2.5 py-1 rounded-xl text-xs"
            aria-label={`${lives} Can`}
          >
            {[0, 1, 2].map((idx) => (
              <span key={idx} className={idx < lives ? 'opacity-100' : 'opacity-25'}>
                🌙
              </span>
            ))}
          </div>

          {/* Health Bar */}
          <div className="flex items-center gap-1.5 bg-[#101815] border border-[#D4AF37]/30 px-2.5 py-1 rounded-xl text-xs">
            <span>💚</span>
            <div className="w-16 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  health > 50 ? 'bg-emerald-500' : health > 25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
              />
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

      {/* Main Board + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: 9x9 Normal Sudoku Grid */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div
            data-testid="sudoku-grid-9x9"
            className="bg-[#EADCC2] p-2 sm:p-3 rounded-2xl border-[3px] border-[#D4AF37] shadow-xl grid grid-cols-9 w-full max-w-[460px] aspect-square select-none"
          >
            {board.map((rowArr, r) =>
              rowArr.map((val, c) => {
                const isGiven = puzzle.initial[r][c] !== 0;
                const isSelected = selectedCell.row === r && selectedCell.col === c;
                const isRelated =
                  selectedCell.row === r ||
                  selectedCell.col === c ||
                  (Math.floor(selectedCell.row / 3) === Math.floor(r / 3) &&
                    Math.floor(selectedCell.col / 3) === Math.floor(c / 3));
                const sameNumber = selectedVal !== 0 && val === selectedVal;
                const hasConflict = conflicts.has(`${r},${c}`) || (val !== 0 && !isGiven && val !== puzzle.solution[r][c]);
                const cellNotes = notes[r][c];

                const borderRight =
                  c === 2 || c === 5
                    ? 'border-r-[3px] border-r-[#1B4D3E]'
                    : c < 8
                    ? 'border-r border-r-[#C8B898]'
                    : '';
                const borderBottom =
                  r === 2 || r === 5
                    ? 'border-b-[3px] border-b-[#1B4D3E]'
                    : r < 8
                    ? 'border-b border-b-[#C8B898]'
                    : '';

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    data-testid={`sudoku-cell-${r}-${c}`}
                    onClick={() => setSelectedCell({ row: r, col: c })}
                    className={`relative flex items-center justify-center font-black text-base sm:text-xl cursor-pointer transition-colors ${borderRight} ${borderBottom} ${
                      isSelected
                        ? 'bg-[#D4AF37] text-[#121316] ring-2 ring-inset ring-[#1B4D3E]'
                        : hasConflict
                        ? 'bg-rose-200 text-rose-800'
                        : sameNumber
                        ? 'bg-[#C7E9DC] text-[#0F3D2E]'
                        : isRelated
                        ? 'bg-[#F5ECD7] text-[#1B4D3E]'
                        : 'bg-[#FAF6EC] text-[#1F2937]'
                    } ${isGiven ? 'font-black text-[#121316]' : 'text-[#0F5132]'}`}
                  >
                    {val !== 0 ? (
                      <span>{val}</span>
                    ) : cellNotes.length > 0 ? (
                      <div className="grid grid-cols-3 w-full h-full p-0.5 text-[8px] sm:text-[9px] leading-none font-bold text-[#6B5B44] items-center justify-items-center">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <span key={n}>{cellNotes.includes(n) ? n : ''}</span>
                        ))}
                      </div>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Müezzâ Companion, Tools & Number Pad */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Müezzâ Cat Companion Bubble */}
          <div className="bg-[#16221D] border-2 border-[#D4AF37]/45 rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#1B4D3E] border border-[#D4AF37] flex items-center justify-center text-3xl shrink-0">
              {catMood.emoji}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#D4AF37]">
                Müezzâ Kedi Rehberi
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#FAF7F0] leading-snug">
                {catMood.msg}
              </p>
            </div>
          </div>

          {/* Action Tools Row */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="bg-[#16221D] hover:bg-[#1E3129] disabled:opacity-40 border border-[#D4AF37]/40 rounded-xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer"
            >
              <Undo2 className="w-4 h-4 text-[#D4AF37]" />
              <span>Geri Al</span>
            </button>

            <button
              type="button"
              onClick={handleErase}
              className="bg-[#16221D] hover:bg-[#1E3129] border border-[#D4AF37]/40 rounded-xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer"
            >
              <Eraser className="w-4 h-4 text-rose-300" />
              <span>Sil</span>
            </button>

            <button
              type="button"
              onClick={() => setNoteMode((m) => !m)}
              className={`border rounded-xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold cursor-pointer ${
                noteMode
                  ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7]'
                  : 'bg-[#16221D] hover:bg-[#1E3129] border-[#D4AF37]/40 text-white'
              }`}
            >
              <Pencil className="w-4 h-4" />
              <span>Not: {noteMode ? 'Açık' : 'Kapalı'}</span>
            </button>

            <button
              type="button"
              onClick={handleHint}
              className="bg-[#1B4D3E] hover:bg-[#2D6A53] border border-[#D4AF37]/60 rounded-xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-[#F3E5AB] cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-[#D4AF37]" />
              <span>İpucu</span>
            </button>
          </div>

          {/* 1-9 Digit Pad */}
          <div className="bg-[#16221D] border border-[#D4AF37]/35 rounded-2xl p-3">
            <div className="text-[11px] font-black text-[#D4AF37] mb-2 flex items-center justify-between">
              <span>Rakam Tuşları (1–9)</span>
              <span className="text-slate-300">Klavyeden 1-9 &amp; Ok Tuşları</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const count = digitCounts[num] ?? 0;
                const allPlaced = count >= 9;
                return (
                  <button
                    key={num}
                    type="button"
                    data-testid={`sudoku-num-${num}`}
                    onClick={() => handleEnterDigit(num)}
                    className={`rounded-xl py-2.5 px-3 border-2 flex items-center justify-between font-black cursor-pointer transition active:scale-95 ${
                      allPlaced
                        ? 'bg-[#101815] border-emerald-700/50 text-emerald-300 opacity-65'
                        : 'bg-[#1B4D3E] hover:bg-[#2D6A53] border-[#D4AF37]/50 text-[#F3E5AB]'
                    }`}
                  >
                    <span className="text-lg">{num}</span>
                    <span className="text-[10px] font-bold opacity-80">{count}/9</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10-Level Selector */}
          <div className="bg-[#16221D] border border-[#D4AF37]/30 rounded-2xl p-3">
            <div className="flex items-center justify-between text-[11px] font-black text-[#D4AF37] mb-2">
              <span>Seviyeler (Normal 9×9 Kedi Sudoku)</span>
              <button
                type="button"
                onClick={() => startLevel(level, roundSeed + 1)}
                className="flex items-center gap-1 text-[#F3E5AB] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Yeni Tahta</span>
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 10 }, (_, idx) => {
                const lv = idx + 1;
                const unlocked = isLevelUnlocked(lv, progress.highestCompleted);
                const active = level === lv;
                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => startLevel(lv, 1)}
                    className={`py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7]'
                        : unlocked
                        ? 'bg-[#101815] text-[#F3E5AB] border-[#D4AF37]/40 hover:border-[#D4AF37]'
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

      {/* Victory / GameOver Overlay */}
      {finishState && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#16221D] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-md w-full text-center shadow-2xl space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center text-4xl">
              {finishState.won ? '🏆' : '😿'}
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
