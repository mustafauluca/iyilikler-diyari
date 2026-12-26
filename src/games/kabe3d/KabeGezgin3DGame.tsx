import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameRunState, stepClickToMoveXZ } from '../../engine/gameLogic';
import { JoystickVector, evaluateBackExitAttempt, isTouchOverlayVisible } from '../../engine/hybridInputLogic';
import {
  GameLevelProgress,
  TOTAL_ARCADE_LEVELS,
  getLevelDifficulty,
  isLevelUnlocked,
  loadGameProgress,
  saveGameLevelWin,
} from '../../engine/levelProgressionLogic';
import {
  buildSkyGradientDome,
  buildTexturedCloudGroup,
  createManagedThreeRuntime,
  createMarbleTileTexture,
  createMatteCeramicBumpTexture,
  createSandTerrainTexture,
} from '../threeCore/threeRuntime';
import {
  animateArticulatedHumanoid3D,
  buildArticulatedHumanoid3D,
  buildDatePalmGroup,
  buildDesertMountainsRing,
  buildDetailedKaaba,
  buildOrnateLanternPost,
  buildSafaMerveGallery,
  buildZemzemPavilion,
} from '../threeCore/worldProps3D';
import { getActiveQualityProfile, stepSpring1D } from '../../engine/qualitySettingsLogic';
import { HybridTouchControls } from '../../components/HybridTouchControls';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import { useFullscreen } from '../../utils/useFullscreen';
import {
  ArrowLeft,
  Camera,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface KabeGezgin3DProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

type CamPreset = 'wide' | 'close' | 'aerial';

interface LandmarkMeta {
  id: string;
  name: string;
  x: number;
  z: number;
  desc: string;
  duaArabic: string;
  duaTr: string;
}

const LANDMARKS: LandmarkMeta[] = [
  {
    id: 'kabe',
    name: 'Kâbe-i Muazzama',
    x: 0,
    z: 13.5,
    desc: 'Müslümanların kıblesi olan Kâbe; siyah ipek örtüsü ve altın hat kuşağı ile Mescid-i Haram’ın kalbidir.',
    duaArabic: 'رَبَّنَا تَقَبَّلْ مِنَّا',
    duaTr: 'Rabbimiz, bizden kabul eyle!',
  },
  {
    id: 'hacerul_esved',
    name: 'Hacerü’l-Esved',
    x: 9.6,
    z: 9.6,
    desc: 'Kâbe’nin güneydoğu köşesinde yer alan ve Tavaf’ın başlangıç noktasını gösteren mübarek taş.',
    duaArabic: 'بِسْمِ اللَّهِ وَاللَّهُ أَكْبَرُ',
    duaTr: 'Allah’ın adıyla, Allah en büyüktür!',
  },
  {
    id: 'makam_ibrahim',
    name: 'Makam-ı İbrahim',
    x: 15.0,
    z: -2.6,
    desc: 'Hz. İbrahim’in Kâbe’yi inşa ederken üzerine çıktığı hatıra taşı.',
    duaArabic: 'سَلَامٌ عَلَىٰ إِبْرَاهِيمَ',
    duaTr: 'Hz. İbrahim’e selam olsun!',
  },
  {
    id: 'hicr_ismail',
    name: 'Hicr-i İsmail (Hatim)',
    x: -12.6,
    z: -0.6,
    desc: 'Kâbe’nin yanındaki yarım ay şeklindeki beyaz mermer duvarla çevrili mübarek alan.',
    duaArabic: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ',
    duaTr: 'Allah’ı tesbih eder, O’na hamd ederim!',
  },
  {
    id: 'zemzem',
    name: 'Zemzem Pınarı',
    x: 22.0,
    z: 18.0,
    desc: 'Hz. Hacer ve Hz. İsmail’e çölde rahmet olarak ikram edilen şifalı Zemzem suyu.',
    duaArabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا',
    duaTr: 'Allah’ım, Senden faydalı ilim ve şifa isterim!',
  },
  {
    id: 'safa_merve',
    name: 'Safa & Merve Tepeleri',
    x: 34.0,
    z: -14.0,
    desc: 'Hz. Hacer annemizin gayret ve duasını hatırlatan Safa ile Merve arasındaki yürüyüş yolu.',
    duaArabic: 'رَبِّ اغْفِرْ وَارْحَمْ',
    duaTr: 'Rabbim, bağışla ve merhamet eyle!',
  },
];

interface GiftItem {
  id: number;
  kind: 'gift' | 'dua' | 'hurma' | 'zemzem';
  label: string;
  duaArabic?: string;
  duaTr?: string;
  x: number;
  z: number;
  collected: boolean;
  mesh?: THREE.Group;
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

// Explorer character is built cleanly via shared multi-jointed buildArticulatedHumanoid3D rig.

function buildSculptedCollectibleMesh(kind: GiftItem['kind']): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc2a15a, roughness: 0.42, metalness: 0.56, envMapIntensity: 0.28 });
  const ringColor =
    kind === 'gift' ? 0xd99b3c : kind === 'dua' ? 0x2f8f6b : kind === 'hurma' ? 0xc27834 : 0x4ca1c9;

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  g.add(halo);

  const item = new THREE.Group();
  if (kind === 'hurma') {
    // Woven date basket + oval dates
    const basketMat = new THREE.MeshStandardMaterial({ color: 0xa46224, roughness: 0.84, envMapIntensity: 0.2 });
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.44, 14), basketMat);
    basket.position.y = 0.48;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 18), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.7;
    item.add(basket, rim);
    const dateMat = new THREE.MeshStandardMaterial({ color: 0x6b3214, roughness: 0.55, envMapIntensity: 0.24 });
    for (let d = 0; d < 7; d++) {
      const ang = (d / 6) * Math.PI * 2;
      const r = d === 6 ? 0 : 0.2;
      const dtMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), dateMat);
      dtMesh.scale.set(0.8, 1.35, 0.8);
      dtMesh.position.set(Math.cos(ang) * r, d === 6 ? 0.78 : 0.7, Math.sin(ang) * r);
      dtMesh.rotation.z = 0.35 * Math.cos(ang);
      item.add(dtMesh);
    }
  } else if (kind === 'zemzem') {
    // LatheGeometry Silver/Brass Zemzem Ewer (Ibrik)
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.34, metalness: 0.72, envMapIntensity: 0.3 });
    const pts = [
      new THREE.Vector2(0, 0.2),
      new THREE.Vector2(0.26, 0.24),
      new THREE.Vector2(0.18, 0.38),
      new THREE.Vector2(0.38, 0.68),
      new THREE.Vector2(0.16, 0.98),
      new THREE.Vector2(0.22, 1.15),
      new THREE.Vector2(0.08, 1.28),
      new THREE.Vector2(0, 1.35),
    ];
    const ewer = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), silverMat);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 14, Math.PI * 1.15), goldMat);
    handle.position.set(-0.26, 0.78, 0);
    handle.rotation.z = Math.PI * 0.45;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.45, 8), goldMat);
    spout.position.set(0.35, 0.84, 0);
    spout.rotation.z = -0.7;
    item.add(ewer, handle, spout);
  } else if (kind === 'dua') {
    // Rolled Parchment Scroll with Gold Rods + Emerald Ribbon
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xe6dac2, roughness: 0.82, envMapIntensity: 0.22 });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x256d53, roughness: 0.65, envMapIntensity: 0.22 });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.78, 16), paperMat);
    roll.rotation.z = Math.PI / 2;
    roll.rotation.y = 0.35;
    roll.position.y = 0.72;
    const capL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
    capL.position.set(-0.39, 0.72, 0.14);
    const capR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
    capR.position.set(0.39, 0.72, -0.14);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.15, 16), emeraldMat);
    band.rotation.z = Math.PI / 2;
    band.rotation.y = 0.35;
    band.position.y = 0.72;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), goldMat);
    gem.position.set(0, 0.96, 0);
    item.add(roll, capL, capR, band, gem);
  } else {
    // Ornate Treasure Chest
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a4b21, roughness: 0.72, envMapIntensity: 0.22 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.44, 0.5), woodMat);
    box.position.y = 0.48;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.7, 12, 1, false, 0, Math.PI),
      woodMat
    );
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.7;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.15), goldMat);
    strap.position.y = 0.56;
    const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
    clasp.position.set(0, 0.66, 0.28);
    item.add(box, lid, strap, clasp);
  }

  g.add(item);
  return g;
}

