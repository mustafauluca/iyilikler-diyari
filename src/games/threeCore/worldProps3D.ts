import * as THREE from 'three';
import {
  createKiswahSideTexture,
  createMarbleTileTexture,
} from './threeRuntime';
import { HealthyFoodSpec, UnhealthyFoodSpec } from './runnerLogic';
import { getActiveQualityProfile, QualityPhysicsProfile } from '../../engine/qualitySettingsLogic';

/**
 * Shared procedural 3D architectural & prop factory for Three.js games.
 * Enforces composite 3–12 part THREE.Group models, bottom-center grounded pivots,
 * varied PBR roughness/metalness, and zero external file dependencies.
 */

export function buildDetailedKaaba(
  renderer: THREE.WebGLRenderer,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();

  const marbleTex = createMarbleTileTexture(renderer, '#DFD2BE', '#C4B39A', '#B79B60');
  marbleTex.repeat.set(3, 1);
  const plinthMat = new THREE.MeshStandardMaterial({
    map: marbleTex,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.24,
  });

  // Stepped Shadharwan Marble Plinth (2 tiers)
  const lowerStep = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 6.6), plinthMat);
  lowerStep.position.y = 0.11;
  lowerStep.receiveShadow = true;
  const upperStep = new THREE.Mesh(new THREE.BoxGeometry(6.05, 0.26, 6.05), plinthMat);
  upperStep.position.y = 0.35;
  upperStep.receiveShadow = true;
  g.add(lowerStep, upperStep);

  // Main Kiswah Cube
  const kiswahTex = createKiswahSideTexture(renderer);
  const kiswahMat = new THREE.MeshStandardMaterial({
    map: kiswahTex,
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.05,
    envMapIntensity: 0.28,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.85, envMapIntensity: 0.2 });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.6, 5.5), [
    kiswahMat,
    kiswahMat,
    roofMat,
    roofMat,
    kiswahMat,
    kiswahMat,
  ]);
  cube.position.y = 3.78;
  cube.castShadow = true;
  cube.receiveShadow = true;
  g.add(cube);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc2a256,
    roughness: 0.42,
    metalness: 0.58,
    envMapIntensity: 0.34,
  });

  // 3D Extruded Golden Hizam Calligraphy Belt Band wrapping all 4 walls
  const beltFrontBack = new THREE.BoxGeometry(5.6, 0.54, 0.12);
  const beltSide = new THREE.BoxGeometry(0.12, 0.54, 5.6);
  const bN = new THREE.Mesh(beltFrontBack, goldMat);
  bN.position.set(0, 5.15, -2.75);
  const bS = new THREE.Mesh(beltFrontBack, goldMat);
  bS.position.set(0, 5.15, 2.75);
  const bE = new THREE.Mesh(beltSide, goldMat);
  bE.position.set(2.75, 5.15, 0);
  const bW = new THREE.Mesh(beltSide, goldMat);
  bW.position.set(-2.75, 5.15, 0);
  g.add(bN, bS, bE, bW);

  // Roof golden parapet rails
  const railFB = new THREE.BoxGeometry(5.58, 0.22, 0.18);
  const railLR = new THREE.BoxGeometry(0.18, 0.22, 5.58);
  const rN = new THREE.Mesh(railFB, goldMat);
  rN.position.set(0, 7.18, -2.7);
  const rS = new THREE.Mesh(railFB, goldMat);
  rS.position.set(0, 7.18, 2.7);
  const rE = new THREE.Mesh(railLR, goldMat);
  rE.position.set(2.7, 7.18, 0);
  const rW = new THREE.Mesh(railLR, goldMat);
  rW.position.set(-2.7, 7.18, 0);
  g.add(rN, rS, rE, rW);

  // Multazam Golden Door + Carved Arch Frame + Threshold Step (+X face)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.55, 1.56), goldMat);
  doorFrame.position.set(2.77, 2.48, 0.95);
  const doorInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.2, 1.24),
    new THREE.MeshStandardMaterial({ color: 0xd6b55b, roughness: 0.36, metalness: 0.62, envMapIntensity: 0.34 })
  );
  doorInner.position.set(2.79, 2.42, 0.95);
  const doorStep = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 1.45), plinthMat);
  doorStep.position.set(3.05, 0.54, 0.95);
  g.add(doorFrame, doorInner, doorStep);

  // Hacerü'l-Esved Silver Casing & Sacred Stone (+X, +Z corner)
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd0d6de,
    roughness: 0.34,
    metalness: 0.72,
    envMapIntensity: 0.34,
  });
  const silverRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 10, 18), silverMat);
  silverRim.position.set(2.8, 1.58, 2.8);
  silverRim.rotation.y = Math.PI / 4;
  const sacredStone = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.45 })
  );
  sacredStone.position.set(2.85, 1.58, 2.85);
  g.add(silverRim, sacredStone);

  // Altın Oluk (Mizab al-Rahmah) projecting over Hatim (-X, -Z)
  const mizab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 0.3), goldMat);
  mizab.position.set(-2.3, 6.76, -2.3);
  mizab.rotation.y = Math.PI / 4;
  g.add(mizab);

  if (scale !== 1) g.scale.setScalar(scale);
  return g;
}

export function buildZemzemPavilion(renderer: THREE.WebGLRenderer): THREE.Group {
  const g = new THREE.Group();
  const marbleTex = createMarbleTileTexture(renderer, '#DFD2BE', '#C3B29B', '#B69B5F');
  const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xffffff, roughness: 0.78, envMapIntensity: 0.24 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x265c4a, roughness: 0.72, envMapIntensity: 0.24 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc2a256, roughness: 0.42, metalness: 0.58, envMapIntensity: 0.32 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x5eaed4,
    roughness: 0.24,
    metalness: 0.04,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 0.28,
  });

  // Stepped octagonal base + fountain rim
  const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.24, 8), marbleMat);
  stepBase.position.y = 0.12;
  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 0.56, 8), marbleMat);
  basinWall.position.y = 0.52;
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 0.12, 16), waterMat);
  waterDisc.position.y = 0.76;

  // Central tiered Lathe fountain spout
  const spoutPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.45, 0),
    new THREE.Vector2(0.28, 0.35),
    new THREE.Vector2(0.52, 0.58),
    new THREE.Vector2(0.14, 0.75),
    new THREE.Vector2(0.24, 1.15),
    new THREE.Vector2(0.06, 1.38),
    new THREE.Vector2(0, 1.45),
  ];
  const spout = new THREE.Mesh(new THREE.LatheGeometry(spoutPoints, 16), goldMat);
  spout.position.y = 0.52;
  g.add(stepBase, basinWall, waterDisc, spout);

  // 6 Slender Columns holding up the Dome Canopy (never floating!)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cx = Math.cos(a) * 1.95;
    const cz = Math.sin(a) * 1.95;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.65, 10), marbleMat);
    col.position.set(cx, 1.56, cz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.22, 8), goldMat);
    cap.position.set(cx, 2.92, cz);
    g.add(col, cap);
  }

  // Ring entablature + ribbed emerald dome + brass finial
  const entablature = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.34, 8), emeraldMat);
  entablature.position.y = 3.12;
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.06, 8, 24), goldMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 3.28;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.92, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    emeraldMat
  );
  dome.position.y = 3.28;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 10), goldMat);
  finial.position.y = 5.45;
  g.add(entablature, trimRing, dome, finial);

  return g;
}

