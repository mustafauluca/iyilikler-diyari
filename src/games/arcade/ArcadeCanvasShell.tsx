import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameRunState, clampDt, cycleMenuIndex } from '../../engine/gameLogic';
import {
  JoystickVector,
  computeCanvasTouchVector,
  evaluateBackExitAttempt,
  isTouchOverlayVisible,
  stepRollingScore,
  stepSpecialCharge,
} from '../../engine/hybridInputLogic';
import {
  GameLevelProgress,
  LevelDifficultyProfile,
  TOTAL_ARCADE_LEVELS,
  getLevelDifficulty,
  isLevelUnlocked,
  loadGameProgress,
  saveGameLevelWin,
} from '../../engine/levelProgressionLogic';
import { HybridTouchControls } from '../../components/HybridTouchControls';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';
import { useExperimentalSensors } from '../../utils/useExperimentalSensors';
import { getActiveQualityProfile } from '../../engine/qualitySettingsLogic';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Compass,
  Gamepad2,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

export const ARCADE_WIDTH = 960;
export const ARCADE_HEIGHT = 540;

export interface ArcadeFrameInput {
  moveX: number; // -1..1 (right positive)
  moveY: number; // -1..1 (down positive)
  actionHeld: boolean;
  consumeAction: () => boolean;
  consumeSpecial: () => boolean;
  pointerWorld: {
    x: number;
    y: number;
    down: boolean;
    justClicked: boolean;
    hoverActive: boolean;
  };
}

export interface ArcadeTickContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dt: number;
  elapsed: number;
  level: number;
  difficulty: LevelDifficultyProfile;
  input: ArcadeFrameInput;
  setLives: (lives: number) => void;
  getLives: () => number;
  setHealth: (hp: number) => void;
  getHealth: () => number;
  damageHealth: (
    amount: number,
    bannerMsg?: string,
    defeatSummary?: { title: string; subtitle: string }
  ) => boolean;
  deductLife: (
    bannerMsg?: string,
    defeatSummary?: { title: string; subtitle: string }
  ) => boolean;
  reportProgress: (pct: number) => boolean;
  setScore: (score: number) => void;
  addScore: (points: number) => void;
  setSpecialCharge: (pct: number) => void;
  addSpecialCharge: (delta: number) => void;
  getSpecialCharge: () => number;
  setObjective: (text: string) => void;
  triggerBanner: (text: string) => void;
  triggerFinish: (summary: { won: boolean; title: string; subtitle: string; stars: number }) => void;
}

export interface ArcadeGameController {
  updateAndDraw: (tick: ArcadeTickContext) => void;
  reset: () => void;
}

export type ArcadeTouchMode = 'steer' | 'pointer' | 'swipe';

export interface ArcadeCanvasShellProps {
  gameId: string;
  title: string;
  subtitle: string;
  badgeEmoji: string;
  lifeTheme?: 'crescent' | 'rose';
  maxLives?: number;
  touchMode?: ArcadeTouchMode;
  actionLabel: string;
  specialLabel: string;
  accentColor?: string;
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  createController: (level: number, difficulty: LevelDifficultyProfile) => ArcadeGameController;
}

const ZERO_JOY_VEC: JoystickVector = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  magnitude: 0,
};

const POINTER_FIRST_GAMES = new Set(['sahi-topu', 'tavaf-yardimcisi', 'vaha', 'cini-cezeri', 'uhud', 'endulus', 'harf-bublet']);
const SWIPE_GAMES = new Set(['medine-postacisi', 'hezarfen']);

