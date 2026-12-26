import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  evaluateBackExitAttempt,
  stepRollingScore,
} from '../../engine/hybridInputLogic';
import { saveGameLevelWin } from '../../engine/levelProgressionLogic';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';
import {
  TAVAF_CATEGORIES,
  TAVAF_QUESTION_BANK,
  getCategoryMeta,
  pickNextQuestionForCategory,
} from './data/questionBank';
import {
  DEFAULT_TAVAF_SETTINGS,
  loadTavafSave,
  resetTavafProgress,
  saveTavafProgress,
} from './persistence/tavafStorage';
import {
  TAVA_ACHIEVEMENTS,
  admitGroupToMataf,
  createInitialTavafSimulationState,
  hydrateSimulationFromSave,
  stepMatafCrowdPositions,
} from './progression/tavafLogic';
import { buildKaabaWorld } from './scene/buildKaabaWorld';
import { PilgrimCrowdManager } from './crowd/PilgrimCrowdManager';
import { TavafCameraPreset, TavafOrbitController } from './camera/OrbitController';
import { createManagedThreeRuntime } from '../threeCore/threeRuntime';
import {
  TavafQuestion,
  TavafSaveState,
  TavafSettings,
  TavafSimulationState,
  WaitingGroupSpec,
} from './types';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  HelpCircle,
  Info,
  Lightbulb,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface TavafMacerasiGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

type TavafUiMode = 'title' | 'playing' | 'quiz' | 'categories' | 'settings' | 'parentInfo';