export function buildSafaMerveGallery(renderer: THREE.WebGLRenderer): THREE.Group {
  const g = new THREE.Group();
  const marbleTex = createMarbleTileTexture(renderer, '#DBD0BE', '#BFB19B', '#4E9A74');
  marbleTex.repeat.set(2, 6);
  const floorMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xffffff, roughness: 0.8, envMapIntensity: 0.24 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xae926b, roughness: 0.92, flatShading: true, envMapIntensity: 0.18 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xdfd3bf, roughness: 0.8, envMapIntensity: 0.22 });
  const emeraldGlow = new THREE.MeshStandardMaterial({
    color: 0x248f68,
    emissive: 0x0b5239,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    envMapIntensity: 0.24,
  });

  // Raised marble Sa'y corridor deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 15.0), floorMat);
  deck.position.set(0, 0.12, 0);
  deck.receiveShadow = true;
  g.add(deck);

  // Sculpted multi-boulder rocky hill clusters at Safa (-Z) and Merve (+Z) ends
  const buildRockCluster = (zPos: number) => {
    const cluster = new THREE.Group();
    const specs: Array<[number, number, number, number]> = [
      [0, 0.85, 0, 1.35],
      [-1.05, 0.6, 0.45, 0.95],
      [1.0, 0.65, -0.35, 1.0],
      [0.35, 0.5, 0.85, 0.78],
      [-0.55, 1.25, -0.25, 0.72],
    ];
    specs.forEach(([rx, ry, rz, rad]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), rockMat);
      rock.position.set(rx, ry, rz);
      rock.scale.set(1.15, 0.72, 1.1);
      rock.castShadow = true;
      cluster.add(rock);
    });
    cluster.position.set(0, 0.18, zPos);
    return cluster;
  };
  g.add(buildRockCluster(-6.0), buildRockCluster(6.0));

  // Green glowing Milayn arches along center of Sa'y walkway
  for (const az of [-2.2, 2.2]) {
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 10), stoneMat);
    pL.position.set(-2.3, 2.0, az);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 10), stoneMat);
    pR.position.set(2.3, 2.0, az);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.42, 0.36), emeraldGlow);
    topBeam.position.set(0, 4.05, az);
    g.add(pL, pR, topBeam);
  }

  return g;
}

export function buildDatePalmGroup(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9b7653, roughness: 0.92, metalness: 0.02 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x5f8f66, roughness: 0.84, side: THREE.DoubleSide });
  const dateMat = new THREE.MeshStandardMaterial({ color: 0xa66a3f, roughness: 0.72 });

  // Segmented slightly curving trunk (6 segments)
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 - i * 0.018, 0.28 - i * 0.018, 0.76, 8),
      trunkMat
    );
    seg.position.set(Math.sin(i * 0.22) * 0.18, 0.38 + i * 0.68, 0);
    seg.rotation.z = -Math.cos(i * 0.22) * 0.05;
    seg.castShadow = true;
    g.add(seg);
  }

  const topX = Math.sin(5 * 0.22) * 0.18;
  const topY = 4.35;

  // Date fruit clusters hanging below crown
  for (let d = 0; d < 3; d++) {
    const da = (d / 3) * Math.PI * 2;
    const dates = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), dateMat);
    dates.scale.set(0.8, 1.35, 0.8);
    dates.position.set(topX + Math.cos(da) * 0.32, topY - 0.3, Math.sin(da) * 0.32);
    g.add(dates);
  }

  // 8 Arched palm fronds (2-part tapered leaf blades)
  for (let f = 0; f < 8; f++) {
    const ang = (f / 8) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(topX, topY, 0);
    pivot.rotation.y = ang;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 1.35), frondMat);
    inner.position.set(0, 0.15, 0.65);
    inner.rotation.x = -0.22;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 1.15), frondMat);
    tip.position.set(0, 0.02, 1.75);
    tip.rotation.x = 0.42;
    pivot.add(inner, tip);
    g.add(pivot);
  }

  if (scale !== 1) g.scale.setScalar(scale);
  return g;
}

export function buildLushTreeGroup(flowerHex = 0xe89ca6, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x8f6b4b, roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x5c8c64, roughness: 0.84 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x7aad7c, roughness: 0.8 });

  // Stone tree ring planter
  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.0, 0.24, 12),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.75 })
  );
  planter.position.y = 0.12;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.92 })
  );
  soil.position.y = 0.13;

  // Trunk + Y-branches
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 1.85, 8), barkMat);
  trunk.position.y = 1.05;
  trunk.castShadow = true;
  const branchL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.95, 6), barkMat);
  branchL.position.set(-0.28, 1.95, 0);
  branchL.rotation.z = 0.52;
  const branchR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.9, 6), barkMat);
  branchR.position.set(0.28, 1.9, 0.12);
  branchR.rotation.z = -0.48;

  // Multi-layered lush crown
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), leafDark);
  c1.position.set(0, 2.75, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), leafLight);
  c2.position.set(-0.55, 2.38, 0.22);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), leafLight);
  c3.position.set(0.55, 2.42, -0.18);
  const c4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 1), leafDark);
  c4.position.set(0.12, 3.25, 0.15);

  // Flower blossoms around planter
  const blossomMat = new THREE.MeshStandardMaterial({ color: flowerHex, roughness: 0.35 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), blossomMat);
    fl.position.set(Math.cos(a) * 0.55, 0.32, Math.sin(a) * 0.55);
    g.add(fl);
  }

  g.add(planter, soil, trunk, branchL, branchR, c1, c2, c3, c4);
  if (scale !== 1) g.scale.setScalar(scale);
  return g;
}

export function buildOrnateLanternPost(height = 3.2): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xdccfba, roughness: 0.84, envMapIntensity: 0.22 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xbfa055, roughness: 0.46, metalness: 0.52, envMapIntensity: 0.3 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf3e4bd,
    emissive: 0xd4a455,
    emissiveIntensity: 0.42,
    roughness: 0.45,
    envMapIntensity: 0.24,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.62), stoneMat);
  plinth.position.y = 0.21;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, height - 0.85, 10), brassMat);
  shaft.position.y = 0.42 + (height - 0.85) / 2;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 14), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = height - 0.42;
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.46, 6), glowMat);
  lanternBody.position.y = height - 0.15;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 6), brassMat);
  cap.position.y = height + 0.2;

  g.add(plinth, shaft, collar, lanternBody, cap);
  return g;
}

export function buildParkPavilionBuilding(
  wallHex = 0xf4ead8,
  roofHex = 0xd69362
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.84 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.76 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f6b4b, roughness: 0.86 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaed4e6,
    emissive: 0x3b6e8a,
    emissiveIntensity: 0.15,
    roughness: 0.35,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 3.4), woodMat);
  base.position.y = 0.15;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 3.0), wallMat);
  walls.position.y = 1.6;
  walls.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.45, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.6;
  roof.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.12), woodMat);
  door.position.set(0, 1.1, 1.52);
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.12), glassMat);
  winL.position.set(-1.02, 1.75, 1.52);
  const winR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.12), glassMat);
  winR.position.set(1.02, 1.75, 1.52);

  g.add(base, walls, roof, door, winL, winR);
  return g;
}