export const ArcadeCanvasShell: React.FC<ArcadeCanvasShellProps> = ({
  gameId,
  title,
  subtitle,
  badgeEmoji,
  lifeTheme = 'crescent',
  maxLives = 3,
  touchMode,
  actionLabel,
  specialLabel,
  onBackToMenu,
  onAddStars,
  createController,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ArcadeGameController | null>(null);
  const createControllerRef = useRef(createController);
  createControllerRef.current = createController;

  const resolvedTouchMode: ArcadeTouchMode =
    touchMode ??
    (POINTER_FIRST_GAMES.has(gameId)
      ? 'pointer'
      : SWIPE_GAMES.has(gameId)
      ? 'swipe'
      : 'steer');

  const [levelProgress, setLevelProgress] = useState<GameLevelProgress>(() => loadGameProgress(gameId));
  const [selectedLevel, setSelectedLevel] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const lvParam = Number(p.get('seviye') || '1');
      if (lvParam >= 1 && lvParam <= TOTAL_ARCADE_LEVELS) {
        const prog = loadGameProgress(gameId);
        return isLevelUnlocked(lvParam, prog.highestCompleted) ? lvParam : 1;
      }
    }
    return 1;
  });

  const [runState, setRunState] = useState<GameRunState>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [lives, setLives] = useState<number>(maxLives);
  const [health, setHealth] = useState<number>(100);
  const [score, setScore] = useState<number>(0);
  const [displayedScore, setDisplayedScore] = useState<number>(0);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [modalScore, setModalScore] = useState<number>(0);
  const [modalStars, setModalStars] = useState<number>(0);
  const [specialCharge, setSpecialCharge] = useState<number>(35);
  const [objective, setObjective] = useState<string>(subtitle);
  const [banner, setBanner] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [menuFocusIdx, setMenuFocusIdx] = useState<number>(0);
  const [finishSummary, setFinishSummary] = useState<{
    won: boolean;
    title: string;
    subtitle: string;
    stars: number;
    unlockedTier2Now?: boolean;
    wonGrandRewardNow?: boolean;
    bonusStars?: number;
  } | null>(null);

  // Hybrid input detection (Touch on mobile/tablet; hidden on desktop keyboard unless toggled)
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      (navigator.maxTouchPoints ?? 0) > 0
    );
  });
  const [lastInputWasKeyboard, setLastInputWasKeyboard] = useState<boolean>(false);
  const [manualTouchOverride, setManualTouchOverride] = useState<boolean | null>(null);

  const showTouchControls =
    runState === 'playing' &&
    isTouchOverlayVisible({
      isTouchDevice,
      lastInputWasKeyboard,
      manualOverride: manualTouchOverride,
    });

  // Live refs for 60fps loop
  const runStateRef = useRef<GameRunState>(runState);
  const selectedLevelRef = useRef<number>(selectedLevel);
  const livesRef = useRef<number>(maxLives);
  const healthRef = useRef<number>(100);
  const peakProgressRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const specialRef = useRef<number>(35);
  const menuFocusRef = useRef<number>(0);
  const onAddStarsRef = useRef(onAddStars);
  const onBackRef = useRef(onBackToMenu);
  onAddStarsRef.current = onAddStars;
  onBackRef.current = onBackToMenu;

  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<JoystickVector>(ZERO_JOY_VEC);
  const canvasTouchVecRef = useRef<JoystickVector>(ZERO_JOY_VEC);
  const canvasSwipePulseRef = useRef<{ y: number; untilMs: number }>({ y: 0, untilMs: 0 });
  const canvasTouchRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startMs: number;
    moved: boolean;
    swipeFired: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startMs: 0,
    moved: false,
    swipeFired: false,
  });
  const actionHeldRef = useRef<boolean>(false);
  const actionEdgeRef = useRef<boolean>(false);
  const specialEdgeRef = useRef<boolean>(false);
  const backExitPendingUntilRef = useRef<number>(0);
  const finishPendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFinishingRef = useRef<boolean>(false);
  const pointerWorldRef = useRef<{
    x: number;
    y: number;
    down: boolean;
    justClicked: boolean;
    hoverActive: boolean;
  }>({
    x: ARCADE_WIDTH / 2,
    y: ARCADE_HEIGHT / 2,
    down: false,
    justClicked: false,
    hoverActive: false,
  });

  const { isFullscreen, toggleFullscreen } = useFullscreen({
    targetRef: shellRef,
    activeGameFullscreenGuard: runState !== 'title',
    onBlockedBackAttempt: () => {
      setBanner('🔒 Tam ekrandasınız! Çıkmak için sağ üstteki Tam Ekran tuşuna basın.');
    },
  });

  const {
    gyroscopeEnabled,
    shakeEnabled,
    gyroVecRef,
    needsPermission: needsSensorPerm,
    requestSensorPermission,
    calibrateGyro,
  } = useExperimentalSensors({
    enabled: runState === 'playing',
    onShakeTrigger: () => {
      if (specialRef.current >= 100) {
        specialEdgeRef.current = true;
      } else {
        actionEdgeRef.current = true;
      }
    },
  });

  const handleSafeBackExit = useCallback(() => {
    const check = evaluateBackExitAttempt({
      isFullscreen,
      nowMs: Date.now(),
      pendingUntilMs: backExitPendingUntilRef.current,
    });
    backExitPendingUntilRef.current = check.nextPendingUntilMs;
    if (!check.shouldExitGame) {
      setBanner(
        '🔒 Tam ekrandasınız! Tam ekrandan çıkmak için sağ üstteki Tam Ekran tuşuna basın (oyundan çıkmak için tekrar dokunun).'
      );
      return;
    }
    sound.stopAll();
    onBackRef.current();
  }, [isFullscreen]);

  useEffect(() => {
    selectedLevelRef.current = selectedLevel;
  }, [selectedLevel]);

  useEffect(() => {
    setLevelProgress(loadGameProgress(gameId));
  }, [gameId]);

  useEffect(() => {
    runStateRef.current = runState;
    document.body.dataset.state = runState;
    if (runState === 'playing' && !isMuted) {
      arcadeSfx.startGameMusic(gameId);
    } else {
      arcadeSfx.stopAmbientMusic();
    }
    if (runState !== 'playing') {
      joyVecRef.current = ZERO_JOY_VEC;
      canvasTouchVecRef.current = ZERO_JOY_VEC;
      canvasTouchRef.current.active = false;
      canvasTouchRef.current.pointerId = null;
      actionHeldRef.current = false;
      keysRef.current.clear();
    }
    if (runState === 'paused' || runState === 'gameover') {
      menuFocusRef.current = 0;
      setMenuFocusIdx(0);
    }
  }, [runState, isMuted, gameId]);

  useEffect(() => {
    return () => {
      arcadeSfx.stopAmbientMusic();
    };
  }, []);

  const resetCounters = useCallback(() => {
    keysRef.current.clear();
    joyVecRef.current = ZERO_JOY_VEC;
    canvasTouchVecRef.current = ZERO_JOY_VEC;
    canvasSwipePulseRef.current = { y: 0, untilMs: 0 };
    canvasTouchRef.current = {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      startMs: 0,
      moved: false,
      swipeFired: false,
    };
    actionHeldRef.current = false;
    actionEdgeRef.current = false;
    specialEdgeRef.current = false;
    if (finishPendingTimerRef.current) {
      clearTimeout(finishPendingTimerRef.current);
      finishPendingTimerRef.current = null;
    }
    isFinishingRef.current = false;
    pointerWorldRef.current.down = false;
    pointerWorldRef.current.justClicked = false;
    backExitPendingUntilRef.current = 0;
    livesRef.current = maxLives;
    healthRef.current = 100;
    peakProgressRef.current = 0;
    scoreRef.current = 0;
    specialRef.current = 35;
    setLives(maxLives);
    setHealth(100);
    setScore(0);
    setDisplayedScore(0);
    setModalVisible(false);
    setModalScore(0);
    setModalStars(0);
    setSpecialCharge(35);
    setBanner(null);
    setFinishSummary(null);
  }, [maxLives]);

  // Smooth rolling score animation in HUD
  useEffect(() => {
    if (displayedScore === score) return;
    const id = window.setInterval(() => {
      setDisplayedScore((prev) => stepRollingScore(prev, score, 0.032));
    }, 32);
    return () => window.clearInterval(id);
  }, [score, displayedScore]);

  // Soft fade-in + score/stars count-up when gameover modal appears
  useEffect(() => {
    if (runState === 'gameover' && finishSummary) {
      setModalVisible(false);
      setModalScore(0);
      setModalStars(0);
      const t = window.setTimeout(() => setModalVisible(true), 24);
      const countTimer = window.setInterval(() => {
        setModalScore((prev) => stepRollingScore(prev, scoreRef.current, 0.036));
        setModalStars((prev) =>
          prev < finishSummary.stars
            ? Math.min(finishSummary.stars, prev + Math.max(1, Math.ceil(finishSummary.stars / 18)))
            : finishSummary.stars
        );
      }, 36);
      return () => {
        window.clearTimeout(t);
        window.clearInterval(countTimer);
      };
    } else {
      setModalVisible(false);
    }
  }, [runState, finishSummary]);

  const handleStartLevel = useCallback(
    (levelToRun: number) => {
      sound.warmup();
      arcadeSfx.warmup();
      resetCounters();
      if (levelToRun !== selectedLevelRef.current) {
        setSelectedLevel(levelToRun);
      } else {
        controllerRef.current?.reset();
      }
      setRunState('playing');
      canvasRef.current?.focus();
    },
    [resetCounters]
  );

  const handleStart = useCallback(() => {
    handleStartLevel(selectedLevelRef.current);
  }, [handleStartLevel]);

  const handleRestart = useCallback(() => {
    handleStartLevel(selectedLevelRef.current);
  }, [handleStartLevel]);

  const handleNextLevel = useCallback(() => {
    const nextLv = Math.min(TOTAL_ARCADE_LEVELS, selectedLevelRef.current + 1);
    handleStartLevel(nextLv);
  }, [handleStartLevel]);

  const toggleMute = useCallback(() => {
    const next = !sound.getMuted();
    sound.setMuted(next);
    setIsMuted(next);
    if (next) {
      arcadeSfx.stopAmbientMusic();
    } else if (runStateRef.current === 'playing') {
      arcadeSfx.startGameMusic(gameId);
    }
  }, [gameId]);

  // Touch & Keyboard auto-detection + unified keyboard controls
  useEffect(() => {
    const onFirstTouch = () => {
      setIsTouchDevice(true);
      setLastInputWasKeyboard(false);
    };
    window.addEventListener('touchstart', onFirstTouch, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e', 'shift'].includes(
          k
        )
      ) {
        setLastInputWasKeyboard(true);
        pointerWorldRef.current.hoverActive = false;
      }

      if (runStateRef.current === 'title') {
        if (k === 'arrowright' || k === 'd') {
          e.preventDefault();
          const maxUnlocked = isLevelUnlocked(6, loadGameProgress(gameId).highestCompleted) ? 10 : 5;
          setSelectedLevel((lv) => (lv < maxUnlocked ? lv + 1 : 1));
          return;
        }
        if (k === 'arrowleft' || k === 'a') {
          e.preventDefault();
          const maxUnlocked = isLevelUnlocked(6, loadGameProgress(gameId).highestCompleted) ? 10 : 5;
          setSelectedLevel((lv) => (lv > 1 ? lv - 1 : maxUnlocked));
          return;
        }
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          handleStart();
          return;
        }
      }

      if (runStateRef.current === 'paused') {
        if (k === 'arrowdown' || k === 's' || k === 'arrowright') {
          e.preventDefault();
          const n = cycleMenuIndex(menuFocusRef.current, 1, 3);
          menuFocusRef.current = n;
          setMenuFocusIdx(n);
          return;
        }
        if (k === 'arrowup' || k === 'w' || k === 'arrowleft') {
          e.preventDefault();
          const n = cycleMenuIndex(menuFocusRef.current, -1, 3);
          menuFocusRef.current = n;
          setMenuFocusIdx(n);
          return;
        }
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          if (menuFocusRef.current === 0) setRunState('playing');
          else if (menuFocusRef.current === 1) handleRestart();
          else onBackRef.current();
          return;
        }
      }

      if (runStateRef.current === 'gameover') {
        if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) {
          e.preventDefault();
          const d = k === 'arrowleft' || k === 'arrowup' || k === 'a' || k === 'w' ? -1 : 1;
          const n = cycleMenuIndex(menuFocusRef.current, d, 2);
          menuFocusRef.current = n;
          setMenuFocusIdx(n);
          return;
        }
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          if (menuFocusRef.current === 0) handleRestart();
          else onBackRef.current();
          return;
        }
      }

      if (k === 'escape' || k === 'p') {
        e.preventDefault();
        setRunState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s));
        return;
      }

      if (k === 'm') {
        toggleMute();
        return;
      }

      if (runStateRef.current === 'playing') {
        if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
          e.preventDefault();
        }
        if (k === ' ' && !e.repeat) {
          actionEdgeRef.current = true;
          actionHeldRef.current = true;
        }
        if ((k === 'e' || k === 'shift') && !e.repeat) {
          specialEdgeRef.current = true;
        }
      }
      keysRef.current.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === ' ') {
        actionHeldRef.current = false;
      }
      keysRef.current.delete(k);
    };

    const clearKeys = () => {
      keysRef.current.clear();
      actionHeldRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('touchstart', onFirstTouch);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [gameId, handleStart, handleRestart, toggleMute]);

  // Main requestAnimationFrame Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const difficulty = getLevelDifficulty(selectedLevel);
    const controller = createControllerRef.current(selectedLevel, difficulty);
    controllerRef.current = controller;

    let rafId = 0;
    let lastMs = performance.now();
    let elapsed = 0;
    let bannerTimer: ReturnType<typeof setTimeout> | null = null;
    let lastObj = '';

    const frame = (now: number) => {
      const rawDt = (now - lastMs) / 1000;
      lastMs = now;
      const dt = runStateRef.current === 'playing' ? clampDt(rawDt) : 0;
      if (runStateRef.current === 'playing') {
        elapsed += dt;
      }

      // Compute combined keyboard + analog joystick + direct canvas touch + experimental gyro movement
      const kp = keysRef.current;
      const pulseY =
        performance.now() < canvasSwipePulseRef.current.untilMs ? canvasSwipePulseRef.current.y : 0;
      let mx = joyVecRef.current.x + canvasTouchVecRef.current.x + gyroVecRef.current.x;
      let my = joyVecRef.current.y + canvasTouchVecRef.current.y + pulseY + gyroVecRef.current.y;
      if (kp.has('a') || kp.has('arrowleft')) mx -= 1;
      if (kp.has('d') || kp.has('arrowright')) mx += 1;
      if (kp.has('w') || kp.has('arrowup')) my -= 1;
      if (kp.has('s') || kp.has('arrowdown')) my += 1;
      const mag = Math.sqrt(mx * mx + my * my);
      if (mag > 1) {
        mx /= mag;
        my /= mag;
      }

      const inputFrame: ArcadeFrameInput = {
        moveX: mx,
        moveY: my,
        actionHeld: actionHeldRef.current,
        consumeAction: () => {
          if (actionEdgeRef.current) {
            actionEdgeRef.current = false;
            return true;
          }
          return false;
        },
        consumeSpecial: () => {
          if (specialEdgeRef.current) {
            specialEdgeRef.current = false;
            return true;
          }
          return false;
        },
        pointerWorld: { ...pointerWorldRef.current },
      };
      pointerWorldRef.current.justClicked = false;

      // Sync DPR cleanly while keeping logical 960x540 space
      const qp = getActiveQualityProfile();
      const dpr = Math.min(window.devicePixelRatio || 1, qp.threeDprCap);
      const targetW = Math.round(ARCADE_WIDTH * dpr);
      const targetH = Math.round(ARCADE_HEIGHT * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      controller.updateAndDraw({
        ctx,
        width: ARCADE_WIDTH,
        height: ARCADE_HEIGHT,
        dt,
        elapsed,
        level: selectedLevel,
        difficulty,
        input: inputFrame,
        setLives: (val) => {
          const clamped = Math.max(0, Math.min(maxLives + 2, val));
          if (clamped !== livesRef.current) {
            livesRef.current = clamped;
            setLives(clamped);
          }
        },
        getLives: () => livesRef.current,
        setHealth: (hp) => {
          const clamped = Math.max(0, Math.min(100, hp));
          if (clamped !== healthRef.current) {
            healthRef.current = clamped;
            setHealth(clamped);
          }
        },
        getHealth: () => healthRef.current,
        deductLife: (bannerMsg, defeatSummary) => {
          if (isFinishingRef.current) return false;
          const nextLives = Math.max(0, livesRef.current - 1);
          livesRef.current = nextLives;
          setLives(nextLives);
          arcadeSfx.playGentleHit();
          if (nextLives <= 0) {
            healthRef.current = 0;
            setHealth(0);
            if (defeatSummary) {
              isFinishingRef.current = true;
              arcadeSfx.playSoftRest();
              setFinishSummary({ won: false, stars: 2, ...defeatSummary });
              finishPendingTimerRef.current = setTimeout(() => {
                finishPendingTimerRef.current = null;
                setRunState('gameover');
              }, 620);
            }
            return true;
          }
          healthRef.current = 100;
          setHealth(100);
          setBanner(bannerMsg || `💔 1 Can Eksildi! Kalan Can: ${nextLives}`);
          if (bannerTimer) clearTimeout(bannerTimer);
          bannerTimer = setTimeout(() => setBanner(null), 2200);
          return false;
        },
        damageHealth: (amount, bannerMsg, defeatSummary) => {
          if (isFinishingRef.current) return false;
          const nextHp = Math.max(0, healthRef.current - Math.max(0, amount));
          if (nextHp <= 0) {
            const nextLives = Math.max(0, livesRef.current - 1);
            livesRef.current = nextLives;
            setLives(nextLives);
            arcadeSfx.playGentleHit();
            if (nextLives <= 0) {
              healthRef.current = 0;
              setHealth(0);
              if (defeatSummary) {
                isFinishingRef.current = true;
                arcadeSfx.playSoftRest();
                setFinishSummary({ won: false, stars: 2, ...defeatSummary });
                finishPendingTimerRef.current = setTimeout(() => {
                  finishPendingTimerRef.current = null;
                  setRunState('gameover');
                }, 620);
              }
              return true;
            }
            healthRef.current = 100;
            setHealth(100);
            setBanner(bannerMsg || `💔 Sağlık tükendi, 1 can gitti! Kalan: ${nextLives}`);
            if (bannerTimer) clearTimeout(bannerTimer);
            bannerTimer = setTimeout(() => setBanner(null), 2200);
            return false;
          }
          healthRef.current = nextHp;
          setHealth(nextHp);
          if (bannerMsg) {
            setBanner(bannerMsg);
            if (bannerTimer) clearTimeout(bannerTimer);
            bannerTimer = setTimeout(() => setBanner(null), 1800);
          }
          return false;
        },
        reportProgress: (pct) => {
          if (isFinishingRef.current) return false;
          if (pct > 3) {
            peakProgressRef.current = Math.max(peakProgressRef.current, pct);
            return false;
          }
          if (peakProgressRef.current >= 12 && pct <= 0) {
            peakProgressRef.current = 0;
            const nextLives = Math.max(0, livesRef.current - 1);
            livesRef.current = nextLives;
            setLives(nextLives);
            arcadeSfx.playGentleHit();
            if (nextLives <= 0) {
              healthRef.current = 0;
              setHealth(0);
              isFinishingRef.current = true;
              arcadeSfx.playSoftRest();
              setFinishSummary({
                won: false,
                title: 'İlerleme Sıfırlandı',
                subtitle: 'Tüm canlar dinlenmeye alındı. Tekrar deneyerek bölümü başarabilirsin!',
                stars: 2,
              });
              finishPendingTimerRef.current = setTimeout(() => {
                finishPendingTimerRef.current = null;
                setRunState('gameover');
              }, 620);
              return true;
            }
            healthRef.current = 100;
            setHealth(100);
            setBanner(`📉 İlerleme sıfırlandı! 1 Can eksildi (Kalan: ${nextLives})`);
            if (bannerTimer) clearTimeout(bannerTimer);
            bannerTimer = setTimeout(() => setBanner(null), 2200);
          }
          return false;
        },
        setScore: (val) => {
          const next = Math.max(0, Math.round(val));
          if (next !== scoreRef.current) {
            scoreRef.current = next;
            setScore(next);
          }
        },
        addScore: (pts) => {
          const next = Math.max(0, Math.round(scoreRef.current + pts));
          scoreRef.current = next;
          setScore(next);
        },
        setSpecialCharge: (pct) => {
          const c = stepSpecialCharge(pct, 0);
          if (c !== specialRef.current) {
            specialRef.current = c;
            setSpecialCharge(c);
          }
        },
        addSpecialCharge: (delta) => {
          const c = stepSpecialCharge(specialRef.current, delta);
          if (c !== specialRef.current) {
            specialRef.current = c;
            setSpecialCharge(c);
          }
        },
        getSpecialCharge: () => specialRef.current,
        setObjective: (txt) => {
          if (txt !== lastObj) {
            lastObj = txt;
            setObjective(txt);
          }
        },
        triggerBanner: (txt) => {
          setBanner(txt);
          if (bannerTimer) clearTimeout(bannerTimer);
          bannerTimer = setTimeout(() => setBanner(null), 2400);
        },
        triggerFinish: (summary) => {
          if (runStateRef.current !== 'gameover' && !isFinishingRef.current) {
            isFinishingRef.current = true;
            if (summary.won) {
              const res = saveGameLevelWin(gameId, selectedLevel);
              setLevelProgress(res.next);
              const totalStars = Math.max(difficulty.baseStars, summary.stars) + res.bonusStars;
              setFinishSummary({
                ...summary,
                stars: totalStars,
                unlockedTier2Now: res.unlockedTier2Now,
                wonGrandRewardNow: res.wonGrandRewardNow,
                bonusStars: res.bonusStars,
              });
              arcadeSfx.playVictoryFanfare();
              onAddStarsRef.current(totalStars);
            } else {
              arcadeSfx.playSoftRest();
              setFinishSummary(summary);
            }
            const delayMs = summary.won ? 380 : 620;
            finishPendingTimerRef.current = setTimeout(() => {
              finishPendingTimerRef.current = null;
              setRunState('gameover');
            }, delayMs);
          }
        },
      });

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      if (bannerTimer) clearTimeout(bannerTimer);
      if (finishPendingTimerRef.current) clearTimeout(finishPendingTimerRef.current);
      delete document.body.dataset.state;
    };
  }, [gameId, maxLives, selectedLevel]);

  // Map mouse/touch coordinates on canvas into 960x540 world coords for aim/click games
  const updateCanvasPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * ARCADE_WIDTH;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * ARCADE_HEIGHT;
    pointerWorldRef.current.x = Math.max(0, Math.min(ARCADE_WIDTH, x));
    pointerWorldRef.current.y = Math.max(0, Math.min(ARCADE_HEIGHT, y));
  };

  const lifeSymbol = lifeTheme === 'rose' ? '🌹' : '🌙';
  const difficultyMeta = getLevelDifficulty(selectedLevel);
  const tier2Unlocked = isLevelUnlocked(6, levelProgress.highestCompleted);
  const canPlayNextLevel =
    Boolean(finishSummary?.won) &&
    selectedLevel < TOTAL_ARCADE_LEVELS &&
    isLevelUnlocked(selectedLevel + 1, levelProgress.highestCompleted);

  return (
    <div
      ref={shellRef}
      data-testid={`arcade-shell-${gameId}`}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className="fixed inset-0 z-50 bg-[#0B0D12] flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Top HUD Bar */}
      <header className="w-full max-w-[1280px] px-2 sm:px-5 pt-1.5 sm:pt-2 pb-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-1 sm:gap-2 z-30 shrink-0">
        {/* Top-Left: Exit + Level + Lives + Score */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
          <button
            type="button"
            data-testid="arcade-exit-btn"
            onClick={handleSafeBackExit}
            className="bg-[#161922] hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Çıkış</span>
          </button>

          <div
            data-testid="arcade-level-badge"
            className="bg-[#161922] border border-[#D4AF37]/50 text-[#F3E5AB] px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[10px] sm:text-[11px] font-black tabular-nums whitespace-nowrap shrink-0"
          >
            Sv.{selectedLevel}/10
          </div>

          <div
            data-testid="arcade-lives"
            className="bg-[#161922] border border-[#D4AF37]/40 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl flex items-center gap-0.5 text-[11px] sm:text-sm shrink-0"
            title="Canlar (3 Can Hakkı)"
          >
            {Array.from({ length: maxLives }).map((_, i) => (
              <span
                key={i}
                className={i < lives ? 'opacity-100 scale-100 transition' : 'opacity-25 grayscale'}
              >
                {lifeSymbol}
              </span>
            ))}
          </div>

          <div
            data-testid="arcade-health-bar"
            className="bg-[#161922] border border-[#D4AF37]/40 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl flex items-center gap-1 sm:gap-1.5 shrink-0"
            title={`Sağlık: %${Math.round(health)}`}
          >
            <span className="text-[11px] sm:text-xs">❤️</span>
            <div className="w-10 sm:w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
                className={`h-full transition-all duration-150 ${
                  health > 55 ? 'bg-emerald-400' : health > 28 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
              />
            </div>
            <span className="hidden xl:inline text-[10px] font-black text-[#F3E5AB] tabular-nums">
              {Math.round(health)}%
            </span>
          </div>

          <div
            data-testid="arcade-score"
            className="bg-[#1B4D3E] border border-[#D4AF37]/70 text-[#F3E5AB] px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[10px] sm:text-xs font-black tabular-nums whitespace-nowrap shrink-0 transition-transform"
          >
            ⭐ {displayedScore}
          </div>

          <span className="hidden lg:inline text-xs font-bold text-slate-300 truncate max-w-sm">
            {objective}
          </span>
        </div>

        {/* Top-Right: Special Power Gauge + Touch Toggle + Mute + Pause */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto">
          <div
            className="flex items-center gap-1 sm:gap-1.5 bg-[#161922] border border-[#D4AF37]/50 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl"
            title={`Özel Güç: ${specialLabel}`}
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${
                specialCharge >= 100 ? 'text-amber-300 fill-amber-300' : 'text-[#D4AF37]'
              }`}
            />
            <div className="w-8 sm:w-20 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.min(100, specialCharge)}%` }}
                className={`h-full transition-all duration-150 ${
                  specialCharge >= 100
                    ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-emerald-400'
                    : 'bg-[#D4AF37]'
                }`}
              />
            </div>
            <span className="text-[11px] font-black text-[#F3E5AB] tabular-nums hidden sm:inline whitespace-nowrap">
              {specialCharge >= 100 ? 'HAZIR!' : `%${Math.round(specialCharge)}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setManualTouchOverride((prev) =>
                prev === null ? !showTouchControls : !prev
              )
            }
            data-testid="toggle-touch-controls"
            title="Ekrandaki Dokunmatik Kumandayı Göster / Gizle"
            className={`px-2 py-1.5 rounded-xl border text-[11px] font-black flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
              showTouchControls
                ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB]'
                : 'bg-[#161922] border-slate-700 text-slate-300 hover:border-[#D4AF37]/60'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="hidden md:inline">Kumanda</span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="p-1.5 sm:p-2 rounded-xl bg-[#161922] hover:bg-[#1B4D3E] border border-[#D4AF37]/60 text-[#F3E5AB] cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#D4AF37]" />
            )}
          </button>

          {runState === 'playing' && (
            <button
              type="button"
              onClick={() => setRunState('paused')}
              aria-label="Oyunu Duraklat"
              className="p-1.5 sm:p-2 rounded-xl bg-[#161922] hover:bg-[#1B4D3E] border border-[#D4AF37]/60 text-[#F3E5AB] cursor-pointer"
            >
              <Pause className="w-4 h-4 text-[#D4AF37]" />
            </button>
          )}

          {(gyroscopeEnabled || shakeEnabled) && (
            <button
              type="button"
              data-testid="arcade-sensor-calibrate"
              onClick={async () => {
                if (needsSensorPerm) await requestSensorPermission();
                calibrateGyro();
                setBanner('🧭 Sensör merkezi sıfırlandı!');
              }}
              title={needsSensorPerm ? 'Sensör İzni Ver & Kalibre Et' : 'Jiroskop Merkezini Sıfırla'}
              aria-label="Jiroskop Kalibre Et"
              className="p-1.5 sm:p-2 rounded-xl bg-[#161922] hover:bg-[#1B4D3E] border border-amber-400/70 text-amber-300 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
            </button>
          )}

          {/* Top-Right Fullscreen Toggle */}
          <button
            type="button"
            data-testid="arcade-fullscreen-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className={`p-1.5 sm:p-2 rounded-xl border cursor-pointer transition ${
              isFullscreen
                ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                : 'bg-[#161922] hover:bg-[#1B4D3E] border-[#D4AF37]/60 text-[#F3E5AB]'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-[#D4AF37]" />}
          </button>
        </div>
      </header>

      {/* Responsive 16:9 Canvas Stage */}
      <div className="relative flex-1 w-full max-w-[1280px] px-1.5 sm:px-5 pb-2 sm:pb-3 flex items-center justify-center min-h-0">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="arcade-canvas"
          aria-label={`${title} Oyun Alanı`}
          onContextMenu={(e) => e.preventDefault()}
          onPointerEnter={(e) => {
            updateCanvasPointer(e.clientX, e.clientY);
            if (e.pointerType === 'mouse') {
              pointerWorldRef.current.hoverActive = true;
            }
          }}
          onPointerDown={(e) => {
            sound.warmup();
            arcadeSfx.warmup();
            updateCanvasPointer(e.clientX, e.clientY);
            if (e.pointerType === 'mouse' && e.button === 2) {
              if (runStateRef.current === 'playing') {
                specialEdgeRef.current = true;
              }
              return;
            }
            pointerWorldRef.current.down = true;
            pointerWorldRef.current.justClicked = true;
            if (e.pointerType === 'mouse') {
              pointerWorldRef.current.hoverActive = true;
              if (runStateRef.current === 'playing' && resolvedTouchMode !== 'pointer') {
                actionEdgeRef.current = true;
                actionHeldRef.current = true;
              }
            }
            if (runStateRef.current === 'playing' && resolvedTouchMode !== 'pointer') {
              canvasTouchRef.current = {
                active: true,
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                startMs: performance.now(),
                moved: false,
                swipeFired: false,
              };
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              if (resolvedTouchMode === 'swipe' && gameId === 'hezarfen') {
                actionHeldRef.current = true;
              }
            }
          }}
          onPointerMove={(e) => {
            updateCanvasPointer(e.clientX, e.clientY);
            if (e.pointerType === 'mouse') {
              pointerWorldRef.current.hoverActive = true;
            }
            const ct = canvasTouchRef.current;
            if (!ct.active || ct.pointerId !== e.pointerId || runStateRef.current !== 'playing') return;
            const dx = e.clientX - ct.startX;
            const dy = e.clientY - ct.startY;
            if (Math.hypot(dx, dy) > 10) {
              ct.moved = true;
            }
            if (resolvedTouchMode === 'steer') {
              canvasTouchVecRef.current = computeCanvasTouchVector(dx, dy, 34);
            } else if (resolvedTouchMode === 'swipe') {
              const hVec = computeCanvasTouchVector(dx, 0, 34);
              canvasTouchVecRef.current = { ...ZERO_JOY_VEC, x: hVec.x, left: hVec.left, right: hVec.right, magnitude: hVec.magnitude };
              if (!ct.swipeFired && Math.abs(dy) > 24) {
                ct.swipeFired = true;
                if (dy < 0) {
                  if (gameId === 'medine-postacisi') {
                    canvasSwipePulseRef.current = { y: -1, untilMs: performance.now() + 180 };
                  } else {
                    actionEdgeRef.current = true;
                  }
                } else {
                  if (gameId === 'medine-postacisi') {
                    canvasSwipePulseRef.current = { y: 1, untilMs: performance.now() + 180 };
                  }
                }
              }
            }
          }}
          onPointerUp={(e) => {
            pointerWorldRef.current.down = false;
            if (e.pointerType === 'mouse') {
              actionHeldRef.current = false;
            }
            const ct = canvasTouchRef.current;
            if (ct.active && ct.pointerId === e.pointerId) {
              const dtMs = performance.now() - ct.startMs;
              const dist = Math.hypot(e.clientX - ct.startX, e.clientY - ct.startY);
              if (
                e.pointerType !== 'mouse' &&
                dist < 14 &&
                dtMs < 280 &&
                resolvedTouchMode !== 'pointer' &&
                runStateRef.current === 'playing'
              ) {
                actionEdgeRef.current = true;
              }
              ct.active = false;
              ct.pointerId = null;
              canvasTouchVecRef.current = ZERO_JOY_VEC;
              if (resolvedTouchMode === 'swipe' && gameId === 'hezarfen') {
                actionHeldRef.current = false;
              }
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
          }}
          onPointerLeave={() => {
            pointerWorldRef.current.hoverActive = false;
          }}
          onPointerCancel={() => {
            pointerWorldRef.current.down = false;
            pointerWorldRef.current.hoverActive = false;
            canvasTouchRef.current.active = false;
            canvasTouchRef.current.pointerId = null;
            canvasTouchVecRef.current = ZERO_JOY_VEC;
            actionHeldRef.current = false;
          }}
          className="max-w-full max-h-full w-auto h-auto aspect-video block rounded-2xl sm:rounded-3xl border-2 border-[#D4AF37]/75 shadow-2xl bg-[#121316] outline-none touch-none cursor-crosshair"
        />

        {/* Floating Live Event Banner */}
        {banner && (runState === 'playing' || runState === 'paused') && (
          <div
            data-testid="arcade-banner"
            className="absolute top-3 left-1/2 -translate-x-1/2 bg-[#1B4D3E]/95 border-2 border-[#D4AF37] text-[#F3E5AB] px-4 py-1.5 rounded-2xl text-xs sm:text-sm font-black shadow-2xl pointer-events-none z-[60] max-w-[90%] text-center"
          >
            {banner}
          </div>
        )}
      </div>

      {/* Hybrid Touch Joystick (Bottom-Left) & Curved Action + Special Power (Bottom-Right) */}
      <HybridTouchControls
        visible={showTouchControls}
        resetKey={`${selectedLevel}-${runState}`}
        actionLabel={actionLabel}
        specialLabel={specialLabel}
        specialCharge={specialCharge}
        onVectorChange={(vec) => {
          joyVecRef.current = vec;
        }}
        onActionStart={() => {
          sound.warmup();
          arcadeSfx.warmup();
          actionEdgeRef.current = true;
          actionHeldRef.current = true;
        }}
        onActionEnd={() => {
          actionHeldRef.current = false;
        }}
        onSpecialTrigger={() => {
          sound.warmup();
          arcadeSfx.warmup();
          specialEdgeRef.current = true;
        }}
      />

      {/* TITLE OVERLAY WITH 10-LEVEL PROGRESSION SELECTOR */}
      {runState === 'title' && (
        <div className="fixed inset-0 bg-[#0B0D12]/88 flex items-center justify-center p-3 sm:p-4 z-40">
          <button
            type="button"
            data-testid="arcade-title-fullscreen-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className={`fixed top-3 right-3 sm:top-5 sm:right-5 px-3 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xl z-50 ${
              isFullscreen
                ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                : 'bg-[#161922] hover:bg-[#1B4D3E] border-[#D4AF37]/70 text-[#F3E5AB]'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-[#D4AF37]" />}
            <span>{isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}</span>
          </button>

          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-4 sm:p-6 max-w-xl w-full max-h-[94vh] overflow-y-auto text-center shadow-2xl flex flex-col items-center gap-3.5">
            <div className="flex items-center gap-3 w-full text-left">
              <div className="w-14 h-14 rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center text-3xl shadow-lg shrink-0">
                {badgeEmoji}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-black text-[#F3E5AB] leading-tight">
                  {title}
                </h1>
                <p className="text-xs text-slate-300 mt-1 leading-snug">{subtitle}</p>
              </div>
            </div>

            {/* 10-Level Selector Panel */}
            <div className="w-full bg-[#1A1C20] border border-[#D4AF37]/40 rounded-2xl p-3 text-left flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-[#F3E5AB]">
                  Seviye Seç ({selectedLevel}/10 · {difficultyMeta.label})
                </span>
                <span className="font-bold text-[#D4AF37] tabular-nums">
                  {levelProgress.grandRewardAwarded ? '🏆 Büyük Ödül Kazanıldı' : '🏆 10. Seviye: +25 Yıldız'}
                </span>
              </div>

              {/* Tier 1: Levels 1-5 */}
              <div>
                <div className="text-[10px] font-bold text-emerald-300 mb-1.5">
                  1–5. Seviyeler (Temel · Açık)
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((lv) => {
                    const completed = levelProgress.highestCompleted >= lv;
                    const active = selectedLevel === lv;
                    return (
                      <button
                        key={lv}
                        type="button"
                        data-testid={`level-btn-${lv}`}
                        onClick={() => setSelectedLevel(lv)}
                        className={`min-h-[42px] rounded-xl border text-xs font-black flex flex-col items-center justify-center cursor-pointer transition tabular-nums ${
                          active
                            ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7] shadow-md'
                            : completed
                            ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]/70'
                            : 'bg-[#121316] text-slate-200 border-slate-700 hover:border-[#D4AF37]'
                        }`}
                      >
                        <span className="flex items-center gap-0.5">
                          {lv}
                          {completed && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tier 2: Levels 6-10 */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold mb-1.5">
                  <span className={tier2Unlocked ? 'text-amber-300' : 'text-slate-400'}>
                    6–10. Seviyeler {tier2Unlocked ? '(İleri · Açık!)' : '(5. Seviyeyi Geçince Açılır)'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[6, 7, 8, 9, 10].map((lv) => {
                    const unlocked = isLevelUnlocked(lv, levelProgress.highestCompleted);
                    const completed = levelProgress.highestCompleted >= lv;
                    const active = selectedLevel === lv;
                    return (
                      <button
                        key={lv}
                        type="button"
                        data-testid={`level-btn-${lv}`}
                        disabled={!unlocked}
                        onClick={() => unlocked && setSelectedLevel(lv)}
                        className={`min-h-[42px] rounded-xl border text-xs font-black flex flex-col items-center justify-center transition tabular-nums ${
                          !unlocked
                            ? 'bg-[#0F1115] text-slate-500 border-slate-800 cursor-not-allowed'
                            : active
                            ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7] shadow-md cursor-pointer'
                            : completed
                            ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]/70 cursor-pointer'
                            : 'bg-[#121316] text-amber-200 border-amber-500/40 hover:border-[#D4AF37] cursor-pointer'
                        }`}
                      >
                        {!unlocked ? (
                          <span className="flex items-center gap-0.5">
                            <Lock className="w-3 h-3" /> {lv}
                          </span>
                        ) : (
                          <span className="flex items-center gap-0.5">
                            {lv === 10 ? '🏆 10' : lv}
                            {completed && <Check className="w-3 h-3" />}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="w-full bg-[#1A1C20] border border-[#D4AF37]/25 rounded-2xl p-3 text-left text-[11px] text-slate-300 space-y-1">
              <div>
                <strong className="text-[#F3E5AB]">Bilgisayar:</strong> Fare veya WASD / Ok Tuşları ·{' '}
                <strong className="text-[#D4AF37]">Sol Tık / Boşluk</strong>: {actionLabel} ·{' '}
                <strong className="text-amber-300">Sağ Tık / E</strong>: {specialLabel}
              </div>
              <div>
                <strong className="text-[#F3E5AB]">Mobil / Tablet:</strong> Sol Sanal Joystick · Sağ{' '}
                <strong className="text-[#D4AF37]">{actionLabel}</strong> &amp; Üst{' '}
                <strong className="text-amber-300">{specialLabel}</strong>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full">
              <button
                type="button"
                onClick={onBackToMenu}
                className="px-4 py-3 rounded-2xl bg-[#1A1C20] hover:bg-[#252830] text-[#F3E5AB] border border-[#D4AF37]/50 font-bold text-xs cursor-pointer whitespace-nowrap flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Çıkış</span>
              </button>
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="flex-1 bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm py-3 rounded-2xl border-2 border-[#FFF8E7] shadow-xl flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{selectedLevel}. Seviyeyi Başlat</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {runState === 'paused' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#1A1C20] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl flex flex-col gap-3">
            <h2 className="text-2xl font-black text-[#F3E5AB]">
              Oyun Duraklatıldı · Sv. {selectedLevel}
            </h2>
            <p className="text-xs text-slate-300">{objective}</p>
            <div className="flex flex-col gap-2 mt-2">
              <button
                type="button"
                onClick={() => setRunState('playing')}
                className={`w-full bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-black py-3 rounded-xl cursor-pointer flex items-center justify-center gap-2 ${
                  menuFocusIdx === 0 ? 'ring-2 ring-white' : ''
                }`}
              >
                <Play className="w-4 h-4 fill-current" /> Devam Et
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className={`w-full bg-[#252830] hover:bg-[#323642] text-white border border-slate-600 font-bold py-3 rounded-xl cursor-pointer flex items-center justify-center gap-2 ${
                  menuFocusIdx === 1 ? 'ring-2 ring-[#D4AF37]' : ''
                }`}
              >
                <RotateCcw className="w-4 h-4" /> Yeniden Başlat
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.stopAll();
                  onBackToMenu();
                }}
                className={`w-full bg-[#121316] hover:bg-rose-950 text-rose-300 border border-rose-500/40 font-bold py-3 rounded-xl cursor-pointer flex items-center justify-center gap-2 ${
                  menuFocusIdx === 2 ? 'ring-2 ring-[#D4AF37]' : ''
                }`}
              >
                <ArrowLeft className="w-4 h-4" /> Oyunlara Dön
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / SOFT REST MODAL */}
      {runState === 'gameover' && finishSummary && (
        <div
          className={`fixed inset-0 flex items-center justify-center p-4 z-50 transition-all duration-350 ease-out ${
            modalVisible ? 'bg-[#0B0D12]/80 opacity-100' : 'bg-[#0B0D12]/0 opacity-0'
          }`}
        >
          <div
            className={`bg-[#1A1C20] border-2 rounded-3xl p-5 sm:p-7 max-w-md w-full max-h-[92vh] overflow-y-auto text-center shadow-2xl flex flex-col items-center gap-3.5 transition-all duration-350 ease-out ${
              finishSummary.won ? 'border-[#D4AF37]' : 'border-amber-400/70'
            } ${modalVisible ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-3 opacity-0'}`}
          >
            <div
              className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center shadow-lg ${
                finishSummary.won
                  ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#D4AF37]'
                  : 'bg-[#1F2937] border-amber-400/70 text-amber-300'
              }`}
            >
              {selectedLevel === 10 && finishSummary.won ? (
                <Trophy className="w-9 h-9 text-amber-300" />
              ) : (
                <Award className="w-9 h-9" />
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#F3E5AB]">
              {finishSummary.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {finishSummary.subtitle}
            </p>

            {finishSummary.unlockedTier2Now && (
              <div
                data-testid="tier2-unlocked-banner"
                className="w-full bg-emerald-950/90 border border-emerald-400/70 rounded-2xl px-4 py-2.5 text-xs font-black text-emerald-200"
              >
                🔓 5. Seviye Tamamlandı! 6–10. İleri Seviyeler Açıldı!
              </div>
            )}

            {selectedLevel === 10 && finishSummary.won && (
              <div
                data-testid="grand-reward-banner"
                className="w-full bg-amber-950/90 border-2 border-[#D4AF37] rounded-2xl px-4 py-2.5 text-xs font-black text-[#F3E5AB]"
              >
                🏆 10. Seviye Büyük Ödülü Kazanıldı!{' '}
                {finishSummary.bonusStars ? `(+${finishSummary.bonusStars} Bonus Yıldız!)` : ''}
              </div>
            )}

            <div className="bg-[#121316] border border-[#D4AF37]/50 px-5 py-2.5 rounded-2xl text-sm sm:text-base font-black text-[#D4AF37] tabular-nums">
              {finishSummary.won
                ? `Seviye ${selectedLevel}/10 · ⭐ +${modalStars} Yıldız · ${modalScore} Puan`
                : `Seviye ${selectedLevel}/10 · Toplam Skor: ${modalScore} Puan`}
            </div>

            <div className="flex flex-col gap-2 w-full mt-1">
              {canPlayNextLevel && (
                <button
                  type="button"
                  data-testid="next-level-btn"
                  onClick={handleNextLevel}
                  className="w-full bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black py-3 rounded-xl cursor-pointer flex items-center justify-center gap-2 border-2 border-[#FFF8E7] whitespace-nowrap"
                >
                  <span>Sonraki Seviye (Seviye {selectedLevel + 1})</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <div className="flex items-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={handleRestart}
                  className={`flex-1 bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-black py-3 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 text-xs sm:text-sm whitespace-nowrap ${
                    menuFocusIdx === 0 ? 'ring-2 ring-white' : ''
                  }`}
                >
                  <RotateCcw className="w-4 h-4" /> Tekrar Oyna
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.stopAll();
                    onBackToMenu();
                  }}
                  className={`flex-1 bg-[#252830] hover:bg-[#323642] text-[#F3E5AB] border border-slate-600 font-black py-3 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 text-xs sm:text-sm whitespace-nowrap ${
                    menuFocusIdx === 1 ? 'ring-2 ring-white' : ''
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" /> Oyunlara Dön
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
