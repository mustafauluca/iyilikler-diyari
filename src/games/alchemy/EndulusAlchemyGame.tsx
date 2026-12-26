import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALCHEMY_ITEMS,
  AlchemyItem,
  BASE_ALCHEMY_IDS,
  findHintPair,
  getAlchemyItemById,
  getAlchemyMilestoneLevel,
  loadDiscoveredIds,
  saveDiscoveredIds,
  tryCombineAlchemy,
} from './alchemyData';
import { AlchemySvgIcon, SeljukStarBurst } from './AlchemySvgIcons';
import { alchemyAudio } from './alchemyAudio';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { saveGameLevelWin } from '../../engine/levelProgressionLogic';
import { useFullscreen } from '../../utils/useFullscreen';

interface EndulusAlchemyGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface BoardTile {
  uid: number;
  itemId: string;
  x: number; // px within board
  y: number;
}

interface DragState {
  source: 'inventory' | 'board';
  itemId: string;
  boardUid?: number;
  clientX: number;
  clientY: number;
}

export const EndulusAlchemyGame: React.FC<EndulusAlchemyGameProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const trashRef = useRef<HTMLDivElement | null>(null);
  const nextUidRef = useRef<number>(1);
  const highestMilestoneRef = useRef<number>(0);

  const [discoveredIds, setDiscoveredIds] = useState<string[]>(() => loadDiscoveredIds());
  const [boardTiles, setBoardTiles] = useState<BoardTile[]>(() => [
    { uid: nextUidRef.current++, itemId: 'su', x: 140, y: 150 },
    { uid: nextUidRef.current++, itemId: 'toprak', x: 280, y: 150 },
  ]);
  const [score, setScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [filterGroup, setFilterGroup] = useState<'all' | 'base' | 'nature' | 'craft' | 'science'>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showBook, setShowBook] = useState<boolean>(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const [discoveryModal, setDiscoveryModal] = useState<AlchemyItem | null>(null);
  const [softPauseModal, setSoftPauseModal] = useState<boolean>(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [combineFlash, setCombineFlash] = useState<{ x: number; y: number; ok: boolean } | null>(null);

  // Virtual cursor for Gamepad + Keyboard Arrow/WASD navigation
  const [vCursor, setVCursor] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 320,
    y: 260,
  });
  const [vGrabUid, setVGrabUid] = useState<number | null>(null);

  const { isFullscreen, toggleFullscreen } = useFullscreen({ targetRef: containerRef });

  useEffect(() => {
    document.body.dataset.state = softPauseModal ? 'gameover' : 'playing';
    if (!softPauseModal && !isMuted) {
      arcadeSfx.startGameMusic('endulus', 'mystic');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
    return () => {
      delete document.body.dataset.state;
      arcadeSfx.stopAmbientMusic();
    };
  }, [softPauseModal, isMuted]);

  // Persist discoveries & update portal stars / level milestones
  useEffect(() => {
    saveDiscoveredIds(discoveredIds);
    const lv = getAlchemyMilestoneLevel(discoveredIds.length);
    if (lv > highestMilestoneRef.current) {
      highestMilestoneRef.current = lv;
      saveGameLevelWin('endulus', lv);
      onAddStars(2);
    }
  }, [discoveredIds, score, onAddStars]);

  // Auto-close animated discovery banner after 2.5s
  useEffect(() => {
    if (!discoveryModal) return;
    const t = window.setTimeout(() => setDiscoveryModal(null), 2600);
    return () => window.clearTimeout(t);
  }, [discoveryModal]);

  const discoveredSet = useMemo(() => new Set(discoveredIds), [discoveredIds]);

  const visibleInventory = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase('tr');
    return ALCHEMY_ITEMS.filter((it) => {
      if (!discoveredSet.has(it.id)) return false;
      if (filterGroup !== 'all' && it.group !== filterGroup) return false;
      if (q && !it.name.toLocaleLowerCase('tr').includes(q)) return false;
      return true;
    });
  }, [discoveredSet, filterGroup, searchTerm]);

  const clampToBoard = useCallback((x: number, y: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    const maxW = rect ? Math.max(200, rect.width - 88) : 520;
    const maxH = rect ? Math.max(180, rect.height - 88) : 340;
    return {
      x: Math.max(16, Math.min(maxW, x)),
      y: Math.max(16, Math.min(maxH, y)),
    };
  }, []);

  const triggerCombineEffect = useCallback((x: number, y: number, ok: boolean) => {
    setCombineFlash({ x, y, ok });
    window.setTimeout(() => setCombineFlash(null), 460);
  }, []);

  const handleCombinePair = useCallback(
    (tileA: BoardTile, tileB: BoardTile, dropX: number, dropY: number) => {
      const result = tryCombineAlchemy(tileA.itemId, tileB.itemId);
      if (result) {
        const isNew = !discoveredSet.has(result.id);
        setBoardTiles((prev) => [
          ...prev.filter((t) => t.uid !== tileA.uid && t.uid !== tileB.uid),
          { uid: nextUidRef.current++, itemId: result.id, x: dropX, y: dropY },
        ]);
        triggerCombineEffect(dropX, dropY, true);

        if (isNew) {
          alchemyAudio.playDiscovery();
          setDiscoveredIds((prev) => (prev.includes(result.id) ? prev : [...prev, result.id]));
          setScore((s) => s + 120);
          setHealth((h) => Math.min(100, h + 25));
          setDiscoveryModal(result);
          setHintText(null);
          if (discoveredIds.length + 1 === 56) {
            onAddStars(5);
          }
        } else {
          alchemyAudio.playRepeatCombine();
          setScore((s) => s + 20);
        }
        return true;
      }

      // Gentle energy spark deduction on mismatch (3-life friendly)
      alchemyAudio.playNoMatch();
      triggerCombineEffect(dropX, dropY, false);
      setHealth((prevHp) => {
        const nextHp = prevHp - 15;
        if (nextHp <= 0) {
          setLives((prevLives) => {
            const nl = prevLives - 1;
            if (nl <= 0) {
              setSoftPauseModal(true);
              return 0;
            }
            return nl;
          });
          return 100;
        }
        return nextHp;
      });
      return false;
    },
    [discoveredIds.length, discoveredSet, onAddStars, triggerCombineEffect]
  );

  const spawnItemOnBoard = useCallback(
    (itemId: string, clientX?: number, clientY?: number) => {
      const rect = boardRef.current?.getBoundingClientRect();
      let x = 180 + (boardTiles.length % 4) * 86;
      let y = 120 + (Math.floor(boardTiles.length / 4) % 3) * 86;
      if (rect && clientX !== undefined && clientY !== undefined) {
        x = clientX - rect.left - 44;
        y = clientY - rect.top - 44;
      }
      const pos = clampToBoard(x, y);
      const newTile: BoardTile = { uid: nextUidRef.current++, itemId, x: pos.x, y: pos.y };

      // Check immediate overlap with an existing tile if spawned via drag-drop
      if (clientX !== undefined && clientY !== undefined) {
        const hit = boardTiles.find(
          (t) => Math.hypot(t.x - pos.x, t.y - pos.y) < 68
        );
        if (hit) {
          handleCombinePair(newTile, hit, pos.x, pos.y);
          return;
        }
      }

      alchemyAudio.playDrop();
      setBoardTiles((prev) => [...prev, newTile]);
    },
    [boardTiles, clampToBoard, handleCombinePair]
  );

  // Drag-and-drop pointer listeners
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      setDragState((prev) => (prev ? { ...prev, clientX: e.clientX, clientY: e.clientY } : null));
    };
    const onUp = (e: PointerEvent) => {
      const trashRect = trashRef.current?.getBoundingClientRect();
      const boardRect = boardRef.current?.getBoundingClientRect();
      const overTrash =
        trashRect &&
        e.clientX >= trashRect.left &&
        e.clientX <= trashRect.right &&
        e.clientY >= trashRect.top &&
        e.clientY <= trashRect.bottom;

      if (overTrash && dragState.source === 'board' && dragState.boardUid !== undefined) {
        setBoardTiles((prev) => prev.filter((t) => t.uid !== dragState.boardUid));
        alchemyAudio.playReset();
        setDragState(null);
        return;
      }

      const overBoard =
        boardRect &&
        e.clientX >= boardRect.left &&
        e.clientX <= boardRect.right &&
        e.clientY >= boardRect.top &&
        e.clientY <= boardRect.bottom;

      if (overBoard && boardRect) {
        const drop = clampToBoard(e.clientX - boardRect.left - 44, e.clientY - boardRect.top - 44);
        if (dragState.source === 'inventory') {
          spawnItemOnBoard(dragState.itemId, e.clientX, e.clientY);
        } else if (dragState.source === 'board' && dragState.boardUid !== undefined) {
          const movingTile = boardTiles.find((t) => t.uid === dragState.boardUid);
          if (movingTile) {
            const target = boardTiles.find(
              (t) =>
                t.uid !== movingTile.uid &&
                Math.hypot(t.x - drop.x, t.y - drop.y) < 68
            );
            if (target) {
              const combined = handleCombinePair(movingTile, target, target.x, target.y);
              if (!combined) {
                setBoardTiles((prev) =>
                  prev.map((t) =>
                    t.uid === movingTile.uid ? { ...t, x: drop.x, y: drop.y } : t
                  )
                );
              }
            } else {
              setBoardTiles((prev) =>
                prev.map((t) =>
                  t.uid === movingTile.uid ? { ...t, x: drop.x, y: drop.y } : t
                )
              );
              alchemyAudio.playDrop();
            }
          }
        }
      }
      setDragState(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [boardTiles, clampToBoard, dragState, handleCombinePair, spawnItemOnBoard]);

  // Universal Gamepad + Keyboard Virtual Cursor controller
  const keysHeldRef = useRef<Set<string>>(new Set());
  const prevGamepadBtnRef = useRef<boolean>(false);

  const activateAtVirtualCursor = useCallback(
    (vx: number, vy: number) => {
      const containerRect = containerRef.current?.getBoundingClientRect();
      if (!containerRect) return;
      const clientX = containerRect.left + vx;
      const clientY = containerRect.top + vy;
      const el = document.elementFromPoint(clientX, clientY);
      const invBtn = el?.closest('[data-alchemy-inv]') as HTMLElement | null;
      if (invBtn?.dataset.alchemyInv) {
        spawnItemOnBoard(invBtn.dataset.alchemyInv);
        return;
      }

      const boardRect = boardRef.current?.getBoundingClientRect();
      if (!boardRect) return;
      const bx = clientX - boardRect.left - 44;
      const by = clientY - boardRect.top - 44;

      if (vGrabUid !== null) {
        const grabbed = boardTiles.find((t) => t.uid === vGrabUid);
        if (grabbed) {
          const target = boardTiles.find(
            (t) => t.uid !== grabbed.uid && Math.hypot(t.x - bx, t.y - by) < 72
          );
          if (target) {
            handleCombinePair(grabbed, target, target.x, target.y);
          } else {
            const clamped = clampToBoard(bx, by);
            setBoardTiles((prev) =>
              prev.map((t) => (t.uid === grabbed.uid ? { ...t, x: clamped.x, y: clamped.y } : t))
            );
            alchemyAudio.playDrop();
          }
        }
        setVGrabUid(null);
        return;
      }

      const tileUnderCursor = boardTiles.find(
        (t) => Math.hypot(t.x + 44 - (clientX - boardRect.left), t.y + 44 - (clientY - boardRect.top)) < 50
      );
      if (tileUnderCursor) {
        setVGrabUid(tileUnderCursor.uid);
        alchemyAudio.playDrop();
      }
    },
    [boardTiles, clampToBoard, handleCombinePair, spawnItemOnBoard, vGrabUid]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(
          e.code
        )
      ) {
        keysHeldRef.current.add(e.code);
        setVCursor((prev) => ({ ...prev, active: true }));
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (vCursor.active) {
          e.preventDefault();
          activateAtVirtualCursor(vCursor.x, vCursor.y);
        }
      }
      if (e.code === 'Escape') {
        setVGrabUid(null);
        setShowBook(false);
        setDiscoveryModal(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activateAtVirtualCursor, vCursor.active, vCursor.x, vCursor.y]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let dx = 0;
      let dy = 0;
      const k = keysHeldRef.current;
      if (k.has('ArrowLeft') || k.has('KeyA')) dx -= 1;
      if (k.has('ArrowRight') || k.has('KeyD')) dx += 1;
      if (k.has('ArrowUp') || k.has('KeyW')) dy -= 1;
      if (k.has('ArrowDown') || k.has('KeyS')) dy += 1;

      const pads = navigator.getGamepads?.();
      const pad = pads?.[0];
      if (pad) {
        if (Math.abs(pad.axes[0] ?? 0) > 0.18) dx += pad.axes[0];
        if (Math.abs(pad.axes[1] ?? 0) > 0.18) dy += pad.axes[1];
        const btnA = Boolean(pad.buttons?.[0]?.pressed);
        if (btnA && !prevGamepadBtnRef.current) {
          setVCursor((cur) => {
            activateAtVirtualCursor(cur.x, cur.y);
            return { ...cur, active: true };
          });
        }
        prevGamepadBtnRef.current = btnA;
      }

      if (Math.hypot(dx, dy) > 0.08) {
        const rect = containerRef.current?.getBoundingClientRect();
        const maxW = rect ? rect.width - 24 : 900;
        const maxH = rect ? rect.height - 24 : 600;
        setVCursor((prev) => ({
          active: true,
          x: Math.max(20, Math.min(maxW, prev.x + dx * 380 * dt)),
          y: Math.max(20, Math.min(maxH, prev.y + dy * 380 * dt)),
        }));
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activateAtVirtualCursor]);

  const handleHint = () => {
    const h = findHintPair(discoveredIds);
    if (!h) {
      setHintText('Tebrikler! 56 keşfin tamamını açtın!');
      return;
    }
    setHintText(`İpucu: "${h.a.name}" + "${h.b.name}" dene -> yeni bir keşif çıkacak!`);
    alchemyAudio.playDrop();
  };

  const handleClearBoard = () => {
    setBoardTiles([]);
    setVGrabUid(null);
    alchemyAudio.playReset();
  };

  const handleResetAll = () => {
    setHealth(100);
    setLives(3);
    setSoftPauseModal(false);
    setBoardTiles([
      { uid: nextUidRef.current++, itemId: 'su', x: 140, y: 150 },
      { uid: nextUidRef.current++, itemId: 'toprak', x: 280, y: 150 },
    ]);
    alchemyAudio.playReset();
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    sound.setMuted(next);
    setIsMuted(next);
    if (next) {
      arcadeSfx.stopAmbientMusic();
    } else if (!softPauseModal) {
      arcadeSfx.warmup();
      arcadeSfx.startGameMusic('endulus', 'mystic');
    }
  };

  const dragItemMeta = dragState ? getAlchemyItemById(dragState.itemId) : null;

  return (
    <div
      ref={containerRef}
      className="alchemy-game-root relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#132A24] text-[#FFF8E7] select-none"
    >
      {/* Top Bar HUD */}
      <header className="alchemy-game-hud flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-[#0D1E19] px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToMenu}
            className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#FFF8E7] hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Çıkış</span>
          </button>
          <div>
            <h1 className="font-serif text-sm font-black text-amber-300 sm:text-base">
              Endülüs Kaşifleri: Simya & İlim Atölyesi
            </h1>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span data-testid="alchemy-discovered-count" className="text-emerald-300">
                Keşfedilen: {discoveredIds.length} / {ALCHEMY_ITEMS.length}
              </span>
              <span className="text-amber-200">Puan: {score}</span>
            </div>
          </div>
        </div>

        {/* Health Bar & 3 Lives */}
        <div className="flex items-center gap-3">
          <div
            data-testid="arcade-lives"
            className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1 text-xs font-bold"
            aria-label={`Kalan Can: ${lives}`}
          >
            {Array.from({ length: 3 }).map((_, idx) => (
              <span key={idx} className={idx < lives ? 'text-amber-300' : 'opacity-25'}>
                🌙
              </span>
            ))}
            <span className="ml-1 hidden sm:inline">{lives} Can</span>
          </div>

          <div
            data-testid="arcade-health-bar"
            className="flex items-center gap-2 rounded-xl bg-white/10 px-2.5 py-1.5"
          >
            <span className="text-[11px] font-bold text-emerald-300">Sağlık</span>
            <div className="h-2.5 w-20 overflow-hidden rounded-full bg-black/40 sm:w-28">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${Math.max(0, Math.min(100, health))}%`,
                  backgroundColor: health > 55 ? '#22C55E' : health > 25 ? '#F59E0B' : '#EF4444',
                }}
              />
            </div>
            <span className="text-[11px] font-black tabular-nums">{Math.round(health)}%</span>
          </div>
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleHint}
            className="flex items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-1.5 text-xs font-black text-slate-900 hover:bg-amber-400"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            İpucu
          </button>
          <button
            type="button"
            onClick={() => setShowBook(true)}
            className="flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-black text-white hover:bg-emerald-500"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Keşif Defteri
          </button>
          <button
            type="button"
            onClick={handleClearBoard}
            className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
            title="Tezgahı Temizle"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Temizle
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="rounded-xl bg-white/10 p-1.5 hover:bg-white/20"
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className="rounded-xl bg-white/10 p-1.5 hover:bg-white/20"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Hint Toast Strip */}
      {hintText && (
        <div className="flex items-center justify-between bg-amber-400/95 px-4 py-1.5 text-xs font-black text-slate-950">
          <span>💡 {hintText}</span>
          <button type="button" onClick={() => setHintText(null)} aria-label="İpucunu Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Split Area: Crafting Board + Responsive Element Dock */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Crafting Board */}
        <section
          ref={boardRef}
          data-testid="alchemy-crafting-board"
          style={{ touchAction: 'none' }}
          className="alchemy-game-board relative flex-1 overflow-hidden bg-[radial-gradient(circle_at_center,#1E4338_0%,#0E231D_100%)]"
        >
          {/* Subtle Geometric Mandala Watermark */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15">
            <SeljukStarBurst size={340} color="#FDE047" />
          </div>

          <div className="pointer-events-none absolute left-4 top-3 rounded-lg bg-black/30 px-3 py-1 text-[11px] font-bold text-amber-200">
            Öğeleri sürükleyip üst üste bırak • Çift tıkla çoğalt • Sağ tıkla sil
          </div>

          {boardTiles.map((tile) => {
            const meta = getAlchemyItemById(tile.itemId);
            if (!meta) return null;
            const isGrabbed = vGrabUid === tile.uid;
            return (
              <div
                key={tile.uid}
                data-testid={`board-tile-${tile.itemId}`}
                style={{
                  left: tile.x,
                  top: tile.y,
                  touchAction: 'none',
                  backgroundColor: meta.bgTint,
                  borderColor: isGrabbed ? '#FDE047' : meta.accent,
                }}
                onPointerDown={(e) => {
                  if (e.button === 2) return;
                  e.preventDefault();
                  setDragState({
                    source: 'board',
                    itemId: tile.itemId,
                    boardUid: tile.uid,
                    clientX: e.clientX,
                    clientY: e.clientY,
                  });
                }}
                onDoubleClick={() => {
                  const pos = clampToBoard(tile.x + 28, tile.y + 28);
                  alchemyAudio.playDrop();
                  setBoardTiles((prev) => [
                    ...prev,
                    { uid: nextUidRef.current++, itemId: tile.itemId, x: pos.x, y: pos.y },
                  ]);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setBoardTiles((prev) => prev.filter((t) => t.uid !== tile.uid));
                  alchemyAudio.playReset();
                }}
                className={`alchemy-game-tile absolute flex h-[88px] w-[88px] cursor-grab flex-col items-center justify-center rounded-2xl border-2 p-1.5 shadow-lg transition-transform active:cursor-grabbing ${
                  isGrabbed ? 'scale-110 ring-4 ring-amber-300' : 'hover:scale-105'
                }`}
              >
                <AlchemySvgIcon id={meta.id} size={42} />
                <span className="mt-0.5 line-clamp-1 text-center text-[11px] font-black text-slate-900">
                  {meta.name}
                </span>
              </div>
            );
          })}

          {combineFlash && (
            <div
              className="pointer-events-none absolute flex h-24 w-24 items-center justify-center"
              style={{ left: combineFlash.x - 4, top: combineFlash.y - 4 }}
            >
              <div
                className={`h-20 w-20 animate-ping rounded-full ${
                  combineFlash.ok ? 'bg-amber-300/60' : 'bg-rose-400/50'
                }`}
              />
            </div>
          )}

          {/* Trash Dropzone */}
          <div
            ref={trashRef}
            className="alchemy-game-trash absolute bottom-3 right-3 flex items-center gap-1.5 rounded-2xl border-2 border-dashed border-rose-300/50 bg-rose-950/60 px-3 py-2 text-xs font-bold text-rose-200"
          >
            <Trash2 className="h-4 w-4" />
            <span>Sil</span>
          </div>
        </section>

        {/* Responsive Element Inventory Panel (Right on desktop, Bottom dock on mobile/portrait) */}
        <aside className="alchemy-game-dock flex h-[38%] w-full flex-col border-t border-amber-500/30 bg-[#0F231E] md:h-full md:w-80 md:border-l md:border-t-0 lg:w-96">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 p-2">
            {(
              [
                ['all', 'Tümü'],
                ['base', 'Temel'],
                ['nature', 'Doğa'],
                ['craft', 'Zanaat'],
                ['science', 'Bilim'],
              ] as const
            ).map(([gid, label]) => (
              <button
                key={gid}
                type="button"
                onClick={() => setFilterGroup(gid)}
                className={`rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                  filterGroup === gid
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 text-amber-100 hover:bg-white/20'
                }`}
              >
                {label}
              </button>
            ))}
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Öğe ara..."
              className="ml-auto w-28 rounded-lg bg-black/30 px-2 py-1 text-xs text-white placeholder:text-white/50 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
          </div>

          <div className="grid flex-1 auto-rows-max content-start grid-cols-3 gap-2 overflow-y-auto p-2.5 sm:grid-cols-4 md:grid-cols-3">
            {visibleInventory.map((item) => (
              <button
                key={item.id}
                type="button"
                data-alchemy-inv={item.id}
                data-testid={`inv-item-${item.id}`}
                style={{ touchAction: 'none', backgroundColor: item.bgTint, borderColor: item.accent }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setDragState({
                    source: 'inventory',
                    itemId: item.id,
                    clientX: e.clientX,
                    clientY: e.clientY,
                  });
                }}
                onClick={() => spawnItemOnBoard(item.id)}
                className="flex h-[88px] flex-col items-center justify-center rounded-xl border-2 p-2 text-center shadow hover:scale-[1.03]"
              >
                <AlchemySvgIcon id={item.id} size={36} />
                <span className="mt-1 line-clamp-2 text-[11px] font-black leading-tight text-slate-900">
                  {item.name}
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Drag Ghost */}
      {dragState && dragItemMeta && (
        <div
          className="pointer-events-none fixed z-50 flex h-[84px] w-[84px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-2xl border-2 shadow-2xl"
          style={{
            left: dragState.clientX,
            top: dragState.clientY,
            backgroundColor: dragItemMeta.bgTint,
            borderColor: dragItemMeta.accent,
          }}
        >
          <AlchemySvgIcon id={dragItemMeta.id} size={40} />
          <span className="text-[10px] font-black text-slate-900">{dragItemMeta.name}</span>
        </div>
      )}

      {/* Virtual Cursor (Keyboard Arrows/WASD & Gamepad) */}
      {vCursor.active && (
        <div
          data-testid="alchemy-virtual-cursor"
          className="pointer-events-none absolute z-40 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-amber-300 bg-amber-400/35 shadow-lg"
          style={{ left: vCursor.x, top: vCursor.y }}
        />
      )}

      {/* 2.5s Animated Discovery Celebration Overlay */}
      {discoveryModal && (
        <div
          data-testid="alchemy-discovery-overlay"
          onClick={() => setDiscoveryModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="relative flex max-w-md flex-col items-center rounded-3xl border-4 border-amber-400 bg-[#FFF8E7] p-6 text-center text-slate-900 shadow-2xl">
            <div className="pointer-events-none absolute -top-10 animate-spin" style={{ animationDuration: '9s' }}>
              <SeljukStarBurst size={180} color="#D4AF37" />
            </div>
            <span className="z-10 rounded-full bg-emerald-700 px-3 py-1 text-xs font-black text-amber-200">
              YENİ KEŞİF! ({discoveredIds.length}/{ALCHEMY_ITEMS.length})
            </span>
            <div className="z-10 my-4 rounded-3xl border-2 border-amber-300 bg-white p-4 shadow-inner">
              <AlchemySvgIcon id={discoveryModal.id} size={78} />
            </div>
            <h2 className="z-10 font-serif text-2xl font-black text-[#1B4D3E]">
              {discoveryModal.name}
            </h2>
            {discoveryModal.scholar && (
              <p className="z-10 mt-1 text-xs font-extrabold text-amber-700">
                Bilgin: {discoveryModal.scholar}
              </p>
            )}
            <p className="z-10 mt-2 text-sm font-medium text-slate-700">
              {discoveryModal.fact}
            </p>
          </div>
        </div>
      )}

      {/* Keşif Defteri Modal */}
      {showBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="flex max-h-[86vh] w-full max-w-4xl flex-col rounded-3xl border-2 border-amber-400 bg-[#FFF8E7] text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-200 px-5 py-3">
              <h2 className="font-serif text-xl font-black text-[#1B4D3E]">
                Endülüs Keşif Defteri ({discoveredIds.length} / {ALCHEMY_ITEMS.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowBook(false)}
                aria-label="Keşif Defterini Kapat"
                className="rounded-xl bg-slate-200 p-2 hover:bg-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 md:grid-cols-4">
              {ALCHEMY_ITEMS.map((item) => {
                const unlocked = discoveredSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col items-center rounded-2xl border p-3 text-center ${
                      unlocked
                        ? 'border-amber-300 bg-white shadow-sm'
                        : 'border-slate-200 bg-slate-100 opacity-55'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <AlchemySvgIcon id={item.id} size={44} />
                        <div className="mt-1.5 text-sm font-black text-[#1B4D3E]">{item.name}</div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">{item.fact}</p>
                      </>
                    ) : (
                      <>
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 text-xl font-black text-slate-400">
                          ?
                        </div>
                        <div className="mt-1.5 text-xs font-bold text-slate-500">Henüz Keşfedilmedi</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Soft Pause / Out of Lives Modal */}
      {softPauseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-w-sm rounded-3xl border-4 border-amber-400 bg-[#FFF8E7] p-6 text-center text-slate-900 shadow-2xl">
            <h2 className="font-serif text-xl font-black text-[#1B4D3E]">Atölye Dinlenme Molası</h2>
            <p className="mt-2 text-sm text-slate-700">
              Keşfettiğin {discoveredIds.length} ilim hazinesi defterinde saklandı! Enerjini tazeleyip devam etmek ister misin?
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleResetAll}
                className="rounded-xl bg-[#1B4D3E] px-4 py-2 text-sm font-black text-[#FFF8E7]"
              >
                Yeniden Devam Et
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="rounded-xl bg-amber-200 px-4 py-2 text-sm font-black text-slate-900"
              >
                Menü
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export { BASE_ALCHEMY_IDS };