export function buildDesertMountainsRing(radius = 68, colorHex = 0xdbc5a8): THREE.Group {
  const g = new THREE.Group();
  const baseColor = new THREE.Color(colorHex);
  const darkColor = baseColor.clone().multiplyScalar(0.88);
  const lightColor = baseColor.clone().lerp(new THREE.Color(0xf6ede0), 0.22);
  const matMain = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.92,
    flatShading: true,
  });
  const matDark = new THREE.MeshStandardMaterial({
    color: darkColor,
    roughness: 0.94,
    flatShading: true,
  });
  const matLight = new THREE.MeshStandardMaterial({
    color: lightColor,
    roughness: 0.9,
    flatShading: true,
  });

  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const w = 13 + ((i * 7) % 8);
    const h = 5.5 + ((i * 5) % 6.5);
    const ridge = new THREE.Mesh(
      new THREE.DodecahedronGeometry(w, 1),
      i % 3 === 0 ? matDark : i % 3 === 1 ? matMain : matLight
    );
    ridge.scale.set(1.35, h / w, 0.95);
    ridge.position.set(
      Math.cos(a) * (radius + (i % 2) * 8),
      h * 0.25,
      Math.sin(a) * (radius + (i % 2) * 8)
    );
    ridge.rotation.y = a + 0.3;
    g.add(ridge);
  }
  return g;
}

export function build3DCaravanArchway(
  label: string,
  accentHex: number,
  isMultiplier: boolean
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xece2d0, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.68,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xcfb064,
    roughness: 0.42,
    metalness: 0.58,
  });
  const carpetMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.24,
    roughness: 0.72,
    transparent: true,
    opacity: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Compact side sign plaque mounted neatly on pillar flanks (zero upper road overhead lintel!)
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isMultiplier ? '#9E6E3B' : '#4E7D67';
  ctx.fillRect(0, 0, 192, 96);
  ctx.strokeStyle = '#EFE3C2';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 184, 88);
  ctx.fillStyle = '#FAF6ED';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 96, 49, 170);
  const badgeTex = new THREE.CanvasTexture(canvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: badgeTex,
    color: 0xffffff,
    roughness: 0.62,
  });

  // Open-Top Twin Obelisk Pillars (leaves center corridor 100% open to the sky!)
  const emblemGroup = new THREE.Group();
  emblemGroup.name = 'archEmblem';
  g.add(emblemGroup);

  for (const sx of [-1.72, 1.72]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.46), stoneMat);
    base.position.set(sx, 0.14, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 2.25, 10), stoneMat);
    col.position.set(sx, 1.38, 0);
    col.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 10), accentMat);
    band.position.set(sx, 1.85, 0);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.13, 0.2, 10), goldMat);
    cap.position.set(sx, 2.58, 0);

    const sideBadge = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.4, 0.08), plaqueMat);
    sideBadge.position.set(sx > 0 ? sx - 0.36 : sx + 0.36, 1.65, 0.06);
    sideBadge.rotation.y = sx > 0 ? -0.22 : 0.22;

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(isMultiplier ? 0.22 : 0.17, 0),
      goldMat
    );
    crystal.position.set(sx, 2.9, 0);
    emblemGroup.add(crystal);

    g.add(base, col, band, cap, sideBadge);
  }

  // Soft glowing ground threshold strip instead of blocking vertical wall
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.035, 0.72), carpetMat);
  carpet.position.set(0, 0.025, 0);
  g.add(carpet);

  return g;
}

export function buildSculptedHealthyFood(spec: HealthyFoodSpec): THREE.Group {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: spec.colorHex, roughness: 0.32, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.45 });
  const shineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.15 });

  // Soft glowing collectible aura ring on the ground
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  g.add(halo);

  const item = new THREE.Group();
  switch (spec.id) {
    case 'elma':
    case 'domates': {
      const lobeL = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mainMat);
      lobeL.position.set(-0.08, 0.64, 0);
      lobeL.scale.set(0.95, 1.06, 0.95);
      const lobeR = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mainMat);
      lobeR.position.set(0.08, 0.64, 0);
      lobeR.scale.set(0.95, 1.06, 0.95);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.28, 6), accentMat);
      stem.position.set(0, 1.04, 0);
      stem.rotation.z = 0.2;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.15), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 }));
      leaf.position.set(0.14, 1.06, 0);
      leaf.rotation.z = -0.3;
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), shineMat);
      glint.position.set(-0.22, 0.8, 0.24);
      item.add(lobeL, lobeR, stem, leaf, glint);
      break;
    }
    case 'muz': {
      for (let b = -1; b <= 1; b++) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.34, 0.48, b * 0.14),
          new THREE.Vector3(0, 0.92, b * 0.12),
          new THREE.Vector3(0.36, 0.56, b * 0.14),
        ]);
        const banana = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.1, 8, false), mainMat);
        item.add(banana);
      }
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 8), accentMat);
      crown.position.set(-0.36, 0.46, 0);
      item.add(crown);
      break;
    }
    case 'armut': {
      const pearPts = [
        new THREE.Vector2(0, 0.28),
        new THREE.Vector2(0.34, 0.38),
        new THREE.Vector2(0.38, 0.62),
        new THREE.Vector2(0.22, 0.92),
        new THREE.Vector2(0.18, 1.12),
        new THREE.Vector2(0, 1.2),
      ];
      const pear = new THREE.Mesh(new THREE.LatheGeometry(pearPts, 16), mainMat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.22, 6), accentMat);
      stem.position.y = 1.28;
      item.add(pear, stem);
      break;
    }
    case 'havuc': {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 14), mainMat);
      cone.rotation.x = Math.PI;
      cone.position.y = 0.66;
      item.add(cone);
      for (let f = 0; f < 4; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), accentMat);
        frond.position.set(Math.cos(f * 1.5) * 0.1, 1.24, Math.sin(f * 1.5) * 0.1);
        frond.rotation.z = (f - 1.5) * 0.28;
        item.add(frond);
      }
      break;
    }
    case 'brokoli': {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.5, 10), accentMat);
      stalk.position.y = 0.46;
      item.add(stalk);
      [
        [0, 0.84, 0, 0.28],
        [-0.24, 0.74, 0.14, 0.22],
        [0.24, 0.74, -0.1, 0.22],
        [0.04, 0.74, -0.24, 0.21],
        [-0.04, 0.74, 0.24, 0.21],
      ].forEach(([cx, cy, cz, r]) => {
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mainMat);
        fl.position.set(cx, cy, cz);
        item.add(fl);
      });
      break;
    }
    case 'salatalik': {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.68, 8, 12), mainMat);
      body.position.y = 0.72;
      body.rotation.z = 0.42;
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), accentMat);
      flower.position.set(-0.24, 0.44, 0);
      item.add(body, flower);
      break;
    }
    case 'sut':
    case 'su': {
      const carton = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 0.44), mainMat);
      carton.position.y = 0.62;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 4), mainMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.12;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), accentMat);
      band.position.y = 0.64;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), accentMat);
      cap.position.set(0.1, 1.18, 0.1);
      item.add(carton, roof, band, cap);
      break;
    }
    case 'peynir': {
      const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.4, 3), mainMat);
      wedge.position.y = 0.62;
      const hole1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), accentMat);
      hole1.position.set(0.14, 0.65, 0.22);
      const hole2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), accentMat);
      hole2.position.set(-0.16, 0.56, 0.18);
      item.add(wedge, hole1, hole2);
      break;
    }
    case 'ceviz': {
      const shellL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mainMat);
      shellL.scale.set(0.82, 1.1, 0.92);
      shellL.position.set(-0.08, 0.68, 0);
      const shellR = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mainMat);
      shellR.scale.set(0.82, 1.1, 0.92);
      shellR.position.set(0.08, 0.68, 0);
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 16), accentMat);
      seam.rotation.y = Math.PI / 2;
      seam.position.y = 0.68;
      item.add(shellL, shellR, seam);
      break;
    }
    case 'tam_ekmek': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.48), mainMat);
      base.position.y = 0.56;
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.76, 12), accentMat);
      dome.rotation.z = Math.PI / 2;
      dome.position.y = 0.74;
      for (let s = -0.22; s <= 0.22; s += 0.22) {
        const slash = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.34), shineMat);
        slash.position.set(s, 0.96, 0);
        slash.rotation.y = 0.35;
        item.add(slash);
      }
      item.add(base, dome);
      break;
    }
    case 'bal': {
      const jarPts = [
        new THREE.Vector2(0, 0.3),
        new THREE.Vector2(0.3, 0.34),
        new THREE.Vector2(0.38, 0.62),
        new THREE.Vector2(0.26, 0.94),
        new THREE.Vector2(0.28, 1.04),
        new THREE.Vector2(0, 1.04),
      ];
      const jar = new THREE.Mesh(new THREE.LatheGeometry(jarPts, 14), mainMat);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 14), accentMat);
      lid.position.y = 1.12;
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.28, 14), shineMat);
      label.position.y = 0.64;
      item.add(jar, lid, label);
      break;
    }
  }

  item.scale.setScalar(1.48);
  g.add(item);
  return g;
}

