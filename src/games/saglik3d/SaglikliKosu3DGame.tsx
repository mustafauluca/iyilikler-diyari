import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameRunState, cycleMenuIndex } from '../../engine/gameLogic';
import {
  JoystickVector,
  evaluateBackExitAttempt,
  isTouchOverlayVisible,
  stepRollingScore,
  stepSpecialCharge,
} from '../../engine/hybridInputLogic';
import {
  GameLevelProgress,
  TOTAL_ARCADE_LEVELS,
  getLevelDifficulty,
  isLevelUnlocked,
  loadGameProgress,
  saveGameLevelWin,
} from '../../engine/levelProgressionLogic';
import {
  DUA_AND_GOOD_WORDS,
  HEALTHY_FOOD_CATALOG,
  HealthyFoodSpec,
  ParkourObstacleKind,
  SAGLIK_STAGES,
  SURPRISE_GIFTS,
  SaglikEvacuationState,
  SaglikRunState,
  UNHEALTHY_FOOD_CATALOG,
  UnhealthyFoodSpec,
  applySaglikHealthChange,
  computeDoctorPursuitPose,
  createInitialEvacuationState,
  createInitialSaglikState,
  doesPlayerAvoidParkourObstacle,
  loadSaglikRewards,
  saveSaglikReward,
  startSaglikEvacuation,
  stepSaglikEvacuation,
  stepSaglikPickup,
  stepSaglikTick,
} from '../threeCore/runnerLogic';
import {
  buildSkyGradientDome,
  buildTexturedCloudGroup,
  createAsphaltRoadTexture,
  createManagedThreeRuntime,
  createMarbleTileTexture,
  createMatteCeramicBumpTexture,
  createSandTerrainTexture,
} from '../threeCore/threeRuntime';
import {
  ArticulatedHumanoid3D,
  animateArticulatedHumanoid3D,
  buildArticulatedHumanoid3D,
  buildDesertMountainsRing,
  buildLushTreeGroup,
  buildMedicalStretcher3D,
  buildOrnateLanternPost,
  buildParkPavilionBuilding,
  buildSculptedHealthyFood,
  buildSculptedUnhealthyFood,
  buildWaterPuddle3D,
} from '../threeCore/worldProps3D';
import { getActiveQualityProfile, stepSpring1D } from '../../engine/qualitySettingsLogic';
import { HybridTouchControls } from '../../components/HybridTouchControls';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';
import { useExperimentalSensors } from '../../utils/useExperimentalSensors';
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  Check,
  Compass,
  Gamepad2,
  Gift,
  HeartPulse,
  HelpCircle,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

interface SaglikliKosu3DProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

type MenuTab = 'main' | 'stages' | 'rewards' | 'howto' | 'audio';
type CutsceneMode = 'none' | 'hospital' | 'victory';

const ZERO_JOY: JoystickVector = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  magnitude: 0,
};

const LANES = [-2.9, 0, 2.9];

function buildRunnerRig(): ArticulatedHumanoid3D {
  return buildArticulatedHumanoid3D({
    variant: 'runner',
    robeHex: 0x3b7a62,
    trouserHex: 0x2b3e4f,
    accentHex: 0xd9ad58,
    headwearHex: 0xf4ede0,
    shoeHex: 0xef4444,
    withCloak: false,
    facingAngle: Math.PI,
  });
}

function buildDoctorRig(): ArticulatedHumanoid3D {
  return buildArticulatedHumanoid3D({
    variant: 'doctor',
    robeHex: 0xf4f7fa,
    trouserHex: 0x365b73,
    accentHex: 0x5ea2c4,
    headwearHex: 0xf8fafc,
    shoeHex: 0x334155,
    withCloak: false,
    facingAngle: Math.PI,
    scale: 1.04,
  });
}

function buildAmbulanceVehicle(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.3 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 3.8), whiteMat);
  body.position.set(0, 1.0, 0);
  body.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.24, 3.82), redMat);
  stripe.position.set(0, 0.85, 0);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.58, 0.12), glassMat);
  windshield.position.set(0, 1.32, 1.9);

  const redCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.18), redMat);
  redCrossV.position.set(1.07, 1.25, -0.3);
  const redCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.56), redMat);
  redCrossH.position.set(1.07, 1.25, -0.3);

  const sirenRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 })
  );
  sirenRed.position.set(-0.32, 1.82, 0.6);
  sirenRed.name = 'sirenRed';

  const sirenBlue = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.2 })
  );
  sirenBlue.position.set(0.32, 1.82, 0.6);
  sirenBlue.name = 'sirenBlue';

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14);
  [
    [-0.98, 0.36, 1.2],
    [0.98, 0.36, 1.2],
    [-0.98, 0.36, -1.2],
    [0.98, 0.36, -1.2],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  g.add(body, stripe, windshield, redCrossV, redCrossH, sirenRed, sirenBlue);
  return g;
}

function buildParentRig(isMother: boolean): ArticulatedHumanoid3D {
  return buildArticulatedHumanoid3D({
    variant: 'parent',
    robeHex: isMother ? 0x4b877f : 0x526b96,
    accentHex: isMother ? 0xebadb7 : 0xd4b26a,
    headwearHex: isMother ? 0xebadb7 : 0xf4ede0,
    withCloak: isMother,
    scale: isMother ? 0.98 : 1.04,
  });
}

// Sculpted 3D healthy/unhealthy food models imported from ../threeCore/worldProps3D

function buildParkourObstacleMesh(kind: ParkourObstacleKind): THREE.Group {
  if (kind === 'water_puddle') {
    return buildWaterPuddle3D();
  }
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd94343, roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd49c3d, roughness: 0.42 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c5630, roughness: 0.8 });

  if (kind === 'hurdle') {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 8), postMat);
    legL.position.set(-0.95, 0.34, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 8), postMat);
    legR.position.set(0.95, 0.34, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.14), redMat);
    bar.position.y = 0.65;
    g.add(legL, legR, bar);
  } else if (kind === 'overhead_bar') {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8), postMat);
    legL.position.set(-1.15, 1.15, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8), postMat);
    legR.position.set(1.15, 1.15, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.42, 0.24), goldMat);
    bar.position.y = 1.48;
    const warning = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.14, 0.26), redMat);
    warning.position.y = 1.32;
    g.add(legL, legR, bar, warning);
  } else if (kind === 'balance_beam') {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 4.2), woodMat);
    beam.position.y = 0.11;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 4.22), goldMat);
    stripe.position.y = 0.11;
    g.add(beam, stripe);
  } else if (kind === 'bridge') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 4.4), woodMat);
    deck.position.y = 0.12;
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 4.4), goldMat);
    railL.position.set(-1.05, 0.48, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 4.4), goldMat);
    railR.position.set(1.05, 0.48, 0);
    g.add(deck, railL, railR);
  } else if (kind === 'tunnel') {
    const colors = [0xd9534f, 0xd99b38, 0x3b9b73, 0x4b89bd];
    colors.forEach((col, idx) => {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(1.32, 0.18, 8, 18, Math.PI),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 })
      );
      arch.position.set(0, 0.2, -1.5 + idx * 1.0);
      g.add(arch);
    });
  } else if (kind === 'swing') {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.5, 8), postMat);
    legL.position.set(-1.15, 1.25, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.5, 8), postMat);
    legR.position.set(1.15, 1.25, 0);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), goldMat);
    top.rotation.z = Math.PI / 2;
    top.position.y = 2.45;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.35), redMat);
    seat.position.y = 0.95;
    seat.name = 'swingSeat';
    g.add(legL, legR, top, seat);
  } else {
    // moving_platform
    const plat = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.24, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x5ca4cc, roughness: 0.45 })
    );
    plat.position.y = 0.14;
    plat.name = 'movingPlat';
    g.add(plat);
  }
  return g;
}

