import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  ShadowGenerator,
  GlowLayer,
  Matrix,
  MeshBuilder,
  StandardMaterial,
} from '@babylonjs/core';
import {
  QualityTier,
  QUALITY_PROFILES,
  CameraMode,
  GameRunState,
  detectOptimalQualityTier,
  clampDt,
  dampFactor,
  projectInputToWorldXZ,
  computeCompassYaw,
  cycleMenuIndex,
  raycastGroundPlaneXZ,
  stepClickToMoveXZ,
} from './gameLogic';
import {
  createMaterialPalette,
  createGuideArrowMesh,
  createSkyAndAtmosphere,
  spawnCelebrationBurst,
  AtmosphereTheme,
} from './lowPolyMeshes';
import { configureLocalAssetDecoders } from './modelLoader';
import {
  JoystickVector,
  isTouchOverlayVisible,
  stepSpecialCharge,
} from './hybridInputLogic';
import { HybridTouchControls } from '../components/HybridTouchControls';
import { arcadeSfx } from '../services/arcadeSfx';
import { sound } from '../services/soundService';
import { evaluateBackExitAttempt } from './hybridInputLogic';
import { useFullscreen } from '../utils/useFullscreen';
import { useExperimentalSensors } from '../utils/useExperimentalSensors';
import { useQualityProfile } from '../utils/useQualitySettings';
import {
  QUALITY_LEVEL_LIST,
  QualityPhysicsLevel,
  getActiveQualityProfile,
} from './qualitySettingsLogic';
import { storage } from '../services/storageService';
import {
  Play,
  Pause,
  RotateCcw,
  Camera,
  Volume2,
  VolumeX,
  ArrowLeft,
  SlidersHorizontal,
  Award,
  Compass,
  Crosshair,
  Gamepad2,
  Maximize2,
  Minimize2,
  Zap,
} from 'lucide-react';

export interface InputState {
  moveX: number; // world XZ projected X
  moveZ: number; // world XZ projected Z
  interactPressed: boolean;
  consumeInteract: () => boolean;
}

export interface SceneUpdateContext {
  scene: Scene;
  camera: ArcRotateCamera;
  shadowGenerator: ShadowGenerator | null;
  qualityTier: QualityTier;
  cameraMode: CameraMode;
  runState: GameRunState;
  input: InputState;
  dt: number;
  elapsedTime: number;
  setObjectiveText: (text: string) => void;
  setProgressBadge: (badge: string) => void;
  setCameraMode: (mode: CameraMode) => void;
  setHealth: (hp: number) => void;
  getHealth: () => number;
  damageHealth: (
    amount: number,
    bannerMsg?: string,
    defeatSummary?: { title: string; subtitle: string; stars?: number }
  ) => boolean;
  setLives: (lives: number) => void;
  getLives: () => number;
  triggerVictory: (summary: { title: string; subtitle: string; stars: number }) => void;
  triggerDefeat: (summary: { title: string; subtitle: string; stars?: number }) => void;
  triggerAlert: (msg: string) => void;
  triggerBurst: (pos: Vector3) => void;
  setInteractHint: (hint: string | null) => void;
  setGuideTarget: (playerPos: Vector3, targetPos: Vector3 | null) => void;
  desiredTarget: Vector3;
  desiredPlayerYaw: number;
}

export interface GameShell3DProps {
  gameId: string;
  title: string;
  subtitle: string;
  badgeEmoji: string;
  defaultCameraMode?: CameraMode;
  defaultCameraBeta?: number;
  defaultCameraRadius?: number;
  atmosphereTheme?: AtmosphereTheme;
  controlsHint?: string;
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  onSetupScene: (ctx: {
    scene: Scene;
    camera: ArcRotateCamera;
    shadowGenerator: ShadowGenerator | null;
    quality: (typeof QUALITY_PROFILES)['low'];
    onPointerAction: (callback: (meshName: string, pos: Vector3) => void) => void;
  }) => {
    update: (u: SceneUpdateContext) => void;
    reset?: () => void;
    dispose?: () => void;
  };
  extraHudSlot?: React.ReactNode;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  follow: 'Takip (3. Şahıs)',
  isometric: 'İzometrik',
  topdown: 'Üstten Bakış',
  cinematic: 'Sinematik',
};

const CAMERA_MODES: CameraMode[] = ['isometric', 'follow', 'topdown', 'cinematic'];

const ZERO_JOY: JoystickVector = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  magnitude: 0,
};