/**
 * Multi-jointed hierarchical 3D humanoid rig with shoulder/elbow/wrist,
 * hip/knee/ankle, waist/neck, trailing cloak, and optional held prop (banner/lantern).
 */
export interface ArticulatedHumanoid3D {
  root: THREE.Group;
  hipPivot: THREE.Group;
  torsoPivot: THREE.Group;
  neckPivot: THREE.Group;
  shoulderL: THREE.Group;
  elbowL: THREE.Group;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  wristR: THREE.Group;
  hipL: THREE.Group;
  kneeL: THREE.Group;
  ankleL: THREE.Group;
  hipR: THREE.Group;
  kneeR: THREE.Group;
  ankleR: THREE.Group;
  cloakPivot: THREE.Group;
  propPivot?: THREE.Group;
  shadowDisc: THREE.Mesh;
}

export type HumanoidVariant = 'runner' | 'doctor' | 'parent' | 'pilgrim';
export type HumanoidPoseMode = 'normal' | 'fallen' | 'lying' | 'carrying_stretcher';

export interface ArticulatedHumanoidOptions {
  variant?: HumanoidVariant;
  robeHex?: number;
  accentHex?: number;
  headwearHex?: number;
  skinHex?: number;
  shoeHex?: number;
  trouserHex?: number;
  scale?: number;
  withBanner?: boolean;
  withLantern?: boolean;
  withCloak?: boolean;
  facingAngle?: number;
  quality?: QualityPhysicsProfile;
}

