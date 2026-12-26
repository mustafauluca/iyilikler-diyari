import * as THREE from 'three';
import {
  buildSkyGradientDome,
  buildTexturedCloudGroup,
  createKiswahSideTexture,
  createMarbleTileTexture,
  createMatteCeramicBumpTexture,
  createSandTerrainTexture,
} from '../../threeCore/threeRuntime';
import { MATAF_LANE_RADII } from '../progression/tavafLogic';

export interface KaabaWorldHandle {
  group: THREE.Group;
  hacerLineGlow: THREE.Mesh;
}

function createWarmLimestoneTexture(
  renderer: THREE.WebGLRenderer,
  baseHex = '#F5ECD9',
  blockHex = '#EDE0C6',
  mortarHex = '#D7C4A3'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  const cols = 4;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : blockHex;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.strokeStyle = mortarHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
    }
  }

  // Soft pastel travertine sparkles
  ctx.fillStyle = 'rgba(255, 252, 240, 0.35)';
  for (let i = 0; i < 42; i++) {
    ctx.beginPath();
    ctx.arc((i * 89) % 512, (i * 137) % 512, 3 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createPastelMarbleAccentTexture(
  renderer: THREE.WebGLRenderer,
  baseHex = '#F8EFE3',
  bandHex = '#CFE8DD',
  goldHex = '#D9B96B'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Soft pastel cartoon marbling bands
  ctx.fillStyle = bandHex;
  ctx.fillRect(0, 44, 512, 58);
  ctx.fillRect(0, 410, 512, 58);

  ctx.fillStyle = goldHex;
  ctx.fillRect(0, 36, 512, 8);
  ctx.fillRect(0, 102, 512, 8);
  ctx.fillRect(0, 402, 512, 8);

  // Gentle swirling cream marble veins
  ctx.strokeStyle = 'rgba(218, 198, 170, 0.38)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 44);
    ctx.bezierCurveTo(170, i * 44 + 28, 340, i * 44 - 22, 512, i * 44 + 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createSoftDesertApronTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EEDEC6';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#DFCBAF';
  ctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + 14, 340, y - 14, 512, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 248, 232, 0.45)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect((i * 73) % 512, (i * 113) % 512, 6, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export function buildKaabaWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): KaabaWorldHandle {
  const group = new THREE.Group();
  scene.add(group);

  // Warm matte pastel sky gradient dome, textured clouds & soft horizon haze
  scene.background = new THREE.Color(0xded3c1);
  scene.fog = new THREE.Fog(0xded3c1, 56, 150);
  const skyDome = buildSkyGradientDome(0x7fa3be, 0xb2c9d6, 0xded3c1);
  group.add(skyDome.mesh);
  const cloudGroup = buildTexturedCloudGroup(renderer, {
    count: 14,
    spreadX: 72,
    minY: 20,
    maxY: 32,
    minZ: -70,
    maxZ: 70,
  });
  group.add(cloudGroup);

  // Soft warm-pastel outdoor Masjid lighting (zero bright yellow/white glare)
  const hemi = new THREE.HemisphereLight(0xf1e9dc, 0xa38e73, 0.64);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(0xf3e2ca, 0.9);
  sun.position.set(24, 38, 22);
  if (!isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    sun.shadow.bias = -0.0005;
  }
  group.add(sun);

  const softFill = new THREE.DirectionalLight(0xc8d9e4, 0.34);
  softFill.position.set(-22, 18, -20);
  group.add(softFill);

  // Outer pastel sandstone apron with organic noise texture
  const apronTex = createSandTerrainTexture(renderer, { baseHex: '#D5C3AA' });
  apronTex.repeat.set(22, 22);
  const desertApron = new THREE.Mesh(
    new THREE.CircleGeometry(95, 48),
    new THREE.MeshStandardMaterial({
      map: apronTex,
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.14,
    })
  );
  desertApron.rotation.x = -Math.PI / 2;
  desertApron.position.y = -0.08;
  group.add(desertApron);

  // Main Mataf matte pastel beige travertine-ceramic courtyard
  const marbleTex = createMarbleTileTexture(renderer, '#CFC1AD', '#BFB09A', '#B59B69');
  marbleTex.repeat.set(16, 16);
  const ceramicBump = createMatteCeramicBumpTexture(renderer);
  ceramicBump.repeat.set(16, 16);
  const matafFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(31, 31.4, 0.16, 64),
    new THREE.MeshStandardMaterial({
      map: marbleTex,
      bumpMap: ceramicBump,
      bumpScale: 0.022,
      color: 0xffffff,
      roughness: 0.91,
      metalness: 0.0,
      envMapIntensity: 0.18,
    })
  );
  matafFloor.position.y = -0.08;
  matafFloor.receiveShadow = true;
  group.add(matafFloor);

  // Subtle concentric Mataf orbit guide rings (helps children see counter-clockwise rings)
  const guideMat = new THREE.MeshBasicMaterial({
    color: 0xbca26b,
    transparent: true,
    opacity: 0.26,
  });
  MATAF_LANE_RADII.forEach((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.05, r + 0.05, 64), guideMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    group.add(ring);
  });

  // Outer perimeter ring dividing Mataf from Waiting Groups zone
  const boundaryRing = new THREE.Mesh(
    new THREE.RingGeometry(19.2, 19.55, 64),
    new THREE.MeshStandardMaterial({ color: 0x3b715c, roughness: 0.72, envMapIntensity: 0.24 })
  );
  boundaryRing.rotation.x = -Math.PI / 2;
  boundaryRing.position.y = 0.014;
  group.add(boundaryRing);

  // Hacerü'l-Esved emerald starting line extending radially (+X/+Z corner)
  const hacerLineGlow = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.02, 0.28),
    new THREE.MeshStandardMaterial({
      color: 0x2a8a68,
      emissive: 0x0b4f3a,
      emissiveIntensity: 0.45,
      roughness: 0.55,
      envMapIntensity: 0.24,
    })
  );
  hacerLineGlow.position.set(8.6, 0.016, 8.6);
  hacerLineGlow.rotation.y = -Math.PI / 4;
  group.add(hacerLineGlow);

  // =======================================================
  // CENTER KAABA MONUMENT (Proportional & Dignified)
  // =======================================================
  const kaabaGroup = new THREE.Group();
  group.add(kaabaGroup);

  // Shadharwan matte beige-travertine plinth base
  const plinthTex = createMarbleTileTexture(renderer, '#DFD2BE', '#C4B39A', '#B89A5E');
  plinthTex.repeat.set(3, 1);
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(6.3, 0.42, 6.3),
    new THREE.MeshStandardMaterial({
      map: plinthTex,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.24,
    })
  );
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  kaabaGroup.add(plinth);

  // Kiswah-wrapped main cube
  const kiswahTex = createKiswahSideTexture(renderer);
  const kiswahMat = new THREE.MeshStandardMaterial({
    map: kiswahTex,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.08,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.78 });
  const kaabaBody = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.6, 5.5), [
    kiswahMat,
    kiswahMat,
    roofMat,
    roofMat,
    kiswahMat,
    kiswahMat,
  ]);
  kaabaBody.position.y = 3.72;
  kaabaBody.castShadow = true;
  kaabaBody.receiveShadow = true;
  kaabaGroup.add(kaabaBody);

  // Muted antique gold trim
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc2a256,
    roughness: 0.42,
    metalness: 0.58,
    envMapIntensity: 0.32,
  });
  const parapetPositions: Array<[number, number, number, number]> = [
    [0, 7.08, 2.7, 5.58],
    [0, 7.08, -2.7, 5.58],
  ];
  parapetPositions.forEach(([px, py, pz, len]) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 0.18), goldMat);
    rail.position.set(px, py, pz);
    kaabaGroup.add(rail);
  });
  const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 5.58), goldMat);
  sideRailL.position.set(-2.7, 7.08, 0);
  const sideRailR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 5.58), goldMat);
  sideRailR.position.set(2.7, 7.08, 0);
  kaabaGroup.add(sideRailL, sideRailR);

  // Multazam Golden Door on East face (+X, slightly toward Hacerü'l-Esved)
  const kaabaDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.15, 1.35), goldMat);
  kaabaDoor.position.set(2.77, 2.35, 1.05);
  kaabaGroup.add(kaabaDoor);

  // Hacerü'l-Esved corner casing (South-East corner +X, +Z)
  const silverFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.52, 16),
    new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.35, metalness: 0.72, envMapIntensity: 0.34 })
  );
  silverFrame.position.set(2.75, 1.48, 2.75);
  const darkStone = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.45 })
  );
  darkStone.position.set(2.88, 1.48, 2.88);
  kaabaGroup.add(silverFrame, darkStone);

  // Hatim / Hijr-i Ismail semi-circular matte pastel veined marble wall on North-West side (-X, -Z)
  const hatimTex = createPastelMarbleAccentTexture(renderer, '#DFD2BF', '#C7D8CF', '#BDA064');
  const hatimMat = new THREE.MeshStandardMaterial({
    map: hatimTex,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.22,
  });
  const hatimSegments = 14;
  for (let i = 0; i <= hatimSegments; i++) {
    const a = Math.PI * 0.75 + (i / hatimSegments) * Math.PI;
    const hr = 4.35;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.05, 0.72), hatimMat);
    seg.position.set(Math.cos(a) * hr, 0.52, -Math.sin(a) * hr);
    seg.rotation.y = a;
    seg.castShadow = true;
    kaabaGroup.add(seg);
  }

  // Altın Oluk (Mizab al-Rahmah) projecting over Hatim
  const mizab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.28), goldMat);
  mizab.position.set(-2.25, 6.72, -2.25);
  mizab.rotation.y = Math.PI / 4;
  kaabaGroup.add(mizab);

  // Makam-ı İbrahim golden glass shrine on East-North-East side
  const maqamGroup = new THREE.Group();
  const maqamBase = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.35, 12), hatimMat);
  maqamBase.position.y = 0.18;
  const maqamCage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 1.25, 10),
    goldMat
  );
  maqamCage.position.y = 0.98;
  const maqamDome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), goldMat);
  maqamDome.position.y = 1.62;
  maqamGroup.add(maqamBase, maqamCage, maqamDome);
  maqamGroup.position.set(6.4, 0, 1.2);
  group.add(maqamGroup);

  // =======================================================
  // MASJID AL-HARAM COLONNADE RING & 4 MINARETS (R = 30m)
  // =======================================================
  const stoneTex = createWarmLimestoneTexture(renderer, '#DFD2BE', '#D1C1A7', '#B9A587');
  stoneTex.repeat.set(2, 2);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.22,
  });
  const domeTex = createPastelMarbleAccentTexture(renderer, '#EAE0CE', '#CFDCD4', '#BC9F64');
  const domeMat = new THREE.MeshStandardMaterial({
    map: domeTex,
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.03,
    envMapIntensity: 0.22,
  });
  const emeraldAccent = new THREE.MeshStandardMaterial({ color: 0x2b7a62, roughness: 0.48 });

  const archCount = 24;
  const archR = 30.2;
  for (let i = 0; i < archCount; i++) {
    const a = (i / archCount) * Math.PI * 2;
    const x = Math.cos(a) * archR;
    const z = -Math.sin(a) * archR;
    const bay = new THREE.Group();

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 5.4, 10), stoneMat);
    pillar.position.y = 2.7;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 8.2), stoneMat);
    lintel.position.y = 5.95;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      domeMat
    );
    dome.position.y = 6.55;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 8), goldMat);
    finial.position.y = 8.3;

    bay.add(pillar, lintel, dome, finial);
    bay.position.set(x, 0, z);
    bay.rotation.y = a;
    group.add(bay);
  }

  // 4 Dignified Corner Minarets
  const minaretPositions: Array<[number, number]> = [
    [25, 25],
    [-25, 25],
    [-25, -25],
    [25, -25],
  ];
  minaretPositions.forEach(([mx, mz]) => {
    const min = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.2, 2.6), stoneMat);
    base.position.y = 3.1;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 11.5, 12), stoneMat);
    shaft.position.y = 11.9;
    const balc1 = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.15, 0.55, 12), emeraldAccent);
    balc1.position.y = 10.2;
    const balc2 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.02, 0.5, 12), goldMat);
    balc2.position.y = 15.8;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.88, 3.4, 12), domeMat);
    spire.position.y = 19.3;
    const hilal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), goldMat);
    hilal.position.y = 21.2;
    min.add(base, shaft, balc1, balc2, spire, hilal);
    min.position.set(mx, 0, mz);
    group.add(min);
  });

  return { group, hacerLineGlow };
}