function buildLandmarkPedestal(): { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xddd0bc, roughness: 0.84, envMapIntensity: 0.22 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xbca059, roughness: 0.44, metalness: 0.56, envMapIntensity: 0.28 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.32, 8), marbleMat);
  base.position.y = 0.16;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 1.45, 8), marbleMat);
  shaft.position.y = 1.02;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.3, 0.26, 8), brassMat);
  crown.position.y = 1.84;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xd49c3f,
    emissive: 0x8f5b16,
    emissiveIntensity: 0.42,
    roughness: 0.38,
    metalness: 0.32,
    envMapIntensity: 0.28,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crystalMat);
  crystal.position.y = 2.52;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.09, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0xd49c3f, emissive: 0x734a12, roughness: 0.58, envMapIntensity: 0.24 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;

  group.add(base, shaft, crown, crystal, ring);
  return { group, crystal, ring };
}

function buildEmberBrazier(): THREE.Group {
  const g = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.85 });
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
    roughness: 0.3,
  });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.48, 0.45, 12), basaltMat);
  bowl.position.y = 0.23;
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 8), fireMat);
  coals.scale.set(1, 0.42, 1);
  coals.position.y = 0.44;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 0.98, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(bowl, coals, ring);
  return g;
}

function buildCourtyardColonnadeAndMinarets(renderer: THREE.WebGLRenderer): THREE.Group {
  const g = new THREE.Group();
  const marbleTex = createMarbleTileTexture(renderer, '#DFD2BE', '#C4B39A', '#B69A60');
  marbleTex.repeat.set(6, 1);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: marbleTex,
    color: 0xffffff,
    roughness: 0.86,
    envMapIntensity: 0.22,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb5, roughness: 0.88, envMapIntensity: 0.22 });
  const archPanelMat = new THREE.MeshStandardMaterial({ color: 0xcab596, roughness: 0.9, envMapIntensity: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xbca059, roughness: 0.46, metalness: 0.52, envMapIntensity: 0.28 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.82, envMapIntensity: 0.22 });
  const emeraldTrimMat = new THREE.MeshStandardMaterial({ color: 0x456e59, roughness: 0.78, envMapIntensity: 0.22 });

  const span = 54;
  const baySpacing = 9.0;

  const addPorticoSide = (axis: 'x' | 'z', sign: number) => {
    for (let pos = -span + baySpacing / 2; pos <= span - baySpacing / 2; pos += baySpacing) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 7.2, 10), creamMat);
      col.castShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 1.35), archPanelMat);
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(3.6, 0.3, 8, 16, Math.PI),
        archPanelMat
      );
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        domeMat
      );
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.82, 8), goldMat);

      if (axis === 'z') {
        col.position.set(pos, 3.6, sign * span);
        base.position.set(pos, 0.28, sign * span);
        arch.position.set(pos + baySpacing / 2, 5.2, sign * span);
        dome.position.set(pos, 7.75, sign * span);
        finial.position.set(pos, 10.1, sign * span);
      } else {
        col.position.set(sign * span, 3.6, pos);
        base.position.set(sign * span, 0.28, pos);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(sign * span, 5.2, pos + baySpacing / 2);
        dome.position.set(sign * span, 7.75, pos);
        finial.position.set(sign * span, 10.1, pos);
      }
      g.add(col, base, dome, finial);
      if (pos < span - baySpacing) g.add(arch);
    }

    // Continuous architrave cornice + emerald frieze + outer sanctuary wall
    const wallLen = span * 2 + 2.0;
    const beam = new THREE.Mesh(
      axis === 'z' ? new THREE.BoxGeometry(wallLen, 0.95, 2.0) : new THREE.BoxGeometry(2.0, 0.95, wallLen),
      stoneMat
    );
    beam.position.set(axis === 'x' ? sign * span : 0, 7.35, axis === 'z' ? sign * span : 0);

    const frieze = new THREE.Mesh(
      axis === 'z' ? new THREE.BoxGeometry(wallLen, 0.28, 2.15) : new THREE.BoxGeometry(2.15, 0.28, wallLen),
      emeraldTrimMat
    );
    frieze.position.set(axis === 'x' ? sign * span : 0, 7.72, axis === 'z' ? sign * span : 0);

    const outerWall = new THREE.Mesh(
      axis === 'z' ? new THREE.BoxGeometry(wallLen, 7.6, 0.7) : new THREE.BoxGeometry(0.7, 7.6, wallLen),
      archPanelMat
    );
    outerWall.position.set(
      axis === 'x' ? sign * (span + 1.8) : 0,
      3.8,
      axis === 'z' ? sign * (span + 1.8) : 0
    );
    outerWall.receiveShadow = true;
    g.add(beam, frieze, outerWall);
  };

  addPorticoSide('z', -1);
  addPorticoSide('z', 1);
  addPorticoSide('x', -1);
  addPorticoSide('x', 1);

  // 4 Tall Multi-Tier Corner Minarets scaled cleanly to the spacious 108m plaza
  const corners: Array<[number, number]> = [
    [-span, -span],
    [span, -span],
    [-span, span],
    [span, span],
  ];
  corners.forEach(([mx, mz]) => {
    const minaret = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 3.2), creamMat);
    plinth.position.y = 1.7;
    const lowerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.4, 10.2, 12), creamMat);
    lowerShaft.position.y = 8.5;
    const bal1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.35, 0.72, 12), goldMat);
    bal1.position.y = 13.8;
    const midShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.1, 6.8, 12), creamMat);
    midShaft.position.y = 17.5;
    const bal2 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.08, 0.62, 12), goldMat);
    bal2.position.y = 21.1;
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 2.9, 8), creamMat);
    lantern.position.y = 22.8;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.84, 3.2, 12), goldMat);
    spire.position.y = 25.8;
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 8, 16, Math.PI * 1.4), goldMat);
    crescent.position.y = 27.8;
    crescent.rotation.z = 0.4;
    minaret.add(plinth, lowerShaft, bal1, midShaft, bal2, lantern, spire, crescent);
    minaret.position.set(mx, 0, mz);
    g.add(minaret);
  });

  return g;
}