export function buildArticulatedHumanoid3D(
  opts: ArticulatedHumanoidOptions = {}
): ArticulatedHumanoid3D {
  const qp = opts.quality ?? getActiveQualityProfile();
  const detailSeg = qp.level >= 4 ? 14 : qp.level >= 3 ? 12 : 8;
  const variant: HumanoidVariant = opts.variant ?? 'runner';

  const root = new THREE.Group();
  const bodyScale = opts.scale ?? 1;

  const robeMat = new THREE.MeshStandardMaterial({
    color: opts.robeHex ?? 0x5c8b70,
    roughness: variant === 'doctor' ? 0.62 : 0.78,
    metalness: 0.03,
    envMapIntensity: 0.24,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: opts.trouserHex ?? (variant === 'doctor' ? 0x3b6682 : opts.robeHex ?? 0x456b56),
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.2,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentHex ?? 0xcfb064,
    roughness: 0.56,
    metalness: 0.18,
    envMapIntensity: 0.26,
  });
  const headwearMat = new THREE.MeshStandardMaterial({
    color: opts.headwearHex ?? 0xf3ecdf,
    roughness: 0.8,
    envMapIntensity: 0.2,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinHex ?? 0xdfb995,
    roughness: 0.72,
    envMapIntensity: 0.2,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: opts.shoeHex ?? (variant === 'runner' ? 0xf1f5f9 : 0x4b3f35),
    roughness: 0.78,
    envMapIntensity: 0.22,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2e2621,
    roughness: 0.86,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x20232a, roughness: 0.4 });
  const redCrescentMat = new THREE.MeshStandardMaterial({ color: 0xd94343, roughness: 0.5 });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b4,
    roughness: 0.34,
    metalness: 0.74,
    envMapIntensity: 0.34,
  });

  // Ground contact shadow disc (never rotates with lean)
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 16),
    new THREE.MeshBasicMaterial({
      color: 0x231f1b,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  const actorRoot = new THREE.Group();
  if (opts.facingAngle) actorRoot.rotation.y = opts.facingAngle;
  actorRoot.scale.setScalar(bodyScale);
  root.add(actorRoot);

  // Pelvis / Hip Pivot at anatomical leg top (y = 0.78)
  const hipPivot = new THREE.Group();
  hipPivot.position.y = 0.78;
  actorRoot.add(hipPivot);

  const pelvisProfile = [
    new THREE.Vector2(0.01, -0.1),
    new THREE.Vector2(0.22, -0.1),
    new THREE.Vector2(0.23, 0.04),
    new THREE.Vector2(0.2, 0.13),
    new THREE.Vector2(0.01, 0.13),
  ];
  const pelvis = new THREE.Mesh(new THREE.LatheGeometry(pelvisProfile, detailSeg), robeMat);
  pelvis.castShadow = true;
  hipPivot.add(pelvis);

  const sash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.225, 0.085, detailSeg),
    accentMat
  );
  sash.position.y = 0.075;
  hipPivot.add(sash);

  // Torso Pivot (sculpted chest/jacket silhouette + anatomical shoulders)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.12;
  hipPivot.add(torsoPivot);

  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.195, 0.16),
    new THREE.Vector2(0.255, 0.36),
    new THREE.Vector2(0.275, 0.49),
    new THREE.Vector2(0.19, 0.56),
    new THREE.Vector2(0.095, 0.58),
    new THREE.Vector2(0.01, 0.58),
  ];
  const chest = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, detailSeg), robeMat);
  chest.scale.set(1.06, 1.0, 0.78);
  chest.castShadow = true;
  torsoPivot.add(chest);

  // Tailored chest placket / coat lapel / collar
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.032, 8, detailSeg),
    variant === 'doctor' ? accentMat : headwearMat
  );
  collarRing.rotation.x = Math.PI / 2 - 0.12;
  collarRing.position.set(0, 0.54, 0.02);
  torsoPivot.add(collarRing);

  const chestPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.44, 0.06), accentMat);
  chestPlacket.position.set(0, 0.27, 0.195);
  torsoPivot.add(chestPlacket);

  if (variant === 'doctor') {
    // Coat lapels + medical red crescent pocket badge + realistic acoustic stethoscope
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.04), accentMat);
    lapelL.position.set(-0.075, 0.41, 0.195);
    lapelL.rotation.z = -0.25;
    const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.04), accentMat);
    lapelR.position.set(0.075, 0.41, 0.195);
    lapelR.rotation.z = 0.25;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.095, 0.03), accentMat);
    pocket.position.set(0.11, 0.3, 0.2);
    const badge = new THREE.Mesh(
      new THREE.TorusGeometry(0.025, 0.009, 6, 12, Math.PI * 1.35),
      redCrescentMat
    );
    badge.position.set(0.11, 0.31, 0.22);
    badge.rotation.z = 0.6;

    const stethNeck = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.02, 8, 16, Math.PI * 1.38),
      metalMat
    );
    stethNeck.rotation.x = Math.PI / 2 + 0.18;
    stethNeck.position.set(0, 0.52, 0.02);
    const stethChest = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.022, 10), metalMat);
    stethChest.rotation.x = Math.PI / 2;
    stethChest.position.set(-0.08, 0.33, 0.22);
    torsoPivot.add(lapelL, lapelR, pocket, badge, stethNeck, stethChest);
  }

  // Sculpted clavicles widening anatomical shoulder posture
  const shoulderBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.44, 6, 10), robeMat);
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.position.set(0, 0.49, 0);
  torsoPivot.add(shoulderBridge);

  // Neck + Anatomical Oval Head + Nose, Brows, Eyes, Hair/Kufi/Cap
  const neckPivot = new THREE.Group();
  neckPivot.position.y = 0.57;
  torsoPivot.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.12, 10), skinMat);
  neck.position.y = 0.05;
  neckPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, detailSeg + 2, detailSeg), skinMat);
  head.scale.set(0.92, 1.08, 0.98);
  head.position.y = 0.24;
  head.castShadow = true;
  neckPivot.add(head);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.225, 0.195);
  neckPivot.add(nose);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), eyeMat);
  eyeL.position.set(-0.068, 0.255, 0.175);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), eyeMat);
  eyeR.position.set(0.068, 0.255, 0.175);
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.015), hairMat);
  browL.position.set(-0.068, 0.288, 0.18);
  browL.rotation.z = 0.08;
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.015), hairMat);
  browR.position.set(0.068, 0.288, 0.18);
  browR.rotation.z = -0.08;
  neckPivot.add(eyeL, eyeR, browL, browR);

  if (variant === 'doctor') {
    // Sleek hair cap + doctor surgical cap / clean trimmed hair + sideburns
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, detailSeg, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCrown.scale.set(0.94, 1.05, 1.0);
    hairCrown.position.y = 0.265;
    hairCrown.rotation.x = -0.18;
    const medCap = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.11, detailSeg), headwearMat);
    medCap.position.set(0, 0.39, -0.01);
    const capEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), redCrescentMat);
    capEmblem.position.set(0, 0.39, 0.182);
    neckPivot.add(hairCrown, medCap, capEmblem);
  } else {
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.198, detailSeg, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hairBack.position.set(0, 0.255, -0.015);
    hairBack.rotation.x = -0.35;
    const kufi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.195, 0.12, detailSeg),
      headwearMat
    );
    kufi.position.y = 0.395;
    const turbanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.04, 8, detailSeg + 4),
      accentMat
    );
    turbanRing.rotation.x = Math.PI / 2;
    turbanRing.position.y = 0.36;
    neckPivot.add(hairBack, kufi, turbanRing);
  }

  // Trailing Cloak / Coat-tail Pivot
  const cloakPivot = new THREE.Group();
  cloakPivot.position.set(0, 0.46, -0.18);
  torsoPivot.add(cloakPivot);
  if (opts.withCloak !== false) {
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.035), accentMat);
    cloak.position.set(0, -0.27, -0.02);
    cloakPivot.add(cloak);
  }

  // Helper to build a 3-joint contoured Arm (Shoulder -> Elbow -> Wrist + Cuff + Hand)
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.48, 0);
    torsoPivot.add(shoulder);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), robeMat);
    shoulder.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.25, 10), robeMat);
    upperArm.position.y = -0.135;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), robeMat);
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.22, 10), robeMat);
    forearm.position.y = -0.115;
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.054, 0.038, 10),
      variant === 'doctor' ? accentMat : headwearMat
    );
    cuff.position.y = -0.225;
    elbow.add(cuff);

    const wrist = new THREE.Group();
    wrist.position.y = -0.255;
    elbow.add(wrist);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.032, 4, 6), skinMat);
    thumb.position.set(-side * 0.036, 0.01, 0.022);
    thumb.rotation.z = side * 0.5;
    wrist.add(hand, thumb);

    return { shoulder, elbow, wrist };
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);

  let propPivot: THREE.Group | undefined;
  if (opts.withBanner) {
    propPivot = new THREE.Group();
    propPivot.position.set(0, 0, 0.04);
    propPivot.rotation.x = 1.12;
    armR.wrist.add(propPivot);
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8),
      accentMat
    );
    staff.position.y = 0.52;
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x5d8d72, roughness: 0.72 })
    );
    cloth.position.set(0.23, 0.98, 0);
    propPivot.add(staff, cloth);
  } else if (opts.withLantern) {
    propPivot = new THREE.Group();
    propPivot.position.set(0, -0.05, 0.05);
    armR.wrist.add(propPivot);
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.18, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfef4d8,
        emissive: 0xe6ad4c,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      })
    );
    lantern.position.y = -0.12;
    propPivot.add(lantern);
  }

  // Helper to build a 3-joint contoured Leg (Hip -> Knee -> Ankle + Sculpted Sneaker/Shoe)
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, -0.06, 0);
    hipPivot.add(hip);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.074, 0.34, 10),
      trouserMat
    );
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.35;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), trouserMat);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.055, 0.32, 10), trouserMat);
    shin.position.y = -0.16;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.y = -0.33;
    knee.add(ankle);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.04, 0.25), headwearMat);
    shoeSole.position.set(0, -0.042, 0.042);
    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.12, 6, 8), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.position.set(0, -0.008, 0.045);
    ankle.add(shoeSole, shoeUpper);

    return { hip, knee, ankle };
  };

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return {
    root,
    hipPivot,
    torsoPivot,
    neckPivot,
    shoulderL: armL.shoulder,
    elbowL: armL.elbow,
    shoulderR: armR.shoulder,
    elbowR: armR.elbow,
    wristR: armR.wrist,
    hipL: legL.hip,
    kneeL: legL.knee,
    ankleL: legL.ankle,
    hipR: legR.hip,
    kneeR: legR.knee,
    ankleR: legR.ankle,
    cloakPivot,
    propPivot,
    shadowDisc,
  };
}

/**
 * Builds a multi-part 3D medical evacuation stretcher grounded bottom-center.
 */
export function buildMedicalStretcher3D(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd6, roughness: 0.35, metalness: 0.72 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.72 });
  const padAccentMat = new THREE.MeshStandardMaterial({ color: 0x67a69c, roughness: 0.74 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd94343, roughness: 0.45 });

  // Twin side tubular poles + 4 ergonomic carry grips (extends front/rear for 2 doctors!)
  for (const sx of [-0.42, 0.42]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.5, 10), metalMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 0.62, 0);
    g.add(rail);
    for (const gz of [-1.14, 1.14]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 10), gripMat);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(sx, 0.62, gz);
      g.add(grip);
    }
  }

  // Cross support rails
  for (const cz of [-0.72, 0, 0.72]) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.84, 8), metalMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, 0.59, cz);
    g.add(cross);
  }

  // Padded ergonomic mattress + raised pillow headrest + medical crescent emblem
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 1.72), bedMat);
  mattress.position.set(0, 0.67, 0);
  mattress.castShadow = true;
  const sideSheet = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 1.24), padAccentMat);
  sideSheet.position.set(0, 0.69, 0.12);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.34), bedMat);
  pillow.position.set(0, 0.74, -0.66);
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.12), redMat);
  strap1.position.set(0, 0.74, -0.18);
  const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.12), redMat);
  strap2.position.set(0, 0.74, 0.34);

  g.add(mattress, sideSheet, pillow, strap1, strap2);
  return g;
}