export const TavafMacerasiGame: React.FC<TavafMacerasiGameProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [savedSnapshot, setSavedSnapshot] = useState<TavafSaveState | null>(() => loadTavafSave());
  const [settings, setSettings] = useState<TavafSettings>(
    () => loadTavafSave()?.settings || DEFAULT_TAVAF_SETTINGS
  );

  // Initial simulation: starts with 0 circling pilgrims in Mataf!
  const [simState, setSimState] = useState<TavafSimulationState>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    if (autostart) {
      return createInitialTavafSimulationState(1);
    }
    return createInitialTavafSimulationState(1);
  });

  const [uiMode, setUiMode] = useState<TavafUiMode>(() => {
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return 'playing';
    }
    return 'title';
  });

  const [returnMode, setReturnMode] = useState<'title' | 'playing'>('title');
  const [displayedScore, setDisplayedScore] = useState<number>(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  // Quiz modal state
  const [activeGroup, setActiveGroup] = useState<WaitingGroupSpec | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<TavafQuestion | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizOutcome, setQuizOutcome] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lastAdmittedCount, setLastAdmittedCount] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [restModalOpen, setRestModalOpen] = useState<boolean>(false);

  // Refs synced to Three.js loop
  const simRef = useRef<TavafSimulationState>(simState);
  const uiModeRef = useRef<TavafUiMode>(uiMode);
  const settingsRef = useRef<TavafSettings>(settings);
  const orbitCtrlRef = useRef<TavafOrbitController | null>(null);
  const crowdMgrRef = useRef<PilgrimCrowdManager | null>(null);
  const hoveredGroupIdRef = useRef<string | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const onAddStarsRef = useRef(onAddStars);
  const onBackRef = useRef(onBackToMenu);
  const backPendingUntilRef = useRef<number>(0);
  onAddStarsRef.current = onAddStars;
  onBackRef.current = onBackToMenu;

  useEffect(() => {
    simRef.current = simState;
    crowdMgrRef.current?.syncWaitingGroups(simState.waitingGroups);
  }, [simState]);

  useEffect(() => {
    uiModeRef.current = uiMode;
    document.body.dataset.state = uiMode === 'title' ? 'title' : uiMode === 'quiz' ? 'paused' : 'playing';
    orbitCtrlRef.current?.setEnabled(uiMode === 'playing' || uiMode === 'title');
    if ((uiMode === 'playing' || uiMode === 'quiz') && !isMuted) {
      arcadeSfx.startGameMusic('tavaf-macerasi', 'mystic');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
  }, [uiMode, isMuted]);

  useEffect(() => {
    return () => {
      arcadeSfx.stopAmbientMusic();
    };
  }, []);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Smooth rolling score animation
  useEffect(() => {
    if (displayedScore === simState.score) return;
    const id = window.setInterval(() => {
      setDisplayedScore((prev) => stepRollingScore(prev, simState.score, 0.032));
    }, 32);
    return () => window.clearInterval(id);
  }, [simState.score, displayedScore]);

  const { isFullscreen, toggleFullscreen } = useFullscreen({
    targetRef: shellRef,
    activeGameFullscreenGuard: uiMode !== 'title',
    onBlockedBackAttempt: () => {
      setBanner('🔒 Tam ekrandasınız! Çıkmak için sağ üstteki Tam Ekran tuşuna basın.');
    },
  });

  const handleSafeBack = useCallback(() => {
    const check = evaluateBackExitAttempt({
      isFullscreen,
      nowMs: Date.now(),
      pendingUntilMs: backPendingUntilRef.current,
    });
    backPendingUntilRef.current = check.nextPendingUntilMs;
    if (!check.shouldExitGame) {
      setBanner('🔒 Tam ekrandasınız! Çıkmak için sağ üstteki Tam Ekran tuşuna basın.');
      return;
    }
    sound.stopAll();
    onBackRef.current();
  }, [isFullscreen]);

  const toggleMute = useCallback(() => {
    const next = !sound.getMuted();
    sound.setMuted(next);
    setIsMuted(next);
    if (next) {
      arcadeSfx.stopAmbientMusic();
    } else if (uiModeRef.current === 'playing' || uiModeRef.current === 'quiz') {
      arcadeSfx.warmup();
      arcadeSfx.startGameMusic('tavaf-macerasi', 'mystic');
    }
  }, []);

  const openWaitingGroupQuiz = useCallback((group: WaitingGroupSpec) => {
    sound.warmup();
    arcadeSfx.warmup();
    const q = pickNextQuestionForCategory(group.categoryId, simRef.current.answeredQuestionIds);
    setActiveGroup(group);
    setActiveQuestion(q);
    setShowHint(false);
    setSelectedOption(null);
    setQuizOutcome('idle');
    setLastAdmittedCount(0);
    setUiMode('quiz');
    if (settingsRef.current.voiceNarration && !sound.getMuted()) {
      sound.speakTurkish(q.prompt);
    }
  }, []);

  const handleStartNewGame = useCallback(() => {
    sound.warmup();
    arcadeSfx.warmup();
    const fresh = createInitialTavafSimulationState(1);
    simRef.current = fresh;
    setSimState(fresh);
    setDisplayedScore(0);
    setHealth(100);
    setLives(3);
    setRestModalOpen(false);
    setBanner('🕋 Tavaf alanı şu an sakin! Kenarda bekleyen gruplara dokunarak ilk grubu davet et.');
    orbitCtrlRef.current?.applyPreset(settingsRef.current.cameraPreset, false);
    setUiMode('playing');
  }, []);

  const handleResumeSavedGame = useCallback(() => {
    const save = loadTavafSave();
    if (!save) {
      handleStartNewGame();
      return;
    }
    sound.warmup();
    arcadeSfx.warmup();
    const hydrated = hydrateSimulationFromSave(save);
    simRef.current = hydrated;
    setSimState(hydrated);
    setDisplayedScore(hydrated.score);
    setSettings(save.settings);
    setHealth(100);
    setLives(3);
    setRestModalOpen(false);
    setBanner(`✨ Hoş geldin! ${hydrated.activePilgrimCount} kişi Kâbe çevresinde tavafa devam ediyor.`);
    orbitCtrlRef.current?.applyPreset(save.settings.cameraPreset, false);
    setUiMode('playing');
  }, [handleStartNewGame]);

  const handleAnswerOption = useCallback(
    (optionIdx: number) => {
      if (!activeGroup || !activeQuestion || quizOutcome === 'correct') return;
      setSelectedOption(optionIdx);
      const isCorrect = optionIdx === activeQuestion.correctIndex;

      if (!isCorrect) {
        setQuizOutcome('wrong');
        setShowHint(true);
        const nextHp = health - 25;
        if (nextHp <= 0) {
          const nextLives = Math.max(0, lives - 1);
          setLives(nextLives);
          setHealth(nextLives > 0 ? 100 : 0);
          if (nextLives <= 0) {
            setUiMode('playing');
            setRestModalOpen(true);
          } else {
            setBanner('💛 Küçük bir dinlenme molası! İpucuna bakıp tekrar deneyebilirsin.');
          }
        } else {
          setHealth(nextHp);
        }
        if (settingsRef.current.sfxEnabled) {
          arcadeSfx.playSoftRest();
        }
        return;
      }

      // Admit the waiting group into counter-clockwise Mataf orbits!
      const result = admitGroupToMataf(
        simRef.current,
        activeGroup.id,
        activeQuestion.id,
        true
      );
      simRef.current = result.nextState;
      setSimState(result.nextState);
      setQuizOutcome('correct');
      setLastAdmittedCount(result.admittedCount);
      setHealth((h) => Math.min(100, h + 25));
      saveTavafProgress(result.nextState, settingsRef.current);
      setSavedSnapshot(loadTavafSave());

      // Award portal stars & level trophy progress
      const starsEarned = result.leveledUp ? 5 : 2;
      onAddStarsRef.current(starsEarned);
      saveGameLevelWin('tavaf-macerasi', Math.min(10, result.nextState.level));

      if (settingsRef.current.sfxEnabled) {
        arcadeSfx.playVictoryFanfare();
      }
      if (settingsRef.current.voiceNarration && !sound.getMuted()) {
        sound.speakTurkish(
          `Maşallah! ${result.admittedCount} kişi daha Kâbe çevresinde tavafa katıldı.`
        );
      }

      if (result.newlyUnlockedAchievements.length > 0) {
        setBanner(`🏆 Yeni Başarım: ${result.newlyUnlockedAchievements[0]}!`);
      } else if (result.leveledUp) {
        setBanner(`🌟 Seviye ${result.nextState.level}! Yeni öğrenme kategorileri açıldı!`);
      } else {
        setBanner(
          `🕋 +${result.admittedCount} kişi tavaf halkasına katıldı! (Toplam: ${result.nextState.activePilgrimCount})`
        );
      }
    },
    [activeGroup, activeQuestion, quizOutcome, health, lives]
  );

  const handleCameraPreset = useCallback((preset: TavafCameraPreset) => {
    setSettings((prev) => {
      const next = { ...prev, cameraPreset: preset };
      saveTavafProgress(simRef.current, next);
      return next;
    });
    orbitCtrlRef.current?.applyPreset(preset, false);
  }, []);

  // Isolated Three.js Mount Effect
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const rt = createManagedThreeRuntime(container, {
      fov: 48,
      near: 0.3,
      far: 220,
      background: 0xe3d8c7,
      exposure: 0.88,
    });

    const { scene, camera, renderer, isSoftwareGl } = rt;
    const world = buildKaabaWorld(scene, renderer, isSoftwareGl);
    const crowdMgr = new PilgrimCrowdManager(scene, renderer);
    crowdMgr.syncWaitingGroups(simRef.current.waitingGroups);
    crowdMgrRef.current = crowdMgr;

    const orbitCtrl = new TavafOrbitController(camera, renderer.domElement, isSoftwareGl);
    orbitCtrlRef.current = orbitCtrl;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (uiModeRef.current !== 'playing') {
        hoveredGroupIdRef.current = null;
        return;
      }
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(crowdMgr.getRaycastTargets(), false);
      const hitId = hits.length > 0 ? String(hits[0].object.userData?.waitingGroupId || '') : null;
      hoveredGroupIdRef.current = hitId || null;
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (uiModeRef.current !== 'playing') return;
      const start = pointerDownPosRef.current;
      pointerDownPosRef.current = null;
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) {
        return; // User was orbiting camera
      }
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(crowdMgr.getRaycastTargets(), false);
      if (hits.length > 0) {
        const hitId = String(hits[0].object.userData?.waitingGroupId || '');
        const wg = simRef.current.waitingGroups.find((g) => g.id === hitId && !g.admitted);
        if (wg) {
          openWaitingGroupQuiz(wg);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    rt.startLoop((dt, elapsed) => {
      // Advance counter-clockwise Mataf simulation
      stepMatafCrowdPositions(simRef.current.agents, dt);
      crowdMgr.updateCrowdVisuals(
        simRef.current.agents,
        elapsed,
        hoveredGroupIdRef.current
      );

      // Gentle pulse on Hacerü'l-Esved starting line
      const glowMat = world.hacerLineGlow.material as THREE.MeshStandardMaterial;
      glowMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 2.2) * 0.2;

      // Gentle idle showcase orbit only on Title screen
      if (uiModeRef.current === 'title') {
        const theta = elapsed * 0.14;
        camera.position.x = Math.cos(theta) * 35;
        camera.position.z = Math.sin(theta) * 35;
        camera.position.y = 20;
        orbitCtrl.controls.target.set(0, 2.5, 0);
      }
      orbitCtrl.update(dt);
    });

    return () => {
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      orbitCtrl.dispose();
      rt.dispose();
    };
  }, [openWaitingGroupQuiz]);

  const activeWaitingGroups = simState.waitingGroups.filter((g) => !g.admitted);

  return (
    <div
      ref={shellRef}
      data-testid="tavaf3d-shell"
      className="fixed inset-0 z-50 bg-[#0B0D12] overflow-hidden select-none font-sans"
    >
      {/* Isolated 3D WebGL Viewport */}
      <div
        ref={mountRef}
        data-testid="tavaf3d-canvas-host"
        className="absolute inset-0"
      />

      {/* TOP HUD BAR (Zero backdrop-blur over WebGL!) */}
      <header className="relative z-30 w-full px-3 sm:px-5 pt-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto flex-wrap">
          <button
            type="button"
            data-testid="tavaf-back-btn"
            onClick={handleSafeBack}
            className="bg-[#161922] hover:bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/70 px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shadow"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Çıkış</span>
          </button>

          <div
            data-testid="tavaf-level-badge"
            className="bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums shadow"
          >
            Sv. {simState.level}
          </div>

          <div
            data-testid="tavaf-crowd-counter"
            className="bg-[#1B4D3E] border border-[#D4AF37]/80 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 tabular-nums shadow"
          >
            <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Tavaf Eden: {simState.activePilgrimCount}</span>
          </div>

          <div className="bg-[#161922] border border-emerald-500/50 text-emerald-200 px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums shadow">
            ✓ {simState.correctAnswers} Doğru
          </div>

          <div className="bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] px-2.5 py-1.5 rounded-xl text-xs font-black tabular-nums shadow">
            ⭐ {displayedScore}
          </div>

          <div
            data-testid="3d-health-bar"
            className="bg-[#161922] border border-emerald-500/45 px-2 py-1.5 rounded-xl flex items-center gap-1.5 shadow"
            title={`Sağlık: %${health}`}
          >
            <span className="text-[11px] font-black text-emerald-300">💚</span>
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
            data-testid="3d-lives"
            className="bg-[#161922] border border-[#D4AF37]/55 px-2 py-1.5 rounded-xl flex items-center gap-0.5 text-xs shadow"
            title={`${lives} Can`}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < lives ? 'opacity-100' : 'opacity-25'}>
                🌙
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          {uiMode === 'playing' && (
            <div className="hidden md:flex items-center bg-[#161922] border border-[#D4AF37]/50 rounded-xl p-0.5 gap-0.5 shadow">
              {(['courtyard', 'kaaba', 'groups'] as TavafCameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleCameraPreset(preset)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer flex items-center gap-1 ${
                    settings.cameraPreset === preset
                      ? 'bg-[#D4AF37] text-[#121316]'
                      : 'text-[#F3E5AB] hover:bg-[#1B4D3E]'
                  }`}
                >
                  <Camera className="w-3 h-3" />
                  <span>
                    {preset === 'courtyard' ? 'Avlu' : preset === 'kaaba' ? 'Kâbe' : 'Gruplar'}
                  </span>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setReturnMode(uiMode === 'title' ? 'title' : 'playing');
              setUiMode('categories');
            }}
            aria-label="Kategoriler"
            title="Öğrenme Kategorileri"
            className="p-2 rounded-xl bg-[#161922] hover:bg-[#1B4D3E] border border-[#D4AF37]/55 text-[#F3E5AB] cursor-pointer shadow"
          >
            <BookOpen className="w-4 h-4 text-[#D4AF37]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setReturnMode(uiMode === 'title' ? 'title' : 'playing');
              setUiMode('settings');
            }}
            aria-label="Ayarlar"
            title="Oyun Ayarları"
            className="p-2 rounded-xl bg-[#161922] hover:bg-[#1B4D3E] border border-[#D4AF37]/55 text-[#F3E5AB] cursor-pointer shadow"
          >
            <Settings className="w-4 h-4 text-[#D4AF37]" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="p-2 rounded-xl bg-[#161922] border border-[#D4AF37]/55 text-[#F3E5AB] cursor-pointer shadow"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#D4AF37]" />
            )}
          </button>

          <button
            type="button"
            data-testid="tavaf3d-fullscreen-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className={`p-2 rounded-xl border cursor-pointer shadow ${
              isFullscreen
                ? 'bg-[#D4AF37] border-[#FFF8E7] text-[#121316]'
                : 'bg-[#161922] border-[#D4AF37]/60 text-[#F3E5AB]'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4 text-[#D4AF37]" />
            )}
          </button>
        </div>
      </header>

      {/* FEEDBACK BANNER */}
      {banner && uiMode === 'playing' && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-[#1B4D3E] border-2 border-[#D4AF37] text-[#F3E5AB] px-4 py-1.5 rounded-2xl text-xs sm:text-sm font-black shadow-2xl max-w-[92vw] text-center">
          {banner}
        </div>
      )}

      {/* INITIAL EMPTY MATAF GUIDANCE + WAITING GROUPS QUICK-TAP BAR */}
      {uiMode === 'playing' && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[96vw] max-w-5xl flex flex-col items-center gap-2 pointer-events-none">
          {simState.activePilgrimCount === 0 && (
            <div className="bg-[#121316]/95 border border-[#D4AF37] text-[#F3E5AB] px-4 py-1.5 rounded-2xl text-xs font-extrabold shadow-xl text-center">
              ✨ Kâbe çevresi henüz sakin! Aşağıdaki veya avlu kenarındaki bekleyen gruplara dokunarak ilk grubu tavafa davet et.
            </div>
          )}

          <div
            data-testid="tavaf-waiting-groups-bar"
            className="pointer-events-auto w-full bg-[#121316]/95 border-2 border-[#D4AF37]/70 rounded-2xl p-2 flex items-center gap-2 overflow-x-auto shadow-2xl"
          >
            <div className="shrink-0 px-2 text-[11px] font-black text-[#D4AF37] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bekleyen Gruplar:</span>
            </div>
            {activeWaitingGroups.map((wg) => {
              const cat = getCategoryMeta(wg.categoryId);
              return (
                <button
                  key={wg.id}
                  type="button"
                  data-testid={`waiting-group-btn-${wg.categoryId}`}
                  onClick={() => openWaitingGroupQuiz(wg)}
                  className="shrink-0 bg-[#1B4D3E] hover:bg-[#276B56] border border-[#D4AF37]/80 text-[#F3E5AB] px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition"
                >
                  <span>{cat.icon}</span>
                  <span>{wg.label}</span>
                  <span className="bg-[#D4AF37] text-[#121316] px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums">
                    +{wg.groupSize}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* START MENU (Solid opaque dark card — NO backdrop-blur over WebGL!) */}
      {uiMode === 'title' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-40">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-7 max-w-lg w-full text-center shadow-2xl flex flex-col gap-4">
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-14 h-14 rounded-2xl bg-[#1B4D3E] border-2 border-[#D4AF37] flex items-center justify-center text-3xl shrink-0">
                🕋
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-[#F3E5AB]">
                  Tavaf Macerası 3D
                </h1>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Başlangıçta Kâbe çevresi sakin! Dışarıda bekleyen grupların İslamî bilgi sorularını çöz, saat yönünün tersine tavaf halkasını büyüt!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-3 text-center">
              <div>
                <div className="text-[10px] text-slate-400 font-bold">KATEGORİ</div>
                <div className="text-base font-black text-[#F3E5AB]">9 Bölüm</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-bold">SORU HAVUZU</div>
                <div className="text-base font-black text-[#D4AF37]">{TAVAF_QUESTION_BANK.length} Soru</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-bold">YAŞ GRUBU</div>
                <div className="text-base font-black text-emerald-300">5–10 Yaş</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                data-testid="tavaf-start-btn"
                onClick={handleStartNewGame}
                className="w-full py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm border-2 border-[#FFF8E7] shadow-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Oyuna Başla</span>
              </button>

              {savedSnapshot && savedSnapshot.activePilgrimCount > 0 && (
                <button
                  type="button"
                  data-testid="tavaf-resume-btn"
                  onClick={handleResumeSavedGame}
                  className="w-full py-3 rounded-2xl bg-[#1B4D3E] hover:bg-[#246350] text-[#F3E5AB] font-black text-xs border border-[#D4AF37]/70 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    Kaldığım Yerden Devam Et ({savedSnapshot.activePilgrimCount} Kişi · Sv. {savedSnapshot.level})
                  </span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReturnMode('title');
                    setUiMode('categories');
                  }}
                  className="py-2.5 rounded-xl bg-[#1A1C20] hover:bg-[#242830] text-[#F3E5AB] border border-[#D4AF37]/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Öğrenme Kategorileri</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReturnMode('title');
                    setUiMode('settings');
                  }}
                  className="py-2.5 rounded-xl bg-[#1A1C20] hover:bg-[#242830] text-[#F3E5AB] border border-[#D4AF37]/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Oyun Ayarları</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="py-2 rounded-xl bg-[#1A1C20] text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />}
                  <span>{isMuted ? 'Sesi Aç' : 'Ses Açık'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReturnMode('title');
                    setUiMode('parentInfo');
                  }}
                  className="py-2 rounded-xl bg-[#1A1C20] text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 text-sky-400" />
                  <span>Ebeveyn Bilgisi</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="py-2 rounded-xl bg-[#1A1C20] text-[#F3E5AB] border border-[#D4AF37]/40 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3 text-[#D4AF37]" />
                  <span>Çıkış</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUIZ MODAL */}
      {uiMode === 'quiz' && activeGroup && activeQuestion && (
        <div
          data-testid="tavaf-quiz-modal"
          className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50"
        >
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-6 max-w-xl w-full shadow-2xl flex flex-col gap-3.5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{getCategoryMeta(activeGroup.categoryId).icon}</span>
                <div>
                  <div className="text-xs font-black text-[#D4AF37]">
                    {getCategoryMeta(activeGroup.categoryId).title}
                  </div>
                  <div className="text-[11px] text-emerald-300 font-bold">
                    Doğru cevapta +{activeGroup.groupSize} kişi tavafa katılır!
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.warmup();
                    sound.speakTurkish(activeQuestion.prompt);
                  }}
                  className="p-2 rounded-xl bg-[#1A1C20] border border-[#D4AF37]/40 text-[#F3E5AB] cursor-pointer"
                  title="Soruyu Dinle"
                >
                  <Volume2 className="w-4 h-4 text-[#D4AF37]" />
                </button>
                <button
                  type="button"
                  onClick={() => setUiMode('playing')}
                  aria-label="Kapat"
                  className="p-2 rounded-xl bg-[#1A1C20] border border-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-[#1A1C20] border border-[#D4AF37]/35 rounded-2xl p-4">
              <h2 className="text-base sm:text-lg font-black text-[#F3E5AB] leading-snug">
                {activeQuestion.prompt}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {activeQuestion.options.map((opt, idx) => {
                const letters = ['A', 'B', 'C', 'D'];
                const isSelected = selectedOption === idx;
                const isRightOption = idx === activeQuestion.correctIndex;
                const revealRight = quizOutcome === 'correct' && isRightOption;
                const revealWrong = quizOutcome === 'wrong' && isSelected;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`tavaf-quiz-opt-${idx}`}
                    data-correct={isRightOption ? 'true' : 'false'}
                    onClick={() => handleAnswerOption(idx)}
                    disabled={quizOutcome === 'correct'}
                    className={`w-full text-left px-4 py-3 rounded-2xl border-2 text-xs sm:text-sm font-bold flex items-center gap-3 transition cursor-pointer ${
                      revealRight
                        ? 'bg-emerald-700 border-emerald-300 text-white'
                        : revealWrong
                        ? 'bg-rose-900/90 border-rose-400 text-rose-100'
                        : 'bg-[#1A1C20] hover:bg-[#1B4D3E] border-[#D4AF37]/35 text-[#F3E5AB]'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#121316] border border-[#D4AF37]/50 flex items-center justify-center text-xs font-black text-[#D4AF37] shrink-0">
                      {letters[idx]}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            {quizOutcome === 'idle' && (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>{showHint ? 'İpucunu Gizle' : 'İpucu Göster'}</span>
                </button>
              </div>
            )}

            {(showHint || quizOutcome === 'wrong') && quizOutcome !== 'correct' && (
              <div className="bg-amber-950/75 border border-amber-400/50 rounded-2xl p-3 text-xs text-amber-100 leading-relaxed">
                <strong>
                  {quizOutcome === 'wrong' ? '💛 Çok yaklaştın! Tekrar dene: ' : '💡 İpucu: '}
                </strong>
                {activeQuestion.hint}
              </div>
            )}

            {quizOutcome === 'correct' && (
              <div className="bg-emerald-950/85 border-2 border-emerald-400 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-emerald-200 font-black text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Maşallah! +{lastAdmittedCount} kişi Kâbe çevresinde tavafa katıldı!</span>
                </div>
                <p className="text-xs text-emerald-100 leading-relaxed">
                  {activeQuestion.explanation}
                </p>
                <button
                  type="button"
                  data-testid="tavaf-quiz-continue-btn"
                  onClick={() => {
                    setUiMode('playing');
                    setActiveGroup(null);
                  }}
                  className="w-full py-3 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm cursor-pointer"
                >
                  Tavafı İzle ve Devam Et →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LEARNING CATEGORIES MODAL */}
      {uiMode === 'categories' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-5 sm:p-6 max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-lg font-black text-[#F3E5AB]">
                  Öğrenme Kategorileri (9 Bölüm · {TAVAF_QUESTION_BANK.length} Soru)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUiMode(returnMode)}
                className="p-2 rounded-xl bg-[#1A1C20] border border-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {TAVAF_CATEGORIES.map((cat) => {
                const catTotal = TAVAF_QUESTION_BANK.filter((q) => q.categoryId === cat.id).length;
                const catSolved = TAVAF_QUESTION_BANK.filter(
                  (q) => q.categoryId === cat.id && simState.answeredQuestionIds.includes(q.id)
                ).length;
                return (
                  <div
                    key={cat.id}
                    className="bg-[#1A1C20] border border-[#D4AF37]/35 rounded-2xl p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{cat.icon}</span>
                      <span className="text-[10px] font-black text-[#D4AF37] tabular-nums">
                        {catSolved}/{catTotal} Çözüldü
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-[#F3E5AB]">{cat.title}</h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{cat.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="bg-[#1A1C20] border border-[#D4AF37]/30 rounded-2xl p-3">
              <div className="text-xs font-black text-[#F3E5AB] mb-2">Kazanılan Rozetler:</div>
              <div className="flex flex-wrap gap-2">
                {TAVA_ACHIEVEMENTS.map((a) => {
                  const unlocked = simState.achievements.includes(a.title);
                  return (
                    <span
                      key={a.id}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                        unlocked
                          ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB]'
                          : 'bg-[#121316] border-slate-700 text-slate-400'
                      }`}
                    >
                      {unlocked ? '🏆 ' : '🔒 '}
                      {a.title}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {uiMode === 'settings' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-[#F3E5AB]">Oyun Ayarları</h2>
              <button
                type="button"
                onClick={() => setUiMode(returnMode)}
                className="p-2 rounded-xl bg-[#1A1C20] border border-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center justify-between bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/30 cursor-pointer">
              <span className="text-xs font-bold text-[#F3E5AB]">Sesli Soru Okuma (Türkçe)</span>
              <input
                type="checkbox"
                checked={settings.voiceNarration}
                onChange={(e) => {
                  const next = { ...settings, voiceNarration: e.target.checked };
                  setSettings(next);
                  saveTavafProgress(simRef.current, next);
                }}
                className="w-4 h-4 accent-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/30 cursor-pointer">
              <span className="text-xs font-bold text-[#F3E5AB]">Oyun Efekt Sesleri</span>
              <input
                type="checkbox"
                checked={settings.sfxEnabled}
                onChange={(e) => {
                  const next = { ...settings, sfxEnabled: e.target.checked };
                  setSettings(next);
                  saveTavafProgress(simRef.current, next);
                }}
                className="w-4 h-4 accent-[#D4AF37]"
              />
            </label>

            <div className="bg-[#1A1C20] p-3 rounded-2xl border border-[#D4AF37]/30 flex flex-col gap-2">
              <div className="text-xs font-bold text-[#F3E5AB]">Varsayılan Kamera Açısı</div>
              <div className="grid grid-cols-3 gap-2">
                {(['courtyard', 'kaaba', 'groups'] as TavafCameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleCameraPreset(p)}
                    className={`py-2 rounded-xl text-xs font-black cursor-pointer ${
                      settings.cameraPreset === p
                        ? 'bg-[#D4AF37] text-[#121316]'
                        : 'bg-[#121316] text-slate-300 border border-slate-700'
                    }`}
                  >
                    {p === 'courtyard' ? 'Genel Avlu' : p === 'kaaba' ? 'Kâbe Yakın' : 'Gruplar'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                resetTavafProgress();
                setSavedSnapshot(null);
                const fresh = createInitialTavafSimulationState(1);
                simRef.current = fresh;
                setSimState(fresh);
                setDisplayedScore(0);
                setUiMode('title');
              }}
              className="py-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-xs font-bold cursor-pointer"
            >
              Kayıtlı İlerlemeyi Sıfırla
            </button>
          </div>
        </div>
      )}

      {/* PARENT / TEACHER PEDAGOGY MODAL */}
      {uiMode === 'parentInfo' && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-sky-400" />
                <h2 className="text-lg font-black text-[#F3E5AB]">Ebeveyn &amp; Öğretmen Bilgisi</h2>
              </div>
              <button
                type="button"
                onClick={() => setUiMode(returnMode)}
                className="p-2 rounded-xl bg-[#1A1C20] border border-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>Tavaf Macerası 3D</strong>, 5–10 yaş arası çocuklara Kâbe sevgisini, saat yönünün tersine tavaf düzenini ve temel İslamî bilgileri sakin, saygılı ve teşvik edici bir 3D ortamda öğretir.
            </p>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
              <li>Başlangıçta avlu sakindir; çocuk sorulara doğru cevap verdikçe yeni gruplar tavaf halkasına katılır.</li>
              <li>Yanlış cevaplarda cezalandırma yerine ipucu gösterilir ve çocuk nazikçe tekrar denemeye teşvik edilir.</li>
              <li>9 kategoride {TAVAF_QUESTION_BANK.length} özgün soru bulunur ve ilerleme cihazda güvenle saklanır.</li>
            </ul>
            <button
              type="button"
              onClick={() => setUiMode(returnMode)}
              className="py-2.5 rounded-xl bg-[#D4AF37] text-[#121316] font-black text-xs cursor-pointer"
            >
              Anladım
            </button>
          </div>
        </div>
      )}

      {/* SOFT REST MODAL WHEN 3 LIVES SPENT */}
      {restModalOpen && (
        <div className="fixed inset-0 bg-[#0B0D12]/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 max-w-sm w-full text-center flex flex-col gap-3.5 shadow-2xl">
            <div className="text-4xl">🌙</div>
            <h2 className="text-lg font-black text-[#F3E5AB]">Küçük Bir Zemzem Molası</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sorularda ipuçlarını kullanarak kolayca doğru cevabı bulabilirsin! İlerlemen güvende.
            </p>
            <button
              type="button"
              onClick={() => {
                setHealth(100);
                setLives(3);
                setRestModalOpen(false);
                setUiMode('playing');
              }}
              className="py-3 rounded-2xl bg-[#D4AF37] text-[#121316] font-black text-sm cursor-pointer"
            >
              Tavafa Devam Et ✨
            </button>
            <button
              type="button"
              onClick={handleStartNewGame}
              className="py-2.5 rounded-2xl bg-[#1A1C20] border border-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
            >
              Baştan Başla
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
