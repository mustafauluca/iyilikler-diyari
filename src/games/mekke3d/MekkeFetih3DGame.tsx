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
  MEKKAH_PEACE_QUESTIONS,
  MekkeGateSpec,
  MekkeQuestionSpec,
  MekkeRunState,
  applyMekkeGate,
  applyMekkeObstacle,
  applyMekkeQuestionAnswer,
  computeMekkeCameraRig,
  getMekkeBiomeIndex,
} from '../threeCore/runnerLogic';
import {
  SkyGradientDomeController,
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
  CaravanAnimalRig3D,
  animateArticulatedHumanoid3D,
  animateCaravanAnimal3D,
  build3DCaravanArchway,
  buildArticulatedHumanoid3D,
  buildCaravanCamel3D,
  buildCaravanHorse3D,
  buildDatePalmGroup,
  buildDesertMountainsRing,
  buildDetailedKaaba,
  buildOrnateLanternPost,
} from '../threeCore/worldProps3D';
import {
  getActiveQualityProfile,
  stepSpring1D,
} from '../../engine/qualitySettingsLogic';
import { HybridTouchControls } from '../../components/HybridTouchControls';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';
import { useExperimentalSensors } from '../../utils/useExperimentalSensors';
import {
  ArrowLeft,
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

interface MekkeFetih3DProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

const ZERO_JOY: JoystickVector = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  magnitude: 0,
};

const BIOME_CONFIG = [
  {
    name: 'Çöl Geçidi',
    skyTop: 0x5c7b96,
    skyMid: 0x89a4b3,
    skyHorizon: 0xc2ab8e,
    fog: 0xbaa387,
    sand: '#B89B75',
  },
  {
    name: 'Hurma Vahası',
    skyTop: 0x567f78,
    skyMid: 0x83a79c,
    skyHorizon: 0xb7c2a3,
    fog: 0xadb89b,
    sand: '#9CA782',
  },
  {
    name: 'Sütunlu Vadi',
    skyTop: 0x6c6588,
    skyMid: 0xa2887d,
    skyHorizon: 0xc6a58d,
    fog: 0xbc9d86,
    sand: '#AC8D76',
  },
  {
    name: 'Mekke Kapısı & Avlu',
    skyTop: 0x5b7c98,
    skyMid: 0x8ca9b8,
    skyHorizon: 0xc7b497,
    fog: 0xbfac90,
    sand: '#B6A285',
  },
];

function buildBurningEmberOrb(): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xe68a5c,
      emissive: 0xc9523e,
      emissiveIntensity: 0.65,
      roughness: 0.45,
    })
  );
  core.position.y = 0.55;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.06, 8, 18),
    new THREE.MeshStandardMaterial({
      color: 0xe8be6b,
      emissive: 0xd47d43,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    })
  );
  ring.position.y = 0.55;
  ring.name = 'emberRing';
  g.add(core, ring);
  return g;
}

function buildBarricadeObstacle(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b6258, roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 0.85), stoneMat);
  base.position.y = 0.34;
  base.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.62), trimMat);
  top.position.y = 0.84;
  top.castShadow = true;
  const sideA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), stoneMat);
  sideA.position.set(-0.78, 0.32, 0.12);
  const sideB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
  sideB.position.set(0.76, 0.28, -0.1);
  g.add(base, top, sideA, sideB);
  return g;
}