/**
 * Builds an organic multi-layer glistening water puddle parkour hazard on the road.
 */
export function buildWaterPuddle3D(): THREE.Group {
  const g = new THREE.Group();
  const wetRimMat = new THREE.MeshStandardMaterial({
    color: 0x3b4856,
    roughness: 0.45,
    transparent: true,
    opacity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x5ba7cf,
    emissive: 0x1c5e80,
    emissiveIntensity: 0.16,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.84,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });

  const rim = new THREE.Mesh(new THREE.CircleGeometry(1.18, 20), wetRimMat);
  rim.rotation.x = -Math.PI / 2;
  rim.scale.set(1.06, 0.82, 1);
  rim.position.y = 0.022;

  const mainLobe = new THREE.Mesh(new THREE.CircleGeometry(0.95, 22), waterMat);
  mainLobe.rotation.x = -Math.PI / 2;
  mainLobe.scale.set(1.05, 0.82, 1);
  mainLobe.position.y = 0.028;

  const sideLobe = new THREE.Mesh(new THREE.CircleGeometry(0.56, 16), waterMat);
  sideLobe.rotation.x = -Math.PI / 2;
  sideLobe.position.set(0.55, 0.029, -0.25);

  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 20), rippleMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.036;
  ripple.name = 'waterRipple';

  g.add(rim, mainLobe, sideLobe, ripple);
  return g;
}

export interface ArticulatedMotionState {
  phase: number;
  speedNorm: number; // 0 = idle, ~0.5 = walk, 1.0+ = run
  pose?: HumanoidPoseMode;
  vx?: number;       // lateral velocity for turn bank
  vy?: number;       // vertical velocity for jump/fall pose
  squashY?: number;  // spring squash-and-stretch factor around 1.0
  grounded?: boolean;
  celebrating?: boolean;
  holdingProp?: boolean;
  quality?: QualityPhysicsProfile;
}

export function animateArticulatedHumanoid3D(
  rig: ArticulatedHumanoid3D,
  s: ArticulatedMotionState
) {
  const qp = s.quality ?? getActiveQualityProfile();
  const speed = Math.max(0, Math.min(1.6, s.speedNorm));
  const moving = speed > 0.06;
  const grounded = s.grounded !== false;
  const phase = s.phase;
  const pose = s.pose ?? 'normal';

  // Squash & Stretch vertical physics around hip pivot
  const sqY = s.squashY ?? 1;
  const invXZ = 1 / Math.sqrt(Math.max(0.75, Math.min(1.35, sqY)));
  rig.hipPivot.scale.set(invXZ, sqY, invXZ);

  if (pose === 'fallen') {
    // Sprawled tripped-on-ground posture with subtle breathing/struggle motion
    rig.shadowDisc.scale.setScalar(1.28);
    rig.hipPivot.position.y = 0.22;
    rig.hipPivot.rotation.set(1.38, 0.26, 0.22);
    rig.torsoPivot.rotation.set(0.18, Math.sin(phase * 0.6) * 0.08, 0);
    rig.neckPivot.rotation.set(-0.45, -0.18, 0);
    rig.shoulderL.rotation.set(-0.95, 0, -0.45);
    rig.shoulderR.rotation.set(-1.15, 0, 0.35);
    rig.elbowL.rotation.x = -0.65;
    rig.elbowR.rotation.x = -0.48;
    rig.hipL.rotation.x = -0.35;
    rig.hipR.rotation.x = 0.24;
    rig.kneeL.rotation.x = 0.62;
    rig.kneeR.rotation.x = 0.38;
    return;
  }

  if (pose === 'lying') {
    // Calm supine lying pose atop stretcher mattress
    rig.shadowDisc.scale.setScalar(0);
    rig.hipPivot.position.y = 0.84;
    rig.hipPivot.rotation.set(-Math.PI / 2, 0, 0);
    rig.torsoPivot.rotation.set(0, 0, 0);
    rig.neckPivot.rotation.set(0.18, Math.sin(phase * 0.3) * 0.08, 0);
    rig.shoulderL.rotation.set(0.12, 0, -0.16);
    rig.shoulderR.rotation.set(0.12, 0, 0.16);
    rig.elbowL.rotation.x = -0.24;
    rig.elbowR.rotation.x = -0.24;
    rig.hipL.rotation.x = -0.05;
    rig.hipR.rotation.x = -0.05;
    rig.kneeL.rotation.x = 0.08;
    rig.kneeR.rotation.x = 0.08;
    return;
  }

  // Contact shadow shrinks smoothly when airborne
  const airFactor = grounded ? 1 : 0.72;
  rig.shadowDisc.scale.setScalar(airFactor);

  // Lateral turn banking + forward lean physics
  const bankTarget = Math.max(-0.34, Math.min(0.34, -(s.vx ?? 0) * 0.045 * qp.turnBankGain));
  const forwardPitch = grounded
    ? speed * 0.16
    : Math.max(-0.22, Math.min(0.28, -(s.vy ?? 0) * 0.025));

  if (s.celebrating) {
    const hop = Math.abs(Math.sin(phase * 1.4)) * 0.12;
    rig.hipPivot.position.y = 0.78 + hop;
    rig.hipPivot.rotation.set(0, Math.sin(phase * 0.7) * 0.18, 0);
    rig.torsoPivot.rotation.set(-0.08, 0, 0);
    rig.shoulderL.rotation.set(-2.25, 0, -0.25);
    rig.shoulderR.rotation.set(-2.25, 0, 0.25);
    rig.elbowL.rotation.x = qp.enableElbowKneeFlex ? -0.45 : 0;
    rig.elbowR.rotation.x = qp.enableElbowKneeFlex ? -0.45 : 0;
    rig.hipL.rotation.x = -0.15;
    rig.hipR.rotation.x = 0.15;
    rig.kneeL.rotation.x = qp.enableElbowKneeFlex ? 0.3 : 0;
    rig.kneeR.rotation.x = qp.enableElbowKneeFlex ? 0.3 : 0;
    return;
  }

  if (!grounded) {
    // Mid-air athletic tuck
    rig.hipPivot.position.y = 0.78;
    rig.hipPivot.rotation.set(forwardPitch, 0, bankTarget);
    rig.torsoPivot.rotation.set(0.18, 0, bankTarget * 0.4);
    rig.hipL.rotation.x = -0.58;
    rig.hipR.rotation.x = 0.38;
    rig.kneeL.rotation.x = qp.enableElbowKneeFlex ? 0.95 : 0;
    rig.kneeR.rotation.x = qp.enableElbowKneeFlex ? 0.55 : 0;
    rig.shoulderL.rotation.set(-0.85, 0, -0.22);
    rig.shoulderR.rotation.set(s.holdingProp ? -1.05 : -0.85, 0, 0.22);
    rig.elbowL.rotation.x = qp.enableElbowKneeFlex ? -0.65 : 0;
    rig.elbowR.rotation.x = qp.enableElbowKneeFlex ? -0.65 : 0;
    if (qp.enableSecondaryClothSpring) {
      rig.cloakPivot.rotation.x = 0.65 + Math.sin(phase * 3) * 0.12;
    }
    return;
  }

  const strideAmp = moving ? 0.34 + speed * 0.58 : 0.04;
  const sinA = Math.sin(phase);
  const sinB = -sinA;
  const bob = moving ? Math.abs(Math.sin(phase)) * (0.045 * speed) : Math.sin(phase * 0.4) * 0.012;

  rig.hipPivot.position.y = 0.78 + bob;
  rig.hipPivot.rotation.set(0, 0, bankTarget);

  // Legs: Hip swings forward (-X) and backward (+X); Knee bends ONLY backward (+X rotation in -Y leg frame!)
  rig.hipL.rotation.x = moving ? sinA * strideAmp : 0;
  rig.hipR.rotation.x = moving ? sinB * strideAmp : 0;

  if (pose === 'carrying_stretcher') {
    const kneeFlexL = moving ? Math.max(0.1, Math.sin(phase + 0.65) * 0.8 * Math.min(1, speed)) : 0.08;
    const kneeFlexR = moving ? Math.max(0.1, Math.sin(phase + Math.PI + 0.65) * 0.8 * Math.min(1, speed)) : 0.08;
    rig.kneeL.rotation.x = kneeFlexL;
    rig.kneeR.rotation.x = kneeFlexR;
    // Arms hold stretcher handles steadily at waist/hip height
    rig.shoulderL.rotation.set(0.18 + Math.sin(phase) * 0.05, 0, -0.2);
    rig.shoulderR.rotation.set(0.18 + Math.sin(phase) * 0.05, 0, 0.2);
    rig.elbowL.rotation.x = -0.82;
    rig.elbowR.rotation.x = -0.82;
    rig.torsoPivot.rotation.set(0.14, 0, bankTarget * 0.3);
    rig.neckPivot.rotation.set(-0.1, 0, 0);
    return;
  }

  if (qp.enableElbowKneeFlex) {
    // Forward swing bends knee realistically during lift, plants firmer at impact
    const kneeFlexL = moving ? Math.max(0.08, Math.sin(phase + 0.65) * 0.88 * Math.min(1, speed)) : 0.06;
    const kneeFlexR = moving ? Math.max(0.08, Math.sin(phase + Math.PI + 0.65) * 0.88 * Math.min(1, speed)) : 0.06;
    rig.kneeL.rotation.x = kneeFlexL;
    rig.kneeR.rotation.x = kneeFlexR;

    // Counter-swinging arms with natural elbow bend (-X bends forearm forward/up)
    const armAmp = moving ? strideAmp * 0.85 : 0.05;
    rig.shoulderL.rotation.set(sinB * armAmp, 0, -0.08);
    rig.elbowL.rotation.x = moving ? -0.35 - Math.max(0, sinA) * 0.55 : -0.18;

    if (s.holdingProp) {
      rig.shoulderR.rotation.set(-0.72 + Math.sin(phase) * 0.14, 0, 0.1);
      rig.elbowR.rotation.x = -0.48;
    } else {
      rig.shoulderR.rotation.set(sinA * armAmp, 0, 0.08);
      rig.elbowR.rotation.x = moving ? -0.35 - Math.max(0, sinB) * 0.55 : -0.18;
    }
  } else {
    rig.kneeL.rotation.x = 0;
    rig.kneeR.rotation.x = 0;
    const armAmp = moving ? strideAmp * 0.75 : 0.04;
    rig.shoulderL.rotation.set(sinB * armAmp, 0, -0.06);
    rig.shoulderR.rotation.set(s.holdingProp ? -0.65 : sinA * armAmp, 0, 0.06);
    rig.elbowL.rotation.x = -0.15;
    rig.elbowR.rotation.x = -0.15;
  }

  // Level 3+: Spine counter-twist, pitch lean, neck stabilization
  if (qp.enableSpineNeckTwist) {
    const twist = moving ? sinA * 0.12 * Math.min(1, speed) : 0;
    rig.torsoPivot.rotation.set(forwardPitch, twist, bankTarget * 0.35);
    rig.neckPivot.rotation.set(-forwardPitch * 0.45, -twist * 0.65, -bankTarget * 0.3);
  } else {
    rig.torsoPivot.rotation.set(forwardPitch * 0.5, 0, 0);
    rig.neckPivot.rotation.set(0, 0, 0);
  }

  // Level 4+: Trailing cloak & held prop spring wave
  if (qp.enableSecondaryClothSpring) {
    rig.cloakPivot.rotation.x =
      0.1 + speed * 0.34 + Math.sin(phase * 2) * (0.08 * Math.min(1.2, speed + 0.25));
    if (rig.propPivot) {
      rig.propPivot.rotation.z = Math.sin(phase * 1.5) * 0.1;
    }
  } else {
    rig.cloakPivot.rotation.x = 0.08;
  }

  // Level 5: Ankle toe-off articulation
  if (qp.enableMicroFootAnkleWave) {
    rig.ankleL.rotation.x = moving ? Math.cos(phase) * 0.28 * Math.min(1, speed) : 0;
    rig.ankleR.rotation.x = moving ? -Math.cos(phase) * 0.28 * Math.min(1, speed) : 0;
  } else {
    rig.ankleL.rotation.x = 0;
    rig.ankleR.rotation.x = 0;
  }
}