export const GameShell3D: React.FC<GameShell3DProps> = ({
  gameId,
  title,
  subtitle,
  badgeEmoji,
  defaultCameraMode = 'isometric',
  defaultCameraBeta,
  defaultCameraRadius,
  atmosphereTheme = 'desert',
  controlsHint = 'Ok Tuşları / WASD: Yürü · Boşluk/E: Etkileşim · Shift: Özel Güç · Fare: Kamera',
  onBackToMenu,
  onAddStars,
  onSetupScene,
  extraHudSlot,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [runState, setRunState] = useState<GameRunState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const globalQualityProfile = useQualityProfile();
  const [qualityTier, setQualityTier] = useState<QualityTier>(() => {
    const lv = getActiveQualityProfile().level;
    return lv <= 2 ? 'low' : lv === 3 ? 'medium' : 'high';
  });
  const [cameraMode, setCameraMode] = useState<CameraMode>(defaultCameraMode);
  const [objectiveText, setObjectiveText] = useState<string>(subtitle);
  const [progressBadge, setProgressBadge] = useState<string>('Hazır');
  const [interactHint, setInteractHint] = useState<string | null>(null);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [victoryInfo, setVictoryInfo] = useState<{
    won?: boolean;
    title: string;
    subtitle: string;
    stars: number;
  } | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [displayedStars, setDisplayedStars] = useState<number>(0);
  const victoryPendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFinishingRef = useRef<boolean>(false);
  const [showQualityMenu, setShowQualityMenu] = useState<boolean>(false);
  const [menuFocusIdx, setMenuFocusIdx] = useState<number>(0);
  const [specialCharge, setSpecialCharge] = useState<number>(45);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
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

  // Refs synced for the 60fps Babylon render loop (no React re-renders inside loop)
  const runStateRef = useRef<GameRunState>(runState);
  const cameraModeRef = useRef<CameraMode>(cameraMode);
  const qualityTierRef = useRef<QualityTier>(qualityTier);
  const onSetupSceneRef = useRef(onSetupScene);
  const onAddStarsRef = useRef(onAddStars);
  const onBackToMenuRef = useRef(onBackToMenu);
  const engineRef = useRef<Engine | null>(null);
  const cameraRef = useRef<ArcRotateCamera | null>(null);
  const glowRef = useRef<GlowLayer | null>(null);
  const menuFocusRef = useRef<number>(0);
  const specialChargeRef = useRef<number>(45);
  const specialBoostTimerRef = useRef<number>(0);
  const healthRef = useRef<number>(100);
  const livesRef = useRef<number>(3);
  const sceneControllerRef = useRef<{
    update: (u: SceneUpdateContext) => void;
    reset?: () => void;
    dispose?: () => void;
  } | null>(null);

  // Unified Input Refs
  const keysPressed = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<JoystickVector>(ZERO_JOY);
  const tapWalkRef = useRef<{ vx: number; vz: number; untilMs: number }>({
    vx: 0,
    vz: 0,
    untilMs: 0,
  });
  const clickTargetRef = useRef<{ x: number; z: number; startedAtMs: number } | null>(null);
  const pointerDownScreenRef = useRef<{ x: number; y: number; button: number } | null>(null);
  const interactEdge = useRef<boolean>(false);
  const specialEdge = useRef<boolean>(false);
  const backExitPendingUntilRef = useRef<number>(0);
  const pointerActionCb = useRef<((meshName: string, pos: Vector3) => void) | null>(null);

  const { isFullscreen, toggleFullscreen } = useFullscreen({
    targetRef: shellRef,
    activeGameFullscreenGuard: runState !== 'title',
    onBlockedBackAttempt: () => {
      setAlertBanner('🔒 Tam ekrandasınız! Çıkmak için sağ üstteki Tam Ekran tuşuna basın.');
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
      if (specialChargeRef.current >= 100) {
        specialEdge.current = true;
      } else {
        interactEdge.current = true;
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
      setAlertBanner(
        '🔒 Tam ekrandasınız! Tam ekrandan çıkmak için sağ üstteki Tam Ekran tuşuna basın (oyundan çıkmak için tekrar dokunun).'
      );
      return;
    }
    sound.stopAll();
    onBackToMenuRef.current();
  }, [isFullscreen]);

  useEffect(() => {
    onSetupSceneRef.current = onSetupScene;
  }, [onSetupScene]);

  useEffect(() => {
    onAddStarsRef.current = onAddStars;
  }, [onAddStars]);

  useEffect(() => {
    onBackToMenuRef.current = onBackToMenu;
  }, [onBackToMenu]);

  useEffect(() => {
    if (runState === 'gameover' && victoryInfo) {
      setModalVisible(false);
      setDisplayedStars(0);
      const t = window.setTimeout(() => setModalVisible(true), 24);
      const countTimer = window.setInterval(() => {
        setDisplayedStars((prev) =>
          prev < victoryInfo.stars
            ? Math.min(victoryInfo.stars, prev + Math.max(1, Math.ceil(victoryInfo.stars / 15)))
            : victoryInfo.stars
        );
      }, 36);
      return () => {
        window.clearTimeout(t);
        window.clearInterval(countTimer);
      };
    } else {
      setModalVisible(false);
    }
  }, [runState, victoryInfo]);

  useEffect(() => {
    runStateRef.current = runState;
    document.body.dataset.state = runState;
    if (runState === 'playing' && !isMuted) {
      arcadeSfx.startGameMusic(gameId);
    } else {
      arcadeSfx.stopAmbientMusic();
    }
    if (runState !== 'playing') {
      joyVecRef.current = ZERO_JOY;
      tapWalkRef.current = { vx: 0, vz: 0, untilMs: 0 };
      clickTargetRef.current = null;
      keysPressed.current.clear();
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

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    const lv = globalQualityProfile.level;
    const mapped: QualityTier = lv <= 2 ? 'low' : lv === 3 ? 'medium' : 'high';
    setQualityTier(mapped);
    qualityTierRef.current = mapped;
    const eng = engineRef.current;
    if (eng) {
      eng.setHardwareScalingLevel(globalQualityProfile.babylonHardwareScale);
    }
    if (glowRef.current) {
      glowRef.current.isEnabled = lv >= 3;
    }
  }, [globalQualityProfile]);

  useEffect(() => {
    qualityTierRef.current = qualityTier;
    const eng = engineRef.current;
    if (eng) {
      const prof = QUALITY_PROFILES[qualityTier];
      eng.setHardwareScalingLevel(
        Math.min(prof.hardwareScalingLevel, globalQualityProfile.babylonHardwareScale)
      );
    }
    if (glowRef.current) {
      glowRef.current.isEnabled = QUALITY_PROFILES[qualityTier].glowEnabled;
    }
  }, [qualityTier, globalQualityProfile.babylonHardwareScale]);

  const handleStartGame = useCallback(() => {
    sound.warmup();
    arcadeSfx.warmup();
    joyVecRef.current = ZERO_JOY;
    tapWalkRef.current = { vx: 0, vz: 0, untilMs: 0 };
    clickTargetRef.current = null;
    interactEdge.current = false;
    specialEdge.current = false;
    if (victoryPendingTimerRef.current) {
      clearTimeout(victoryPendingTimerRef.current);
      victoryPendingTimerRef.current = null;
    }
    isFinishingRef.current = false;
    backExitPendingUntilRef.current = 0;
    healthRef.current = 100;
    livesRef.current = 3;
    setHealth(100);
    setLives(3);
    setVictoryInfo(null);
    setRunState('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
  }, []);

  const handleRestartGame = useCallback(() => {
    keysPressed.current.clear();
    joyVecRef.current = ZERO_JOY;
    clickTargetRef.current = null;
    interactEdge.current = false;
    specialEdge.current = false;
    if (victoryPendingTimerRef.current) {
      clearTimeout(victoryPendingTimerRef.current);
      victoryPendingTimerRef.current = null;
    }
    isFinishingRef.current = false;
    specialChargeRef.current = 45;
    specialBoostTimerRef.current = 0;
    healthRef.current = 100;
    livesRef.current = 3;
    setHealth(100);
    setLives(3);
    setSpecialCharge(45);
    setVictoryInfo(null);
    setAlertBanner(null);
    sceneControllerRef.current?.reset?.();
    setRunState('playing');
    canvasRef.current?.focus();
  }, []);

  const resetCameraView = useCallback(() => {
    const cam = cameraRef.current;
    if (!cam) return;
    cam.alpha = cameraModeRef.current === 'isometric' ? -Math.PI * 0.62 : -Math.PI / 2;
    cam.beta =
      cameraModeRef.current === 'topdown'
        ? 0.42
        : defaultCameraBeta ?? (cameraModeRef.current === 'follow' ? 1.12 : 0.94);
  }, [defaultCameraBeta]);

  const cycleCameraMode = useCallback(() => {
    setCameraMode((prev) => {
      const idx = CAMERA_MODES.indexOf(prev);
      return CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    });
  }, []);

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

  // Unified Keyboard Navigation & Auto-Hide Touch Detection
  useEffect(() => {
    const onTouchStart = () => {
      setIsTouchDevice(true);
      setLastInputWasKeyboard(false);
    };
    window.addEventListener('touchstart', onTouchStart, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const isArrow = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k);
      if (isArrow || ['w', 'a', 's', 'd', ' ', 'e', 'shift'].includes(k)) {
        setLastInputWasKeyboard(true);
      }

      if (runStateRef.current === 'title') {
        if (isArrow || e.key === 'Enter' || e.key === ' ' || ['w', 'a', 's', 'd'].includes(k)) {
          e.preventDefault();
          handleStartGame();
          if (isArrow || ['w', 'a', 's', 'd'].includes(k)) {
            keysPressed.current.add(k);
          }
          return;
        }
      }

      if (runStateRef.current === 'paused') {
        if (k === 'arrowdown' || k === 'arrowright' || k === 's') {
          e.preventDefault();
          const next = cycleMenuIndex(menuFocusRef.current, 1, 3);
          menuFocusRef.current = next;
          setMenuFocusIdx(next);
          return;
        }
        if (k === 'arrowup' || k === 'arrowleft' || k === 'w') {
          e.preventDefault();
          const next = cycleMenuIndex(menuFocusRef.current, -1, 3);
          menuFocusRef.current = next;
          setMenuFocusIdx(next);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (menuFocusRef.current === 0) setRunState('playing');
          else if (menuFocusRef.current === 1) handleRestartGame();
          else {
            sound.stopAll();
            onBackToMenuRef.current();
          }
          return;
        }
      }

      if (runStateRef.current === 'gameover') {
        if (isArrow || ['a', 'd', 'w', 's'].includes(k)) {
          e.preventDefault();
          const delta = k === 'arrowleft' || k === 'arrowup' || k === 'a' || k === 'w' ? -1 : 1;
          const next = cycleMenuIndex(menuFocusRef.current, delta, 2);
          menuFocusRef.current = next;
          setMenuFocusIdx(next);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (menuFocusRef.current === 0) handleRestartGame();
          else {
            sound.stopAll();
            onBackToMenuRef.current();
          }
          return;
        }
      }

      if (e.key === 'Escape' || k === 'p') {
        e.preventDefault();
        if (runStateRef.current === 'playing') {
          setRunState('paused');
        } else if (runStateRef.current === 'paused') {
          setRunState('playing');
        }
        return;
      }

      if (k === 'm') {
        toggleMute();
        return;
      }
      if (k === 'c') {
        cycleCameraMode();
        return;
      }
      if (k === 'r') {
        resetCameraView();
        return;
      }

      if (isArrow || k === ' ') {
        if (runStateRef.current === 'playing') {
          e.preventDefault();
        }
      }

      if ((k === 'e' || k === ' ' || k === 'enter') && !e.repeat && runStateRef.current === 'playing') {
        interactEdge.current = true;
      }
      if (k === 'shift' && !e.repeat && runStateRef.current === 'playing') {
        specialEdge.current = true;
      }

      keysPressed.current.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key.toLowerCase());
    };

    const clearInputs = () => {
      keysPressed.current.clear();
      joyVecRef.current = ZERO_JOY;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [
    handleStartGame,
    handleRestartGame,
    cycleCameraMode,
    resetCameraView,
    toggleMute,
  ]);

  // Mount Babylon.js Engine & Scene once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    configureLocalAssetDecoders('./');

    const engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    engineRef.current = engine;

    // Detect GPU/Software WebGL renderer & hardware concurrency for automatic quality tier
    let rendererStr = '';
    try {
      const gl = (engine as any)._gl as WebGLRenderingContext | undefined;
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        rendererStr = dbg
          ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : String(gl.getParameter(gl.RENDERER));
      }
    } catch {
      // ignore
    }

    const detectedTier = detectOptimalQualityTier({
      isMobileUserAgent: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent),
      hardwareConcurrency: navigator.hardwareConcurrency || 4,
      deviceMemoryGb: (navigator as any).deviceMemory || 4,
      rendererString: rendererStr,
    });
    setQualityTier(detectedTier);
    qualityTierRef.current = detectedTier;
    const profile = QUALITY_PROFILES[detectedTier];
    engine.setHardwareScalingLevel(profile.hardwareScalingLevel);

    const scene = new Scene(engine);
    const isStarry = atmosphereTheme === 'starry';
    const isSunset = atmosphereTheme === 'sunset';
    const isMosqueOrGorge = atmosphereTheme === 'mosque' || atmosphereTheme === 'gorge';

    const fogRgb = isStarry
      ? new Color3(0.14, 0.19, 0.30)
      : isSunset
      ? new Color3(0.62, 0.45, 0.36)
      : isMosqueOrGorge
      ? new Color3(0.56, 0.64, 0.62)
      : new Color3(0.76, 0.66, 0.50);

    scene.clearColor = new Color4(fogRgb.r, fogRgb.g, fogRgb.b, 1.0);
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = fogRgb;
    scene.fogDensity = detectedTier === 'low' ? 0.0075 : 0.0055;

    const hemi = new HemisphericLight('hemi_sky', new Vector3(0.2, 1, 0.1), scene);
    hemi.intensity = isStarry ? 0.44 : 0.56;
    hemi.diffuse = isStarry
      ? new Color3(0.72, 0.80, 0.96)
      : isSunset
      ? new Color3(0.95, 0.84, 0.72)
      : new Color3(0.92, 0.90, 0.84);
    hemi.groundColor = isStarry
      ? new Color3(0.16, 0.20, 0.30)
      : new Color3(0.52, 0.42, 0.30);

    const sun = new DirectionalLight('sun_key', new Vector3(-0.55, -1, 0.45), scene);
    sun.position = new Vector3(25, 42, -22);
    sun.intensity = isStarry ? 0.65 : 0.86;
    sun.diffuse = isStarry
      ? new Color3(0.78, 0.84, 1.0)
      : isSunset
      ? new Color3(0.98, 0.78, 0.58)
      : new Color3(0.98, 0.91, 0.78);

    // Subtle cool sky rim fill so shadows stay crisp without washing out colors
    const fillLight = new DirectionalLight('sky_fill', new Vector3(0.6, -0.6, -0.5), scene);
    fillLight.intensity = 0.20;
    fillLight.diffuse = new Color3(0.70, 0.82, 0.94);

    let shadowGenerator: ShadowGenerator | null = null;
    if (profile.shadowsEnabled) {
      shadowGenerator = new ShadowGenerator(profile.shadowMapSize, sun);
      shadowGenerator.useBlurExponentialShadowMap = true;
      shadowGenerator.blurKernel = 8;
    }

    if (profile.glowEnabled) {
      const glow = new GlowLayer('scene_glow', scene, { mainTextureFixedSize: 256 });
      glow.intensity = isStarry ? 0.34 : 0.22;
      glowRef.current = glow;
    }

    // Smooth Multi-Angle ArcRotateCamera (with keyboard input detached so Arrow keys never spin the camera!)
    const initAlpha = defaultCameraMode === 'isometric' ? -Math.PI * 0.62 : -Math.PI / 2;
    const initBeta = defaultCameraBeta ?? (defaultCameraMode === 'follow' ? 1.12 : 0.92);
    const initRadius = defaultCameraRadius ?? (defaultCameraMode === 'follow' ? 16 : 20);
    const camera = new ArcRotateCamera(
      'main_cam',
      initAlpha,
      initBeta,
      initRadius,
      new Vector3(0, 1.2, 0),
      scene
    );
    camera.attachControl(canvas, true);
    camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = Math.PI / 2.06;
    camera.lowerRadiusLimit = 7.5;
    camera.upperRadiusLimit = 38;
    camera.inertia = 0.72;
    camera.angularSensibilityX = 420;
    camera.angularSensibilityY = 520;
    camera.wheelPrecision = 20;
    camera.panningSensibility = 0;
    cameraRef.current = camera;

    // Shared Atmospheric Sky Dome, Horizon Ridges & 3D Floating Guide Arrow
    createSkyAndAtmosphere(scene, atmosphereTheme);
    const guidePalette = createMaterialPalette(scene);
    const guideArrow = createGuideArrowMesh(scene, guidePalette);
    guideArrow.setEnabled(false);

    // Age-of-Empires Style Ground Click Destination Marker Ring
    const clickDestRing = MeshBuilder.CreateTorus(
      'aoe_click_dest_ring',
      { diameter: 1.55, thickness: 0.11, tessellation: 28 },
      scene
    );
    const ringMat = new StandardMaterial('aoe_click_dest_mat', scene);
    ringMat.diffuseColor = new Color3(0.96, 0.80, 0.24);
    ringMat.emissiveColor = new Color3(0.85, 0.65, 0.14);
    clickDestRing.material = ringMat;
    clickDestRing.position.y = 0.08;
    clickDestRing.isPickable = false;
    clickDestRing.setEnabled(false);

    const controller = onSetupSceneRef.current({
      scene,
      camera,
      shadowGenerator,
      quality: profile,
      onPointerAction: (cb) => {
        pointerActionCb.current = cb;
      },
    });
    sceneControllerRef.current = controller;

    // Locate player root TransformNode so click-to-move walks to exact ground coordinates
    const heroNode =
      scene.transformNodes.find(
        (n) =>
          n.name.includes('player') &&
          !n.name.includes('_body_group') &&
          !n.name.includes('shadow')
      ) || null;

    // Mouse/Touch Drag -> Free Camera Look | Clean Click/Tap -> Age-of-Empires Ground Walk or Prop Interact
    scene.onPointerObservable.add((pointerInfo) => {
      if (pointerInfo.type === 1 /* POINTERDOWN */) {
        const ev = pointerInfo.event as PointerEvent | undefined;
        pointerDownScreenRef.current = {
          x: scene.pointerX,
          y: scene.pointerY,
          button: ev?.button ?? 0,
        };
        return;
      }

      if (pointerInfo.type === 2 /* POINTERUP */ && runStateRef.current === 'playing') {
        const down = pointerDownScreenRef.current;
        pointerDownScreenRef.current = null;
        const dragDist = down
          ? Math.hypot(scene.pointerX - down.x, scene.pointerY - down.y)
          : 0;
        if (dragDist > 7) {
          // User dragged mouse to rotate camera left/right
          return;
        }

        if (down && down.button === 2) {
          interactEdge.current = true;
          return;
        }

        const pick = scene.pick(scene.pointerX, scene.pointerY);
        if (pick?.hit && pick.pickedMesh && pointerActionCb.current) {
          pointerActionCb.current(pick.pickedMesh.name, pick.pickedPoint || Vector3.Zero());
        }

        const ray = scene.createPickingRay(scene.pointerX, scene.pointerY, Matrix.Identity(), camera);
        const groundHit = raycastGroundPlaneXZ(ray.origin, ray.direction, 44);
        if (groundHit) {
          const isGroundMesh =
            !pick?.hit ||
            !pick.pickedMesh ||
            /ground|floor|sand|terrain|courtyard|path|carpet|sky|grass|dune|water/i.test(
              pick.pickedMesh.name
            );
          const distFromHero = heroNode
            ? Math.hypot(groundHit.x - heroNode.position.x, groundHit.z - heroNode.position.z)
            : 99;
          if (isGroundMesh || distFromHero > 2.5) {
            clickTargetRef.current = {
              x: groundHit.x,
              z: groundHit.z,
              startedAtMs: performance.now(),
            };
            clickDestRing.position.set(groundHit.x, 0.08, groundHit.z);
            clickDestRing.setEnabled(true);
          }
        }
      }
    });

    let lastMs = performance.now();
    let elapsed = 0;
    let alertTimer: ReturnType<typeof setTimeout> | null = null;
    const camGoalTarget = new Vector3(0, 1.2, 0);
    let lastHudText = '';
    let lastProgress = '';
    let lastHint: string | null = null;
    let guideActiveThisFrame = false;

    const inputHub: InputState = {
      moveX: 0,
      moveZ: 0,
      interactPressed: false,
      consumeInteract: () => {
        if (interactEdge.current) {
          interactEdge.current = false;
          return true;
        }
        return false;
      },
    };

    engine.runRenderLoop(() => {
      const now = performance.now();
      const rawDt = (now - lastMs) / 1000;
      lastMs = now;
      const dt = clampDt(rawDt);

      if (runStateRef.current === 'playing') {
        elapsed += dt;
      }

      // 1. Collect raw screen-space input from Keyboard + Analog Virtual Joystick + Tap-to-Walk + Experimental Gyro
      const kp = keysPressed.current;
      const hasDirectControl =
        Math.abs(joyVecRef.current.x) > 0.02 ||
        Math.abs(joyVecRef.current.y) > 0.02 ||
        kp.size > 0;
      if (hasDirectControl) {
        tapWalkRef.current.untilMs = 0;
        clickTargetRef.current = null;
        clickDestRing.setEnabled(false);
      }
      const tapActive = performance.now() < tapWalkRef.current.untilMs;
      let rawMx = joyVecRef.current.x + (tapActive ? tapWalkRef.current.vx : 0) + gyroVecRef.current.x;
      // Note: screen joystick up is negative Y, forward world Z expects positive moveZ
      let rawMz = -joyVecRef.current.y + (tapActive ? tapWalkRef.current.vz : 0) - gyroVecRef.current.y;
      if (kp.has('a') || kp.has('arrowleft')) rawMx -= 1;
      if (kp.has('d') || kp.has('arrowright')) rawMx += 1;
      if (kp.has('w') || kp.has('arrowup')) rawMz += 1;
      if (kp.has('s') || kp.has('arrowdown')) rawMz -= 1;

      const len = Math.sqrt(rawMx * rawMx + rawMz * rawMz);
      if (len > 1) {
        rawMx /= len;
        rawMz /= len;
      }

      // Passive special power build while exploring + Nur Blessing speed burst
      if (runStateRef.current === 'playing') {
        const moving = len > 0.1 || Boolean(clickTargetRef.current);
        const nextSp = stepSpecialCharge(
          specialChargeRef.current,
          dt * (moving ? 9.5 : 3.5)
        );
        if (Math.floor(nextSp) !== Math.floor(specialChargeRef.current)) {
          setSpecialCharge(Math.floor(nextSp));
        }
        specialChargeRef.current = nextSp;

        if (specialEdge.current) {
          specialEdge.current = false;
          if (specialChargeRef.current >= 100) {
            specialChargeRef.current = 0;
            setSpecialCharge(0);
            specialBoostTimerRef.current = 4.2;
            arcadeSfx.playSpecialPower();
            setAlertBanner('✨ Kervan Nuru Aktif! Hız ve Bereket Dalgası!');
            if (alertTimer) clearTimeout(alertTimer);
            alertTimer = setTimeout(() => setAlertBanner(null), 2600);
            spawnCelebrationBurst(camera.target.clone(), scene, guidePalette);
          }
        }
        if (specialBoostTimerRef.current > 0) {
          specialBoostTimerRef.current = Math.max(0, specialBoostTimerRef.current - dt);
        }
      }

      // 2. Project screen-space input OR walk directly toward Age-of-Empires ground click target
      const speedMul = specialBoostTimerRef.current > 0 ? 1.45 : 1.0;
      if (clickTargetRef.current && heroNode && runStateRef.current === 'playing') {
        const walk = stepClickToMoveXZ(
          { x: heroNode.position.x, z: heroNode.position.z },
          clickTargetRef.current,
          0.55
        );
        const timedOut = performance.now() - clickTargetRef.current.startedAtMs > 6500;
        if (walk.arrived || timedOut) {
          clickTargetRef.current = null;
          clickDestRing.setEnabled(false);
          inputHub.moveX = 0;
          inputHub.moveZ = 0;
        } else {
          inputHub.moveX = walk.moveX * speedMul;
          inputHub.moveZ = walk.moveZ * speedMul;
          clickDestRing.scaling.setAll(1 + Math.sin(elapsed * 7) * 0.14);
          clickDestRing.rotation.y += dt * 2.2;
        }
      } else {
        if (clickDestRing.isEnabled()) {
          clickDestRing.setEnabled(false);
        }
        const worldMove = projectInputToWorldXZ(rawMx * speedMul, rawMz * speedMul, camera.alpha);
        inputHub.moveX = worldMove.x;
        inputHub.moveZ = worldMove.z;
      }
      inputHub.interactPressed = interactEdge.current;

      guideActiveThisFrame = false;

      const ctx: SceneUpdateContext = {
        scene,
        camera,
        shadowGenerator,
        qualityTier: qualityTierRef.current,
        cameraMode: cameraModeRef.current,
        runState: runStateRef.current,
        input: inputHub,
        dt: runStateRef.current === 'playing' ? dt : dt * 0.4,
        elapsedTime: elapsed,
        desiredTarget: camGoalTarget.clone(),
        desiredPlayerYaw: 0,
        setObjectiveText: (txt) => {
          if (txt !== lastHudText) {
            lastHudText = txt;
            setObjectiveText(txt);
          }
        },
        setProgressBadge: (b) => {
          if (b !== lastProgress) {
            lastProgress = b;
            setProgressBadge(b);
          }
        },
        setCameraMode: (m) => {
          if (m !== cameraModeRef.current) {
            cameraModeRef.current = m;
            setCameraMode(m);
          }
        },
        setHealth: (hp) => {
          const clamped = Math.max(0, Math.min(100, hp));
          if (clamped !== healthRef.current) {
            healthRef.current = clamped;
            setHealth(clamped);
          }
        },
        getHealth: () => healthRef.current,
        setLives: (lv) => {
          const clamped = Math.max(0, Math.min(3, lv));
          if (clamped !== livesRef.current) {
            livesRef.current = clamped;
            setLives(clamped);
          }
        },
        getLives: () => livesRef.current,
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
              isFinishingRef.current = true;
              arcadeSfx.playSoftRest();
              setVictoryInfo({
                won: false,
                title: defeatSummary?.title || 'Dinlenme Molası',
                subtitle:
                  defeatSummary?.subtitle ||
                  'Tüm canlar dinlenmeye alındı. Tekrar deneyerek macerayı tamamlayabilirsin!',
                stars: defeatSummary?.stars ?? 2,
              });
              victoryPendingTimerRef.current = setTimeout(() => {
                victoryPendingTimerRef.current = null;
                setRunState('gameover');
              }, 520);
              return true;
            }
            healthRef.current = 100;
            setHealth(100);
            setAlertBanner(bannerMsg || `💔 1 Can Eksildi! Kalan Can: ${nextLives}`);
            if (alertTimer) clearTimeout(alertTimer);
            alertTimer = setTimeout(() => setAlertBanner(null), 2400);
            return false;
          }
          healthRef.current = nextHp;
          setHealth(nextHp);
          if (bannerMsg) {
            setAlertBanner(bannerMsg);
            if (alertTimer) clearTimeout(alertTimer);
            alertTimer = setTimeout(() => setAlertBanner(null), 2000);
          }
          return false;
        },
        setInteractHint: (h) => {
          if (h !== lastHint) {
            lastHint = h;
            setInteractHint(h);
          }
        },
        setGuideTarget: (playerPos, targetPos) => {
          if (!targetPos || runStateRef.current !== 'playing') {
            guideArrow.setEnabled(false);
            return;
          }
          const compass = computeCompassYaw(
            { x: playerPos.x, z: playerPos.z },
            { x: targetPos.x, z: targetPos.z }
          );
          if (compass.distance <= 2.4) {
            guideArrow.setEnabled(false);
            return;
          }
          guideActiveThisFrame = true;
          guideArrow.setEnabled(true);
          const offsetR = 1.65;
          guideArrow.position.set(
            playerPos.x + Math.sin(compass.yaw) * offsetR,
            2.35 + Math.sin(elapsed * 4.5) * 0.14,
            playerPos.z + Math.cos(compass.yaw) * offsetR
          );
          guideArrow.rotation.y = compass.yaw;
        },
        triggerAlert: (msg) => {
          setAlertBanner(msg);
          if (alertTimer) clearTimeout(alertTimer);
          alertTimer = setTimeout(() => setAlertBanner(null), 2600);
        },
        triggerBurst: (pos) => {
          spawnCelebrationBurst(pos, scene, guidePalette);
        },
        triggerVictory: (summary) => {
          if (runStateRef.current !== 'gameover' && !isFinishingRef.current) {
            isFinishingRef.current = true;
            setVictoryInfo({ ...summary, won: true });
            arcadeSfx.playVictoryFanfare();
            onAddStarsRef.current(summary.stars);
            victoryPendingTimerRef.current = setTimeout(() => {
              victoryPendingTimerRef.current = null;
              setRunState('gameover');
            }, 400);
          }
        },
        triggerDefeat: (summary) => {
          if (runStateRef.current !== 'gameover' && !isFinishingRef.current) {
            isFinishingRef.current = true;
            setVictoryInfo({ ...summary, stars: summary.stars ?? 2, won: false });
            arcadeSfx.playSoftRest();
            victoryPendingTimerRef.current = setTimeout(() => {
              victoryPendingTimerRef.current = null;
              setRunState('gameover');
            }, 520);
          }
        },
      };

      controller.update(ctx);
      if (!guideActiveThisFrame && guideArrow.isEnabled()) {
        guideArrow.setEnabled(false);
      }

      // 3. Smooth Camera Framing per Mode & Portrait Adaptation
      const damp = dampFactor(6.0, dt);
      const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
      const portraitZoomBoost = aspect < 0.85 ? 1.38 : 1.0;

      if (runStateRef.current === 'title') {
        camera.alpha += dt * 0.16;
        camera.beta += ((defaultCameraBeta ?? 1.08) - camera.beta) * damp;
        camera.radius += (((defaultCameraRadius ? defaultCameraRadius + 3 : 23)) * portraitZoomBoost - camera.radius) * damp;
        camera.target = Vector3.Lerp(camera.target, ctx.desiredTarget, damp);
      } else {
        camera.target = Vector3.Lerp(camera.target, ctx.desiredTarget, damp);
        const mode = cameraModeRef.current;
        if (mode === 'isometric') {
          camera.beta += (0.92 - camera.beta) * damp;
          camera.radius += (21 * portraitZoomBoost - camera.radius) * damp;
        } else if (mode === 'topdown') {
          camera.beta += (0.42 - camera.beta) * damp;
          camera.radius += (24 * portraitZoomBoost - camera.radius) * damp;
        } else if (mode === 'cinematic') {
          camera.beta += (1.24 - camera.beta) * damp;
          camera.radius += (13.5 * portraitZoomBoost - camera.radius) * damp;
        } else {
          // follow 3rd-person: keep horizontal alpha free for mouse camera look left/right
          const targetBeta = defaultCameraBeta ?? 1.04;
          const targetRadius = defaultCameraRadius ?? 16.5;
          camera.beta += (targetBeta - camera.beta) * damp * 0.65;
          camera.radius += (targetRadius * portraitZoomBoost - camera.radius) * damp;
        }
      }

      scene.render();
    });

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (alertTimer) clearTimeout(alertTimer);
      if (victoryPendingTimerRef.current) clearTimeout(victoryPendingTimerRef.current);
      controller.dispose?.();
      scene.dispose();
      engine.dispose();
      engineRef.current = null;
      cameraRef.current = null;
      glowRef.current = null;
      delete document.body.dataset.state;
    };
  }, [gameId]);

  return (
    <div
      ref={shellRef}
      className="fixed inset-0 z-50 bg-[#121316] select-none overflow-hidden"
      data-testid={`game-shell-${gameId}`}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
    >
      {/* Dedicated WebGL Canvas Container */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label={`${title} 3D Oyun Alanı`}
        data-testid="babylon-canvas"
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full block outline-none touch-none"
      />

      {/* Full-Viewport Pointer-Pass-Through HUD Layer */}
      <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
        {/* TOP HUD CLUSTER */}
        {runState === 'playing' && (
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            {/* Top-Left: Back & Live Objective */}
            <div className="pointer-events-auto flex-1 min-w-0 flex flex-col gap-1.5 max-w-[208px] sm:max-w-md">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  data-testid="3d-exit-btn"
                  onClick={handleSafeBackExit}
                  aria-label="Ana Menüye Dön"
                  className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37] px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black flex items-center gap-1 shadow-lg cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Çıkış</span>
                </button>
                <div
                  data-testid="3d-lives"
                  className="bg-[#121316]/90 border border-[#D4AF37]/60 px-2 py-1.5 rounded-xl flex items-center gap-0.5 text-xs shadow-lg shrink-0"
                  title="Canlar (3 Can Hakkı)"
                >
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={idx < lives ? 'opacity-100' : 'opacity-25 grayscale'}
                    >
                      🌙
                    </span>
                  ))}
                </div>
                <div
                  data-testid="3d-health-bar"
                  className="bg-[#121316]/90 border border-[#D4AF37]/60 px-2 py-1.5 rounded-xl flex items-center gap-1.5 shadow-lg shrink-0"
                  title={`Sağlık: %${Math.round(health)}`}
                >
                  <span className="text-xs">❤️</span>
                  <div className="w-12 sm:w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
                      className={`h-full transition-all duration-150 ${
                        health > 55 ? 'bg-emerald-400' : health > 28 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                    />
                  </div>
                </div>
                <div
                  className="bg-[#1B4D3E]/95 text-[#F3E5AB] border border-[#D4AF37] px-2 sm:px-3 py-1.5 rounded-xl text-[10.5px] sm:text-xs font-black shadow-lg tabular-nums whitespace-nowrap"
                  data-testid="hud-progress"
                >
                  {badgeEmoji} {progressBadge}
                </div>
              </div>

              <div
                className="bg-[#121316]/88 text-[#FAF7F0] border border-[#D4AF37]/60 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold shadow-lg leading-snug"
                data-testid="hud-objective"
              >
                {objectiveText}
              </div>
            </div>

            {/* Top-Right: Special Power Meter, Touch Toggle, Camera, Reset Angle, Quality, Mute, Pause */}
            <div className="pointer-events-auto shrink-0 flex items-center gap-1 sm:gap-1.5 relative">
              <div
                className="hidden sm:flex items-center gap-1.5 bg-[#121316]/90 border border-[#D4AF37]/60 px-2.5 py-1.5 rounded-xl shadow-lg"
                title="Özel Güç: Kervan Nuru [Shift]"
              >
                <Zap
                  className={`w-3.5 h-3.5 ${
                    specialCharge >= 100 ? 'text-amber-300 fill-amber-300' : 'text-[#D4AF37]'
                  }`}
                />
                <div className="w-14 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, specialCharge)}%` }}
                    className={`h-full transition-all duration-150 ${
                      specialCharge >= 100 ? 'bg-amber-300' : 'bg-[#D4AF37]'
                    }`}
                  />
                </div>
              </div>

              <button
                type="button"
                tabIndex={-1}
                data-testid="toggle-touch-controls"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setManualTouchOverride((prev) =>
                    prev === null ? !showTouchControls : !prev
                  );
                }}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-[11px] font-black flex items-center gap-1 shadow-lg cursor-pointer ${
                  showTouchControls
                    ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB]'
                    : 'bg-[#121316]/90 border-[#D4AF37]/70 text-[#F3E5AB] hover:bg-[#1B4D3E]'
                }`}
                title="Dokunmatik Joystick / Butonları Göster-Gizle"
                aria-label="Dokunmatik Kumanda"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="hidden lg:inline">Kumanda</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  cycleCameraMode();
                }}
                className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5 shadow-lg cursor-pointer"
                title="Kamera Açısını Değiştir [C]"
                aria-label="Kamera Açısını Değiştir"
              >
                <Camera className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="hidden sm:inline">{CAMERA_LABELS[cameraMode]}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  resetCameraView();
                }}
                className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 p-1.5 sm:p-2 rounded-xl shadow-lg cursor-pointer"
                title="Kamerayı Merkeze Hizala [R]"
                aria-label="Kamerayı Hizala"
              >
                <Crosshair className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D4AF37]" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowQualityMenu((v) => !v);
                }}
                className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 shadow-lg cursor-pointer"
                title="Grafik Kalitesi"
                aria-label="Grafik Kalitesi"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="hidden md:inline uppercase">{qualityTier}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 p-1.5 sm:p-2 rounded-xl shadow-lg cursor-pointer"
                title="Sesi Aç/Kapat [M]"
                aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D4AF37]" />
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setRunState('paused');
                }}
                className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 p-1.5 sm:p-2 rounded-xl shadow-lg cursor-pointer"
                title="Duraklat [Esc / P]"
                aria-label="Oyunu Duraklat"
              >
                <Pause className="w-4 h-4 text-[#D4AF37]" />
              </button>

              {(gyroscopeEnabled || shakeEnabled) && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="3d-sensor-calibrate"
                  onClick={async (e) => {
                    e.currentTarget.blur();
                    if (needsSensorPerm) await requestSensorPermission();
                    calibrateGyro();
                    setAlertBanner('🧭 Sensör merkezi sıfırlandı!');
                  }}
                  className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-amber-300 border border-amber-400/70 p-1.5 sm:p-2 rounded-xl shadow-lg cursor-pointer"
                  title="Jiroskop Merkezini Sıfırla"
                  aria-label="Jiroskop Kalibre Et"
                >
                  <Compass className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                data-testid="3d-fullscreen-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleFullscreen();
                }}
                className={`p-1.5 sm:p-2 rounded-xl border shadow-lg cursor-pointer transition ${
                  isFullscreen
                    ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                    : 'bg-[#121316]/90 hover:bg-[#1B4D3E] border-[#D4AF37]/70 text-[#F3E5AB]'
                }`}
                title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
                aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-[#D4AF37]" />
                )}
              </button>

              {showQualityMenu && (
                <div className="absolute right-0 top-11 bg-[#121316] border-2 border-[#D4AF37] rounded-2xl p-2 shadow-2xl w-56 z-30 flex flex-col gap-1">
                  <span className="text-[10px] font-black text-[#D4AF37] px-2 py-1 uppercase">
                    Grafik, Eklem & Fizik (1-5)
                  </span>
                  {QUALITY_LEVEL_LIST.map((qp) => (
                    <button
                      key={qp.level}
                      type="button"
                      onClick={() => {
                        const prev = storage.getSettings();
                        storage.saveSettings({
                          ...prev,
                          grafik_fizik_kalitesi: qp.level as QualityPhysicsLevel,
                        });
                        setShowQualityMenu(false);
                      }}
                      className={`text-left text-xs font-bold px-3 py-2 rounded-xl cursor-pointer ${
                        globalQualityProfile.level === qp.level
                          ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]'
                          : 'text-slate-300 hover:bg-[#1A1C20]'
                      }`}
                    >
                      {qp.level}. {qp.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Alert / Toast Banner */}
        {alertBanner && (runState === 'playing' || runState === 'paused') && (
          <div
            data-testid="3d-banner"
            className="self-center bg-[#9F1239]/95 border-2 border-[#F43F5E] text-white px-5 py-2 rounded-2xl text-xs sm:text-sm font-black shadow-2xl z-[60] max-w-[90%] text-center"
          >
            {alertBanner}
          </div>
        )}

        {runState === 'playing' && extraHudSlot && (
          <div className="self-center pointer-events-auto">{extraHudSlot}</div>
        )}

        {/* Bottom Center Hint (clean desktop indicator when touch UI hidden) */}
        {runState === 'playing' && (
          <div className="flex flex-col items-center gap-1.5 mb-1">
            {interactHint && (
              <div className="bg-[#1B4D3E]/95 text-[#F3E5AB] border border-[#D4AF37] px-4 py-1.5 rounded-full text-xs font-black shadow-lg">
                ✨ {interactHint}
              </div>
            )}
            {!showTouchControls && (
              <span className="hidden md:inline text-[11px] font-bold text-[#F3E5AB]/90 bg-[#121316]/80 px-3.5 py-1 rounded-full border border-[#D4AF37]/30">
                {controlsHint}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hybrid Touch Joystick (Left) & Curved Action + Special Power (Right) */}
      <HybridTouchControls
        visible={showTouchControls}
        resetKey={runState}
        actionLabel="Etkileşim"
        specialLabel="Kervan Nuru"
        specialCharge={specialCharge}
        onVectorChange={(vec) => {
          joyVecRef.current = vec;
        }}
        onActionStart={() => {
          sound.warmup();
          arcadeSfx.warmup();
          interactEdge.current = true;
        }}
        onSpecialTrigger={() => {
          sound.warmup();
          arcadeSfx.warmup();
          specialEdge.current = true;
        }}
      />

      {/* TITLE SCREEN OVERLAY */}
      {runState === 'title' && (
        <div className="fixed inset-0 flex flex-col justify-between p-6 sm:p-10 pointer-events-none bg-gradient-to-t from-[#121316]/88 via-transparent to-[#121316]/65">
          <div className="flex items-center justify-between gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                sound.stopAll();
                onBackToMenu();
              }}
              className="bg-[#121316]/90 hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
              <span>Çıkış</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs font-black text-[#F3E5AB] bg-[#121316]/85 border border-[#D4AF37]/50 px-3 py-1.5 rounded-xl">
                3D Low-Poly · {QUALITY_PROFILES[qualityTier].label}
              </span>
              <button
                type="button"
                data-testid="3d-title-fullscreen-btn"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
                title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
                className={`px-3 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg ${
                  isFullscreen
                    ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                    : 'bg-[#121316]/90 hover:bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB]'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-[#D4AF37]" />}
                <span>{isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}</span>
              </button>
            </div>
          </div>

          <div className="max-w-xl mx-auto text-center pointer-events-auto flex flex-col items-center gap-4 mb-4">
            <svg viewBox="0 0 64 64" className="w-16 h-16 drop-shadow-lg" aria-hidden="true">
              <polygon
                points="32,4 58,18 58,46 32,60 6,46 6,18"
                fill="#1B4D3E"
                stroke="#D4AF37"
                strokeWidth="3"
              />
              <circle cx="32" cy="32" r="14" fill="#121316" stroke="#F3E5AB" strokeWidth="2" />
              <text x="32" y="39" textAnchor="middle" fontSize="22">
                {badgeEmoji}
              </text>
            </svg>

            <h1 className="text-3xl sm:text-4xl font-black text-[#F3E5AB] drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] tracking-tight">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-[#FAF7F0] font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] max-w-md">
              {subtitle}
            </p>

            {/* Arrow-Key Quick Start Visual Keycaps */}
            <div className="flex items-center gap-2 bg-[#121316]/85 border border-[#D4AF37]/60 px-4 py-2 rounded-2xl text-xs font-black text-[#F3E5AB] shadow-lg">
              <span className="bg-[#1B4D3E] border border-[#D4AF37] px-2 py-1 rounded-lg">▲ ▼ ◀ ▶</span>
              <span>veya</span>
              <span className="bg-[#1B4D3E] border border-[#D4AF37] px-2 py-1 rounded-lg">Enter</span>
              <span>ile hemen başla ve ilerle</span>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={handleStartGame}
              className="mt-1 bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-base px-10 py-4 rounded-2xl border-2 border-[#FFF8E7] shadow-2xl transition-transform active:scale-95 flex items-center gap-2.5 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Maceraya Başla</span>
            </button>

            <p className="text-xs font-bold text-[#F3E5AB]/85 mt-1">{controlsHint}</p>
          </div>
        </div>
      )}

      {/* PAUSE MODAL (Supports ArrowUp/ArrowDown + Enter) */}
      {runState === 'paused' && (
        <div className="fixed inset-0 bg-[#121316]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#1A1C20] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl flex flex-col gap-3">
            <h2 className="text-2xl font-black text-[#F3E5AB]">Oyun Duraklatıldı</h2>
            <p className="text-xs text-slate-300 font-bold">{objectiveText}</p>
            <div className="flex flex-col gap-2.5 mt-2">
              <button
                type="button"
                onClick={() => setRunState('playing')}
                className={`w-full bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-black py-3 rounded-xl cursor-pointer flex items-center justify-center gap-2 ${
                  menuFocusIdx === 0 ? 'ring-2 ring-[#FFF8E7]' : ''
                }`}
              >
                <Play className="w-4 h-4 fill-current" /> Devam Et
              </button>
              <button
                type="button"
                onClick={handleRestartGame}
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
                <ArrowLeft className="w-4 h-4" /> Ana Menüye Dön
              </button>
            </div>
            <span className="text-[11px] text-[#D4AF37]/80 font-bold mt-1">
              ▲ / ▼ ile seç, Enter ile onayla
            </span>
          </div>
        </div>
      )}

      {/* VICTORY MODAL (Supports ArrowLeft/ArrowRight + Enter) */}
      {runState === 'gameover' && victoryInfo && (
        <div
          className={`fixed inset-0 flex items-center justify-center p-4 z-50 transition-all duration-350 ease-out ${
            modalVisible ? 'bg-[#121316]/82 opacity-100' : 'bg-[#121316]/0 opacity-0'
          }`}
        >
          <div
            className={`bg-[#1A1C20] border-2 border-[#D4AF37] rounded-3xl p-7 max-w-md w-full text-center shadow-2xl flex flex-col items-center gap-4 transition-all duration-350 ease-out ${
              modalVisible ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-3 opacity-0'
            }`}
          >
            <div
              className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center shadow-lg ${
                victoryInfo.won === false
                  ? 'bg-[#1F2937] border-amber-400/70 text-amber-300'
                  : 'bg-[#1B4D3E] border-[#D4AF37] text-[#D4AF37]'
              }`}
            >
              <Award className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-black text-[#F3E5AB]">{victoryInfo.title}</h2>
            <p className="text-sm text-slate-200 leading-relaxed">{victoryInfo.subtitle}</p>
            {victoryInfo.won !== false && (
              <div className="bg-[#121316] border border-[#D4AF37]/50 px-6 py-3 rounded-2xl text-lg font-black text-[#D4AF37] tabular-nums">
                ⭐ +{displayedStars} Yıldız Kazanıldı!
              </div>
            )}
            <div className="flex gap-3 w-full mt-2">
              <button
                type="button"
                data-start="true"
                onClick={handleRestartGame}
                className={`flex-1 bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black py-3 rounded-xl cursor-pointer flex items-center justify-center gap-2 ${
                  menuFocusIdx === 0 ? 'ring-2 ring-[#FFF8E7]' : ''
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
                className={`flex-1 bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-black py-3 rounded-xl cursor-pointer ${
                  menuFocusIdx === 1 ? 'ring-2 ring-[#FFF8E7]' : ''
                }`}
              >
                Oyunlar Menüsü
              </button>
            </div>
            <span className="text-[11px] text-[#D4AF37]/80 font-bold">
              ◀ / ▶ ile seç, Enter ile onayla
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