export const MekkeFetih3DGame: React.FC<MekkeFetih3DProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelProgress, setLevelProgress] = useState<GameLevelProgress>(() =>
    loadGameProgress('mekke-fethi')
  );
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [runState, setRunState] = useState<GameRunState>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'title';
  });
  const [squadCount, setSquadCount] = useState<number>(2);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [displayedScore, setDisplayedScore] = useState<number>(0);
  const [specialCharge, setSpecialCharge] = useState<number>(40);
  const [biomeLabel, setBiomeLabel] = useState<string>(BIOME_CONFIG[0].name);
  const [banner, setBanner] = useState<string | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<MekkeQuestionSpec | null>(null);
  const [questionFeedback, setQuestionFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [answeredCount, setAnsweredCount] = useState<number>(0);
  const [camPitchDisplay, setCamPitchDisplay] = useState<number>(24);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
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
    !activeQuestion &&
    isTouchOverlayVisible({
      isTouchDevice,
      lastInputWasKeyboard,
      manualOverride: manualTouchOverride,
    });

  // Live simulation refs
  const runStateRef = useRef<GameRunState>(runState);
  const activeQuestionRef = useRef<MekkeQuestionSpec | null>(null);
  const pendingQuizResultRef = useRef<{ correct: boolean; rewardPeople: number } | null>(null);
  const selectedLevelRef = useRef<number>(selectedLevel);
  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<JoystickVector>(ZERO_JOY);
  const mouseSteerXRef = useRef<number | null>(null);
  const mouseLookNormRef = useRef<number>(0);
  const clickTargetRef = useRef<{ x: number; z: number } | null>(null);
  const pendingGroundClickRef = useRef<{ ndcX: number; ndcY: number } | null>(null);
  const jumpEdgeRef = useRef<boolean>(false);
  const specialEdgeRef = useRef<boolean>(false);
  const simResetTriggerRef = useRef<number>(0);
  const specialChargeRef = useRef<number>(40);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFinishingRef = useRef<boolean>(false);
  const onAddStarsRef = useRef(onAddStars);
  const onBackRef = useRef(onBackToMenu);
  const backExitPendingUntilRef = useRef<number>(0);
  onAddStarsRef.current = onAddStars;
  onBackRef.current = onBackToMenu;
  activeQuestionRef.current = activeQuestion;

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
      arcadeSfx.startGameMusic('mekke-fethi', 'epic');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
  }, [runState, isMuted]);

  useEffect(() => {
    return () => {
      arcadeSfx.stopAmbientMusic();
    };
  }, []);

  useEffect(() => {
    selectedLevelRef.current = selectedLevel;
  }, [selectedLevel]);

  // Smooth rolling HUD score
  useEffect(() => {
    if (displayedScore === score) return;
    const id = window.setInterval(() => {
      setDisplayedScore((prev) => stepRollingScore(prev, score, 0.032));
    }, 32);
    return () => window.clearInterval(id);
  }, [score, displayedScore]);

  // Soft modal entrance + rolling modal stats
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

  const startLevel = useCallback((lv: number) => {
    sound.warmup();
    arcadeSfx.warmup();
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    isFinishingRef.current = false;
    keysRef.current.clear();
    joyVecRef.current = ZERO_JOY;
    mouseSteerXRef.current = null;
    jumpEdgeRef.current = false;
    specialEdgeRef.current = false;
    specialChargeRef.current = 40;
    setSelectedLevel(lv);
    selectedLevelRef.current = lv;
    setSquadCount(3);
    setHealth(100);
    setLives(3);
    setProgressPct(0);
    setScore(0);
    setDisplayedScore(0);
    setSpecialCharge(40);
    setActiveQuestion(null);
    setQuestionFeedback(null);
    setAnsweredCount(0);
    setCamPitchDisplay(24);
    activeQuestionRef.current = null;
    pendingQuizResultRef.current = null;
    setBiomeLabel(BIOME_CONFIG[0].name);
    setBanner(null);
    setFinishSummary(null);
    simResetTriggerRef.current += 1;
    setRunState('playing');
  }, []);

  const handleAnswerQuestion = useCallback((choiceIndex: number) => {
    const q = activeQuestionRef.current;
    if (!q || questionFeedback) return;
    const correct = choiceIndex === q.correctIndex;
    pendingQuizResultRef.current = { correct, rewardPeople: q.rewardPeople };
    setQuestionFeedback({
      correct,
      text: correct
        ? `Doğru! +${q.rewardPeople} yolcu, deve ve at kervanımıza katıldı! ${q.explanation}`
        : `Güzel deneme! +1 yolcu katıldı. ${q.explanation}`,
    });
    setAnsweredCount((c) => c + 1);
    if (correct) {
      arcadeSfx.playCollect();
    } else {
      arcadeSfx.playSoftRest();
    }
    window.setTimeout(() => {
      setActiveQuestion(null);
      setQuestionFeedback(null);
      activeQuestionRef.current = null;
    }, 1250);
  }, [questionFeedback]);

  const toggleMute = useCallback(() => {
    const next = !sound.getMuted();
    sound.setMuted(next);
    setIsMuted(next);
    if (next) {
      arcadeSfx.stopAmbientMusic();
    } else if (runStateRef.current === 'playing') {
      arcadeSfx.startGameMusic('mekke-fethi', 'epic');
    }
  }, []);

  // Keyboard & blur hygiene
  useEffect(() => {
    const onFirstTouch = () => {
      setIsTouchDevice(true);
      setLastInputWasKeyboard(false);
    };
    window.addEventListener('touchstart', onFirstTouch, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e', 'shift'].includes(k)) {
        setLastInputWasKeyboard(true);
        mouseSteerXRef.current = null;
      }

      if (runStateRef.current === 'title') {
        if (k === 'enter' || k === ' ') {
          e.preventDefault();
          startLevel(selectedLevelRef.current);
          return;
        }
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
          else if (menuFocusIdx === 1) startLevel(selectedLevelRef.current);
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
        if (k === ' ' || k === 'w' || k === 'arrowup') {
          e.preventDefault();
          if (!e.repeat) jumpEdgeRef.current = true;
        }
        if ((k === 'e' || k === 'shift') && !e.repeat) {
          specialEdgeRef.current = true;
        }
      }
      keysRef.current.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const clearKeys = () => {
      keysRef.current.clear();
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
  }, [handleSafeBack, menuFocusIdx, startLevel, toggleMute]);

  // Isolated Three.js WebGL Mount Effect (runs once!)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const rt = createManagedThreeRuntime(container, {
      fov: 62,
      near: 0.25,
      far: 260,
      background: BIOME_CONFIG[0].fog,
      exposure: 0.88,
    });
    const { scene, camera, renderer } = rt;
    scene.fog = new THREE.Fog(BIOME_CONFIG[0].fog, 48, 175);

    const skyDome: SkyGradientDomeController = buildSkyGradientDome(
      BIOME_CONFIG[0].skyTop,
      BIOME_CONFIG[0].skyMid,
      BIOME_CONFIG[0].skyHorizon
    );
    scene.add(skyDome.mesh);

    const cloudGroup = buildTexturedCloudGroup(renderer, {
      count: 14,
      spreadX: 64,
      minY: 16,
      maxY: 28,
      minZ: -120,
      maxZ: 15,
      avoidCenterHalfWidth: 10,
    });
    scene.add(cloudGroup);

    // Warm sunlit key + soft pastel sky bounce (calibrated against white/yellow glare)
    const hemi = new THREE.HemisphereLight(0xf3ece0, 0x9b8267, 0.62);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xf6e4c8, 0.92);
    sun.position.set(14, 24, 16);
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

    // Textured Matte Earthy Desert Sand Ground, Soft Earthy Mountains & Matte Stone Cobble Road (zero bright white!)
    const surfaceBump = createMatteCeramicBumpTexture(renderer);
    surfaceBump.repeat.set(22, 24);
    const sandTex = createSandTerrainTexture(renderer, {
      baseHex: '#B69974',
      rippleHex: 'rgba(116, 92, 64, 0.28)',
    });
    sandTex.repeat.set(22, 24);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      bumpMap: surfaceBump,
      bumpScale: 0.022,
      color: 0xb89b75,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.14,
    });
    const terrain = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), terrainMat);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.05, -60);
    terrain.receiveShadow = true;
    scene.add(terrain);

    const mountains = buildDesertMountainsRing(96, 0x9b8266);
    mountains.position.set(0, -1, -35);
    scene.add(mountains);

    const roadTex = createAsphaltRoadTexture(renderer, {
      roadHex: '#5A5045',
      shoulderHex: '#9A8469',
      laneHex: '#C2AC88',
    });
    roadTex.repeat.set(1, 16);
    const roadBump = createMatteCeramicBumpTexture(renderer);
    roadBump.repeat.set(2, 16);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      bumpMap: roadBump,
      bumpScale: 0.018,
      color: 0xe6dac6,
      roughness: 0.94,
      metalness: 0.01,
      envMapIntensity: 0.16,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 200), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -60);
    road.receiveShadow = true;
    scene.add(road);

    // Raised 3D Matte Sandstone Road Curbs
    const curbTex = createMarbleTileTexture(renderer, '#A89275', '#8C765C', '#9E7E46');
    curbTex.repeat.set(1, 28);
    const curbMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      bumpMap: surfaceBump,
      bumpScale: 0.014,
      color: 0xe8dcc8,
      roughness: 0.9,
      envMapIntensity: 0.18,
    });
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 200), curbMat);
      curb.position.set(side * 5.9, 0.14, -60);
      curb.receiveShadow = true;
      scene.add(curb);
    }

    // Flank-Only Palm Oasis, Sandstone Obelisks, Lantern Posts & Side Banners (ZERO overhead road blockers!)
    const propsGroup = new THREE.Group();
    scene.add(propsGroup);
    const propMeshes: THREE.Group[] = [];
    const colMat = new THREE.MeshStandardMaterial({ color: 0xa69074, roughness: 0.88, envMapIntensity: 0.18 });
    const emeraldBannerMat = new THREE.MeshStandardMaterial({ color: 0x456b56, roughness: 0.82, envMapIntensity: 0.18 });

    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const g = new THREE.Group();

      if (i % 4 === 0) {
        // Flank desert obelisk monument strictly off-road so eye sightlines remain 100% open
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.1), colMat);
        base.position.y = 0.25;
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 4.2, 6), colMat);
        obelisk.position.y = 2.55;
        obelisk.castShadow = true;
        const sideCloth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.52), emeraldBannerMat);
        sideCloth.position.set(-side * 0.45, 3.0, 0);
        const lantern = buildOrnateLanternPost(3.1);
        lantern.position.set(-side * 1.1, 0, 1.2);
        g.add(base, obelisk, sideCloth, lantern);
        g.position.set(side * 7.8, 0, -i * 10 - 18);
      } else {
        const palm = buildDatePalmGroup(1.12);
        const lantern = buildOrnateLanternPost(3.0);
        lantern.position.set(-side * 1.4, 0, 0.8);
        const bannerCloth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.52), emeraldBannerMat);
        bannerCloth.position.set(-side * 1.4, 1.95, 1.15);
        g.add(palm, lantern, bannerCloth);
        g.position.set(side * (7.5 + (i % 3) * 1.1), 0, -i * 10 - 14);
      }

      propsGroup.add(g);
      propMeshes.push(g);
    }

    // Distant Mekke Courtyard Sanctuary + Detailed Kaaba Landmark (glides closer at 74%..100%)
    const sanctuaryGroup = new THREE.Group();
    const sanctFloorTex = createMarbleTileTexture(renderer, '#B5A184', '#948167', '#9A7C43');
    sanctFloorTex.repeat.set(6, 6);
    const sanctFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 14.5, 0.35, 28),
      new THREE.MeshStandardMaterial({
        map: sanctFloorTex,
        bumpMap: surfaceBump,
        bumpScale: 0.018,
        color: 0xeadec9,
        roughness: 0.88,
        envMapIntensity: 0.2,
      })
    );
    sanctFloor.position.y = 0.16;
    const kaaba = buildDetailedKaaba(renderer, 1.05);
    sanctuaryGroup.add(sanctFloor, kaaba);
    sanctuaryGroup.position.set(0, 0, -85);
    sanctuaryGroup.visible = false;
    scene.add(sanctuaryGroup);

    // Multi-Jointed Articulated Leader, 24 Caravan Walkers, 6 Camels & 4 Arabian Horses
    const caravanGroup = new THREE.Group();
    scene.add(caravanGroup);
    const leader = buildArticulatedHumanoid3D({
      robeHex: 0x436d56,
      accentHex: 0xb6944c,
      headwearHex: 0xcab89a,
      shoeHex: 0x4b3b2e,
      withBanner: true,
      withCloak: true,
      facingAngle: Math.PI,
    });
    caravanGroup.add(leader.root);

    const companions: ArticulatedHumanoid3D[] = [];
    const compRobePalette = [0xc2af91, 0x9b896f, 0x5d7a69, 0x7e5446, 0x4e6073, 0xa89270];
    for (let i = 0; i < 24; i++) {
      const c = buildArticulatedHumanoid3D({
        robeHex: compRobePalette[i % compRobePalette.length],
        accentHex: 0x8d7244,
        headwearHex: 0xccb99b,
        shoeHex: 0x4b3b2e,
        withCloak: i % 2 === 0,
        scale: 0.9,
        facingAngle: Math.PI,
      });
      c.root.visible = i < 2;
      caravanGroup.add(c.root);
      companions.push(c);
    }

    const camels: CaravanAnimalRig3D[] = [];
    const camelCoats = [0xa98456, 0x967147, 0xb59163];
    const camelSaddles = [0x7c3e36, 0x436854, 0x8b6735];
    for (let i = 0; i < 6; i++) {
      const camel = buildCaravanCamel3D({
        coatHex: camelCoats[i % camelCoats.length],
        saddleHex: camelSaddles[i % camelSaddles.length],
        scale: 0.92,
      });
      camel.root.visible = i === 0;
      caravanGroup.add(camel.root);
      camels.push(camel);
    }

    const horses: CaravanAnimalRig3D[] = [];
    const horseCoats = [0x674129, 0x3b2a22, 0x886040, 0x523626];
    for (let i = 0; i < 4; i++) {
      const horse = buildCaravanHorse3D({
        coatHex: horseCoats[i % horseCoats.length],
        saddleHex: i % 2 === 0 ? 0x3f644f : 0x764038,
        scale: 0.9,
      });
      horse.root.visible = i === 0;
      caravanGroup.add(horse.root);
      horses.push(horse);
    }

    // Gate & Obstacle Pools
    interface ActiveGate {
      group: THREE.Group;
      spec: MekkeGateSpec;
      laneX: number;
      z: number;
      consumed: boolean;
    }
    interface ActiveBarricade {
      group: THREE.Group;
      laneX: number;
      z: number;
      hit: boolean;
      isEmber?: boolean;
    }

    const activeGates: ActiveGate[] = [];
    const activeBarricades: ActiveBarricade[] = [];

    const spawnGatePair = (zPos: number, level: number) => {
      const specs: MekkeGateSpec[] = [
        { op: 'add', value: 2, label: '+2' },
        { op: 'add', value: 4, label: '+4' },
        { op: 'mul', value: 2, label: '×2' },
        { op: 'add', value: 3, label: '+3 Hurma' },
      ];
      const leftSpec = specs[Math.floor(Math.random() * specs.length)];
      const rightSpec = specs[(Math.floor(Math.random() * (specs.length - 1)) + 1) % specs.length];

      [
        { spec: leftSpec, x: -2.45 },
        { spec: rightSpec, x: 2.45 },
      ].forEach(({ spec, x }) => {
        const isMul = spec.op === 'mul';
        const g = build3DCaravanArchway(spec.label, isMul ? 0xd0ac5d : 0x5c9678, isMul);
        g.position.set(x, 0, zPos);
        scene.add(g);
        activeGates.push({ group: g, spec, laneX: x, z: zPos, consumed: false });
      });

      // Spawn barricade or burning ember hazard orb between/ahead depending on level
      if (Math.random() < 0.62 + level * 0.03) {
        const bX = [-2.5, 0, 2.5][Math.floor(Math.random() * 3)];
        const isEmber = Math.random() < 0.45;
        const bGroup = isEmber ? buildBurningEmberOrb() : buildBarricadeObstacle();
        bGroup.position.set(bX, 0, zPos - 9);
        scene.add(bGroup);
        activeBarricades.push({ group: bGroup, laneX: bX, z: zPos - 9, hit: false, isEmber });
      }
    };

    // Mutable sim state
    let simState: MekkeRunState = {
      squadCount: 3,
      speedMultiplier: 1.0,
      progressPct: 0,
      score: 0,
      stopped: false,
    };
    let simHealth = 100;
    let simLives = 3;
    let playerX = 0;
    let playerY = 0;
    let vy = 0;
    let bannerTimer = 0;
    let nextGateZ = -26;
    const QUIZ_MILESTONES = [14, 31, 49, 67, 81];
    let nextQuizIdx = 0;
    let lastUiSquad = 3;
    let lastUiHealth = 100;
    let lastUiLives = 3;
    let lastUiScore = 0;
    let lastUiProg = -1;
    let lastUiBiome = 0;
    let lastUiPitch = 24;
    let lastResetMarker = simResetTriggerRef.current;
    let walkDist = 0;

    const clearDynamicEntities = () => {
      activeGates.forEach((g) => scene.remove(g.group));
      activeBarricades.forEach((b) => scene.remove(b.group));
      activeGates.length = 0;
      activeBarricades.length = 0;
    };

    const resetSimulation = () => {
      clearDynamicEntities();
      simState = {
        squadCount: 3,
        speedMultiplier: 1.0,
        progressPct: 0,
        score: 0,
        stopped: false,
      };
      simHealth = 100;
      simLives = 3;
      playerX = 0;
      playerY = 0;
      vy = 0;
      bannerTimer = 0;
      nextGateZ = -26;
      nextQuizIdx = 0;
      lastUiSquad = 3;
      lastUiHealth = 100;
      lastUiLives = 3;
      lastUiScore = 0;
      lastUiProg = -1;
      lastUiBiome = 0;
      lastUiPitch = 24;
      walkDist = 0;
      sanctuaryGroup.visible = false;
      for (let k = 0; k < 4; k++) {
        spawnGatePair(-26 - k * 20, selectedLevelRef.current);
        nextGateZ = -26 - (k + 1) * 20;
      }
    };
    resetSimulation();

    const initCam = computeMekkeCameraRig(3, 0, 0, 0);
    camera.position.set(initCam.posX, initCam.posY, initCam.posZ);
    camera.lookAt(initCam.lookX, initCam.lookY, initCam.lookZ);

    const _sandTarget = new THREE.Color();
    const _clickRaycaster = new THREE.Raycaster();
    const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const _groundHit = new THREE.Vector3();
    const _camLookCur = new THREE.Vector3(initCam.lookX, initCam.lookY, initCam.lookZ);
    const _camLookTarget = new THREE.Vector3();
    const _camPosTarget = new THREE.Vector3();
    const squashSpring = { value: 1, velocity: 0 };
    const bankSpring = { value: 0, velocity: 0 };
    let prevPlayerX = 0;
    let wasGrounded = true;
    const clickDestRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 28),
      new THREE.MeshBasicMaterial({
        color: 0xc9a857,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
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
        resetSimulation();
        squashSpring.value = 1;
        squashSpring.velocity = 0;
        bankSpring.value = 0;
        bankSpring.velocity = 0;
        prevPlayerX = 0;
        wasGrounded = true;
        const rc = computeMekkeCameraRig(3, 0, 0, 0);
        camera.position.set(rc.posX, rc.posY, rc.posZ);
        _camLookCur.set(rc.lookX, rc.lookY, rc.lookZ);
        camera.lookAt(_camLookCur);
      }

      // Apply pending question answer reward cleanly back into simulation
      if (pendingQuizResultRef.current) {
        const res = pendingQuizResultRef.current;
        pendingQuizResultRef.current = null;
        simState = applyMekkeQuestionAnswer(simState, res.correct, res.rewardPeople);
        if (res.correct) {
          simHealth = Math.min(100, simHealth + 20);
          specialChargeRef.current = stepSpecialCharge(specialChargeRef.current, 24);
          setSpecialCharge(specialChargeRef.current);
        }
        setBanner(
          res.correct
            ? `🐪 Kervanımız ${simState.squadCount} yolcuya ulaştı! Develer ve atlar eşlik ediyor!`
            : `🕊️ Kervan yürüyüşe devam ediyor (${simState.squadCount} Yolcu)`
        );
      }

      const playing = runStateRef.current === 'playing' && !activeQuestionRef.current;
      const difficulty = getLevelDifficulty(selectedLevelRef.current);

      if (playing && !isFinishingRef.current) {
        if (bannerTimer > 0) bannerTimer -= dt;

        // Process ground-plane click-to-move raycast
        if (pendingGroundClickRef.current) {
          const ndc = pendingGroundClickRef.current;
          pendingGroundClickRef.current = null;
          _clickRaycaster.setFromCamera(new THREE.Vector2(ndc.ndcX, ndc.ndcY), camera);
          const hit = _clickRaycaster.ray.intersectPlane(_groundPlane, _groundHit);
          if (hit) {
            const clampedX = Math.max(-4.1, Math.min(4.1, hit.x));
            if (Math.abs(clampedX - playerX) > 0.75) {
              clickTargetRef.current = { x: clampedX, z: Math.max(-14, Math.min(1.5, hit.z)) };
              clickDestRing.position.set(clampedX, 0.05, clickTargetRef.current.z);
              clickDestRing.visible = true;
            } else {
              jumpEdgeRef.current = true;
            }
          } else {
            jumpEdgeRef.current = true;
          }
        }

        // Lateral steering: Keyboard / Touch Joystick / Gyro / Ground Click-to-Move / Desktop Mouse hover
        const kp = keysRef.current;
        let moveX = joyVecRef.current.x + gyroVecRef.current.x;
        if (kp.has('a') || kp.has('arrowleft')) moveX -= 1;
        if (kp.has('d') || kp.has('arrowright')) moveX += 1;

        if (Math.abs(moveX) > 0.05) {
          clickTargetRef.current = null;
          clickDestRing.visible = false;
          playerX += Math.max(-1, Math.min(1, moveX)) * 6.4 * dt;
        } else if (clickTargetRef.current) {
          const dx = clickTargetRef.current.x - playerX;
          if (Math.abs(dx) <= 0.16) {
            playerX = clickTargetRef.current.x;
            clickTargetRef.current = null;
            clickDestRing.visible = false;
          } else {
            playerX += Math.sign(dx) * Math.min(Math.abs(dx), 7.8 * dt);
            clickDestRing.rotation.z += dt * 2.5;
            const pulse = 1 + Math.sin(elapsed * 6) * 0.12;
            clickDestRing.scale.set(pulse, pulse, 1);
          }
        } else if (mouseSteerXRef.current !== null) {
          const targetX = mouseSteerXRef.current * 4.1;
          playerX += (targetX - playerX) * Math.min(1, dt * 6.0);
        }
        playerX = Math.max(-4.1, Math.min(4.1, playerX));

        // Jump action (Space / W / Click / Touch Action)
        if (jumpEdgeRef.current) {
          jumpEdgeRef.current = false;
          if (playerY <= 0.02) {
            vy = 8.8;
            arcadeSfx.playJump();
          }
          // Peaceful olive-wave clears barricade directly ahead in range
          for (const b of activeBarricades) {
            if (!b.hit && b.z < 1.5 && b.z > -11 && Math.abs(b.laneX - playerX) < 1.8) {
              b.hit = true;
              b.group.visible = false;
              simState = { ...simState, score: simState.score + 35 };
              specialChargeRef.current = stepSpecialCharge(specialChargeRef.current, 18);
              setSpecialCharge(specialChargeRef.current);
              arcadeSfx.playCollect();
            }
          }
        }

        // Special Power: Genel Af Sancağı
        if (specialEdgeRef.current) {
          specialEdgeRef.current = false;
          if (specialChargeRef.current >= 100) {
            specialChargeRef.current = 0;
            setSpecialCharge(0);
            bannerTimer = 3.5;
            arcadeSfx.playSpecialPower();
            setBanner('🕊️ Genel Af Sancağı! Tüm engeller Barış Güvercinlerine dönüştü!');
            for (const b of activeBarricades) {
              b.hit = true;
              b.group.visible = false;
            }
            simState = {
              ...simState,
              squadCount: Math.min(60, simState.squadCount + 4),
              score: simState.score + 120,
            };
          }
        }

        // Jump arc physics
        if (playerY > 0 || vy > 0) {
          playerY += vy * dt;
          vy -= 22 * dt;
          if (playerY <= 0) {
            playerY = 0;
            vy = 0;
          }
        }

        // Peaceful Caravan Walking Speed (NOT running!)
        const forwardRate = (bannerTimer > 0 ? 6.2 : 4.85) * Math.min(1.15, difficulty.speedScale) * simState.speedMultiplier;
        const dz = forwardRate * dt;
        walkDist += dz;
        roadTex.offset.y -= dz * 0.075;
        sandTex.offset.y -= dz * 0.04;

        // Progress toward Mekke
        const nextProg = Math.min(100, simState.progressPct + (dz / (108 * difficulty.goalScale)) * 100);
        simState = { ...simState, progressPct: nextProg };

        // Trigger interactive Caravan Knowledge Question checkpoints along the trail
        if (nextQuizIdx < QUIZ_MILESTONES.length && nextProg >= QUIZ_MILESTONES[nextQuizIdx]) {
          const qSpec =
            MEKKAH_PEACE_QUESTIONS[
              (nextQuizIdx + selectedLevelRef.current - 1) % MEKKAH_PEACE_QUESTIONS.length
            ];
          nextQuizIdx += 1;
          activeQuestionRef.current = qSpec;
          setQuestionFeedback(null);
          setActiveQuestion(qSpec);
        }

        // Scroll roadside props
        for (const p of propMeshes) {
          p.position.z += dz;
          if (p.position.z > 14) {
            p.position.z -= 160;
          }
        }

        // Spawn upcoming gates cleanly
        nextGateZ += dz;
        if (nextGateZ > -68 && nextProg < 84) {
          spawnGatePair(nextGateZ - 20, selectedLevelRef.current);
          nextGateZ -= 20;
        }

        // Move & check gates
        for (let i = activeGates.length - 1; i >= 0; i--) {
          const g = activeGates[i];
          g.z += dz;
          g.group.position.z = g.z;
          const emb = g.group.getObjectByName('archEmblem');
          if (emb) emb.rotation.y = elapsed * 2.1 + i;
          if (!g.consumed && g.z >= -0.8 && g.z <= 1.2 && Math.abs(playerX - g.laneX) < 1.85) {
            g.consumed = true;
            simState = applyMekkeGate(simState, g.spec);
            simHealth = Math.min(100, simHealth + 15);
            g.group.visible = false;
            arcadeSfx.playCollect();
            specialChargeRef.current = stepSpecialCharge(specialChargeRef.current, 16);
            setSpecialCharge(specialChargeRef.current);
            setBanner(`🌟 ${g.spec.label} Katılım! Kervan Büyüyor (${simState.squadCount} Yolcu)`);
          }
          if (g.z > 14) {
            scene.remove(g.group);
            activeGates.splice(i, 1);
          }
        }

        // Move & check barricades + burning ember orbs
        for (let i = activeBarricades.length - 1; i >= 0; i--) {
          const b = activeBarricades[i];
          b.z += dz * (b.isEmber ? 1.12 : 1.0);
          b.group.position.z = b.z;
          if (b.isEmber) {
            b.group.position.y = Math.abs(Math.sin(elapsed * 4.2 + i)) * 0.22;
            b.group.rotation.y = elapsed * 3.2;
          }
          if (
            !b.hit &&
            bannerTimer <= 0 &&
            playerY < 0.72 &&
            b.z >= -0.7 &&
            b.z <= 0.85 &&
            Math.abs(playerX - b.laneX) < 1.15
          ) {
            b.hit = true;
            b.group.visible = false;
            simState = applyMekkeObstacle(simState, 1);
            simHealth -= 35;
            if (simHealth <= 0 || simState.stopped) {
              simLives = Math.max(0, simLives - 1);
              if (simLives > 0) {
                simHealth = 100;
                if (simState.stopped) {
                  simState = { ...simState, squadCount: 3, stopped: false };
                }
                arcadeSfx.playSoftRest();
                setBanner(`💛 Dikkat! Kervan toparlanıyor (${simLives} Can Kaldı)`);
              } else {
                simHealth = 0;
              }
            } else {
              arcadeSfx.playGentleHit();
              setBanner(b.isEmber ? '🔥 Kızgın kor topundan kaç! (-35 Sağlık)' : '🪨 Taş engele takıldın! Zıplayabilirsin (-35 Sağlık)');
            }

            if (simLives <= 0) {
              isFinishingRef.current = true;
              arcadeSfx.playSoftRest();
              setFinishSummary({
                won: false,
                title: 'Kervan Molası',
                subtitle: 'Soruları bilerek ve kapılardan geçerek kervanı büyütüp barış yürüyüşünü tamamlayabilirsin!',
                stars: 2,
              });
              finishTimerRef.current = setTimeout(() => setRunState('gameover'), 600);
            }
          }
          if (b.z > 14) {
            scene.remove(b.group);
            activeBarricades.splice(i, 1);
          }
        }

        // Reveal Mekke & Kaaba Sanctuary ahead at >= 72%
        if (nextProg >= 72) {
          sanctuaryGroup.visible = true;
          const tEnd = (nextProg - 72) / 28;
          sanctuaryGroup.position.z = THREE.MathUtils.lerp(-78, -6.5, tEnd);
        }

        // Update dynamic earthy sky gradient dome & desert terrain atmosphere
        const bIdx = getMekkeBiomeIndex(nextProg);
        const bCfg = BIOME_CONFIG[bIdx];
        if (bIdx !== lastUiBiome) {
          lastUiBiome = bIdx;
          setBiomeLabel(bCfg.name);
          skyDome.updateGradient(bCfg.skyTop, bCfg.skyMid, bCfg.skyHorizon);
          if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(bCfg.fog);
        }
        _sandTarget.set(bCfg.sand);
        terrainMat.color.lerp(_sandTarget, Math.min(1, dt * 1.5));

        // Sync React HUD state cleanly only on changes
        if (simState.squadCount !== lastUiSquad) {
          lastUiSquad = simState.squadCount;
          setSquadCount(simState.squadCount);
        }
        if (simHealth !== lastUiHealth) {
          lastUiHealth = simHealth;
          setHealth(simHealth);
        }
        if (simLives !== lastUiLives) {
          lastUiLives = simLives;
          setLives(simLives);
        }
        if (simState.score !== lastUiScore) {
          lastUiScore = simState.score;
          setScore(simState.score);
        }
        const roundedProg = Math.round(nextProg);
        if (roundedProg !== lastUiProg) {
          lastUiProg = roundedProg;
          setProgressPct(roundedProg);
        }

        // Win at 100%
        if (nextProg >= 100 && !isFinishingRef.current) {
          isFinishingRef.current = true;
          const res = saveGameLevelWin('mekke-fethi', selectedLevelRef.current);
          setLevelProgress(res.next);
          const stars = difficulty.baseStars + res.bonusStars;
          arcadeSfx.playVictoryFanfare();
          onAddStarsRef.current(stars);
          setFinishSummary({
            won: true,
            title: `${selectedLevelRef.current}. Seviye: Mekke Avlusuna Huzurla Ulaşıldı!`,
            subtitle: `${simState.squadCount} kişilik barış kervanımız, develer ve atlarla Kâbe avlusuna ulaştı!`,
            stars,
          });
          finishTimerRef.current = setTimeout(() => setRunState('gameover'), 520);
        }
      }

      // Gently drift textured clouds along side horizon
      for (const ch of cloudGroup.children) {
        const sp = Number(ch.userData.driftSpeed || 0.4);
        ch.position.x += sp * dt;
        const limit = Number(ch.userData.spreadX || 64);
        if (ch.position.x > limit) ch.position.x = -limit;
      }

      // Sub-stepped spring physics for squash/stretch & turn banking
      const isGroundedNow = playerY <= 0.02;
      if (!wasGrounded && isGroundedNow) {
        squashSpring.velocity = -3.4 * qp.squashStretchGain;
      } else if (wasGrounded && !isGroundedNow) {
        squashSpring.velocity = 2.6 * qp.squashStretchGain;
      }
      wasGrounded = isGroundedNow;

      const rawVx = dt > 0.0001 ? (playerX - prevPlayerX) / dt : 0;
      prevPlayerX = playerX;
      const squashVal = stepSpring1D(
        squashSpring,
        1,
        qp.springStiffness,
        qp.springDamping,
        dt,
        qp.physicsSubsteps
      );
      const smoothVx = stepSpring1D(
        bankSpring,
        rawVx,
        qp.springStiffness * 0.85,
        qp.springDamping,
        dt,
        qp.physicsSubsteps
      );

      // Animate Peaceful Walking Caravan Leader, Followers, Camels & Horses
      const walkPhase = playing ? walkDist * 2.65 : elapsed * 1.6;
      const walkSpeedNorm = playing ? 0.52 * simState.speedMultiplier : 0.08;
      caravanGroup.position.x = playerX * 0.85;
      leader.root.position.y = playerY;
      animateArticulatedHumanoid3D(leader, {
        phase: walkPhase,
        speedNorm: walkSpeedNorm,
        vx: smoothVx,
        vy,
        squashY: squashVal,
        grounded: isGroundedNow,
        holdingProp: true,
        quality: qp,
      });

      const visibleCompanions = Math.min(companions.length, Math.max(0, simState.squadCount - 1));
      for (let i = 0; i < companions.length; i++) {
        const comp = companions[i];
        comp.root.visible = i < visibleCompanions;
        if (!comp.root.visible) continue;
        const row = Math.floor(i / 4) + 1;
        const col = (i % 4) - 1.5;
        comp.root.position.set(col * 0.94, playerY * 0.72, row * 1.18);
        animateArticulatedHumanoid3D(comp, {
          phase: walkPhase + i * 0.78,
          speedNorm: walkSpeedNorm * 0.96,
          vx: smoothVx * 0.85,
          vy,
          squashY: 1 + (squashVal - 1) * 0.5,
          grounded: isGroundedNow,
          quality: qp,
        });
      }

      // Dynamic Camels (1 visible at 3+ people, scaling up to 6 as crowd grows)
      const visibleCamels = Math.min(
        camels.length,
        Math.max(1, Math.floor((simState.squadCount + 1) / 4))
      );
      for (let c = 0; c < camels.length; c++) {
        const camel = camels[c];
        camel.root.visible = c < visibleCamels;
        if (!camel.root.visible) continue;
        const side = c % 2 === 0 ? -1 : 1;
        const rank = Math.floor(c / 2);
        camel.root.position.set(side * (2.65 + (rank % 2) * 0.65), 0, 2.2 + rank * 2.6);
        animateCaravanAnimal3D(camel, walkPhase * 0.82 + c * 1.1, walkSpeedNorm, 1.18);
      }

      // Dynamic Arabian Horses (1 visible at 3+ people, scaling up to 4 as crowd grows)
      const visibleHorses = Math.min(
        horses.length,
        Math.max(1, Math.floor(simState.squadCount / 5))
      );
      for (let h = 0; h < horses.length; h++) {
        const horse = horses[h];
        horse.root.visible = h < visibleHorses;
        if (!horse.root.visible) continue;
        const side = h % 2 === 0 ? 1 : -1;
        const rank = Math.floor(h / 2);
        horse.root.position.set(side * 1.95, 0, 0.8 + rank * 2.8);
        animateCaravanAnimal3D(horse, walkPhase * 0.94 + h * 1.35, walkSpeedNorm, 1.02);
      }

      // Crowd-Reactive Camera + 80° Overhead Top-Down Finale View
      const lookPan = runStateRef.current === 'playing' ? mouseLookNormRef.current : 0;
      const rig = computeMekkeCameraRig(
        simState.squadCount,
        simState.progressPct,
        playerX,
        lookPan,
        Math.sin(elapsed * 0.35) * 2.0,
        runStateRef.current === 'title'
      );
      const dampK = 1 - Math.exp(-3.4 * dt);
      _camPosTarget.set(rig.posX, rig.posY, rig.posZ);
      _camLookTarget.set(rig.lookX, rig.lookY, rig.lookZ);
      camera.position.lerp(_camPosTarget, dampK);
      _camLookCur.lerp(_camLookTarget, dampK);
      camera.lookAt(_camLookCur);

      const roundedPitch = Math.round(rig.pitchDeg);
      if (roundedPitch !== lastUiPitch) {
        lastUiPitch = roundedPitch;
        setCamPitchDisplay(roundedPitch);
      }
    });

    return () => {
      rt.dispose();
    };
  }, []);

  const difficultyMeta = getLevelDifficulty(selectedLevel);
  const tier2Unlocked = isLevelUnlocked(6, levelProgress.highestCompleted);
  const canNext =
    Boolean(finishSummary?.won) &&
    selectedLevel < TOTAL_ARCADE_LEVELS &&
    isLevelUnlocked(selectedLevel + 1, levelProgress.highestCompleted);

  return (
    <div
      ref={shellRef}
      data-testid="mekke3d-shell"
      data-cam-pitch={camPitchDisplay}
      data-squad={squadCount}
      className="fixed inset-0 z-50 bg-[#0B0D12] overflow-hidden select-none"
    >
      {/* Isolated Three.js Canvas Mount */}
      <div
        ref={mountRef}
        data-testid="mekke3d-canvas-host"
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || runStateRef.current !== 'playing' || activeQuestionRef.current) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const norm = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          const clamped = Math.max(-1, Math.min(1, norm * 1.15));
          mouseLookNormRef.current = clamped;
          mouseSteerXRef.current = clamped;
        }}
        onPointerDown={(e) => {
          sound.warmup();
          arcadeSfx.warmup();
          if (runStateRef.current !== 'playing' || activeQuestionRef.current) return;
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
          mouseSteerXRef.current = null;
          mouseLookNormRef.current = 0;
        }}
        className="absolute inset-0 cursor-crosshair"
      />

      {/* Top HUD (No backdrop-blur over WebGL!) */}
      <header className="relative z-30 w-full px-3 sm:px-5 pt-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={handleSafeBack}
            className="bg-[#161922] hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Çıkış</span>
          </button>
          <div className="bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums">
            Sv.{selectedLevel}/10
          </div>
          <div
            data-testid="mekke-caravan-count"
            className="bg-[#1B4D3E] border border-[#D4AF37]/70 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums"
          >
            🐪 {squadCount} Yolcu · Soru {answeredCount}/5
          </div>
          <div className="bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums">
            ⭐ {displayedScore}
          </div>
          <div
            data-testid="mekke-health-bar"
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
            data-testid="mekke-lives"
            className="bg-[#161922] border border-[#D4AF37]/55 px-2 py-1.5 rounded-xl flex items-center gap-0.5 text-xs"
            title={`${lives} Can`}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < lives ? 'opacity-100' : 'opacity-25'}>
                🌙
              </span>
            ))}
          </div>
          <div className="hidden md:flex bg-[#161922] border border-emerald-500/40 text-emerald-200 px-2.5 py-1.5 rounded-xl text-xs font-bold tabular-nums">
            {biomeLabel} · %{progressPct}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-[#161922] border border-[#D4AF37]/50 px-2 py-1.5 rounded-xl">
            <Zap className="w-3.5 h-3.5 text-[#D4AF37]" />
            <div className="w-12 sm:w-20 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.min(100, specialCharge)}%` }}
                className="h-full bg-[#D4AF37] transition-all duration-150"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setManualTouchOverride((p) => (p === null ? !showTouchControls : !p))}
            className="p-2 rounded-xl bg-[#161922] border border-[#D4AF37]/50 text-[#F3E5AB] cursor-pointer"
            title="Kumanda Göster/Gizle"
          >
            <Gamepad2 className="w-4 h-4 text-[#D4AF37]" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="p-2 rounded-xl bg-[#161922] border border-[#D4AF37]/50 text-[#F3E5AB] cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#D4AF37]" />}
          </button>
          {runState === 'playing' && (
            <button
              type="button"
              onClick={() => setRunState('paused')}
              aria-label="Duraklat"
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
            data-testid="mekke3d-fullscreen-btn"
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

      {/* Bottom Progress Pill during Play */}
      {runState === 'playing' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-[#121316]/90 border border-[#D4AF37]/60 rounded-2xl px-4 py-1.5 flex items-center gap-3 text-xs font-black text-[#F3E5AB] shadow-xl">
          <span>{biomeLabel}</span>
          <div className="w-36 sm:w-52 h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div style={{ width: `${progressPct}%` }} className="h-full bg-emerald-400 transition-all duration-150" />
          </div>
          <span className="tabular-nums">%{progressPct}</span>
        </div>
      )}

      {banner && runState === 'playing' && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-[#1B4D3E] border-2 border-[#D4AF37] text-[#F3E5AB] px-4 py-1.5 rounded-2xl text-xs sm:text-sm font-black shadow-2xl">
          {banner}
        </div>
      )}

      {/* ROUTE KNOWLEDGE QUESTION MODAL (grows caravan, camels & horses!) */}
      {runState === 'playing' && activeQuestion && (
        <div
          data-testid="mekke-quiz-modal"
          className="fixed inset-0 bg-[#0B0D12]/72 flex items-center justify-center p-4 z-50"
        >
          <div className="bg-[#14171D] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-xl bg-[#1B4D3E] border border-[#D4AF37]/70 text-[#F3E5AB] text-xs font-black">
                🐪 Kervan Bilgi Durağı (+{activeQuestion.rewardPeople} Yolcu)
              </span>
              <span className="text-xs text-[#D4AF37] font-bold">
                Mevcut Kervan: {squadCount} Yolcu
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-[#F3E5AB] leading-snug">
              {activeQuestion.question}
            </h2>
            <div className="grid grid-cols-1 gap-2">
              {activeQuestion.options.map((opt, idx) => {
                const letters = ['A', 'B', 'C', 'D'];
                const isAnswer = idx === activeQuestion.correctIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(questionFeedback)}
                    onClick={() => handleAnswerQuestion(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
                      questionFeedback
                        ? isAnswer
                          ? 'bg-emerald-700/80 border-emerald-400 text-white'
                          : 'bg-[#1B1F27] border-slate-700 text-slate-400'
                        : 'bg-[#1D212A] hover:bg-[#1B4D3E] border-[#D4AF37]/45 text-[#F3E5AB]'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-lg bg-[#D4AF37] text-[#121316] font-black flex items-center justify-center shrink-0">
                      {letters[idx]}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
            {questionFeedback && (
              <div
                className={`p-3 rounded-2xl border text-xs font-bold leading-relaxed ${
                  questionFeedback.correct
                    ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
                    : 'bg-amber-950/90 border-amber-400 text-amber-100'
                }`}
              >
                {questionFeedback.text}
              </div>
            )}
          </div>
        </div>
      )}

      <HybridTouchControls
        visible={showTouchControls}
        resetKey={`${selectedLevel}-${runState}`}
        actionLabel="Zıpla / Aç"
        specialLabel="Genel Af"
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

      {/* TITLE MODAL (Solid dark surface — zero backdrop-blur over WebGL) */}
      {runState === 'title' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-40">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-6 max-w-lg w-full text-center shadow-2xl flex flex-col gap-3.5">
            <div className="flex items-center gap-3 text-left">
              <div className="w-14 h-14 rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center text-3xl shrink-0">
                🐪
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-[#F3E5AB]">
                  Mekke’nin Fethi: Barış Yürüyüşü 3D
                </h1>
                <p className="text-xs text-slate-300 mt-1">
                  Huzurla yürü, soruları bilerek kervanı, develeri ve atları çoğalt; son sahnede kuş bakışı Mekke avlusuna var!
                </p>
              </div>
            </div>

            <div className="bg-[#1A1C20] border border-[#D4AF37]/40 rounded-2xl p-3 text-left flex flex-col gap-2">
              <div className="flex justify-between text-xs font-black text-[#F3E5AB]">
                <span>Seviye {selectedLevel}/10 · {difficultyMeta.label}</span>
                <span className="text-[#D4AF37]">🏆 10. Seviye: +25 Yıldız</span>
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
                      onClick={() => unlocked && setSelectedLevel(lv)}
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

            <div className="bg-[#1A1C20] border border-[#D4AF37]/25 rounded-2xl p-2.5 text-[11px] text-slate-300 text-left">
              <strong>Kontrol:</strong> Fare ile sağ/sol yönlendir · Sol Tık/Boşluk: Zıpla &amp; Yol Aç · Sağ Tık/E: Genel Af Sancağı
            </div>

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
                onClick={() => startLevel(selectedLevel)}
                className="flex-1 bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm py-3 rounded-2xl border-2 border-[#FFF8E7] shadow-xl flex items-center justify-center gap-2 cursor-pointer"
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
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-sm w-full text-center flex flex-col gap-3 shadow-2xl">
            <h2 className="text-xl font-black text-[#F3E5AB]">Yürüyüş Duraklatıldı</h2>
            <button
              type="button"
              onClick={() => setRunState('playing')}
              className="py-3 rounded-2xl bg-[#D4AF37] text-[#121316] font-black text-sm cursor-pointer"
            >
              Devam Et
            </button>
            <button
              type="button"
              onClick={() => startLevel(selectedLevel)}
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

      {/* SOFT GAMEOVER / VICTORY MODAL */}
      {runState === 'gameover' && finishSummary && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div
            className={`bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-md w-full text-center flex flex-col gap-3.5 shadow-2xl transition-all duration-300 ${
              modalVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <div className="text-4xl">{finishSummary.won ? '🏆' : '🕊️'}</div>
            <h2 className="text-xl font-black text-[#F3E5AB]">{finishSummary.title}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{finishSummary.subtitle}</p>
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
                onClick={() => startLevel(selectedLevel)}
                className="flex-1 py-3 rounded-2xl bg-[#D4AF37] text-[#121316] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tekrar Oyna</span>
              </button>
              <button
                type="button"
                onClick={handleSafeBack}
                className="flex-1 py-3 rounded-2xl bg-[#1A1C20] text-slate-300 border border-slate-700 font-bold text-xs cursor-pointer"
              >
                Menüye Dön
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