export function buildSculptedUnhealthyFood(spec: UnhealthyFoodSpec): THREE.Group {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: spec.colorHex, roughness: 0.34 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.34 });

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  g.add(halo);

  const item = new THREE.Group();
  switch (spec.id) {
    case 'kola': {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.78, 16), mainMat);
      can.position.y = 0.66;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 16), accentMat);
      stripe.position.y = 0.68;
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.26, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      rim.position.y = 1.08;
      item.add(can, stripe, rim);
      break;
    }
    case 'sekerleme': {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.64, 8), accentMat);
      stick.position.y = 0.42;
      const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 16), mainMat);
      candy.rotation.x = Math.PI / 2;
      candy.position.y = 0.94;
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 16), accentMat);
      swirl.position.set(0, 0.94, 0.09);
      item.add(stick, candy, swirl);
      break;
    }
    case 'pasta': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.36, 16), mainMat);
      base.position.y = 0.52;
      const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 16), accentMat);
      icing.position.y = 0.74;
      const cherry = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 })
      );
      cherry.position.y = 0.9;
      item.add(base, icing, cherry);
      break;
    }
    case 'cips': {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.32), mainMat);
      bag.position.y = 0.68;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.34), accentMat);
      band.position.y = 0.7;
      const crimpT = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.1), accentMat);
      crimpT.position.y = 1.1;
      item.add(bag, band, crimpT);
      break;
    }
    case 'hamburger': {
      const bunB = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.18, 14), mainMat);
      bunB.position.y = 0.46;
      const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 14), accentMat);
      patty.position.y = 0.62;
      const lettuce = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.07, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 })
      );
      lettuce.rotation.x = Math.PI / 2;
      lettuce.position.y = 0.72;
      const bunT = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mainMat
      );
      bunT.position.y = 0.74;
      item.add(bunB, patty, lettuce, bunT);
      break;
    }
    case 'kizartma': {
      const carton = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.58, 4), mainMat);
      carton.rotation.y = Math.PI / 4;
      carton.position.y = 0.58;
      item.add(carton);
      for (let f = -2; f <= 2; f++) {
        const fry = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.09), accentMat);
        fry.position.set(f * 0.1, 0.96, (f % 2) * 0.07);
        fry.rotation.z = -f * 0.12;
        item.add(fry);
      }
      break;
    }
  }

  item.scale.setScalar(1.48);
  g.add(item);
  return g;
}

export interface CaravanAnimalRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
  shadowDisc: THREE.Mesh;
}