export const KabeGezgin3DGame: React.FC<KabeGezgin3DProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelProgress, setLevelProgress] = useState<GameLevelProgress>(() =>
    loadGameProgress('tavaf-yardimcisi')
  );
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [runState, setRunState] = useState<GameRunState>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'title';
  });
  const [camPreset, setCamPreset] = useState<CamPreset>('wide');
  const [visitedCount, setVisitedCount] = useState<number>(0);
  const [giftsCount, setGiftsCount] = useState<number>(0);
  const [totalGifts, setTotalGifts] = useState<number>(6);
  const [health, setHealth] = useState<number>(100);
  const [lives, setLives] = useState<number>(3);
  const [score, setScore] = useState<number>(0);
  const [specialCharge, setSpecialCharge] = useState<number>(40);
  const [activeCard, setActiveCard] = useState<{
    title: string;
    desc: string;
    duaArabic?: string;
    duaTr?: string;
  } | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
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
  const showTouchControls =
    runState === 'playing' &&
    isTouchOverlayVisible({ isTouchDevice, lastInputWasKeyboard, manualOverride: null });

  const runStateRef = useRef<GameRunState>(runState);
  const camPresetRef = useRef<CamPreset>(camPreset);
  const camZoomRef = useRef<number>(1);
  const selectedLevelRef = useRef<number>(selectedLevel);
  const healthRef = useRef<number>(100);
  const livesRef = useRef<number>(3);
  const scoreRef = useRef<number>(0);
  const specialRef = useRef<number>(40);
  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<JoystickVector>(ZERO_JOY);
  const clickTargetRef = useRef<{ x: number; z: number } | null>(null);
  const pendingClickRef = useRef<{ ndcX: number; ndcY: number } | null>(null);
  const specialEdgeRef = useRef<boolean>(false);
  const orbitYawRef = useRef<number>(0.24);
  const orbitPitchRef = useRef<number>(0);
  const backExitPendingUntilRef = useRef<number>(0);
  const resetTriggerRef = useRef<number>(0);
  const onAddStarsRef = useRef(onAddStars);
  const onBackRef = useRef(onBackToMenu);
  onAddStarsRef.current = onAddStars;
  onBackRef.current = onBackToMenu;

  useEffect(() => {
    camPresetRef.current = camPreset;
  }, [camPreset]);

  useEffect(() => {
    runStateRef.current = runState;
    document.body.dataset.state = runState;
    if (runState === 'playing' && !isMuted) {
      arcadeSfx.startGameMusic('tavaf-yardimcisi', 'mystic');
    } else {
      arcadeSfx.stopAmbientMusic();
    }
  }, [runState, isMuted]);

  useEffect(() => {
    return () => {
      delete document.body.dataset.state;
      arcadeSfx.stopAmbientMusic();
    };
  }, []);

  const { isFullscreen, toggleFullscreen } = useFullscreen({
    targetRef: shellRef,
    activeGameFullscreenGuard: runState !== 'title',
    onBlockedBackAttempt: () => setBanner('🔒 Tam ekrandasınız! Çıkmak için sağ üstteki Tam Ekran tuşuna basın.'),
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

  const startPlay = useCallback((lv: number) => {
    selectedLevelRef.current = lv;
    setSelectedLevel(lv);
    healthRef.current = 100;
    livesRef.current = 3;
    scoreRef.current = 0;
    specialRef.current = 40;
    setHealth(100);
    setLives(3);
    setScore(0);
    setSpecialCharge(40);
    setVisitedCount(0);
    setGiftsCount(0);
    setActiveCard(null);
    setFinishSummary(null);
    resetTriggerRef.current += 1;
    setRunState('playing');
    arcadeSfx.playSpecialPower();
  }, []);

  const cycleCameraPreset = useCallback(() => {
    setCamPreset((prev) => (prev === 'wide' ? 'close' : prev === 'close' ? 'aerial' : 'wide'));
    camZoomRef.current = 1;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        keysRef.current.add(e.code);
        setLastInputWasKeyboard(true);
      }
      if (e.code === 'KeyE' || e.code === 'ShiftLeft') {
        specialEdgeRef.current = true;
      }
      if (e.code === 'KeyC' && runStateRef.current === 'playing') {
        cycleCameraPreset();
      }
      if (runStateRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startPlay(selectedLevelRef.current);
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && runStateRef.current === 'playing') {
        setRunState('paused');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => keysRef.current.clear();
    const onTouchStart = () => setIsTouchDevice(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('touchstart', onTouchStart);
    };
  }, [cycleCameraPreset, startPlay]);

  // Main Three.js Wide-Angle Masjid al-Haram 3D Scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const runtime = createManagedThreeRuntime(mount, {
      fov: 60,
      near: 0.3,
      far: 380,
      background: 0xddd4c5,
      exposure: 0.85,
    });
    const { scene, camera, renderer } = runtime;
    scene.fog = new THREE.Fog(0xddd4c5, 84, 245);

    const skyDome = buildSkyGradientDome(0x88adc9, 0xbfd4e0, 0xe3d9c8, 250);
    scene.add(skyDome.mesh);

    const cloudGroup = buildTexturedCloudGroup(renderer, {
      count: 18,
      spreadX: 118,
      minY: 26,
      maxY: 42,
      minZ: -120,
      maxZ: 110,
    });
    scene.add(cloudGroup);

    // Calm pastel sunlit sky + sandstone bounce (no neon yellow/white glare)
    const hemi = new THREE.HemisphereLight(0xf2ebe0, 0xa89275, 0.56);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xf6e6ce, 0.88);
    sun.position.set(28, 44, 30);
    if (!runtime.isSoftwareGl) {
      const qpInit = getActiveQualityProfile();
      sun.castShadow = qpInit.shadowsEnabled;
      sun.shadow.mapSize.set(qpInit.shadowMapSize, qpInit.shadowMapSize);
      sun.shadow.camera.left = -58;
      sun.shadow.camera.right = 58;
      sun.shadow.camera.top = 58;
      sun.shadow.camera.bottom = -58;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    // Spacious Matte Pastel Ceramic Courtyard Floor + Textured Outer Sand Terrain
    const outerSandTex = createSandTerrainTexture(renderer, { baseHex: '#D5C3A8' });
    outerSandTex.repeat.set(36, 36);
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(380, 380),
      new THREE.MeshStandardMaterial({
        map: outerSandTex,
        color: 0xffffff,
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.14,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.06;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    const marbleTex = createMarbleTileTexture(renderer, '#CEC1AE', '#B2A28B', '#B89D65');
    marbleTex.repeat.set(30, 30);
    const ceramicBump = createMatteCeramicBumpTexture(renderer);
    ceramicBump.repeat.set(30, 30);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(116, 116),
      new THREE.MeshStandardMaterial({
        map: marbleTex,
        bumpMap: ceramicBump,
        bumpScale: 0.018,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.22,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Mataf Circular Stone Inlay Ring around larger Kaaba
    const matafRing = new THREE.Mesh(
      new THREE.RingGeometry(11.4, 12.1, 64),
      new THREE.MeshStandardMaterial({
        color: 0xbca274,
        roughness: 0.78,
        metalness: 0.08,
        envMapIntensity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    matafRing.rotation.x = -Math.PI / 2;
    matafRing.position.y = 0.015;
    scene.add(matafRing);

    // Grand Central Detailed Kaaba (larger, majestic proportions)
    const kaaba = buildDetailedKaaba(renderer, 1.68);
    scene.add(kaaba);

    // Makam-ı İbrahim Ornate Filigree Glass Pavilion
    const maqamGroup = new THREE.Group();
    const maqamBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.96, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0xddd0bc, roughness: 0.84, envMapIntensity: 0.22 })
    );
    maqamBase.position.y = 0.18;
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xbca059, roughness: 0.44, metalness: 0.56, envMapIntensity: 0.28 });
    const glassCube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.6, 1.35, 8),
      new THREE.MeshPhysicalMaterial({ color: 0x99cde3, transparent: true, opacity: 0.45, roughness: 0.2, envMapIntensity: 0.25 })
    );
    glassCube.position.y = 1.02;
    const innerStone = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.52, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x92541d, roughness: 0.72 })
    );
    innerStone.position.y = 0.72;
    const maqamDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.64, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      brassMat
    );
    maqamDome.position.y = 1.66;
    const maqamFinial = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 8), brassMat);
    maqamFinial.position.y = 2.45;
    maqamGroup.add(maqamBase, glassCube, innerStone, maqamDome, maqamFinial);
    maqamGroup.scale.setScalar(1.18);
    maqamGroup.position.set(15.0, 0, -2.6);
    scene.add(maqamGroup);

    // Hicr-i İsmail (Hatim) Stepped Marble Semi-Circular Wall
    const hatimGroup = new THREE.Group();
    const hatimMat = new THREE.MeshStandardMaterial({ color: 0xdfd2bf, roughness: 0.84, envMapIntensity: 0.22 });
    const hatimWall = new THREE.Mesh(
      new THREE.TorusGeometry(4.95, 0.46, 10, 32, Math.PI),
      hatimMat
    );
    hatimWall.rotation.x = Math.PI / 2;
    hatimWall.rotation.z = Math.PI / 2;
    hatimWall.position.set(-6.8, 0.68, 0);
    hatimWall.castShadow = true;
    const hatimCap = new THREE.Mesh(
      new THREE.TorusGeometry(4.95, 0.52, 8, 32, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xc9b99f, roughness: 0.8, envMapIntensity: 0.22 })
    );
    hatimCap.rotation.x = Math.PI / 2;
    hatimCap.rotation.z = Math.PI / 2;
    hatimCap.position.set(-6.8, 1.15, 0);
    hatimGroup.add(hatimWall, hatimCap);
    scene.add(hatimGroup);

    // Zemzem Columned Pavilion + Fountain
    const zemzemPavilion = buildZemzemPavilion(renderer);
    zemzemPavilion.scale.setScalar(1.22);
    zemzemPavilion.position.set(22.0, 0, 18.0);
    scene.add(zemzemPavilion);

    // Safa & Merve Rocky Corridor + Emerald Milayn Arches
    const safaMerve = buildSafaMerveGallery(renderer);
    safaMerve.scale.setScalar(1.25);
    safaMerve.position.set(34.0, 0, -14.0);
    scene.add(safaMerve);

    // 4-Sided Masjid al-Haram Arched Colonnade & 4 Tall Minarets
    scene.add(buildCourtyardColonnadeAndMinarets(renderer));

    // Surrounding Mecca Desert Mountains Horizon
    scene.add(buildDesertMountainsRing(138, 0xb89f80));

    // Courtyard Date Palms & Ornate Brass Lantern Posts spread widely across plaza
    const palmCoords: Array<[number, number]> = [
      [-36, -36],
      [36, -36],
      [-36, 36],
      [36, 36],
      [-40, 0],
      [0, -40],
      [-26, 28],
      [28, 32],
    ];
    palmCoords.forEach(([px, pz], idx) => {
      const palm = buildDatePalmGroup(1.15 + (idx % 3) * 0.16);
      palm.position.set(px, 0, pz);
      scene.add(palm);
    });

    const lanternCoords: Array<[number, number]> = [
      [-22, -22],
      [22, -22],
      [-22, 22],
      [22, 28],
      [-30, 8],
      [26, 4],
      [0, 34],
      [0, -34],
    ];
    lanternCoords.forEach(([lx, lz]) => {
      const post = buildOrnateLanternPost(3.6);
      post.position.set(lx, 0, lz);
      scene.add(post);
    });

    // 3D Sculpted Landmark Pedestals
    const landmarkNodes = LANDMARKS.map((lm) => {
      const ped = buildLandmarkPedestal();
      ped.group.position.set(lm.x, 0, lm.z);
      scene.add(ped.group);
      return ped;
    });

    // 3D Carved Stone Brazier Hazards
    const hazardSpots = [
      { x: 10.5, z: -16.5 },
      { x: 21.5, z: 8.5 },
      { x: -13.5, z: 22.5 },
    ];
    const hazardBraziers = hazardSpots.map((hs) => {
      const b = buildEmberBrazier();
      b.position.set(hs.x, 0, hs.z);
      scene.add(b);
      return b;
    });

    // Click destination golden pulse ring
    const clickDestRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xd99b3c, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    clickDestRing.rotation.x = -Math.PI / 2;
    clickDestRing.position.set(0, 0.04, 24.0);
    clickDestRing.visible = false;
    scene.add(clickDestRing);

    // Collectible Sculpted 3D Gifts spaced generously across the grand courtyard
    let gifts: GiftItem[] = [];
    const buildGiftsForLevel = (lv: number) => {
      gifts.forEach((g) => g.mesh && scene.remove(g.mesh));
      const basePositions = [
        { x: -8.5, z: 16.5, kind: 'gift' as const, label: 'Sürpriz Hediye 🎁' },
        {
          x: 12.5,
          z: 16.0,
          kind: 'dua' as const,
          label: 'Dua Kartı 🤲',
          duaArabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً',
          duaTr: 'Rabbimiz, bize dünyada ve ahirette iyilik ver!',
        },
        { x: 19.5, z: 5.5, kind: 'hurma' as const, label: 'Medine Hurması 🌴' },
        { x: 26.5, z: 14.5, kind: 'zemzem' as const, label: 'Zemzem İkramı 💧' },
        {
          x: 29.0,
          z: -12.0,
          kind: 'dua' as const,
          label: 'Şükür Duası 🤲',
          duaArabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
          duaTr: 'Âlemlerin Rabbi Allah’a hamd olsun!',
        },
        { x: -18.0, z: -14.0, kind: 'gift' as const, label: 'Altın Hediye 🎁' },
      ];
      const count = Math.min(basePositions.length, 4 + Math.floor(lv / 3));
      gifts = basePositions.slice(0, count).map((p, idx) => {
        const m = buildSculptedCollectibleMesh(p.kind);
        m.position.set(p.x, 0, p.z);
        scene.add(m);
        return { id: idx + 1, ...p, collected: false, mesh: m };
      });
      setTotalGifts(gifts.length);
    };
    buildGiftsForLevel(selectedLevelRef.current);

    // Multi-Jointed Articulated Explorer Hero with Lantern & Cloak
    const playerRig = buildArticulatedHumanoid3D({
      robeHex: 0x4b7760,
      accentHex: 0xc2a15a,
      headwearHex: 0xe6dccb,
      withLantern: true,
      withCloak: true,
      scale: 1.08,
    });
    const player = playerRig.root;
    player.position.set(0, 0, 24.0);
    player.rotation.y = Math.PI;
    scene.add(player);

    // Raycast floor click-to-move, drag-orbit & mouse-wheel zoom
    const raycaster = new THREE.Raycaster();
    const ndcVec = new THREE.Vector2();
    let pointerDown = false;
    let draggingOrbit = false;
    let downX = 0;
    let downY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let downButton = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDown = true;
      downButton = e.button;
      downX = e.clientX;
      downY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      draggingOrbit = e.button === 2;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDown) return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6 || downButton === 2) {
        draggingOrbit = true;
      }
      if (draggingOrbit) {
        orbitYawRef.current += (e.clientX - lastDragX) * 0.0075;
        orbitPitchRef.current = Math.max(-2.5, Math.min(7.5, orbitPitchRef.current + (e.clientY - lastDragY) * 0.025));
        lastDragX = e.clientX;
        lastDragY = e.clientY;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pointerDown && !draggingOrbit && downButton === 0 && runStateRef.current === 'playing') {
        const rect = renderer.domElement.getBoundingClientRect();
        pendingClickRef.current = {
          ndcX: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          ndcY: -((e.clientY - rect.top) / rect.height) * 2 + 1,
        };
      }
      pointerDown = false;
      draggingOrbit = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camZoomRef.current = Math.max(0.58, Math.min(1.8, camZoomRef.current + e.deltaY * 0.0008));
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('contextmenu', onContext);

    const visitedSet = new Set<string>();
    let lastResetSignal = resetTriggerRef.current;
    let hazardInvuln = 0;
    let walkPhase = 0;
    const speedSpring = { value: 0, velocity: 0 };
    const turnBankSpring = { value: 0, velocity: 0 };
    let prevYaw = Math.PI;

    const camOffset = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();

    // Immediate grand panoramic opening frame looking from south plaza toward the Kaaba
    camera.position.set(8.5, 13.5, 44.0);
    camera.lookAt(0, 4.5, 4.0);

    runtime.startLoop((dt, elapsed) => {
      const qp = getActiveQualityProfile();
      for (const ch of cloudGroup.children) {
        const sp = Number(ch.userData.driftSpeed || 0.35);
        ch.position.x += sp * dt;
        const lim = Number(ch.userData.spreadX || 118);
        if (ch.position.x > lim) ch.position.x = -lim;
      }

      if (lastResetSignal !== resetTriggerRef.current) {
        lastResetSignal = resetTriggerRef.current;
        player.position.set(0, 0, 24.0);
        player.rotation.y = Math.PI;
        speedSpring.value = 0;
        speedSpring.velocity = 0;
        turnBankSpring.value = 0;
        turnBankSpring.velocity = 0;
        prevYaw = Math.PI;
        clickTargetRef.current = null;
        clickDestRing.visible = false;
        visitedSet.clear();
        landmarkNodes.forEach((node) => {
          (node.ring.material as THREE.MeshStandardMaterial).color.setHex(0xd49c3f);
          (node.crystal.material as THREE.MeshStandardMaterial).color.setHex(0xd49c3f);
          (node.crystal.material as THREE.MeshStandardMaterial).emissive.setHex(0x8f5b16);
        });
        buildGiftsForLevel(selectedLevelRef.current);
      }

      // Spin 3D landmark crystals gracefully
      landmarkNodes.forEach((node, idx) => {
        node.crystal.rotation.y = elapsed * 1.4 + idx;
        node.crystal.position.y = 2.52 + Math.sin(elapsed * 2.4 + idx) * 0.14;
      });
      hazardBraziers.forEach((hb, idx) => {
        hb.rotation.y = elapsed * 0.9 + idx;
      });

      if (runStateRef.current === 'playing') {
        if (hazardInvuln > 0) hazardInvuln -= dt;

        if (pendingClickRef.current) {
          ndcVec.set(pendingClickRef.current.ndcX, pendingClickRef.current.ndcY);
          pendingClickRef.current = null;
          raycaster.setFromCamera(ndcVec, camera);
          const hits = raycaster.intersectObject(floor, false);
          if (hits.length > 0) {
            const tx = Math.max(-47, Math.min(47, hits[0].point.x));
            const tz = Math.max(-47, Math.min(47, hits[0].point.z));
            clickTargetRef.current = { x: tx, z: tz };
            clickDestRing.position.set(tx, 0.04, tz);
            clickDestRing.visible = true;
          }
        }

        let mx = joyVecRef.current.x;
        let mz = joyVecRef.current.y;
        const k = keysRef.current;
        if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
        if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
        if (k.has('KeyW') || k.has('ArrowUp')) mz -= 1;
        if (k.has('KeyS') || k.has('ArrowDown')) mz += 1;

        let isMoving = false;
        if (Math.hypot(mx, mz) > 0.08) {
          clickTargetRef.current = null;
          clickDestRing.visible = false;
          const len = Math.hypot(mx, mz);
          const nx = mx / Math.max(1, len);
          const nz = mz / Math.max(1, len);
          const cosY = Math.cos(orbitYawRef.current);
          const sinY = Math.sin(orbitYawRef.current);
          const wx = nx * cosY + nz * sinY;
          const wz = -nx * sinY + nz * cosY;
          player.position.x = Math.max(-47, Math.min(47, player.position.x + wx * 8.6 * dt));
          player.position.z = Math.max(-47, Math.min(47, player.position.z + wz * 8.6 * dt));
          player.rotation.y = Math.atan2(wx, wz);
          walkPhase += dt * 10.2;
          isMoving = true;
        } else if (clickTargetRef.current) {
          const step = stepClickToMoveXZ(
            { x: player.position.x, z: player.position.z },
            { x: clickTargetRef.current.x, z: clickTargetRef.current.z },
            0.55
          );
          if (step.arrived) {
            clickTargetRef.current = null;
            clickDestRing.visible = false;
          } else {
            player.position.x = Math.max(-47, Math.min(47, player.position.x + step.moveX * 8.6 * dt));
            player.position.z = Math.max(-47, Math.min(47, player.position.z + step.moveZ * 8.6 * dt));
            player.rotation.y = Math.atan2(step.moveX, step.moveZ);
            walkPhase += dt * 10.2;
            isMoving = true;
            clickDestRing.rotation.z += dt * 3;
          }
        }

        // Keep explorer outside scaled Kaaba plinth walls (±5.6m)
        if (Math.abs(player.position.x) < 5.6 && Math.abs(player.position.z) < 5.6) {
          if (Math.abs(player.position.x) > Math.abs(player.position.z)) {
            player.position.x = Math.sign(player.position.x || 1) * 5.65;
          } else {
            player.position.z = Math.sign(player.position.z || 1) * 5.65;
          }
        }

        if (specialEdgeRef.current) {
          specialEdgeRef.current = false;
          if (specialRef.current >= 100) {
            specialRef.current = 0;
            setSpecialCharge(0);
            healthRef.current = Math.min(100, healthRef.current + 35);
            setHealth(healthRef.current);
            arcadeSfx.playSpecialPower();
            setBanner('🌟 Bereket Işığı! Sağlığın yenilendi!');
          }
        }

        // Sub-stepped spring physics for natural start/stop inertia & turn lean
        const smoothSpeed = stepSpring1D(
          speedSpring,
          isMoving ? 0.88 : 0,
          qp.springStiffness,
          qp.springDamping,
          dt,
          qp.physicsSubsteps
        );
        let yawDelta = player.rotation.y - prevYaw;
        while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
        while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
        prevYaw = player.rotation.y;
        const turnRate = dt > 0.0001 ? Math.max(-6, Math.min(6, yawDelta / dt)) : 0;
        const smoothBank = stepSpring1D(
          turnBankSpring,
          turnRate * 0.9,
          qp.springStiffness * 0.8,
          qp.springDamping,
          dt,
          qp.physicsSubsteps
        );

        animateArticulatedHumanoid3D(playerRig, {
          phase: walkPhase,
          speedNorm: Math.max(0, smoothSpeed),
          vx: smoothBank,
          holdingProp: true,
          quality: qp,
        });

        // Landmark proximity discovery (wider radius for spacious courtyard)
        LANDMARKS.forEach((lm, idx) => {
          if (!visitedSet.has(lm.id) && Math.hypot(player.position.x - lm.x, player.position.z - lm.z) < 3.4) {
            visitedSet.add(lm.id);
            setVisitedCount(visitedSet.size);
            scoreRef.current += 120;
            setScore(scoreRef.current);
            specialRef.current = Math.min(100, specialRef.current + 20);
            setSpecialCharge(specialRef.current);
            healthRef.current = Math.min(100, healthRef.current + 15);
            setHealth(healthRef.current);
            const node = landmarkNodes[idx];
            (node.ring.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
            (node.crystal.material as THREE.MeshStandardMaterial).color.setHex(0x34d399);
            (node.crystal.material as THREE.MeshStandardMaterial).emissive.setHex(0x059669);
            arcadeSfx.playCollect();
            sound.speakTurkish(lm.name);
            setActiveCard({
              title: lm.name,
              desc: lm.desc,
              duaArabic: lm.duaArabic,
              duaTr: lm.duaTr,
            });
          }
        });

        // Collectible 3D Gifts
        let gotGift = false;
        gifts.forEach((g) => {
          if (g.mesh && !g.collected) {
            g.mesh.rotation.y = elapsed * 1.8 + g.id;
            g.mesh.position.y = Math.sin(elapsed * 3 + g.id) * 0.14;
            if (Math.hypot(player.position.x - g.x, player.position.z - g.z) < 2.2) {
              g.collected = true;
              g.mesh.visible = false;
              gotGift = true;
              scoreRef.current += 80;
              setScore(scoreRef.current);
              specialRef.current = Math.min(100, specialRef.current + 18);
              setSpecialCharge(specialRef.current);
              healthRef.current = Math.min(100, healthRef.current + 20);
              setHealth(healthRef.current);
              arcadeSfx.playCollect();
              setBanner(`🎁 ${g.label} bulundu! (+80 Puan)`);
              if (g.kind === 'dua' && g.duaArabic) {
                setActiveCard({
                  title: g.label,
                  desc: 'Sürpriz dua kartı açıldı!',
                  duaArabic: g.duaArabic,
                  duaTr: g.duaTr,
                });
              }
            }
          }
        });
        if (gotGift) {
          setGiftsCount(gifts.filter((g) => g.collected).length);
        }

        // Brazier hazard check
        if (hazardInvuln <= 0) {
          for (const hs of hazardSpots) {
            if (Math.hypot(player.position.x - hs.x, player.position.z - hs.z) < 1.25) {
              hazardInvuln = 1.6;
              healthRef.current -= 34;
              arcadeSfx.playHazardAlert();
              if (healthRef.current <= 0) {
                livesRef.current -= 1;
                setLives(livesRef.current);
                if (livesRef.current <= 0) {
                  setHealth(0);
                  setRunState('gameover');
                  setFinishSummary({
                    won: false,
                    title: 'Dinlenme Molası',
                    subtitle: 'Sıcak mangal alanlarından kaçınarak tüm mübarek noktaları yeniden gezebilirsin!',
                    stars: 2,
                  });
                  break;
                }
                healthRef.current = 100;
              }
              setHealth(healthRef.current);
              setBanner('🔥 Sıcak taş alanına yaklaştın! Dikkat et!');
              break;
            }
          }
        }

        if (visitedSet.size >= LANDMARKS.length && gifts.every((g) => g.collected)) {
          const diff = getLevelDifficulty(selectedLevelRef.current);
          const updated = saveGameLevelWin('tavaf-yardimcisi', selectedLevelRef.current);
          setLevelProgress(updated.next);
          onAddStarsRef.current(diff.baseStars);
          arcadeSfx.playVictoryFanfare();
          setRunState('gameover');
          setFinishSummary({
            won: true,
            title: `${selectedLevelRef.current}. Seviye: Kâbe Çevresi Gezisi Tamam!`,
            subtitle: 'Tüm mübarek mekânları tanıdın, duaları okudun ve sürpriz hediyeleri topladın!',
            stars: diff.baseStars,
          });
        }
      } else {
        animateArticulatedHumanoid3D(playerRig, {
          phase: elapsed * 2.1,
          speedNorm: 0.04,
          holdingProp: true,
          quality: qp,
        });
      }

      // Spacious Explorer-Follow & Scenic Wide-Angle Camera
      const yaw = runStateRef.current === 'title' ? 0.25 + elapsed * 0.14 : orbitYawRef.current;
      const pitch = runStateRef.current === 'title' ? 0 : orbitPitchRef.current;
      const zoom = camZoomRef.current;
      const preset = camPresetRef.current;
      let dist = 24.0 * zoom;
      let height = (11.0 + pitch) * zoom;
      let focusFactor = 0.88;
      let focusY = 2.4;

      if (preset === 'close') {
        dist = 13.5 * zoom;
        height = (6.2 + pitch * 0.65) * zoom;
        focusFactor = 0.96;
        focusY = 1.8;
      } else if (preset === 'aerial') {
        dist = 42.0 * zoom;
        height = (34.0 + pitch) * zoom;
        focusFactor = 0.45;
        focusY = 1.5;
      }

      const fx = runStateRef.current === 'title' ? 0 : player.position.x * focusFactor;
      const fz = runStateRef.current === 'title' ? 0 : player.position.z * focusFactor;

      camOffset.set(Math.sin(yaw) * dist, height, Math.cos(yaw) * dist);
      desiredCamPos.set(fx + camOffset.x, camOffset.y, fz + camOffset.z);
      lookTarget.set(fx, focusY, fz - 1.5);

      camera.position.lerp(
        desiredCamPos,
        runStateRef.current === 'title' ? 0.08 : 1 - Math.exp(-6.5 * dt)
      );
      camera.lookAt(lookTarget);
    });

    return () => {
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContext);
      runtime.dispose();
    };
  }, []);

  const overallPct = Math.round(((visitedCount + giftsCount) / Math.max(1, LANDMARKS.length + totalGifts)) * 100);
  const camLabel =
    camPreset === 'wide' ? 'Geniş Avlu' : camPreset === 'close' ? 'Yakın Takip' : 'Kuş Bakışı';

  return (
    <div ref={shellRef} className="relative h-[100dvh] w-full overflow-hidden bg-slate-950 select-none">
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Top HUD */}
      {runState !== 'title' && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl bg-[#121316]/90 px-3 py-2 text-[#FFF8E7] shadow-lg">
            <button
              type="button"
              data-testid="kabe-exit-btn"
              onClick={handleSafeBack}
              className="flex items-center gap-1 rounded-xl bg-white/15 border border-[#D4AF37]/60 px-2.5 py-1.5 text-xs font-black text-[#F3E5AB] hover:bg-[#1B4D3E] cursor-pointer"
              aria-label="Oyundan Çık"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Çıkış</span>
            </button>
            <div data-testid="3d-lives" className="flex items-center gap-1 text-xs font-black">
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i} className={i < lives ? 'text-amber-300' : 'opacity-25'}>🌙</span>
              ))}
              <span className="ml-1">{lives} Can</span>
            </div>
            <div data-testid="3d-health-bar" className="flex items-center gap-1.5">
              <div className="h-2.5 w-20 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(0, health)}%`,
                    backgroundColor: health > 55 ? '#22C55E' : health > 25 ? '#F59E0B' : '#EF4444',
                  }}
                />
              </div>
              <span className="text-[11px] font-black">{health}%</span>
            </div>
            <span className="rounded-lg bg-emerald-700/85 px-2 py-0.5 text-xs font-bold">
              Mekân: {visitedCount}/{LANDMARKS.length} · 🎁 {giftsCount}/{totalGifts}
            </span>
            <span className="text-xs font-black text-amber-300">{score} Puan</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-[#121316]/90 p-1.5 text-white">
            <button
              type="button"
              data-testid="kabe-cam-mode"
              onClick={cycleCameraPreset}
              className="flex items-center gap-1 rounded-xl bg-amber-500/20 border border-amber-400/40 px-2.5 py-1.5 text-xs font-black text-amber-200 hover:bg-amber-500/30"
              title="Kamera Açısı (C)"
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{camLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const n = !isMuted;
                sound.setMuted(n);
                setIsMuted(n);
                if (n) {
                  arcadeSfx.stopAmbientMusic();
                } else if (runStateRef.current === 'playing') {
                  arcadeSfx.warmup();
                  arcadeSfx.startGameMusic('tavaf-yardimcisi', 'mystic');
                }
              }}
              aria-label="Ses Aç/Kapat"
              className="rounded-xl bg-white/10 p-2 hover:bg-white/20"
            >
              {isMuted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            </button>
            <button
              type="button"
              onClick={() => setRunState((s) => (s === 'playing' ? 'paused' : 'playing'))}
              aria-label="Duraklat"
              className="rounded-xl bg-white/10 p-2 hover:bg-white/20"
            >
              {runState === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Tam Ekran"
              className="rounded-xl bg-white/10 p-2 hover:bg-white/20"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar + Control Hint at bottom */}
      {runState === 'playing' && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-10 flex flex-col items-center gap-1 -translate-x-1/2">
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#D4AF37]/50 bg-[#121316]/90 px-3.5 py-1.5 text-[11px] font-black text-[#F3E5AB] shadow-lg">
            <span>Gezi</span>
            <div className="h-2 w-36 sm:w-48 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${Math.max(4, overallPct)}%` }}
              />
            </div>
            <span className="tabular-nums">%{overallPct}</span>
          </div>
          <div className="hidden sm:block rounded-full bg-[#121316]/85 px-3 py-0.5 text-[10px] font-bold text-amber-200">
            Tıkla: Yürü · Sürükle: Döndür · Tekerlek: Yakınlaş · C: Kamera
          </div>
        </div>
      )}

      {/* Landmark / Dua Discovery Card */}
      {activeCard && runState === 'playing' && (
        <div className="fixed bottom-14 left-1/2 z-30 w-[92%] max-w-md -translate-x-1/2 rounded-2xl border-2 border-amber-400 bg-[#FFF8E7] p-4 text-slate-900 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-lg font-black text-[#1B4D3E]">{activeCard.title}</h3>
              <p className="mt-1 text-xs font-medium text-slate-700">{activeCard.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveCard(null)}
              className="rounded-lg bg-amber-200 px-2 py-1 text-xs font-black"
            >
              Tamam
            </button>
          </div>
          {activeCard.duaArabic && (
            <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-center">
              <div className="font-serif text-xl font-black text-[#1B4D3E]">{activeCard.duaArabic}</div>
              <div className="mt-0.5 text-xs font-bold text-amber-800">{activeCard.duaTr}</div>
            </div>
          )}
        </div>
      )}

      {banner && runState === 'playing' && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 -translate-x-1/2 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow">
          {banner}
        </div>
      )}

      <HybridTouchControls
        visible={showTouchControls}
        resetKey={`${selectedLevel}-${runState}`}
        actionLabel="Selam Ver"
        specialLabel="Bereket Işığı"
        specialCharge={specialCharge}
        onVectorChange={(v) => { joyVecRef.current = v; }}
        onActionStart={() => { setBanner('🕌 Kâbe avlusuna hoş geldin!'); }}
        onSpecialTrigger={() => { specialEdgeRef.current = true; }}
      />

      {/* Title Screen */}
      {runState === 'title' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0D211B]/85 p-4">
          <div className="w-full max-w-lg rounded-3xl border-4 border-amber-400 bg-[#FFF8E7] p-6 text-center text-slate-900 shadow-2xl">
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1B4D3E] text-3xl">
              🕋
            </div>
            <h1 className="font-serif text-2xl font-black text-[#1B4D3E]">
              Kâbe ve Çevresi 3D Gezgin
            </h1>
            <p className="mt-1.5 text-sm text-slate-700">
              Geniş açılı Mescid-i Haram avlusunda Kâbe, Hacerü’l-Esved, Makam-ı İbrahim, Zemzem Köşkü ve Safa-Merve’yi 3D gez!
            </p>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {Array.from({ length: TOTAL_ARCADE_LEVELS }, (_, i) => i + 1).map((lv) => {
                const unlocked = isLevelUnlocked(lv, levelProgress.highestCompleted);
                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setSelectedLevel(lv)}
                    className={`rounded-xl py-2 text-xs font-black ${
                      selectedLevel === lv
                        ? 'bg-[#1B4D3E] text-amber-300 ring-2 ring-amber-400'
                        : unlocked
                        ? 'bg-amber-100 text-slate-800'
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {unlocked ? `Sv.${lv}` : <Lock className="mx-auto h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={() => startPlay(selectedLevel)}
                className="flex items-center gap-2 rounded-2xl bg-[#1B4D3E] px-6 py-3 text-sm font-black text-[#FFF8E7] shadow-lg hover:bg-emerald-900"
              >
                <Play className="h-4 w-4" />
                Gezintiye Başla
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="flex items-center gap-1.5 rounded-2xl bg-amber-200 px-4 py-3 text-sm font-black text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Çıkış</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paused / Gameover Modals */}
      {(runState === 'paused' || (runState === 'gameover' && finishSummary)) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-3xl border-4 border-amber-400 bg-[#FFF8E7] p-6 text-center text-slate-900 shadow-2xl">
            <Trophy className="mx-auto h-10 w-10 text-amber-500" />
            <h2 className="mt-2 font-serif text-xl font-black text-[#1B4D3E]">
              {runState === 'paused' ? 'Gezinti Duraklatıldı' : finishSummary?.title}
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              {runState === 'paused' ? 'Hazır olduğunda kaldığın yerden devam edebilirsin.' : finishSummary?.subtitle}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {runState === 'paused' ? (
                <button
                  type="button"
                  onClick={() => setRunState('playing')}
                  className="rounded-xl bg-[#1B4D3E] px-5 py-2.5 text-sm font-black text-[#FFF8E7] cursor-pointer"
                >
                  Devam Et
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startPlay(selectedLevel)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#1B4D3E] px-5 py-2.5 text-sm font-black text-[#FFF8E7] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Tekrar Gez
                </button>
              )}
              <button
                type="button"
                onClick={handleSafeBack}
                className="flex items-center gap-1 rounded-xl bg-amber-200 px-4 py-2.5 text-sm font-black text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Çıkış</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