export const SaglikliKosu3DGame: React.FC<SaglikliKosu3DProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelProgress, setLevelProgress] = useState<GameLevelProgress>(() =>
    loadGameProgress('saglikli-kosu')
  );
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(0);
  const [menuTab, setMenuTab] = useState<MenuTab>('main');
  const [cutsceneMode, setCutsceneMode] = useState<CutsceneMode>('none');
  const [collectedRewards, setCollectedRewards] = useState<string[]>(() => loadSaglikRewards());
  const [giftOpened, setGiftOpened] = useState<typeof SURPRISE_GIFTS[number] | null>(null);
  const [activeDuaCard, setActiveDuaCard] = useState(DUA_AND_GOOD_WORDS[0]);

  const [runState, setRunState] = useState<GameRunState>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'title';
  });

  const [score, setScore] = useState<number>(0);
  const [displayedScore, setDisplayedScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [doctorGap, setDoctorGap] = useState<number>(72);
  const [healthyCount, setHealthyCount] = useState<number>(0);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [specialCharge, setSpecialCharge] = useState<number>(40);
  const [stageLabel, setStageLabel] = useState<string>(SAGLIK_STAGES[0].name);
  const [feedbackBadge, setFeedbackBadge] = useState<{ text: string; positive: boolean } | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [volumePct, setVolumePct] = useState<number>(75);
  const [isDuckingUi, setIsDuckingUi] = useState<boolean>(false);
  const [menuFocusIdx, setMenuFocusIdx] = useState<number>(0);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [modalScore, setModalScore] = useState<number>(0);
  const [modalStars, setModalStars] = useState<number>(0);
  const [finishSummary, setFinishSummary] = useState<{
    won: boolean;
    title: string;
    subtitle: string;
    stars: number;
  } | null>(null);

  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches || (navigator.maxTouchPoints ?? 0) > 0;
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

  const runStateRef = useRef<GameRunState>(runState);
  const selectedLevelRef = useRef<number>(selectedLevel);
  const selectedStageIdxRef = useRef<number>(selectedStageIdx);
  const cutsceneModeRef = useRef<CutsceneMode>(cutsceneMode);
  const targetLaneRef = useRef<number>(1);
  const mouseHoverLaneRef = useRef<number | null>(null);
  const mouseLookNormRef = useRef<number>(0);
  const pendingGroundClickRef = useRef<{ ndcX: number; ndcY: number } | null>(null);
  const joyVecRef = useRef<JoystickVector>(ZERO_JOY);
  const joyCooldownRef = useRef<number>(0);
  const jumpEdgeRef = useRef<boolean>(false);
  const duckHeldRef = useRef<boolean>(false);
  const duckButtonHeldRef = useRef<boolean>(false);
  const specialEdgeRef = useRef<boolean>(false);
  const specialChargeRef = useRef<number>(40);
  const simResetTriggerRef = useRef<number>(0);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFinishingRef = useRef<boolean>(false);
  const backExitPendingUntilRef = useRef<number>(0);
  const onAddStarsRef = useRef(onAddStars);
  const onBackRef = useRef(onBackToMenu);
  onAddStarsRef.current = onAddStars;
  onBackRef.current = onBackToMenu;

  const showFloatingFeedback = useCallback((text: string, positive: boolean) => {
    setFeedbackBadge({ text, positive });
    if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = setTimeout(() => setFeedbackBadge(null), 1100);
  }, []);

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
      if (specialChargeRef.current >= 100) specialEdgeRef.current = true;
      else jumpEdgeRef.current = true;
    },
  });

  const handleSafeBack = useCallback(() => {
    const check = evaluateBackExitAttempt({
      isFullscreen,
      nowMs: Date.now(),
      pendingUntilMs: backExitPendingUntilRef.current,
    });
    backExitPendingUntilRef.current = check.nextPendingUntilMs;
    if (!check.shouldExitGame) {
      setBanner('🔒 Tam ekrandasınız! Çıkmak için sağ üstteki Tam Ekran tuşuna basın.');
      return;
    }
    arcadeSfx.stopAmbientMusic();
    sound.stopAll();
    onBackRef.current();
  }, [isFullscreen]);

  useEffect(() => {
    runStateRef.current = runState;
    document.body.dataset.state = runState;
    if (runState === 'playing' && !isMuted) {
      arcadeSfx.startGameMusic('saglikli-kosu', 'cheerful');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
  }, [runState, isMuted]);

  useEffect(() => {
    return () => {
      arcadeSfx.stopAmbientMusic();
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    selectedLevelRef.current = selectedLevel;
  }, [selectedLevel]);

  useEffect(() => {
    selectedStageIdxRef.current = selectedStageIdx;
  }, [selectedStageIdx]);

  useEffect(() => {
    cutsceneModeRef.current = cutsceneMode;
  }, [cutsceneMode]);

  useEffect(() => {
    if (displayedScore === score) return;
    const id = window.setInterval(() => {
      setDisplayedScore((prev) => stepRollingScore(prev, score, 0.032));
    }, 32);
    return () => window.clearInterval(id);
  }, [score, displayedScore]);

  useEffect(() => {
    if (runState === 'gameover' && finishSummary) {
      setModalVisible(false);
      setModalScore(0);
      setModalStars(0);
      const t = window.setTimeout(() => setModalVisible(true), 24);
      const c = window.setInterval(() => {
        setModalScore((prev) => stepRollingScore(prev, score, 0.036));
        setModalStars((prev) =>
          prev < finishSummary.stars ? Math.min(finishSummary.stars, prev + 1) : finishSummary.stars
        );
      }, 45);
      return () => {
        window.clearTimeout(t);
        window.clearInterval(c);
      };
    } else {
      setModalVisible(false);
    }
  }, [runState, finishSummary, score]);

  const startLevel = useCallback((lv: number, stageOverride?: number) => {
    sound.warmup();
    arcadeSfx.warmup();
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    const stageIdx = stageOverride !== undefined ? stageOverride : (lv - 1) % SAGLIK_STAGES.length;
    setSelectedStageIdx(stageIdx);
    selectedStageIdxRef.current = stageIdx;

    isFinishingRef.current = false;
    targetLaneRef.current = 1;
    mouseHoverLaneRef.current = null;
    joyVecRef.current = ZERO_JOY;
    jumpEdgeRef.current = false;
    duckHeldRef.current = false;
    duckButtonHeldRef.current = false;
    setIsDuckingUi(false);
    specialEdgeRef.current = false;
    specialChargeRef.current = 40;
    setSelectedLevel(lv);
    selectedLevelRef.current = lv;
    setScore(0);
    setDisplayedScore(0);
    setHealth(100);
    setLives(3);
    setDoctorGap(72);
    setHealthyCount(0);
    setProgressPct(0);
    setSpecialCharge(40);
    setStageLabel(SAGLIK_STAGES[stageIdx].name);
    setBanner(SAGLIK_STAGES[stageIdx].description);
    setCutsceneMode('none');
    setGiftOpened(null);
    setFinishSummary(null);
    simResetTriggerRef.current += 1;
    setRunState('playing');
  }, []);

  const toggleMute = useCallback(() => {
    const next = !sound.getMuted();
    sound.setMuted(next);
    setIsMuted(next);
    if (next) {
      arcadeSfx.stopAmbientMusic();
    } else if (runStateRef.current === 'playing') {
      arcadeSfx.startGameMusic('saglikli-kosu', 'cheerful');
    }
  }, []);

  useEffect(() => {
    const onFirstTouch = () => {
      setIsTouchDevice(true);
      setLastInputWasKeyboard(false);
    };
    window.addEventListener('touchstart', onFirstTouch, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e'].includes(k)) {
        setLastInputWasKeyboard(true);
        mouseHoverLaneRef.current = null;
      }
      if (runStateRef.current === 'title' && (k === 'enter' || k === ' ')) {
        e.preventDefault();
        startLevel(selectedLevelRef.current, selectedStageIdxRef.current);
        return;
      }
      if (runStateRef.current === 'paused') {
        if (k === 'arrowdown' || k === 'arrowup') {
          e.preventDefault();
          setMenuFocusIdx((i) => cycleMenuIndex(i, k === 'arrowdown' ? 1 : -1, 3));
          return;
        }
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          if (menuFocusIdx === 0) setRunState('playing');
          else if (menuFocusIdx === 1) startLevel(selectedLevelRef.current, selectedStageIdxRef.current);
          else handleSafeBack();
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
        if (k === 's' || k === 'arrowdown') {
          duckHeldRef.current = true;
          setIsDuckingUi(true);
        }
        if (!e.repeat) {
          if (k === 'a' || k === 'arrowleft') {
            e.preventDefault();
            targetLaneRef.current = Math.max(0, targetLaneRef.current - 1);
          } else if (k === 'd' || k === 'arrowright') {
            e.preventDefault();
            targetLaneRef.current = Math.min(2, targetLaneRef.current + 1);
          } else if (k === 'w' || k === 'arrowup' || k === ' ') {
            e.preventDefault();
            jumpEdgeRef.current = true;
          } else if (k === 'e' || k === 'shift') {
            specialEdgeRef.current = true;
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 's' || k === 'arrowdown') {
        duckHeldRef.current = false;
        setIsDuckingUi(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('touchstart', onFirstTouch);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleSafeBack, menuFocusIdx, startLevel, toggleMute]);

  // Isolated Three.js Mount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const rt = createManagedThreeRuntime(container, {
      fov: 64,
      near: 0.25,
      far: 280,
      background: SAGLIK_STAGES[0].fogHex,
      exposure: 0.88,
    });
    const { scene, camera, renderer } = rt;
    scene.fog = new THREE.Fog(SAGLIK_STAGES[0].fogHex, 48, 175);

    const skyDome = buildSkyGradientDome(0x88adc9, 0xc3d9e6, SAGLIK_STAGES[0].fogHex);
    scene.add(skyDome.mesh);

    const hemi = new THREE.HemisphereLight(0xf3f7f5, 0x738a5e, 0.64);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xf6e6ce, 0.92);
    sun.position.set(14, 26, 18);
    if (!rt.isSoftwareGl) {
      const qpInit = getActiveQualityProfile();
      sun.castShadow = qpInit.shadowsEnabled;
      sun.shadow.mapSize.set(qpInit.shadowMapSize, qpInit.shadowMapSize);
      sun.shadow.camera.left = -20;
      sun.shadow.camera.right = 20;
      sun.shadow.camera.top = 20;
      sun.shadow.camera.bottom = -20;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    const surfaceBump = createMatteCeramicBumpTexture(renderer);
    surfaceBump.repeat.set(22, 24);
    const terrainTex = createSandTerrainTexture(renderer);
    terrainTex.repeat.set(22, 24);
    const groundMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      bumpMap: surfaceBump,
      bumpScale: 0.012,
      color: SAGLIK_STAGES[0].groundHex,
      roughness: 0.94,
      envMapIntensity: 0.18,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.05, -60);
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant Rolling Pastel Park Hills Horizon
    const hills = buildDesertMountainsRing(96, 0x9ab078);
    hills.position.set(0, -1.2, -32);
    scene.add(hills);

    const trackTex = createAsphaltRoadTexture(renderer, {
      roadHex: '#636870',
      shoulderHex: '#A7C7B2',
      laneHex: '#EAE5DA',
    });
    trackTex.repeat.set(1, 16);
    const trackBump = createMatteCeramicBumpTexture(renderer);
    trackBump.repeat.set(2, 16);
    const track = new THREE.Mesh(
      new THREE.PlaneGeometry(9.8, 200),
      new THREE.MeshStandardMaterial({
        map: trackTex,
        bumpMap: trackBump,
        bumpScale: 0.012,
        color: 0xffffff,
        roughness: 0.9,
        envMapIntensity: 0.2,
      })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, 0, -60);
    track.receiveShadow = true;
    scene.add(track);

    // Raised Matte Pastel Curbs & Sidewalks flanking both track edges
    const curbTex = createMarbleTileTexture(renderer, '#DFD7C8', '#C6BCAA', '#9DBAA4');
    curbTex.repeat.set(1, 24);
    const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, color: 0xffffff, roughness: 0.86, envMapIntensity: 0.22 });
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xcbe0d2, roughness: 0.88, envMapIntensity: 0.2 });
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 200), curbMat);
      curb.position.set(side * 5.05, 0.12, -60);
      curb.receiveShadow = true;
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 200), walkMat);
      sidewalk.position.set(side * 6.25, 0.08, -60);
      sidewalk.receiveShadow = true;
      scene.add(curb, sidewalk);
    }

    // Textured Matte Clouds flanking sky without obstructing center road sightlines
    const cloudGroup = buildTexturedCloudGroup(renderer, {
      count: 14,
      spreadX: 62,
      minY: 16,
      maxY: 28,
      minZ: -110,
      maxZ: 20,
      avoidCenterHalfWidth: 10,
    });
    scene.add(cloudGroup);

    // Rich 3D Roadside Boulevard: Multi-Layer Trees, Ornate Lantern Posts & Cozy Park Pavilions
    const sceneryProps: THREE.Group[] = [];
    const flowerColors = [0xe89ca6, 0xebd181, 0xb89fd6, 0xe8ab7b];
    const houseWalls = [0xf5ecd9, 0xe3eef5, 0xf5e5eb, 0xe2f0e4];
    const houseRoofs = [0xd49664, 0x6f9ec2, 0xd47d8c, 0x699c7f];
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const chunk = new THREE.Group();

      const tree = buildLushTreeGroup(flowerColors[i % flowerColors.length], 1.12);
      tree.position.set(side * 6.8, 0, 0);
      chunk.add(tree);

      if (i % 2 === 0) {
        const lantern = buildOrnateLanternPost(3.1);
        lantern.position.set(side * 5.65, 0, 2.4);
        chunk.add(lantern);
      }

      if (i % 3 === 0) {
        const house = buildParkPavilionBuilding(
          houseWalls[(i / 3) % houseWalls.length],
          houseRoofs[(i / 3) % houseRoofs.length]
        );
        house.position.set(side * 10.6, 0, -1.2);
        house.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        chunk.add(house);
      }

      chunk.position.set(0, 0, -i * 10.5);
      scene.add(chunk);
      sceneryProps.push(chunk);
    }

    // Multi-Jointed Characters, Team Doctor B, Stretcher & Cutscene Meshes
    const playerRig = buildRunnerRig();
    const player = playerRig.root;
    scene.add(player);

    const doctorRig = buildDoctorRig();
    const doctor = doctorRig.root;
    scene.add(doctor);

    const doctorBRig = buildDoctorRig();
    const doctorB = doctorBRig.root;
    doctorB.visible = false;
    scene.add(doctorB);

    const stretcherGroup = buildMedicalStretcher3D();
    stretcherGroup.visible = false;
    scene.add(stretcherGroup);

    const ambulance = buildAmbulanceVehicle();
    ambulance.position.set(-8, 0, -1.5);
    ambulance.visible = false;
    scene.add(ambulance);

    // Finish Plaza with Articulated Celebrating Mother & Father!
    const finishPlaza = new THREE.Group();
    const plazaTex = createMarbleTileTexture(renderer, '#DED3C0', '#C4B6A0', '#97B8A2');
    plazaTex.repeat.set(5, 5);
    const plazaFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9, 0.25, 28),
      new THREE.MeshStandardMaterial({ map: plazaTex, color: 0xffffff, roughness: 0.84, envMapIntensity: 0.22 })
    );
    plazaFloor.position.y = 0.12;
    const motherRig = buildParentRig(true);
    const mother = motherRig.root;
    mother.position.set(-1.35, 0.24, -1.8);
    const fatherRig = buildParentRig(false);
    const father = fatherRig.root;
    father.position.set(1.35, 0.24, -1.8);
    finishPlaza.add(plazaFloor, mother, father);
    finishPlaza.position.set(0, 0, -80);
    finishPlaza.visible = false;
    scene.add(finishPlaza);

    interface ActiveFoodItem {
      group: THREE.Group;
      isHealthy: boolean;
      specHealthy?: HealthyFoodSpec;
      specUnhealthy?: UnhealthyFoodSpec;
      lane: number;
      z: number;
      collected: boolean;
    }

    interface ActiveParkourObstacle {
      group: THREE.Group;
      kind: ParkourObstacleKind;
      lane: number;
      z: number;
      resolved: boolean;
    }

    const foodItems: ActiveFoodItem[] = [];
    const obstacles: ActiveParkourObstacle[] = [];

    const obstacleKinds: ParkourObstacleKind[] = [
      'water_puddle',
      'hurdle',
      'overhead_bar',
      'water_puddle',
      'balance_beam',
      'bridge',
      'tunnel',
      'swing',
      'moving_platform',
    ];

    const spawnRow = (zPos: number, stageIdx: number) => {
      const stg = SAGLIK_STAGES[stageIdx] || SAGLIK_STAGES[0];
      const count = Math.random() < 0.6 ? 2 : 1;
      const usedLanes = new Set<number>();

      for (let i = 0; i < count; i++) {
        let lane = Math.floor(Math.random() * 3);
        while (usedLanes.has(lane)) lane = (lane + 1) % 3;
        usedLanes.add(lane);

        const spawnJunk = i === 0 && Math.random() < stg.hazardDensity * 0.72;
        if (spawnJunk) {
          const pick = UNHEALTHY_FOOD_CATALOG[Math.floor(Math.random() * UNHEALTHY_FOOD_CATALOG.length)];
          const g = buildSculptedUnhealthyFood(pick);
          g.position.set(LANES[lane], 0, zPos);
          scene.add(g);
          foodItems.push({ group: g, isHealthy: false, specUnhealthy: pick, lane, z: zPos, collected: false });
        } else {
          const pick = HEALTHY_FOOD_CATALOG[Math.floor(Math.random() * HEALTHY_FOOD_CATALOG.length)];
          const g = buildSculptedHealthyFood(pick);
          g.position.set(LANES[lane], 0, zPos);
          scene.add(g);
          foodItems.push({ group: g, isHealthy: true, specHealthy: pick, lane, z: zPos, collected: false });
        }
      }

      // Spawn a rich playground parkour obstacle in a lane slightly offset
      if (Math.random() < 0.68) {
        const obsLane = Math.floor(Math.random() * 3);
        const kind = obstacleKinds[Math.floor(Math.random() * obstacleKinds.length)];
        const og = buildParkourObstacleMesh(kind);
        og.position.set(LANES[obsLane], 0, zPos - 6.5);
        scene.add(og);
        obstacles.push({ group: og, kind, lane: obsLane, z: zPos - 6.5, resolved: false });
      }
    };

    let sim: SaglikRunState = createInitialSaglikState(185);
    let evacState: SaglikEvacuationState = createInitialEvacuationState();
    let prevDocX = 0;
    let simHealth = 100;
    let simLives = 3;
    let playerX = 0;
    let playerY = 0;
    let vy = 0;
    let shieldTimer = 0;
    let spawnDist = 0;
    let lastUiScore = 0;
    let lastUiHealth = 100;
    let lastUiLives = 3;
    let lastUiGap = 72;
    let lastUiHealthy = 0;
    let lastUiProg = 0;
    let lastResetMarker = simResetTriggerRef.current;

    const resetSim = () => {
      foodItems.forEach((it) => scene.remove(it.group));
      foodItems.length = 0;
      obstacles.forEach((o) => scene.remove(o.group));
      obstacles.length = 0;

      const stageIdx = selectedStageIdxRef.current;
      const stg = SAGLIK_STAGES[stageIdx] || SAGLIK_STAGES[0];
      const diff = getLevelDifficulty(selectedLevelRef.current);
      sim = createInitialSaglikState(Math.round(stg.lengthMeters * diff.goalScale));
      evacState = createInitialEvacuationState();
      prevDocX = 0;
      simHealth = 100;
      simLives = 3;
      playerX = 0;
      playerY = 0;
      vy = 0;
      shieldTimer = 0;
      spawnDist = 0;
      lastUiScore = 0;
      lastUiHealth = 100;
      lastUiLives = 3;
      lastUiGap = 72;
      lastUiHealthy = 0;
      lastUiProg = 0;
      doctorB.visible = false;
      stretcherGroup.visible = false;
      ambulance.visible = false;
      ambulance.position.set(-8, 0, -1.5);
      finishPlaza.visible = false;
      finishPlaza.position.set(0, 0, -80);
      mother.position.set(-1.35, 0.24, -1.8);
      father.position.set(1.35, 0.24, -1.8);

      groundMat.color.setHex(stg.groundHex);
      skyDome.updateGradient(0x88adc9, stg.skyHex, stg.fogHex);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(stg.fogHex);

      for (let k = 0; k < 5; k++) {
        spawnRow(-22 - k * 14, stageIdx);
      }
    };
    resetSim();

    camera.position.set(0, 4.45, 9.2);
    camera.lookAt(0, 1.35, -10);

    const _ground = new THREE.Color();
    const _clickRaycaster = new THREE.Raycaster();
    const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const _groundHit = new THREE.Vector3();
    const squashSpring = { value: 1, velocity: 0 };
    const bankSpring = { value: 0, velocity: 0 };
    let prevRunnerX = 0;
    let wasRunnerGrounded = true;
    let lastStageId = '';
    let clickRingTimer = 0;
    const clickDestRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.68, 26),
      new THREE.MeshBasicMaterial({
        color: 0x5da882,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    clickDestRing.rotation.x = -Math.PI / 2;
    clickDestRing.position.set(0, 0.05, -2.5);
    clickDestRing.visible = false;
    scene.add(clickDestRing);

    rt.startLoop((dt, elapsed) => {
      const qp = getActiveQualityProfile();
      if (simResetTriggerRef.current !== lastResetMarker) {
        lastResetMarker = simResetTriggerRef.current;
        resetSim();
        squashSpring.value = 1;
        squashSpring.velocity = 0;
        bankSpring.value = 0;
        bankSpring.velocity = 0;
        prevRunnerX = 0;
        wasRunnerGrounded = true;
      }

      const playing = runStateRef.current === 'playing';
      const difficulty = getLevelDifficulty(selectedLevelRef.current);
      const stg = SAGLIK_STAGES[selectedStageIdxRef.current] || SAGLIK_STAGES[0];
      const isDucking = duckHeldRef.current || duckButtonHeldRef.current || joyVecRef.current.down;

      if (playing && !isFinishingRef.current && evacState.active) {
        const stepped = stepSaglikEvacuation(evacState, dt);
        evacState = stepped.next;
        ambulance.visible = true;
        ambulance.position.x += (-5.8 - ambulance.position.x) * Math.min(1, dt * 3.2);
        const sRed = ambulance.getObjectByName('sirenRed') as THREE.Mesh | undefined;
        const sBlue = ambulance.getObjectByName('sirenBlue') as THREE.Mesh | undefined;
        if (sRed && sBlue) {
          const flash = Math.sin(elapsed * 14) > 0;
          (sRed.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 1.5 : 0.25;
          (sBlue.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 0.25 : 1.5;
        }
        if (stepped.completed) {
          doctorB.visible = false;
          stretcherGroup.visible = false;
          if (evacState.fatal || simLives <= 0 || sim.caughtByDoctor) {
            isFinishingRef.current = true;
            setHealth(0);
            setCutsceneMode('hospital');
            arcadeSfx.playSoftRest();
            setFinishSummary({
              won: false,
              title: 'Geçmiş Olsun! Doktorlar Sedyeyle Yardım Etti 🚑',
              subtitle:
                'Doktor Ekibi: "Biraz dinlen! Sebze, meyve, süt ve su içerek hemen güçlenip parkura dönebilirsin!"',
              stars: 2,
            });
            finishTimerRef.current = setTimeout(() => setRunState('gameover'), 650);
          } else {
            ambulance.visible = false;
            playerX = LANES[targetLaneRef.current];
            playerY = 0;
            vy = 0;
            shieldTimer = 2.6;
            simHealth = Math.max(simHealth, 75);
            setHealth(simHealth);
            setBanner('💚 Doktorlar ilk yardımı yaptı! Kalkan açık, koşuya devam!');
            showFloatingFeedback('+İlk Yardım Desteği! 🩺', true);
          }
        }
      } else if (playing && !isFinishingRef.current) {
        if (shieldTimer > 0) shieldTimer -= dt;
        if (joyCooldownRef.current > 0) joyCooldownRef.current -= dt;
        if (clickRingTimer > 0) {
          clickRingTimer = Math.max(0, clickRingTimer - dt);
          clickDestRing.rotation.z += dt * 3.2;
          if (clickRingTimer <= 0) clickDestRing.visible = false;
        }

        if (pendingGroundClickRef.current) {
          const ndc = pendingGroundClickRef.current;
          pendingGroundClickRef.current = null;
          _clickRaycaster.setFromCamera(new THREE.Vector2(ndc.ndcX, ndc.ndcY), camera);
          const hit = _clickRaycaster.ray.intersectPlane(_groundPlane, _groundHit);
          if (hit) {
            let bestLane = 1;
            let bestDist = Infinity;
            for (let li = 0; li < LANES.length; li++) {
              const d = Math.abs(hit.x - LANES[li]);
              if (d < bestDist) {
                bestDist = d;
                bestLane = li;
              }
            }
            if (bestLane !== targetLaneRef.current) {
              targetLaneRef.current = bestLane;
              clickDestRing.position.set(LANES[bestLane], 0.05, Math.max(-12, Math.min(1, hit.z)));
              clickDestRing.visible = true;
              clickRingTimer = 0.75;
            } else {
              jumpEdgeRef.current = true;
            }
          } else {
            jumpEdgeRef.current = true;
          }
        }

        const stickX = joyVecRef.current.x + gyroVecRef.current.x;
        if (joyCooldownRef.current <= 0) {
          if (stickX < -0.45 && targetLaneRef.current > 0) {
            targetLaneRef.current -= 1;
            joyCooldownRef.current = 0.22;
          } else if (stickX > 0.45 && targetLaneRef.current < 2) {
            targetLaneRef.current += 1;
            joyCooldownRef.current = 0.22;
          } else if (mouseHoverLaneRef.current !== null) {
            targetLaneRef.current = mouseHoverLaneRef.current;
          }
        }

        const desiredX = LANES[targetLaneRef.current];
        playerX += (desiredX - playerX) * Math.min(1, dt * 13);

        if (jumpEdgeRef.current) {
          jumpEdgeRef.current = false;
          if (playerY <= 0.02) {
            vy = 10.6;
            arcadeSfx.playJump();
          }
        }

        if (specialEdgeRef.current) {
          specialEdgeRef.current = false;
          if (specialChargeRef.current >= 100) {
            specialChargeRef.current = 0;
            setSpecialCharge(0);
            shieldTimer = 4.5;
            simHealth = Math.min(100, simHealth + 25);
            arcadeSfx.playSpecialPower();
            showFloatingFeedback('+25 Şifa Kalkanı! 💚', true);
            setBanner('💚 Şifa Kalkanı Açıldı! Sağlık yenilendi ve hızlandın!');
            sim = { ...sim, doctorGap: Math.min(100, sim.doctorGap + 24), speedMultiplier: 1.45 };
          }
        }

        if (playerY > 0 || vy > 0) {
          playerY += vy * dt;
          vy -= 26 * dt;
          if (playerY <= 0) {
            playerY = 0;
            vy = 0;
          }
        }

        const speedScale = (shieldTimer > 0 ? 1.25 : 1.0) * difficulty.speedScale;
        const prevDist = sim.distance;
        sim = stepSaglikTick(sim, dt, 13.5 * speedScale);
        const dz = sim.distance - prevDist;
        trackTex.offset.y -= dz * 0.085;
        terrainTex.offset.y -= dz * 0.04;
        spawnDist += dz;
        if (spawnDist >= 13) {
          spawnDist = 0;
          spawnRow(-78, selectedStageIdxRef.current);
        }

        for (const pr of sceneryProps) {
          pr.position.z += dz;
          if (pr.position.z > 12) pr.position.z -= 189;
        }

        // Food items collision (+ / - feedback)
        for (let i = foodItems.length - 1; i >= 0; i--) {
          const it = foodItems[i];
          it.z += dz;
          it.group.position.z = it.z;
          it.group.rotation.y = elapsed * 2.2 + i;
          it.group.position.y = Math.sin(elapsed * 3.5 + i) * 0.1;

          if (
            !it.collected &&
            it.z >= -0.75 &&
            it.z <= 0.9 &&
            Math.abs(playerX - LANES[it.lane]) < 1.25 &&
            playerY < 1.1
          ) {
            it.collected = true;
            it.group.visible = false;
            if (it.isHealthy && it.specHealthy) {
              sim = stepSaglikPickup(sim, 'apple');
              sim = { ...sim, score: sim.score + it.specHealthy.points };
              const hpRes = applySaglikHealthChange(simHealth, simLives, it.specHealthy.healthBoost);
              simHealth = hpRes.health;
              arcadeSfx.playCollect();
              specialChargeRef.current = stepSpecialCharge(specialChargeRef.current, 16);
              setSpecialCharge(specialChargeRef.current);
              showFloatingFeedback(it.specHealthy.badgeText, true);
              setBanner(`${it.specHealthy.icon} Harika! ${it.specHealthy.name} sağlığını artırdı!`);
            } else if (!it.isHealthy && it.specUnhealthy && shieldTimer <= 0) {
              sim = stepSaglikPickup(sim, 'sugar');
              const hpRes = applySaglikHealthChange(simHealth, simLives, -it.specUnhealthy.damage);
              simHealth = hpRes.health;
              simLives = hpRes.lives;
              arcadeSfx.playGentleHit();
              showFloatingFeedback(it.specUnhealthy.badgeText, false);
              setBanner(
                hpRes.lifeLost
                  ? `🏥 ${it.specUnhealthy.name} seni çok yordu! (-1 Can)`
                  : `⚠️ ${it.specUnhealthy.name} zararlı! Sağlıklı yiyeceklere yönel!`
              );
              if (hpRes.exhausted || sim.caughtByDoctor) {
                evacState = startSaglikEvacuation(true, it.specUnhealthy.name);
              }
            }
          }

          if (it.z > 13) {
            scene.remove(it.group);
            foodItems.splice(i, 1);
          }
        }

        // Parkour obstacles & water puddles collision + bonus checks
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.z += dz;
          obs.group.position.z = obs.z;

          if (obs.kind === 'swing') {
            const seat = obs.group.getObjectByName('swingSeat');
            if (seat) seat.position.z = Math.sin(elapsed * 3.5 + i) * 0.65;
          } else if (obs.kind === 'moving_platform') {
            const plat = obs.group.getObjectByName('movingPlat');
            if (plat) plat.position.x = Math.sin(elapsed * 2.5 + i) * 0.65;
          } else if (obs.kind === 'water_puddle') {
            const ripple = obs.group.getObjectByName('waterRipple');
            if (ripple) {
              const rp = 0.85 + Math.sin(elapsed * 3.6 + i) * 0.16;
              ripple.scale.set(rp, rp, 1);
            }
          }

          if (!obs.resolved && obs.z >= -0.7 && obs.z <= 0.85) {
            const laneMatched = Math.abs(playerX - LANES[obs.lane]) < 1.25;
            if (laneMatched) {
              obs.resolved = true;
              const check = doesPlayerAvoidParkourObstacle(obs.kind, playerY, isDucking, true);
              if (check.hit && shieldTimer <= 0) {
                const hpRes = applySaglikHealthChange(simHealth, simLives, -34);
                simHealth = hpRes.health;
                simLives = hpRes.lives;
                arcadeSfx.playGentleHit();
                const msg =
                  obs.kind === 'water_puddle'
                    ? 'Su Birikintisinde Kaydın! Doktorlar Sedyeyle Geliyor 🩺'
                    : obs.kind === 'overhead_bar'
                    ? 'Üst Çubuğa Takıldın! Doktorlar Sedyeyle Yardıma Geliyor 🩺'
                    : 'Engele Takılıp Düştün! Doktorlar Sedyeyle Geliyor 🩺';
                showFloatingFeedback(
                  obs.kind === 'water_puddle' ? '💦 Su Birikintisi! Düştün!' : '⚠️ Engele Takıldın!',
                  false
                );
                setBanner(`🩺 ${msg}`);
                evacState = startSaglikEvacuation(hpRes.exhausted, msg);
              } else if (check.bonus) {
                sim = { ...sim, score: sim.score + 25 };
                arcadeSfx.playCollect();
                showFloatingFeedback(
                  obs.kind === 'water_puddle' ? '+25 Su Üstünden Atladın! 💦' : '+25 Parkur Puanı! 🏃',
                  true
                );
              }
            }
          }

          if (obs.z > 14) {
            scene.remove(obs.group);
            obstacles.splice(i, 1);
          }
        }

        // Reveal Finish Plaza with Mother & Father near goal (>= 78%)
        const progPct = Math.round((sim.distance / sim.targetDistance) * 100);
        if (progPct >= 78) {
          finishPlaza.visible = true;
          const tEnd = (progPct - 78) / 22;
          finishPlaza.position.z = THREE.MathUtils.lerp(-65, -4.5, tEnd);
        }

        // Smooth stage ground/sky tint
        if (stg.name !== lastStageId) {
          lastStageId = stg.name;
          skyDome.updateGradient(0x88adc9, stg.skyHex, stg.fogHex);
          if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(stg.fogHex);
        }
        _ground.setHex(stg.groundHex);
        groundMat.color.lerp(_ground, Math.min(1, dt * 2));

        if (sim.score !== lastUiScore) {
          lastUiScore = sim.score;
          setScore(sim.score);
        }
        if (simHealth !== lastUiHealth) {
          lastUiHealth = simHealth;
          setHealth(simHealth);
        }
        if (simLives !== lastUiLives) {
          lastUiLives = simLives;
          setLives(simLives);
        }
        const roundedGap = Math.round(sim.doctorGap);
        if (roundedGap !== lastUiGap) {
          lastUiGap = roundedGap;
          setDoctorGap(roundedGap);
        }
        if (sim.healthyCount !== lastUiHealthy) {
          lastUiHealthy = sim.healthyCount;
          setHealthyCount(sim.healthyCount);
        }
        if (progPct !== lastUiProg) {
          lastUiProg = progPct;
          setProgressPct(progPct);
        }

        if ((simLives <= 0 || sim.caughtByDoctor) && !evacState.active && !isFinishingRef.current) {
          evacState = startSaglikEvacuation(true, 'Enerjin tükendi');
        } else if (sim.won && !isFinishingRef.current) {
          isFinishingRef.current = true;
          setCutsceneMode('victory');
          finishPlaza.visible = true;
          finishPlaza.position.z = -3.4;
          const res = saveGameLevelWin('saglikli-kosu', selectedLevelRef.current);
          setLevelProgress(res.next);
          const stars = difficulty.baseStars + res.bonusStars;
          arcadeSfx.playVictoryFanfare();
          onAddStarsRef.current(stars);
          setActiveDuaCard(DUA_AND_GOOD_WORDS[(selectedLevelRef.current + selectedStageIdxRef.current) % DUA_AND_GOOD_WORDS.length]);
          setFinishSummary({
            won: true,
            title: 'Maşallah! Elhamdülillah! 🎉',
            subtitle: `${sim.healthyCount} sağlıklı besinle parkuru tamamladın! Annen ve baban seni sevgiyle kucaklıyor!`,
            stars,
          });
          finishTimerRef.current = setTimeout(() => setRunState('gameover'), 1200);
        }
      }

      for (const ch of cloudGroup.children) {
        const sp = Number(ch.userData.driftSpeed || 0.35);
        ch.position.x += sp * dt;
        const lim = Number(ch.userData.spreadX || 62);
        if (ch.position.x > lim) ch.position.x = -lim;
      }

      // Multi-jointed articulated Runner & Doctors (Evacuation vs Desynchronized Wave Pursuit)
      const isRunnerGrounded = playerY <= 0.02;
      if (!wasRunnerGrounded && isRunnerGrounded) {
        squashSpring.velocity = -4.2 * qp.squashStretchGain;
      } else if (wasRunnerGrounded && !isRunnerGrounded) {
        squashSpring.velocity = 3.0 * qp.squashStretchGain;
      }
      wasRunnerGrounded = isRunnerGrounded;

      const duckTargetScale = isDucking && playing && !evacState.active ? 0.62 : 1.0;
      const squashVal = stepSpring1D(
        squashSpring,
        duckTargetScale,
        qp.springStiffness,
        qp.springDamping,
        dt,
        qp.physicsSubsteps
      );
      const rawVx = dt > 0.0001 ? (playerX - prevRunnerX) / dt : 0;
      prevRunnerX = playerX;
      const smoothVx = stepSpring1D(
        bankSpring,
        rawVx,
        qp.springStiffness * 0.85,
        qp.springDamping,
        dt,
        qp.physicsSubsteps
      );

      if (evacState.active) {
        doctorB.visible = true;
        stretcherGroup.visible = true;
        if (evacState.phase === 'tripping') {
          player.position.set(playerX, 0, 0);
          player.rotation.set(0, 0.25, 0);
          animateArticulatedHumanoid3D(playerRig, {
            phase: elapsed * 4,
            speedNorm: 0,
            pose: 'fallen',
            quality: qp,
          });
          // Both doctors rush in from behind carrying the stretcher!
          const approach = Math.min(1, evacState.timer / 0.48);
          const curZ = THREE.MathUtils.lerp(4.4, 1.35, approach);
          const curX = THREE.MathUtils.lerp(playerX + 0.6, playerX, approach);
          stretcherGroup.position.set(curX, 0, curZ);
          stretcherGroup.rotation.set(0, 0, 0);
          doctor.position.set(curX, 0, curZ + 1.25);
          doctor.rotation.set(0, 0, 0);
          doctorB.position.set(curX, 0, curZ - 1.25);
          doctorB.rotation.set(0, 0, 0);
          animateArticulatedHumanoid3D(doctorRig, {
            phase: elapsed * 10.5,
            speedNorm: 1.05,
            pose: 'carrying_stretcher',
            quality: qp,
          });
          animateArticulatedHumanoid3D(doctorBRig, {
            phase: elapsed * 10.5 + 0.8,
            speedNorm: 1.05,
            pose: 'carrying_stretcher',
            quality: qp,
          });
        } else if (evacState.phase === 'stretcher_arrive') {
          const u = (evacState.timer - 0.48) / 0.77;
          const stX = THREE.MathUtils.lerp(playerX + 0.35, playerX, u);
          const stZ = THREE.MathUtils.lerp(1.35, 0.05, u);
          player.position.set(playerX, 0, 0);
          player.rotation.set(0, 0.25, 0);
          animateArticulatedHumanoid3D(playerRig, {
            phase: elapsed * 4,
            speedNorm: 0,
            pose: 'fallen',
            quality: qp,
          });
          stretcherGroup.position.set(stX, 0, stZ);
          stretcherGroup.rotation.set(0, Math.PI * 0.5 * u, 0);
          doctor.position.set(stX - Math.sin(stretcherGroup.rotation.y) * 1.25, 0, stZ + Math.cos(stretcherGroup.rotation.y) * 1.25);
          doctorB.position.set(stX + Math.sin(stretcherGroup.rotation.y) * 1.25, 0, stZ - Math.cos(stretcherGroup.rotation.y) * 1.25);
          doctor.rotation.set(0, stretcherGroup.rotation.y, 0);
          doctorB.rotation.set(0, stretcherGroup.rotation.y, 0);
          animateArticulatedHumanoid3D(doctorRig, {
            phase: elapsed * 9.5,
            speedNorm: 0.75,
            pose: 'carrying_stretcher',
            quality: qp,
          });
          animateArticulatedHumanoid3D(doctorBRig, {
            phase: elapsed * 9.5 + 1.1,
            speedNorm: 0.75,
            pose: 'carrying_stretcher',
            quality: qp,
          });
        } else if (evacState.phase === 'stretcher_lift') {
          const u = (evacState.timer - 1.25) / 0.6;
          stretcherGroup.position.set(playerX, 0, 0.05);
          stretcherGroup.rotation.set(0, Math.PI * 0.5, 0);
          doctor.position.set(playerX - 1.25, 0, 0.05);
          doctorB.position.set(playerX + 1.25, 0, 0.05);
          doctor.rotation.set(0, Math.PI * 0.5, 0);
          doctorB.rotation.set(0, Math.PI * 0.5, 0);
          player.position.set(playerX, 0.14 * u, 0.05);
          player.rotation.set(0, Math.PI * 0.5, 0);
          animateArticulatedHumanoid3D(playerRig, {
            phase: elapsed * 3,
            speedNorm: 0,
            pose: 'lying',
            quality: qp,
          });
          animateArticulatedHumanoid3D(doctorRig, {
            phase: elapsed * 5,
            speedNorm: 0.25,
            pose: 'carrying_stretcher',
            quality: qp,
          });
          animateArticulatedHumanoid3D(doctorBRig, {
            phase: elapsed * 5 + 0.9,
            speedNorm: 0.25,
            pose: 'carrying_stretcher',
            quality: qp,
          });
        } else {
          // stretcher_carry_out: two doctors carry fallen runner smoothly off toward the ambulance!
          const u = (evacState.timer - 1.85) / 1.0;
          const carryX = THREE.MathUtils.lerp(playerX, -4.6, u);
          stretcherGroup.position.set(carryX, 0, 0.05);
          stretcherGroup.rotation.set(0, Math.PI * 0.5, 0);
          doctor.position.set(carryX - 1.25, 0, 0.05);
          doctorB.position.set(carryX + 1.25, 0, 0.05);
          doctor.rotation.set(0, Math.PI * 0.5, 0);
          doctorB.rotation.set(0, Math.PI * 0.5, 0);
          player.position.set(carryX, 0.14, 0.05);
          player.rotation.set(0, Math.PI * 0.5, 0);
          animateArticulatedHumanoid3D(playerRig, {
            phase: elapsed * 3,
            speedNorm: 0,
            pose: 'lying',
            quality: qp,
          });
          animateArticulatedHumanoid3D(doctorRig, {
            phase: elapsed * 10.2,
            speedNorm: 0.95,
            pose: 'carrying_stretcher',
            quality: qp,
          });
          animateArticulatedHumanoid3D(doctorBRig, {
            phase: elapsed * 10.2 + 1.4,
            speedNorm: 0.95,
            pose: 'carrying_stretcher',
            quality: qp,
          });
        }
      } else {
        doctorB.visible = false;
        stretcherGroup.visible = false;
        player.rotation.set(0, 0, 0);
        player.position.set(playerX, playerY, 0);
        animateArticulatedHumanoid3D(playerRig, {
          phase: elapsed * 12,
          speedNorm: playing ? 1.15 : 0.72,
          vx: smoothVx,
          vy,
          squashY: squashVal,
          grounded: isRunnerGrounded,
          quality: qp,
        });

        const docPose = computeDoctorPursuitPose(elapsed, sim.doctorGap, playerX, prevDocX, dt);
        prevDocX = docPose.x;
        doctor.position.set(docPose.x, 0, docPose.z);
        doctor.rotation.set(0, docPose.yawOffset, 0);
        animateArticulatedHumanoid3D(doctorRig, {
          phase: docPose.stridePhase,
          speedNorm: playing ? 1.02 + Math.sin(elapsed * 1.4) * 0.09 : 0.55,
          vx: docPose.vx,
          quality: qp,
        });
      }

      // Cutscene 3D Animations!
      if (cutsceneModeRef.current === 'hospital') {
        ambulance.visible = true;
        ambulance.position.x += (playerX + 1.9 - ambulance.position.x) * Math.min(1, dt * 4.5);
        const sRed = ambulance.getObjectByName('sirenRed') as THREE.Mesh | undefined;
        const sBlue = ambulance.getObjectByName('sirenBlue') as THREE.Mesh | undefined;
        if (sRed && sBlue) {
          const flash = Math.sin(elapsed * 16) > 0;
          (sRed.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 1.8 : 0.25;
          (sBlue.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 0.25 : 1.8;
        }
      } else if (cutsceneModeRef.current === 'victory') {
        mother.position.x += (playerX - 0.52 - mother.position.x) * Math.min(1, dt * 3.5);
        mother.position.z += (-0.45 - mother.position.z) * Math.min(1, dt * 3.5);
        father.position.x += (playerX + 0.52 - father.position.x) * Math.min(1, dt * 3.5);
        father.position.z += (-0.45 - father.position.z) * Math.min(1, dt * 3.5);
        animateArticulatedHumanoid3D(motherRig, { phase: elapsed * 5, speedNorm: 0.4, celebrating: true, quality: qp });
        animateArticulatedHumanoid3D(fatherRig, { phase: elapsed * 5 + 0.8, speedNorm: 0.4, celebrating: true, quality: qp });
      }

      const lookPan = runStateRef.current === 'playing' ? mouseLookNormRef.current : 0;
      camera.position.x += (playerX * 0.55 + lookPan * 1.15 - camera.position.x) * Math.min(1, dt * 6);
      camera.position.y += (4.45 + playerY * 0.3 - camera.position.y) * Math.min(1, dt * 6);
      camera.position.z = 9.2;
      camera.lookAt(playerX * 0.5 + lookPan * 3.2, 1.35, -10);
    });

    return () => {
      rt.dispose();
    };
  }, [showFloatingFeedback]);

  const difficultyMeta = getLevelDifficulty(selectedLevel);
  const currentStage = SAGLIK_STAGES[selectedStageIdx] || SAGLIK_STAGES[0];
  const tier2Unlocked = isLevelUnlocked(6, levelProgress.highestCompleted);
  const canNext =
    Boolean(finishSummary?.won) &&
    selectedLevel < TOTAL_ARCADE_LEVELS &&
    isLevelUnlocked(selectedLevel + 1, levelProgress.highestCompleted);

  const handleOpenSurpriseGift = () => {
    const idx = (selectedLevel + collectedRewards.length) % SURPRISE_GIFTS.length;
    const gift = SURPRISE_GIFTS[idx];
    const updated = saveSaglikReward(gift.id);
    setCollectedRewards(updated);
    setGiftOpened(gift);
    arcadeSfx.playVictoryFanfare();
    onAddStarsRef.current(5);
  };

  return (
    <div
      ref={shellRef}
      data-testid="saglik3d-shell"
      className="fixed inset-0 z-50 bg-[#0B0D12] overflow-hidden select-none"
    >
      <div
        ref={mountRef}
        data-testid="saglik3d-canvas-host"
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || runStateRef.current !== 'playing') return;
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
          mouseHoverLaneRef.current = ratio < 0.36 ? 0 : ratio > 0.64 ? 2 : 1;
          mouseLookNormRef.current = Math.max(-1, Math.min(1, ratio * 2 - 1));
        }}
        onPointerDown={(e) => {
          sound.warmup();
          arcadeSfx.warmup();
          if (runStateRef.current !== 'playing') return;
          if (e.pointerType === 'mouse' && e.button === 2) {
            specialEdgeRef.current = true;
            return;
          }
          if (e.pointerType === 'mouse') {
            const rect = e.currentTarget.getBoundingClientRect();
            const ndcX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
            const ndcY = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
            pendingGroundClickRef.current = { ndcX, ndcY };
          }
        }}
        onPointerLeave={() => {
          mouseHoverLaneRef.current = null;
          mouseLookNormRef.current = 0;
        }}
        className="absolute inset-0 cursor-crosshair"
      />

      {/* Top HUD */}
      <header className="relative z-30 w-full px-3 sm:px-5 pt-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto flex-wrap">
          <button
            type="button"
            onClick={handleSafeBack}
            className="bg-[#161922] hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Çıkış</span>
          </button>
          <div className="bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums">
            {currentStage.icon} Sv.{selectedLevel}/10
          </div>
          <div className="bg-[#1B4D3E] border border-emerald-400/60 text-emerald-100 px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums">
            🥗 {healthyCount}
          </div>
          <div className="bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums">
            ⭐ {displayedScore}
          </div>

          <div
            data-testid="saglik-health-bar"
            className="bg-[#161922] border border-emerald-500/45 px-2 py-1.5 rounded-xl flex items-center gap-1.5"
            title={`Sağlık: %${health}`}
          >
            <span className="text-[11px]">💚</span>
            <div className="w-12 sm:w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
                className={`h-full transition-all duration-200 ${
                  health > 50 ? 'bg-emerald-400' : health > 25 ? 'bg-amber-400' : 'bg-rose-400'
                }`}
              />
            </div>
          </div>

          <div
            data-testid="saglik-lives"
            className="bg-[#161922] border border-[#D4AF37]/55 px-2 py-1.5 rounded-xl flex items-center gap-0.5 text-xs"
            title={`${lives} Can`}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < lives ? 'opacity-100' : 'opacity-25'}>
                🌙
              </span>
            ))}
          </div>

          <div
            className={`hidden md:flex border px-2.5 py-1.5 rounded-xl text-xs font-black items-center gap-1.5 tabular-nums ${
              doctorGap < 35
                ? 'bg-rose-950 border-rose-400 text-rose-200'
                : 'bg-[#161922] border-sky-400/50 text-sky-200'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Doktor: %{doctorGap}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-[#161922] border border-[#D4AF37]/50 px-2 py-1.5 rounded-xl">
            <Zap className="w-3.5 h-3.5 text-[#D4AF37]" />
            <div className="w-12 sm:w-20 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div style={{ width: `${Math.min(100, specialCharge)}%` }} className="h-full bg-[#D4AF37]" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setManualTouchOverride((p) => (p === null ? !showTouchControls : !p))}
            className="p-2 rounded-xl bg-[#161922] border border-[#D4AF37]/50 text-[#F3E5AB] cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4 text-[#D4AF37]" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-xl bg-[#161922] border border-[#D4AF37]/50 text-[#F3E5AB] cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#D4AF37]" />}
          </button>
          {runState === 'playing' && (
            <button
              type="button"
              onClick={() => setRunState('paused')}
              className="p-2 rounded-xl bg-[#161922] border border-[#D4AF37]/50 text-[#F3E5AB] cursor-pointer"
            >
              <Pause className="w-4 h-4 text-[#D4AF37]" />
            </button>
          )}
          {(gyroscopeEnabled || shakeEnabled) && (
            <button
              type="button"
              onClick={async () => {
                if (needsSensorPerm) await requestSensorPermission();
                calibrateGyro();
                setBanner('🧭 Sensör kalibre edildi!');
              }}
              className="p-2 rounded-xl bg-[#161922] border border-amber-400/70 text-amber-300 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            data-testid="saglik3d-fullscreen-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className={`p-2 rounded-xl border cursor-pointer ${
              isFullscreen
                ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                : 'bg-[#161922] border-[#D4AF37]/60 text-[#F3E5AB]'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-[#D4AF37]" />}
          </button>
        </div>
      </header>

      {/* Floating +/- Feedback Badge */}
      {feedbackBadge && runState === 'playing' && (
        <div
          className={`fixed top-28 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 py-1.5 rounded-2xl border-2 font-black text-xs sm:text-sm shadow-2xl ${
            feedbackBadge.positive
              ? 'bg-emerald-900 border-emerald-300 text-emerald-100'
              : 'bg-rose-950 border-rose-400 text-rose-100'
          }`}
        >
          {feedbackBadge.text}
        </div>
      )}

      {banner && runState === 'playing' && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-[#1B4D3E] border-2 border-[#D4AF37] text-[#F3E5AB] px-4 py-1.5 rounded-2xl text-xs font-black shadow-2xl max-w-[92vw] text-center">
          {banner}
        </div>
      )}

      {runState === 'playing' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
          <div className="pointer-events-none bg-[#121316]/90 border border-[#D4AF37]/60 rounded-2xl px-3.5 py-1.5 flex items-center gap-2.5 text-xs font-black text-[#F3E5AB] shadow-xl">
            <span>{stageLabel}</span>
            <div className="w-28 sm:w-48 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div style={{ width: `${progressPct}%` }} className="h-full bg-emerald-400 transition-all duration-150" />
            </div>
            <span className="tabular-nums">%{progressPct}</span>
          </div>
          {/* Quick Crouch / Slide Button for Desktop Mouse or Tablet Users */}
          <button
            type="button"
            data-testid="saglik-crouch-btn"
            onPointerDown={() => {
              duckButtonHeldRef.current = true;
              setIsDuckingUi(true);
            }}
            onPointerUp={() => {
              duckButtonHeldRef.current = false;
              setIsDuckingUi(false);
            }}
            onPointerLeave={() => {
              duckButtonHeldRef.current = false;
              setIsDuckingUi(false);
            }}
            className={`px-3 py-1.5 rounded-2xl border-2 text-xs font-black flex items-center gap-1 cursor-pointer shadow-xl ${
              isDuckingUi
                ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                : 'bg-[#161922] border-[#D4AF37]/70 text-[#F3E5AB]'
            }`}
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>Eğil (S)</span>
          </button>
        </div>
      )}

      <HybridTouchControls
        visible={showTouchControls}
        resetKey={`${selectedLevel}-${runState}`}
        actionLabel="Zıpla"
        specialLabel="Şifa Kalkanı"
        specialCharge={specialCharge}
        onVectorChange={(v) => {
          joyVecRef.current = v;
        }}
        onActionStart={() => {
          jumpEdgeRef.current = true;
        }}
        onSpecialTrigger={() => {
          specialEdgeRef.current = true;
        }}
      />

      {/* COMPLETE START MENU WITH 5 SECTIONS */}
      {runState === 'title' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-40">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-6 max-w-xl w-full text-center shadow-2xl flex flex-col gap-3.5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center gap-3 text-left">
              <div className="w-14 h-14 rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center text-3xl shrink-0">
                🥗
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-[#F3E5AB]">
                  Sağlıklı Koşu: İyilik ve Şifa 3D
                </h1>
                <p className="text-xs text-slate-300 mt-1">
                  13 sağlıklı besin, 5 temalı park oyun parkuru, engellerden zıpla/eğil ve ailene ulaş!
                </p>
              </div>
            </div>

            {/* Menu Tab Switcher */}
            <div className="grid grid-cols-5 gap-1.5 bg-[#1A1C20] p-1 rounded-2xl border border-[#D4AF37]/30 text-[11px] font-black">
              {(
                [
                  { id: 'main', label: 'Ana Menü', icon: <Play className="w-3.5 h-3.5" /> },
                  { id: 'stages', label: 'Bölümler', icon: <MapPin className="w-3.5 h-3.5" /> },
                  { id: 'rewards', label: 'Ödüllerim', icon: <Gift className="w-3.5 h-3.5" /> },
                  { id: 'howto', label: 'Kontrol', icon: <HelpCircle className="w-3.5 h-3.5" /> },
                  { id: 'audio', label: 'Ses', icon: <Volume2 className="w-3.5 h-3.5" /> },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMenuTab(tab.id)}
                  className={`py-2 px-1 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                    menuTab === tab.id ? 'bg-[#D4AF37] text-[#121316]' : 'text-slate-300 hover:bg-[#232732]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {menuTab === 'main' && (
              <>
                <div className="bg-[#1A1C20] border border-[#D4AF37]/40 rounded-2xl p-3 text-left flex flex-col gap-2">
                  <div className="flex justify-between text-xs font-black text-[#F3E5AB]">
                    <span>
                      {currentStage.icon} {currentStage.name} · Sv.{selectedLevel}/10 ({difficultyMeta.label})
                    </span>
                    <span className="text-[#D4AF37]">🏆 10. Sv: +25 ⭐</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv) => {
                      const unlocked = isLevelUnlocked(lv, levelProgress.highestCompleted);
                      const done = levelProgress.highestCompleted >= lv;
                      const active = selectedLevel === lv;
                      return (
                        <button
                          key={lv}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            setSelectedLevel(lv);
                            setSelectedStageIdx((lv - 1) % SAGLIK_STAGES.length);
                          }}
                          className={`h-10 rounded-xl border text-xs font-black flex items-center justify-center gap-0.5 tabular-nums ${
                            !unlocked
                              ? 'bg-[#0F1115] text-slate-500 border-slate-800 cursor-not-allowed'
                              : active
                              ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7] cursor-pointer'
                              : done
                              ? 'bg-[#1B4D3E] text-[#F3E5AB] border-[#D4AF37]/70 cursor-pointer'
                              : 'bg-[#121316] text-slate-200 border-slate-700 cursor-pointer'
                          }`}
                        >
                          {!unlocked ? <Lock className="w-3 h-3" /> : lv}
                          {done && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                  {!tier2Unlocked && (
                    <div className="text-[11px] text-amber-300 font-bold">
                      5. seviyeyi tamamladığında 6–10. ileri seviyeler açılır!
                    </div>
                  )}
                </div>

                <div className="bg-[#1A1C20] border border-emerald-500/30 rounded-2xl p-2.5 text-left text-[11px] text-slate-300">
                  <strong>13 Şifalı Besin:</strong> 🍎 Elma, 🍌 Muz, 🍐 Armut, 🥕 Havuç, 🥦 Brokoli, 🥒 Salatalık, 🍅 Domates, 🥛 Süt, 💧 Su, 🧀 Peynir, 🌰 Ceviz, 🍞 Tam Ekmek, 🍯 Bal
                </div>
              </>
            )}

            {menuTab === 'stages' && (
              <div className="grid grid-cols-1 gap-2 text-left max-h-60 overflow-y-auto pr-1">
                {SAGLIK_STAGES.map((stg, idx) => {
                  const active = selectedStageIdx === idx;
                  return (
                    <button
                      key={stg.id}
                      type="button"
                      onClick={() => setSelectedStageIdx(idx)}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-3 cursor-pointer ${
                        active
                          ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB]'
                          : 'bg-[#1A1C20] border-slate-700 text-slate-200'
                      }`}
                    >
                      <span className="text-2xl">{stg.icon}</span>
                      <div className="flex-1">
                        <div className="text-xs font-black">{stg.name}</div>
                        <div className="text-[11px] text-slate-300">{stg.description}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#D4AF37]" />}
                    </button>
                  );
                })}
              </div>
            )}

            {menuTab === 'rewards' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-left max-h-60 overflow-y-auto pr-1">
                {SURPRISE_GIFTS.map((gift) => {
                  const unlocked = collectedRewards.includes(gift.id);
                  return (
                    <div
                      key={gift.id}
                      className={`p-2.5 rounded-2xl border flex flex-col gap-1 ${
                        unlocked
                          ? 'bg-[#1B4D3E]/80 border-[#D4AF37] text-[#F3E5AB]'
                          : 'bg-[#1A1C20] border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="text-2xl">{unlocked ? gift.icon : '🔒'}</div>
                      <div className="text-xs font-black">{gift.title}</div>
                      <div className="text-[10px] leading-tight">{gift.description}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {menuTab === 'howto' && (
              <div className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-3.5 text-left text-xs text-slate-200 space-y-2">
                <p>🏃 <strong>Sağ / Sol:</strong> A / D veya Yön Tuşları, Fare ya da Mobil Joystick</p>
                <p>⬆️ <strong>Zıpla:</strong> Boşluk / W / Yukarı Ok (Çitlerin üzerinden atla)</p>
                <p>⬇️ <strong>Eğil / Kay:</strong> S / Aşağı Ok veya alt bardaki Eğil tuşu (Üst çubukların altından geç!)</p>
                <p>💚 <strong>Şifa Kalkanı:</strong> E / Shift (Çubuk dolduğunda sağlık ve hız kazandırır)</p>
              </div>
            )}

            {menuTab === 'audio' && (
              <div className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-3.5 text-left flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#F3E5AB]">Müzik &amp; Ses Efektleri</span>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="px-3 py-1.5 rounded-xl bg-[#121316] border border-[#D4AF37]/50 text-xs font-bold text-[#F3E5AB] cursor-pointer"
                  >
                    {isMuted ? '🔇 Kapalı (Aç)' : '🔊 Açık (Kapat)'}
                  </button>
                </div>
                <label className="flex flex-col gap-1 text-xs text-slate-300">
                  <span>Genel Ses Seviyesi: %{volumePct}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={volumePct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolumePct(val);
                      if (val === 0 && !sound.getMuted()) {
                        sound.setMuted(true);
                        setIsMuted(true);
                      } else if (val > 0 && sound.getMuted()) {
                        sound.setMuted(false);
                        setIsMuted(false);
                      }
                    }}
                    className="accent-[#D4AF37]"
                  />
                </label>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onBackToMenu}
                className="px-4 py-3 rounded-2xl bg-[#1A1C20] text-[#F3E5AB] border border-[#D4AF37]/50 font-bold text-xs cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Çıkış</span>
              </button>
              <button
                type="button"
                data-start="true"
                onClick={() => startLevel(selectedLevel, selectedStageIdx)}
                className="flex-1 bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm py-3 rounded-2xl border-2 border-[#FFF8E7] shadow-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{currentStage.name} · Başlat</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {runState === 'paused' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-sm w-full text-center flex flex-col gap-3 shadow-2xl">
            <h2 className="text-xl font-black text-[#F3E5AB]">Koşu Duraklatıldı</h2>
            <button
              type="button"
              onClick={() => setRunState('playing')}
              className="py-3 rounded-2xl bg-[#D4AF37] text-[#121316] font-black text-sm cursor-pointer"
            >
              Devam Et
            </button>
            <button
              type="button"
              onClick={() => startLevel(selectedLevel, selectedStageIdx)}
              className="py-3 rounded-2xl bg-[#1B4D3E] text-[#F3E5AB] font-black text-sm cursor-pointer"
            >
              Yeniden Başla
            </button>
            <button
              type="button"
              onClick={handleSafeBack}
              className="py-3 rounded-2xl bg-[#1A1C20] text-slate-300 font-bold text-xs cursor-pointer"
            >
              Oyunlara Dön
            </button>
          </div>
        </div>
      )}

      {runState === 'gameover' && finishSummary && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div
            className={`bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-6 max-w-lg w-full text-center flex flex-col gap-3.5 shadow-2xl max-h-[92vh] overflow-y-auto transition-all duration-300 ${
              modalVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <div className="text-4xl">{finishSummary.won ? '👨‍👩‍👧‍👦🎉' : '🚑🏥'}</div>
            <h2 className="text-xl font-black text-[#F3E5AB]">{finishSummary.title}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{finishSummary.subtitle}</p>

            {/* Victory Dua & Good Word Card + Interactive Surprise Gift Box */}
            {finishSummary.won ? (
              <>
                <div className="bg-[#1B4D3E]/85 border border-[#D4AF37]/70 rounded-2xl p-3.5 text-left flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[#D4AF37] text-xs font-black">
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Günün Duası ve Güzel Sözü</span>
                    </span>
                    <span className="text-base">{activeDuaCard.arabicTitle}</span>
                  </div>
                  <p className="text-xs font-bold text-[#F3E5AB] leading-relaxed">
                    {activeDuaCard.turkishText}
                  </p>
                  <p className="text-[11px] text-emerald-200">{activeDuaCard.moral}</p>
                </div>

                {!giftOpened ? (
                  <button
                    type="button"
                    data-testid="saglik-open-gift-btn"
                    onClick={handleOpenSurpriseGift}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-[#D4AF37] to-amber-500 hover:brightness-105 text-[#121316] font-black text-sm flex items-center justify-center gap-2 cursor-pointer border-2 border-[#FFF8E7] shadow-xl transition"
                  >
                    <Gift className="w-5 h-5" />
                    <span>🎁 Sürpriz Hediye Kutusunu Aç! (+5 ⭐)</span>
                  </button>
                ) : (
                  <div className="bg-amber-950/80 border-2 border-amber-400 rounded-2xl p-3 flex items-center gap-3 text-left">
                    <div className="text-3xl">{giftOpened.icon}</div>
                    <div>
                      <div className="text-xs font-black text-amber-200 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Yeni Ödül Açıldı: {giftOpened.title}</span>
                      </div>
                      <div className="text-[11px] text-amber-100">{giftOpened.description}</div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-sky-950/80 border border-sky-400/60 rounded-2xl p-3.5 text-xs text-sky-100 leading-relaxed">
                🏥 <strong>Şifa Hastanesi Notu:</strong> Meyve, sebze, süt, bal ve bol su içerek enerjini tazeleyip yeniden koşabilirsin!
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/30">
              <div>
                <div className="text-[10px] text-slate-400 font-bold">PUAN</div>
                <div className="text-lg font-black text-[#F3E5AB] tabular-nums">{modalScore}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-bold">YILDIZ</div>
                <div className="text-lg font-black text-[#D4AF37] tabular-nums">+{modalStars} ⭐</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {canNext && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startLevel(selectedLevel + 1)}
                  className="w-full py-3 rounded-2xl bg-emerald-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{selectedLevel + 1}. Seviyeye Geç</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => startLevel(selectedLevel, selectedStageIdx)}
                className="flex-1 py-3 rounded-2xl bg-[#D4AF37] text-[#121316] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tekrar Koş</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunState('title');
                  setMenuTab('main');
                }}
                className="flex-1 py-3 rounded-2xl bg-[#1A1C20] text-slate-300 border border-slate-700 font-bold text-xs cursor-pointer"
              >
                Ana Menü
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