export function buildCaravanCamel3D(opts?: {
  coatHex?: number;
  saddleHex?: number;
  scale?: number;
}): CaravanAnimalRig3D {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: opts?.coatHex ?? 0xa88254,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.18,
  });
  const darkerMat = new THREE.MeshStandardMaterial({
    color: 0x6f5131,
    roughness: 0.86,
    metalness: 0.02,
  });
  const saddleMat = new THREE.MeshStandardMaterial({
    color: opts?.saddleHex ?? 0x7c3e36,
    roughness: 0.78,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xb8964e,
    roughness: 0.48,
    metalness: 0.25,
  });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 16),
    new THREE.MeshBasicMaterial({
      color: 0x201a14,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  const actor = new THREE.Group();
  actor.scale.setScalar(opts?.scale ?? 1.0);
  root.add(actor);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.18;
  actor.add(bodyPivot);

  // Barrel torso + sculpted camel hump + patterned woven saddle blanket
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.92, 6, 12), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.92, 1.0, 1.12);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 10), coatMat);
  hump.scale.set(0.82, 1.18, 1.05);
  hump.position.set(0, 0.36, 0.04);
  hump.castShadow = true;
  bodyPivot.add(hump);

  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.78), saddleMat);
  blanket.position.set(0, 0.24, 0.02);
  const saddleRim = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.06, 0.82), trimMat);
  saddleRim.position.set(0, 0.14, 0.02);
  const packBagL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.42), darkerMat);
  packBagL.position.set(-0.42, 0.06, 0.06);
  const packBagR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.42), darkerMat);
  packBagR.position.set(0.42, 0.06, 0.06);
  bodyPivot.add(blanket, saddleRim, packBagL, packBagR);

  // Curved S-neck & serene desert camel head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.1, -0.62);
  bodyPivot.add(neckPivot);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.54, 10), coatMat);
  neckLower.position.set(0, 0.14, -0.18);
  neckLower.rotation.x = -0.82;
  const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.48, 10), coatMat);
  neckUpper.position.set(0, 0.48, -0.32);
  neckUpper.rotation.x = 0.22;
  neckPivot.add(neckLower, neckUpper);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.7, -0.34);
  neckPivot.add(headPivot);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.36), coatMat);
  skull.position.set(0, 0.02, -0.1);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.22), darkerMat);
  muzzle.position.set(0, -0.02, -0.32);
  const rein = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 12), trimMat);
  rein.position.set(0, -0.02, -0.22);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 6), coatMat);
  earL.position.set(-0.1, 0.14, 0.02);
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 6), coatMat);
  earR.position.set(0.1, 0.14, 0.02);
  headPivot.add(skull, muzzle, rein, earL, earR);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.06, 0.68);
  bodyPivot.add(tailPivot);
  const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.48, 6), darkerMat);
  tailShaft.position.y = -0.22;
  tailPivot.add(tailShaft);

  const makeCamelLeg = (x: number, z: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.18, z);
    bodyPivot.add(leg);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.5, 8), coatMat);
    upper.position.y = -0.25;
    upper.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), darkerMat);
    knee.position.y = -0.5;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.46, 8), coatMat);
    lower.position.y = -0.73;
    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.07, 8), darkerMat);
    footPad.position.y = -0.97;
    leg.add(upper, knee, lower, footPad);
    return leg;
  };

  return {
    root,
    bodyPivot,
    neckPivot,
    headPivot,
    tailPivot,
    legFL: makeCamelLeg(-0.22, -0.46),
    legFR: makeCamelLeg(0.22, -0.46),
    legBL: makeCamelLeg(-0.22, 0.46),
    legBR: makeCamelLeg(0.22, 0.46),
    shadowDisc,
  };
}

export function buildCaravanHorse3D(opts?: {
  coatHex?: number;
  maneHex?: number;
  saddleHex?: number;
  scale?: number;
}): CaravanAnimalRig3D {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: opts?.coatHex ?? 0x6b452c,
    roughness: 0.72,
    metalness: 0.04,
    envMapIntensity: 0.22,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: opts?.maneHex ?? 0x2a1f18,
    roughness: 0.88,
  });
  const saddleMat = new THREE.MeshStandardMaterial({
    color: opts?.saddleHex ?? 0x3b634e,
    roughness: 0.76,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xb8964e,
    roughness: 0.45,
    metalness: 0.3,
  });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 16),
    new THREE.MeshBasicMaterial({
      color: 0x201a14,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  const actor = new THREE.Group();
  actor.scale.setScalar(opts?.scale ?? 1.0);
  root.add(actor);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.02;
  actor.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.88, 6, 12), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.9, 1.0, 1.08);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.56), saddleMat);
  saddle.position.set(0, 0.24, 0.02);
  const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.6), trimMat);
  saddleTrim.position.set(0, 0.16, 0.02);
  bodyPivot.add(saddle, saddleTrim);

  // Proud arched Arabian horse neck + flowing mane
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.12, -0.52);
  bodyPivot.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.66, 10), coatMat);
  neck.position.set(0, 0.28, -0.14);
  neck.rotation.x = 0.42;
  neck.castShadow = true;
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.12), maneMat);
  mane.position.set(0, 0.3, -0.04);
  mane.rotation.x = 0.42;
  neckPivot.add(neck, mane);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, -0.26);
  neckPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.38), coatMat);
  head.position.set(0, -0.02, -0.14);
  head.rotation.x = 0.28;
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 12), trimMat);
  bridle.position.set(0, -0.06, -0.24);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), coatMat);
  earL.position.set(-0.06, 0.12, 0.0);
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), coatMat);
  earR.position.set(0.06, 0.12, 0.0);
  headPivot.add(head, bridle, earL, earR);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, 0.58);
  bodyPivot.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.64, 8), maneMat);
  tail.position.set(0, -0.28, 0.08);
  tail.rotation.x = 0.26;
  tailPivot.add(tail);

  const makeHorseLeg = (x: number, z: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.16, z);
    bodyPivot.add(leg);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.44, 8), coatMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.4, 8), coatMat);
    lower.position.y = -0.62;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.07, 8), maneMat);
    hoof.position.y = -0.84;
    leg.add(upper, lower, hoof);
    return leg;
  };

  return {
    root,
    bodyPivot,
    neckPivot,
    headPivot,
    tailPivot,
    legFL: makeHorseLeg(-0.18, -0.42),
    legFR: makeHorseLeg(0.18, -0.42),
    legBL: makeHorseLeg(-0.18, 0.42),
    legBR: makeHorseLeg(0.18, 0.42),
    shadowDisc,
  };
}

export function animateCaravanAnimal3D(
  rig: CaravanAnimalRig3D,
  phase: number,
  speedNorm: number,
  baseY: number
) {
  const spd = Math.max(0, Math.min(1.2, speedNorm));
  const amp = spd > 0.05 ? 0.28 * Math.min(1, spd * 1.4) : 0.02;
  const sA = Math.sin(phase);
  const sB = Math.sin(phase + Math.PI);

  rig.bodyPivot.position.y = baseY + Math.abs(Math.sin(phase)) * 0.032 * spd;
  rig.bodyPivot.rotation.z = Math.cos(phase) * 0.025 * spd;
  rig.neckPivot.rotation.x = Math.sin(phase * 1.0) * 0.065 * spd;
  rig.headPivot.rotation.x = -Math.sin(phase * 1.0) * 0.055 * spd;
  rig.tailPivot.rotation.z = Math.sin(phase * 1.6) * 0.14;

  // Natural quadruped diagonal gait
  rig.legFL.rotation.x = sA * amp;
  rig.legBR.rotation.x = sA * amp;
  rig.legFR.rotation.x = sB * amp;
  rig.legBL.rotation.x = sB * amp;
}

