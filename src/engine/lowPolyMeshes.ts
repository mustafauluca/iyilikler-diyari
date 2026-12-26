import {
  Scene,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  TransformNode,
  DynamicTexture,
  PointLight,
  ParticleSystem,
  Texture,
  Matrix,
  ShadowGenerator,
} from '@babylonjs/core';
import { QualityProfile } from './gameLogic';
import { getActiveQualityProfile } from './qualitySettingsLogic';

export interface MaterialPalette {
  sand: StandardMaterial;
  sandPath: StandardMaterial;
  canyonRock: StandardMaterial;
  darkRock: StandardMaterial;
  palmTrunk: StandardMaterial;
  palmLeaf: StandardMaterial;
  gold: StandardMaterial;
  emerald: StandardMaterial;
  ivory: StandardMaterial;
  kaabaBlack: StandardMaterial;
  camelTan: StandardMaterial;
  saddleRed: StandardMaterial;
  robeWhite: StandardMaterial;
  robeCream: StandardMaterial;
  robeGreen: StandardMaterial;
  robeCrimson: StandardMaterial;
  skinWarm: StandardMaterial;
  water: StandardMaterial;
  visionAlert: StandardMaterial;
  webSilk: StandardMaterial;
  shadowDisc: StandardMaterial;
}

/**
 * Creates a procedural pixel-dappled texture to give low-poly Minecraft-like surfaces
 * subtle organic depth without external image fetches.
 */
function createDappledTexture(
  name: string,
  baseHex: string,
  accentHex: string,
  scene: Scene
): DynamicTexture {
  const tex = new DynamicTexture(name, { width: 64, height: 64 }, scene, false);
  const ctx = tex.getContext();
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = accentHex;
  // Deterministic dappled blocks (pixel-art low-poly feel)
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const hash = ((x * 31 + y * 17) % 11);
      if (hash < 3) {
        ctx.fillRect(x, y, 8, 8);
      } else if (hash === 5) {
        ctx.fillRect(x + 2, y + 2, 4, 4);
      }
    }
  }
  tex.update(false);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

/**
 * Realistic Stylized Desert Sand Ripple Texture
 */
function createSandRippleTexture(name: string, scene: Scene): DynamicTexture {
  const tex = new DynamicTexture(name, { width: 256, height: 256 }, scene, false);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#CCA267');
  grad.addColorStop(0.5, '#C09559');
  grad.addColorStop(1, '#C79C61');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft wind-carved desert sand ripples
  for (let y = 0; y < 256; y += 16) {
    ctx.strokeStyle = y % 32 === 0 ? 'rgba(138, 96, 42, 0.25)' : 'rgba(224, 191, 138, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wave = Math.sin((x / 256) * Math.PI * 2) * 5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Fine organic sand grains
  for (let i = 0; i < 450; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(128, 86, 36, 0.18)' : 'rgba(232, 206, 160, 0.18)';
    ctx.fillRect(x, y, 2, 2);
  }

  tex.update(false);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

/**
 * Natural Travertine / Sandstone Texture with Organic Veins
 */
function createNaturalStoneTexture(
  name: string,
  baseHex: string,
  accentHex: string,
  veinHex: string,
  scene: Scene
): DynamicTexture {
  const tex = new DynamicTexture(name, { width: 128, height: 128 }, scene, false);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Soft layered sandstone strata
  for (let y = 0; y < 128; y += 12) {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, y, 128, 5 + ((y * 7) % 4));
  }
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = veinHex;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) {
    const sy = (i * 29) % 128;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.bezierCurveTo(42, sy + 6, 86, sy - 6, 128, sy + 2);
    ctx.stroke();
  }
  // Fine organic mineral speckle noise
  for (let i = 0; i < 480; i++) {
    const gx = (i * 53 + ((i * 19) % 17)) % 128;
    const gy = (i * 97 + ((i * 13) % 23)) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 76, 58, 0.14)' : 'rgba(244, 236, 222, 0.14)';
    ctx.fillRect(gx, gy, 2, 2);
  }
  ctx.globalAlpha = 1;
  tex.update(false);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

export function createMaterialPalette(scene: Scene): MaterialPalette {
  const makeMat = (
    name: string,
    diffuse: Color3,
    emissive?: Color3,
    tex?: DynamicTexture,
    specularPower: number = 24
  ) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = tex ? Color3.White() : diffuse;
    if (tex) m.diffuseTexture = tex;
    m.specularColor = new Color3(0.06, 0.055, 0.05);
    m.specularPower = Math.min(specularPower, 16);
    if (emissive) m.emissiveColor = emissive;
    return m;
  };

  const sandTex = createSandRippleTexture('tex_sand_ripple', scene);
  sandTex.uScale = 10;
  sandTex.vScale = 10;

  const pathTex = createNaturalStoneTexture('tex_path_stone', '#BA915A', '#A57C47', '#7F5A2D', scene);
  pathTex.uScale = 3;
  pathTex.vScale = 24;

  const rockTex = createNaturalStoneTexture('tex_rock_natural', '#8F5A34', '#784826', '#563117', scene);
  rockTex.uScale = 2;
  rockTex.vScale = 2;

  const ivoryTex = createNaturalStoneTexture('tex_ivory_marble', '#CFC3AF', '#C2B59F', '#AA9B82', scene);
  ivoryTex.uScale = 3;
  ivoryTex.vScale = 3;

  const waterMat = new StandardMaterial('mat_water', scene);
  waterMat.diffuseColor = new Color3(0.11, 0.48, 0.66);
  waterMat.emissiveColor = new Color3(0.02, 0.11, 0.18);
  waterMat.alpha = 0.86;
  waterMat.specularColor = new Color3(0.35, 0.50, 0.60);
  waterMat.specularPower = 64;

  const visionAlert = new StandardMaterial('mat_vision', scene);
  visionAlert.diffuseColor = new Color3(0.82, 0.26, 0.18);
  visionAlert.emissiveColor = new Color3(0.28, 0.06, 0.03);
  visionAlert.alpha = 0.22;
  visionAlert.backFaceCulling = false;

  const webSilk = new StandardMaterial('mat_web', scene);
  webSilk.diffuseColor = new Color3(0.86, 0.88, 0.92);
  webSilk.emissiveColor = new Color3(0.22, 0.22, 0.26);
  webSilk.alpha = 0.85;

  const shadowDisc = new StandardMaterial('mat_contact_shadow', scene);
  shadowDisc.diffuseColor = new Color3(0.08, 0.06, 0.04);
  shadowDisc.alpha = 0.34;
  shadowDisc.specularColor = Color3.Black();

  const goldMat = makeMat('mat_gold', new Color3(0.76, 0.58, 0.20), new Color3(0.10, 0.07, 0.01), undefined, 42);
  goldMat.specularColor = new Color3(0.38, 0.30, 0.12);

  return {
    sand: makeMat('mat_sand', new Color3(0.78, 0.63, 0.40), undefined, sandTex, 10),
    sandPath: makeMat('mat_sand_path', new Color3(0.72, 0.57, 0.36), undefined, pathTex, 12),
    canyonRock: makeMat('mat_rock', new Color3(0.58, 0.38, 0.23), undefined, rockTex, 12),
    darkRock: makeMat('mat_dark_rock', new Color3(0.26, 0.22, 0.20)),
    palmTrunk: makeMat('mat_palm_trunk', new Color3(0.40, 0.26, 0.15)),
    palmLeaf: makeMat('mat_palm_leaf', new Color3(0.16, 0.42, 0.26), new Color3(0.01, 0.04, 0.02)),
    gold: goldMat,
    emerald: makeMat('mat_emerald', new Color3(0.11, 0.33, 0.24), new Color3(0.01, 0.05, 0.03)),
    ivory: makeMat('mat_ivory', new Color3(0.86, 0.82, 0.75), undefined, ivoryTex, 22),
    kaabaBlack: makeMat('mat_kaaba_black', new Color3(0.09, 0.10, 0.12)),
    camelTan: makeMat('mat_camel', new Color3(0.72, 0.55, 0.35)),
    saddleRed: makeMat('mat_saddle', new Color3(0.62, 0.18, 0.18)),
    robeWhite: makeMat('mat_robe_white', new Color3(0.84, 0.82, 0.78)),
    robeCream: makeMat('mat_robe_cream', new Color3(0.78, 0.71, 0.60)),
    robeGreen: makeMat('mat_robe_green', new Color3(0.14, 0.38, 0.27)),
    robeCrimson: makeMat('mat_robe_crimson', new Color3(0.50, 0.15, 0.15)),
    skinWarm: makeMat('mat_skin', new Color3(0.78, 0.60, 0.45)),
    water: waterMat,
    visionAlert,
    webSilk,
    shadowDisc,
  };
}

export function attachContactShadow(
  parent: TransformNode,
  radius: number,
  palette: MaterialPalette,
  scene: Scene
) {
  const disc = MeshBuilder.CreateDisc(
    'contact_shadow',
    { radius, tessellation: 12 },
    scene
  );
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 0.03;
  disc.material = palette.shadowDisc;
  disc.isPickable = false;
  disc.parent = parent;
}

/**
 * 9.2 Hz. Muhammed'in (s.a.w.) Sembolik Nur/Işık Varlığı
 * Kesinlikle insan figürü, yüzü, bedeni veya silueti YOKTUR.
 * Sıcak beyaz-altın tonlarında hareket eden, ışık parçacıklı manevi nur temsili.
 */
export interface NurLightRig {
  root: TransformNode;
  coreMesh: Mesh;
  auraMesh: Mesh;
  light: PointLight;
  motes: Mesh[];
  particles: ParticleSystem | null;
  update: (timeSec: number, intensityMultiplier?: number) => void;
}

export function createNurLightEntity(
  scene: Scene,
  quality: QualityProfile
): NurLightRig {
  const root = new TransformNode('nur_symbolic_entity', scene);

  const coreMat = new StandardMaterial('mat_nur_core', scene);
  coreMat.emissiveColor = new Color3(1.0, 0.96, 0.78);
  coreMat.diffuseColor = new Color3(1.0, 0.95, 0.80);
  coreMat.disableLighting = true;

  const coreMesh = MeshBuilder.CreateSphere(
    'nur_core',
    { diameter: 0.95, segments: 10 },
    scene
  );
  coreMesh.material = coreMat;
  coreMesh.position.y = 2.0;
  coreMesh.isPickable = false;
  coreMesh.parent = root;

  const auraMat = new StandardMaterial('mat_nur_aura', scene);
  auraMat.emissiveColor = new Color3(0.95, 0.82, 0.35);
  auraMat.alpha = 0.32;
  auraMat.disableLighting = true;

  const auraMesh = MeshBuilder.CreateSphere(
    'nur_aura',
    { diameter: 1.75, segments: 10 },
    scene
  );
  auraMesh.material = auraMat;
  auraMesh.position.y = 2.0;
  auraMesh.isPickable = false;
  auraMesh.parent = root;

  // Warm ambient-local light
  const light = new PointLight('nur_point_light', new Vector3(0, 2.2, 0), scene);
  light.diffuse = new Color3(1.0, 0.92, 0.68);
  light.intensity = 1.4;
  light.range = 16;
  light.parent = root;

  // Orbiting subtle light motes
  const motes: Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const mote = MeshBuilder.CreateBox(`nur_mote_${i}`, { size: 0.14 }, scene);
    mote.material = coreMat;
    mote.isPickable = false;
    mote.parent = root;
    motes.push(mote);
  }

  // Pooled gentle golden light particles (budgeted by device quality)
  let particles: ParticleSystem | null = null;
  if (quality.particleCapacity > 0) {
    const pTex = new DynamicTexture('nur_p_tex', { width: 32, height: 32 }, scene, false);
    const pCtx = pTex.getContext();
    const grad = pCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255, 250, 210, 1)');
    grad.addColorStop(0.5, 'rgba(235, 195, 80, 0.6)');
    grad.addColorStop(1, 'rgba(235, 195, 80, 0)');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 32, 32);
    pTex.update(false);
    pTex.hasAlpha = true;

    particles = new ParticleSystem('nur_particles', quality.particleCapacity, scene);
    particles.particleTexture = pTex;
    particles.emitter = coreMesh;
    particles.minEmitBox = new Vector3(-0.4, -0.3, -0.4);
    particles.maxEmitBox = new Vector3(0.4, 0.3, 0.4);
    particles.color1 = new Color4(1.0, 0.96, 0.72, 0.85);
    particles.color2 = new Color4(0.95, 0.80, 0.35, 0.5);
    particles.minSize = 0.1;
    particles.maxSize = 0.25;
    particles.minLifeTime = 0.6;
    particles.maxLifeTime = 1.3;
    particles.emitRate = Math.max(6, Math.floor(quality.particleCapacity * 0.45));
    particles.gravity = new Vector3(0, 0.45, 0);
    particles.minEmitPower = 0.1;
    particles.maxEmitPower = 0.35;
    particles.start();
  }

  const update = (timeSec: number, intensityMultiplier: number = 1.0) => {
    const bob = Math.sin(timeSec * 2.1) * 0.14;
    coreMesh.position.y = 2.0 + bob;
    auraMesh.position.y = 2.0 + bob;
    const pulse = (1 + Math.sin(timeSec * 3.0) * 0.08) * intensityMultiplier;
    auraMesh.scaling.setAll(pulse);
    light.intensity = 1.35 * intensityMultiplier;

    motes.forEach((m, idx) => {
      const a = timeSec * 1.8 + (idx * Math.PI * 2) / 3;
      m.position.x = Math.cos(a) * 0.95;
      m.position.z = Math.sin(a) * 0.95;
      m.position.y = 2.0 + bob + Math.sin(timeSec * 3 + idx) * 0.2;
      m.rotation.y = a;
    });
  };

  return { root, coreMesh, auraMesh, light, motes, particles, update };
}

/**
 * 9.3 Articulated Low-Poly Companion / Sahabe / Traveler Character (Multi-Jointed)
 */
export interface LowPolyCharacterRig {
  root: TransformNode;
  bodyGroup: TransformNode;
  waistPivot: TransformNode;
  neckPivot: TransformNode;
  head: Mesh;
  drapePivot: TransformNode;
  leftArm: TransformNode;
  rightArm: TransformNode;
  leftElbow: TransformNode;
  rightElbow: TransformNode;
  leftLeg: TransformNode;
  rightLeg: TransformNode;
  leftKnee: TransformNode;
  rightKnee: TransformNode;
}

export function createLowPolyCompanionMesh(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  options?: {
    robeMat?: StandardMaterial;
    variant?: 'youth' | 'adult' | 'elder' | 'child' | 'scout';
    hasBeard?: boolean;
    shadowGen?: ShadowGenerator | null;
  }
): LowPolyCharacterRig {
  const variant = options?.variant ?? 'adult';
  const scale = variant === 'child' ? 0.72 : variant === 'elder' ? 0.96 : 1.0;
  const robeMat =
    options?.robeMat ??
    (variant === 'scout'
      ? palette.robeCrimson
      : variant === 'elder'
      ? palette.robeCream
      : palette.robeWhite);

  const root = new TransformNode(name, scene);
  root.scaling.setAll(scale);
  attachContactShadow(root, 0.55, palette, scene);

  const bodyGroup = new TransformNode(`${name}_body_group`, scene);
  bodyGroup.parent = root;

  // Pelvis / Belt base
  const pelvis = MeshBuilder.CreateBox(
    `${name}_pelvis`,
    { width: 0.56, height: 0.24, depth: 0.36 },
    scene
  );
  pelvis.position.y = 0.72;
  pelvis.material = robeMat;
  pelvis.parent = bodyGroup;

  // Waist Pivot (Upper torso + shoulders + neck + arms lean naturally!)
  const waistPivot = new TransformNode(`${name}_waist_pivot`, scene);
  waistPivot.position.set(0, 0.84, 0);
  waistPivot.parent = bodyGroup;

  const sash = MeshBuilder.CreateBox(
    `${name}_sash`,
    { width: 0.66, height: 0.14, depth: 0.42 },
    scene
  );
  sash.position.y = 0.05;
  sash.material = variant === 'scout' ? palette.darkRock : palette.gold;
  sash.parent = waistPivot;

  const torso = MeshBuilder.CreateBox(
    `${name}_torso`,
    { width: 0.64, height: 0.66, depth: 0.39 },
    scene
  );
  torso.position.y = 0.37;
  torso.material = robeMat;
  torso.parent = waistPivot;

  // Neck Pivot -> Head + Headdress + Eyes
  const neckPivot = new TransformNode(`${name}_neck_pivot`, scene);
  neckPivot.position.set(0, 0.72, 0);
  neckPivot.parent = waistPivot;

  const neckCyl = MeshBuilder.CreateCylinder(
    `${name}_neck`,
    { diameter: 0.18, height: 0.14, tessellation: 8 },
    scene
  );
  neckCyl.position.y = 0.05;
  neckCyl.material = palette.skinWarm;
  neckCyl.parent = neckPivot;

  const head = MeshBuilder.CreateBox(
    `${name}_head`,
    { width: 0.44, height: 0.44, depth: 0.44 },
    scene
  );
  head.position.y = 0.28;
  head.material = palette.skinWarm;
  head.parent = neckPivot;

  // Expressive Eyes on +Z front face
  [-0.095, 0.095].forEach((ex, i) => {
    const eyeWhite = MeshBuilder.CreateBox(
      `${name}_eyew_${i}`,
      { width: 0.085, height: 0.075, depth: 0.03 },
      scene
    );
    eyeWhite.position.set(ex, 0.31, 0.218);
    eyeWhite.material = palette.robeWhite;
    eyeWhite.parent = neckPivot;

    const pupil = MeshBuilder.CreateBox(
      `${name}_eyep_${i}`,
      { width: 0.048, height: 0.055, depth: 0.04 },
      scene
    );
    pupil.position.set(ex, 0.305, 0.224);
    pupil.material = palette.kaabaBlack;
    pupil.parent = neckPivot;
  });

  // Headdress (Keffiyeh / Turban)
  const turban = MeshBuilder.CreateBox(
    `${name}_headdress`,
    { width: 0.52, height: 0.23, depth: 0.52 },
    scene
  );
  turban.position.y = 0.49;
  turban.material = variant === 'scout' ? palette.darkRock : palette.ivory;
  turban.parent = neckPivot;

  const agal = MeshBuilder.CreateBox(
    `${name}_agal`,
    { width: 0.54, height: 0.06, depth: 0.54 },
    scene
  );
  agal.position.y = 0.47;
  agal.material = variant === 'scout' ? palette.robeCrimson : palette.kaabaBlack;
  agal.parent = neckPivot;

  // Articulated Back Drape / Flowing Scarf Pivot
  const drapePivot = new TransformNode(`${name}_drape_pivot`, scene);
  drapePivot.position.set(0, 0.64, -0.2);
  drapePivot.parent = waistPivot;

  const drape = MeshBuilder.CreateBox(
    `${name}_drape`,
    { width: 0.46, height: 0.44, depth: 0.1 },
    scene
  );
  drape.position.set(0, -0.2, -0.02);
  drape.material = variant === 'scout' ? palette.darkRock : palette.ivory;
  drape.parent = drapePivot;

  if (options?.hasBeard || variant === 'elder') {
    const beard = MeshBuilder.CreateBox(
      `${name}_beard`,
      { width: 0.3, height: 0.19, depth: 0.13 },
      scene
    );
    beard.position.set(0, 0.11, 0.19);
    beard.material = variant === 'elder' ? palette.ivory : palette.darkRock;
    beard.parent = neckPivot;
  }

  // Multi-Jointed Arms (Shoulder -> Upper Arm -> Elbow -> Forearm + Hand)
  const makeArmChain = (limbName: string, px: number) => {
    const shoulder = new TransformNode(limbName, scene);
    shoulder.position.set(px, 0.61, 0);
    shoulder.parent = waistPivot;

    const upper = MeshBuilder.CreateBox(`${limbName}_u`, { width: 0.19, height: 0.33, depth: 0.2 }, scene);
    upper.position.y = -0.16;
    upper.material = robeMat;
    upper.parent = shoulder;

    const elbow = new TransformNode(`${limbName}_elbow`, scene);
    elbow.position.set(0, -0.32, 0);
    elbow.parent = shoulder;

    const forearm = MeshBuilder.CreateBox(`${limbName}_f`, { width: 0.16, height: 0.28, depth: 0.17 }, scene);
    forearm.position.y = -0.14;
    forearm.material = robeMat;
    forearm.parent = elbow;

    const hand = MeshBuilder.CreateBox(`${limbName}_hand`, { width: 0.14, height: 0.12, depth: 0.14 }, scene);
    hand.position.y = -0.31;
    hand.material = palette.skinWarm;
    hand.parent = elbow;

    if (options?.shadowGen) {
      options.shadowGen.addShadowCaster(upper);
      options.shadowGen.addShadowCaster(forearm);
    }
    return { shoulder, elbow };
  };

  // Multi-Jointed Legs (Hip -> Thigh -> Knee -> Shin + Boot)
  const makeLegChain = (limbName: string, px: number) => {
    const hip = new TransformNode(limbName, scene);
    hip.position.set(px, 0.64, 0);
    hip.parent = bodyGroup;

    const thigh = MeshBuilder.CreateBox(`${limbName}_t`, { width: 0.23, height: 0.32, depth: 0.24 }, scene);
    thigh.position.y = -0.16;
    thigh.material = palette.darkRock;
    thigh.parent = hip;

    const knee = new TransformNode(`${limbName}_knee`, scene);
    knee.position.set(0, -0.32, 0);
    knee.parent = hip;

    const shin = MeshBuilder.CreateBox(`${limbName}_s`, { width: 0.19, height: 0.27, depth: 0.2 }, scene);
    shin.position.y = -0.135;
    shin.material = palette.darkRock;
    shin.parent = knee;

    const boot = MeshBuilder.CreateBox(`${limbName}_boot`, { width: 0.21, height: 0.1, depth: 0.28 }, scene);
    boot.position.set(0, -0.29, 0.04);
    boot.material = palette.palmTrunk;
    boot.parent = knee;

    if (options?.shadowGen) {
      options.shadowGen.addShadowCaster(thigh);
      options.shadowGen.addShadowCaster(shin);
    }
    return { hip, knee };
  };

  const leftA = makeArmChain(`${name}_larm`, -0.43);
  const rightA = makeArmChain(`${name}_rarm`, 0.43);
  const leftL = makeLegChain(`${name}_lleg`, -0.17);
  const rightL = makeLegChain(`${name}_rleg`, 0.17);

  if (options?.shadowGen) {
    options.shadowGen.addShadowCaster(torso);
    options.shadowGen.addShadowCaster(head);
    options.shadowGen.addShadowCaster(turban);
  }

  return {
    root,
    bodyGroup,
    waistPivot,
    neckPivot,
    head,
    drapePivot,
    leftArm: leftA.shoulder,
    rightArm: rightA.shoulder,
    leftElbow: leftA.elbow,
    rightElbow: rightA.elbow,
    leftLeg: leftL.hip,
    rightLeg: rightL.hip,
    leftKnee: leftL.knee,
    rightKnee: rightL.knee,
  };
}

export function animateLowPolyCharacter(
  rig: LowPolyCharacterRig,
  isMoving: boolean,
  walkDistancePhase: number,
  isSitting: boolean = false,
  elapsedSec: number = 0
) {
  const qp = getActiveQualityProfile();
  if (isSitting) {
    rig.bodyGroup.position.y = -0.35;
    rig.waistPivot.rotation.x = 0.08;
    rig.waistPivot.rotation.y = 0;
    rig.leftLeg.rotation.x = -Math.PI / 2.2;
    rig.rightLeg.rotation.x = -Math.PI / 2.2;
    rig.leftKnee.rotation.x = qp.enableElbowKneeFlex ? 1.1 : 0;
    rig.rightKnee.rotation.x = qp.enableElbowKneeFlex ? 1.1 : 0;
    rig.leftArm.rotation.x = -0.35;
    rig.rightArm.rotation.x = -0.35;
    rig.leftElbow.rotation.x = qp.enableElbowKneeFlex ? -0.45 : 0;
    rig.rightElbow.rotation.x = qp.enableElbowKneeFlex ? -0.45 : 0;
    rig.neckPivot.rotation.x = 0.06;
    rig.drapePivot.rotation.x = 0.08;
    return;
  }

  const breath = Math.sin(elapsedSec * 2.2) * 0.022;
  const bounceGain = 0.05 + qp.squashStretchGain * 0.035;
  rig.bodyGroup.position.y = isMoving
    ? Math.abs(Math.sin(walkDistancePhase * 2)) * bounceGain
    : breath;
  rig.bodyGroup.rotation.x = isMoving ? 0.04 : Math.sin(elapsedSec * 1.4) * 0.012;

  if (qp.enableSpineNeckTwist) {
    rig.waistPivot.rotation.x = isMoving ? 0.08 : Math.sin(elapsedSec * 1.6) * 0.02;
    rig.waistPivot.rotation.y = isMoving ? Math.sin(walkDistancePhase) * 0.09 : 0;
    rig.waistPivot.rotation.z = isMoving ? Math.cos(walkDistancePhase) * 0.035 : 0;
    rig.neckPivot.rotation.y = isMoving
      ? -Math.sin(walkDistancePhase) * 0.06
      : Math.sin(elapsedSec * 0.9) * 0.09;
    rig.neckPivot.rotation.x = isMoving
      ? Math.sin(walkDistancePhase * 2) * 0.035
      : Math.sin(elapsedSec * 2.2) * 0.025;
  } else {
    rig.waistPivot.rotation.set(isMoving ? 0.05 : 0, 0, 0);
    rig.neckPivot.rotation.set(0, 0, 0);
  }

  const swing = isMoving ? Math.sin(walkDistancePhase) * 0.64 : 0;
  rig.leftLeg.rotation.x = swing;
  rig.rightLeg.rotation.x = -swing;

  if (qp.enableElbowKneeFlex) {
    rig.leftKnee.rotation.x = isMoving ? Math.max(0.08, -Math.cos(walkDistancePhase) * 0.68) : 0.04;
    rig.rightKnee.rotation.x = isMoving ? Math.max(0.08, Math.cos(walkDistancePhase) * 0.68) : 0.04;
  } else {
    rig.leftKnee.rotation.x = 0;
    rig.rightKnee.rotation.x = 0;
  }

  const idleSway = Math.sin(elapsedSec * 1.9) * 0.045;
  rig.leftArm.rotation.x = isMoving ? -swing * 0.85 : idleSway;
  rig.rightArm.rotation.x = isMoving ? swing * 0.85 : -idleSway;
  rig.leftArm.rotation.z = isMoving ? -0.06 : -0.03 + Math.sin(elapsedSec * 1.6) * 0.02;
  rig.rightArm.rotation.z = isMoving ? 0.06 : 0.03 - Math.sin(elapsedSec * 1.6) * 0.02;

  if (qp.enableElbowKneeFlex) {
    rig.leftElbow.rotation.x = isMoving
      ? -0.35 - Math.max(0, -swing) * 0.45
      : -0.14 + Math.sin(elapsedSec * 2.1) * 0.04;
    rig.rightElbow.rotation.x = isMoving
      ? -0.35 - Math.max(0, swing) * 0.45
      : -0.14 - Math.sin(elapsedSec * 2.1) * 0.04;
  } else {
    rig.leftElbow.rotation.x = 0;
    rig.rightElbow.rotation.x = 0;
  }

  if (qp.enableSecondaryClothSpring) {
    rig.drapePivot.rotation.x = isMoving
      ? 0.22 + Math.sin(walkDistancePhase * 2) * 0.1
      : 0.06 + Math.sin(elapsedSec * 2.4) * 0.05;
  } else {
    rig.drapePivot.rotation.x = 0.04;
  }
}

/**
 * 9.4 Articulated Low-Poly Camel
 */
export interface LowPolyCamelRig {
  root: TransformNode;
  legs: TransformNode[];
  knees: TransformNode[];
  neckPivot: TransformNode;
  saddlePack: Mesh;
}

export function createLowPolyCamel(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  shadowGen?: ShadowGenerator | null
): LowPolyCamelRig {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.95, palette, scene);

  const body = MeshBuilder.CreateBox(`${name}_body`, { width: 0.9, height: 0.72, depth: 1.65 }, scene);
  body.position.set(0, 1.35, 0);
  body.material = palette.camelTan;
  body.parent = root;

  const hump = MeshBuilder.CreateBox(`${name}_hump`, { width: 0.65, height: 0.45, depth: 0.7 }, scene);
  hump.position.set(0, 1.88, -0.05);
  hump.material = palette.camelTan;
  hump.parent = root;

  const saddlePack = MeshBuilder.CreateBox(`${name}_saddle`, { width: 1.05, height: 0.36, depth: 0.85 }, scene);
  saddlePack.position.set(0, 1.75, -0.05);
  saddlePack.material = palette.saddleRed;
  saddlePack.parent = root;

  const neckPivot = new TransformNode(`${name}_neckPivot`, scene);
  neckPivot.position.set(0, 1.45, 0.72);
  neckPivot.parent = root;

  const neck = MeshBuilder.CreateBox(`${name}_neck`, { width: 0.34, height: 0.95, depth: 0.36 }, scene);
  neck.position.set(0, 0.42, 0.18);
  neck.rotation.x = 0.25;
  neck.material = palette.camelTan;
  neck.parent = neckPivot;

  const head = MeshBuilder.CreateBox(`${name}_head`, { width: 0.36, height: 0.34, depth: 0.62 }, scene);
  head.position.set(0, 0.88, 0.44);
  head.material = palette.camelTan;
  head.parent = neckPivot;

  const legOffsets = [
    [-0.32, 0.98, 0.60],
    [0.32, 0.98, 0.60],
    [-0.32, 0.98, -0.60],
    [0.32, 0.98, -0.60],
  ];
  const legs: TransformNode[] = [];
  const knees: TransformNode[] = [];
  legOffsets.forEach(([lx, ly, lz], i) => {
    const p = new TransformNode(`${name}_leg_${i}`, scene);
    p.position.set(lx, ly, lz);
    p.parent = root;
    const upper = MeshBuilder.CreateBox(`${name}_legu_${i}`, { width: 0.2, height: 0.5, depth: 0.2 }, scene);
    upper.position.y = -0.25;
    upper.material = palette.camelTan;
    upper.parent = p;

    const k = new TransformNode(`${name}_knee_${i}`, scene);
    k.position.set(0, -0.5, 0);
    k.parent = p;
    const lower = MeshBuilder.CreateBox(`${name}_legl_${i}`, { width: 0.18, height: 0.48, depth: 0.18 }, scene);
    lower.position.y = -0.24;
    lower.material = palette.camelTan;
    lower.parent = k;

    if (shadowGen) {
      shadowGen.addShadowCaster(upper);
      shadowGen.addShadowCaster(lower);
    }
    legs.push(p);
    knees.push(k);
  });

  if (shadowGen) {
    shadowGen.addShadowCaster(body);
    shadowGen.addShadowCaster(hump);
    shadowGen.addShadowCaster(head);
  }

  return { root, legs, knees, neckPivot, saddlePack };
}

export function animateCamel(rig: LowPolyCamelRig, isMoving: boolean, phase: number) {
  const qp = getActiveQualityProfile();
  const s = isMoving ? Math.sin(phase) * 0.45 : 0;
  rig.legs[0].rotation.x = s;
  rig.legs[3].rotation.x = s;
  rig.legs[1].rotation.x = -s;
  rig.legs[2].rotation.x = -s;
  if (qp.enableElbowKneeFlex && rig.knees.length >= 4) {
    rig.knees[0].rotation.x = isMoving ? Math.max(0, -Math.cos(phase) * 0.48) : 0;
    rig.knees[3].rotation.x = isMoving ? Math.max(0, -Math.cos(phase) * 0.48) : 0;
    rig.knees[1].rotation.x = isMoving ? Math.max(0, Math.cos(phase) * 0.48) : 0;
    rig.knees[2].rotation.x = isMoving ? Math.max(0, Math.cos(phase) * 0.48) : 0;
  }
  rig.neckPivot.rotation.x = isMoving ? Math.sin(phase * 2) * (0.06 + qp.squashStretchGain * 0.03) : Math.sin(phase * 0.5) * 0.03;
}

/**
 * Low-Poly Dove with flapping wings
 */
export interface LowPolyDoveRig {
  root: TransformNode;
  leftWing: TransformNode;
  rightWing: TransformNode;
}

export function createLowPolyDove(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): LowPolyDoveRig {
  const root = new TransformNode(name, scene);
  const body = MeshBuilder.CreateBox(`${name}_body`, { width: 0.26, height: 0.22, depth: 0.38 }, scene);
  body.material = palette.ivory;
  body.parent = root;

  const head = MeshBuilder.CreateBox(`${name}_head`, { width: 0.18, height: 0.18, depth: 0.18 }, scene);
  head.position.set(0, 0.14, 0.18);
  head.material = palette.ivory;
  head.parent = root;

  const beak = MeshBuilder.CreateBox(`${name}_beak`, { width: 0.06, height: 0.05, depth: 0.1 }, scene);
  beak.position.set(0, 0.13, 0.30);
  beak.material = palette.gold;
  beak.parent = root;

  const leftWing = new TransformNode(`${name}_lw`, scene);
  leftWing.position.set(-0.13, 0.06, 0);
  leftWing.parent = root;
  const lwMesh = MeshBuilder.CreateBox(`${name}_lwm`, { width: 0.28, height: 0.04, depth: 0.24 }, scene);
  lwMesh.position.x = -0.14;
  lwMesh.material = palette.robeCream;
  lwMesh.parent = leftWing;

  const rightWing = new TransformNode(`${name}_rw`, scene);
  rightWing.position.set(0.13, 0.06, 0);
  rightWing.parent = root;
  const rwMesh = MeshBuilder.CreateBox(`${name}_rwm`, { width: 0.28, height: 0.04, depth: 0.24 }, scene);
  rwMesh.position.x = 0.14;
  rwMesh.material = palette.robeCream;
  rwMesh.parent = rightWing;

  return { root, leftWing, rightWing };
}

/**
 * Stylized Realistic Articulated Cat (Müezzâ & Hicret Desert Cat)
 */
export interface LowPolyCatRig {
  root: TransformNode;
  bodyPivot: TransformNode;
  tailPivot: TransformNode;
  tailTipPivot: TransformNode;
  headPivot: TransformNode;
  earL: Mesh;
  earR: Mesh;
  legs: TransformNode[];
}

export function createLowPolyCat(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): LowPolyCatRig {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.52, palette, scene);

  const furWarmMat = new StandardMaterial(`${name}_fur_warm`, scene);
  furWarmMat.diffuseColor = new Color3(0.93, 0.88, 0.78);
  furWarmMat.specularColor = new Color3(0.08, 0.07, 0.06);

  const furTabbyMat = new StandardMaterial(`${name}_fur_tabby`, scene);
  furTabbyMat.diffuseColor = new Color3(0.79, 0.62, 0.41);
  furTabbyMat.specularColor = new Color3(0.08, 0.07, 0.06);

  const pinkMat = new StandardMaterial(`${name}_pink`, scene);
  pinkMat.diffuseColor = new Color3(0.88, 0.55, 0.58);

  const bodyPivot = new TransformNode(`${name}_bodyP`, scene);
  bodyPivot.parent = root;

  // Sculpted ribcage + slender waist + rounded haunches
  const chest = MeshBuilder.CreateBox(`${name}_chest`, { width: 0.36, height: 0.34, depth: 0.42 }, scene);
  chest.position.set(0, 0.37, 0.14);
  chest.material = furWarmMat;
  chest.parent = bodyPivot;

  const backHaunch = MeshBuilder.CreateBox(`${name}_haunch`, { width: 0.34, height: 0.32, depth: 0.36 }, scene);
  backHaunch.position.set(0, 0.36, -0.18);
  backHaunch.material = furTabbyMat;
  backHaunch.parent = bodyPivot;

  // Subtle dorsal tabby stripe
  const stripe = MeshBuilder.CreateBox(`${name}_stripe`, { width: 0.14, height: 0.04, depth: 0.62 }, scene);
  stripe.position.set(0, 0.54, -0.02);
  stripe.material = furTabbyMat;
  stripe.parent = bodyPivot;

  // Soft white chest ruff
  const bib = MeshBuilder.CreateBox(`${name}_bib`, { width: 0.24, height: 0.24, depth: 0.14 }, scene);
  bib.position.set(0, 0.36, 0.33);
  bib.material = palette.ivory;
  bib.parent = bodyPivot;

  // Emerald collar with dangling golden bell
  const collar = MeshBuilder.CreateTorus(`${name}_collar`, { diameter: 0.34, thickness: 0.055, tessellation: 12 }, scene);
  collar.position.set(0, 0.52, 0.26);
  collar.rotation.x = 0.72;
  collar.material = palette.emerald;
  collar.parent = bodyPivot;

  const bell = MeshBuilder.CreateSphere(`${name}_bell`, { diameter: 0.11, segments: 8 }, scene);
  bell.position.set(0, 0.43, 0.39);
  bell.material = palette.gold;
  bell.parent = bodyPivot;

  // Articulated Head with tapered snout, whiskers, almond emerald eyes & inner pink ears
  const headPivot = new TransformNode(`${name}_headP`, scene);
  headPivot.position.set(0, 0.61, 0.34);
  headPivot.parent = bodyPivot;

  const skull = MeshBuilder.CreateBox(`${name}_head`, { width: 0.36, height: 0.31, depth: 0.32 }, scene);
  skull.material = furWarmMat;
  skull.parent = headPivot;

  const muzzle = MeshBuilder.CreateBox(`${name}_muzzle`, { width: 0.2, height: 0.14, depth: 0.14 }, scene);
  muzzle.position.set(0, -0.06, 0.17);
  muzzle.material = palette.ivory;
  muzzle.parent = headPivot;

  const catNose = MeshBuilder.CreateBox(`${name}_nose`, { width: 0.065, height: 0.045, depth: 0.04 }, scene);
  catNose.position.set(0, -0.025, 0.245);
  catNose.material = pinkMat;
  catNose.parent = headPivot;

  // Emerald almond eyes + vertical pupils
  [-0.085, 0.085].forEach((ex, i) => {
    const eye = MeshBuilder.CreateBox(`${name}_eye_${i}`, { width: 0.075, height: 0.065, depth: 0.03 }, scene);
    eye.position.set(ex, 0.035, 0.16);
    eye.material = palette.emerald;
    eye.parent = headPivot;

    const pupil = MeshBuilder.CreateBox(`${name}_pupil_${i}`, { width: 0.028, height: 0.055, depth: 0.036 }, scene);
    pupil.position.set(ex, 0.035, 0.165);
    pupil.material = palette.kaabaBlack;
    pupil.parent = headPivot;
  });

  // Fine white whiskers (3 per cheek)
  [-1, 1].forEach((side) => {
    [-0.035, -0.06, -0.085].forEach((wy, wi) => {
      const w = MeshBuilder.CreateBox(`${name}_whisker_${side}_${wi}`, { width: 0.18, height: 0.012, depth: 0.012 }, scene);
      w.position.set(side * 0.15, wy, 0.19);
      w.rotation.z = side * (wi - 1) * 0.12;
      w.material = palette.robeWhite;
      w.parent = headPivot;
    });
  });

  // Sculpted triangular cat ears + pink inner ear
  const earL = MeshBuilder.CreateCylinder(`${name}_earL`, { diameterTop: 0.02, diameterBottom: 0.14, height: 0.17, tessellation: 4 }, scene);
  earL.position.set(-0.12, 0.21, -0.01);
  earL.rotation.set(0.1, Math.PI / 4, 0.18);
  earL.material = furTabbyMat;
  earL.parent = headPivot;

  const earLIn = MeshBuilder.CreateBox(`${name}_earLIn`, { width: 0.05, height: 0.09, depth: 0.03 }, scene);
  earLIn.position.set(-0.12, 0.19, 0.035);
  earLIn.rotation.z = 0.18;
  earLIn.material = pinkMat;
  earLIn.parent = headPivot;

  const earR = MeshBuilder.CreateCylinder(`${name}_earR`, { diameterTop: 0.02, diameterBottom: 0.14, height: 0.17, tessellation: 4 }, scene);
  earR.position.set(0.12, 0.21, -0.01);
  earR.rotation.set(0.1, Math.PI / 4, -0.18);
  earR.material = furTabbyMat;
  earR.parent = headPivot;

  const earRIn = MeshBuilder.CreateBox(`${name}_earRIn`, { width: 0.05, height: 0.09, depth: 0.03 }, scene);
  earRIn.position.set(0.12, 0.19, 0.035);
  earRIn.rotation.z = -0.18;
  earRIn.material = pinkMat;
  earRIn.parent = headPivot;

  // Articulated 2-segment graceful S-curve cat tail
  const tailPivot = new TransformNode(`${name}_tailP`, scene);
  tailPivot.position.set(0, 0.45, -0.34);
  tailPivot.parent = bodyPivot;

  const tailBase = MeshBuilder.CreateCylinder(`${name}_tailB`, { diameterTop: 0.075, diameterBottom: 0.095, height: 0.34, tessellation: 6 }, scene);
  tailBase.position.set(0, 0.14, -0.06);
  tailBase.rotation.x = -0.45;
  tailBase.material = furTabbyMat;
  tailBase.parent = tailPivot;

  const tailTipPivot = new TransformNode(`${name}_tailTipP`, scene);
  tailTipPivot.position.set(0, 0.29, -0.14);
  tailTipPivot.parent = tailPivot;

  const tailTip = MeshBuilder.CreateCylinder(`${name}_tailTip`, { diameterTop: 0.05, diameterBottom: 0.075, height: 0.28, tessellation: 6 }, scene);
  tailTip.position.set(0, 0.12, -0.03);
  tailTip.rotation.x = -0.15;
  tailTip.material = palette.ivory;
  tailTip.parent = tailTipPivot;

  // 4 Articulated Leg Pivots [FL, FR, BL, BR] with cream paws
  const legSpecs: [number, number, number][] = [
    [-0.12, 0.25, 0.22],
    [0.12, 0.25, 0.22],
    [-0.12, 0.25, -0.22],
    [0.12, 0.25, -0.22],
  ];
  const legs = legSpecs.map(([lx, ly, lz], i) => {
    const legP = new TransformNode(`${name}_legP_${i}`, scene);
    legP.position.set(lx, ly, lz);
    legP.parent = bodyPivot;

    const upper = MeshBuilder.CreateBox(`${name}_legU_${i}`, { width: 0.095, height: 0.19, depth: 0.1 }, scene);
    upper.position.y = -0.095;
    upper.material = i < 2 ? furWarmMat : furTabbyMat;
    upper.parent = legP;

    const paw = MeshBuilder.CreateBox(`${name}_paw_${i}`, { width: 0.105, height: 0.07, depth: 0.125 }, scene);
    paw.position.set(0, -0.215, 0.015);
    paw.material = palette.ivory;
    paw.parent = legP;

    return legP;
  });

  return { root, bodyPivot, tailPivot, tailTipPivot, headPivot, earL, earR, legs };
}

export function animateLowPolyCat(
  rig: LowPolyCatRig,
  state: 'idle' | 'walk' | 'orbit' | 'celebrate',
  phase: number,
  elapsedSec: number
) {
  const isTrotting = state === 'walk' || state === 'orbit';
  const gaitAmp = state === 'orbit' ? 0.56 : state === 'walk' ? 0.65 : 0;
  const s = isTrotting ? Math.sin(phase) * gaitAmp : 0;
  const sDiag = isTrotting ? Math.sin(phase + 0.35) * gaitAmp : 0;

  if (rig.legs.length >= 4) {
    rig.legs[0].rotation.x = s;
    rig.legs[3].rotation.x = s;
    rig.legs[1].rotation.x = -sDiag;
    rig.legs[2].rotation.x = -sDiag;
  }

  if (state === 'orbit') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(phase * 2)) * 0.05;
    rig.bodyPivot.rotation.z = -0.08;
    rig.headPivot.rotation.y = -0.25;
    rig.headPivot.rotation.z = Math.sin(elapsedSec * 3.0) * 0.08;
    rig.tailPivot.rotation.x = 0.25;
    rig.tailPivot.rotation.z = Math.sin(elapsedSec * 5.2) * 0.34;
    rig.tailTipPivot.rotation.z = Math.sin(elapsedSec * 5.2 - 0.8) * 0.42;
  } else if (state === 'walk') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(phase * 2)) * 0.055;
    rig.bodyPivot.rotation.z = 0;
    rig.headPivot.rotation.y = 0;
    rig.headPivot.rotation.z = Math.sin(phase) * 0.04;
    rig.tailPivot.rotation.x = 0.15;
    rig.tailPivot.rotation.z = Math.sin(elapsedSec * 4.2) * 0.28;
    rig.tailTipPivot.rotation.z = Math.sin(elapsedSec * 4.2 - 0.9) * 0.35;
  } else if (state === 'celebrate') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(elapsedSec * 11)) * 0.08;
    rig.bodyPivot.rotation.z = 0;
    rig.headPivot.rotation.x = -0.15;
    rig.headPivot.rotation.z = Math.sin(elapsedSec * 7) * 0.12;
    rig.tailPivot.rotation.x = 0.35;
    rig.tailPivot.rotation.z = Math.sin(elapsedSec * 12) * 0.5;
    rig.tailTipPivot.rotation.z = Math.sin(elapsedSec * 12 - 0.6) * 0.55;
  } else {
    rig.bodyPivot.position.y = Math.sin(elapsedSec * 2.4) * 0.015;
    rig.bodyPivot.rotation.z = 0;
    rig.headPivot.rotation.y = Math.sin(elapsedSec * 1.1) * 0.14;
    rig.headPivot.rotation.x = Math.sin(elapsedSec * 2.4) * 0.03;
    rig.headPivot.rotation.z = 0;
    rig.tailPivot.rotation.x = 0.1;
    rig.tailPivot.rotation.z = Math.sin(elapsedSec * 2.5) * 0.22;
    rig.tailTipPivot.rotation.z = Math.sin(elapsedSec * 2.5 - 0.7) * 0.32;
  }

  // Subtle curious ear twitch
  const earTwitch = Math.sin(elapsedSec * 6.5) > 0.94 ? 0.14 : 0;
  rig.earL.rotation.z = 0.18 + earTwitch;
  rig.earR.rotation.z = -0.18 - earTwitch * 0.5;
}

/**
 * Stylized Realistic Articulated Dog (Kıtmir)
 */
export interface LowPolyDogRig {
  root: TransformNode;
  bodyPivot: TransformNode;
  tailPivot: TransformNode;
  tailTipPivot: TransformNode;
  headPivot: TransformNode;
  earLPivot: TransformNode;
  earRPivot: TransformNode;
  legs: TransformNode[];
}

export function createLowPolyDog(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): LowPolyDogRig {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.62, palette, scene);

  const coatGoldMat = new StandardMaterial(`${name}_coat_gold`, scene);
  coatGoldMat.diffuseColor = new Color3(0.76, 0.56, 0.33);
  coatGoldMat.specularColor = new Color3(0.08, 0.07, 0.06);

  const coatDarkMat = new StandardMaterial(`${name}_coat_dark`, scene);
  coatDarkMat.diffuseColor = new Color3(0.45, 0.28, 0.15);

  const tongueMat = new StandardMaterial(`${name}_tongue`, scene);
  tongueMat.diffuseColor = new Color3(0.88, 0.42, 0.48);

  const bodyPivot = new TransformNode(`${name}_bodyP`, scene);
  bodyPivot.parent = root;

  // Muscular broad chest tapering to athletic hindquarters
  const chest = MeshBuilder.CreateBox(`${name}_chest`, { width: 0.52, height: 0.46, depth: 0.48 }, scene);
  chest.position.set(0, 0.48, 0.19);
  chest.material = coatGoldMat;
  chest.parent = bodyPivot;

  const waist = MeshBuilder.CreateBox(`${name}_waist`, { width: 0.44, height: 0.38, depth: 0.44 }, scene);
  waist.position.set(0, 0.46, -0.22);
  waist.material = coatGoldMat;
  waist.parent = bodyPivot;

  // Creamy chest ruff & red collar with gold tag
  const ruff = MeshBuilder.CreateBox(`${name}_ruff`, { width: 0.34, height: 0.28, depth: 0.16 }, scene);
  ruff.position.set(0, 0.46, 0.42);
  ruff.material = palette.ivory;
  ruff.parent = bodyPivot;

  const collar = MeshBuilder.CreateTorus(`${name}_collar`, { diameter: 0.44, thickness: 0.07, tessellation: 12 }, scene);
  collar.position.set(0, 0.64, 0.34);
  collar.rotation.x = 0.72;
  collar.material = palette.saddleRed;
  collar.parent = bodyPivot;

  const tag = MeshBuilder.CreateCylinder(`${name}_tag`, { diameter: 0.11, height: 0.04, tessellation: 8 }, scene);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.53, 0.49);
  tag.material = palette.gold;
  tag.parent = bodyPivot;

  // Articulated Dog Head + Two-Tone Snout + Wet Black Nose + Happy Tongue + Floppy Ears
  const headPivot = new TransformNode(`${name}_headP`, scene);
  headPivot.position.set(0, 0.76, 0.42);
  headPivot.parent = bodyPivot;

  const skull = MeshBuilder.CreateBox(`${name}_head`, { width: 0.42, height: 0.36, depth: 0.38 }, scene);
  skull.material = coatGoldMat;
  skull.parent = headPivot;

  const snout = MeshBuilder.CreateBox(`${name}_snout`, { width: 0.24, height: 0.19, depth: 0.26 }, scene);
  snout.position.set(0, -0.06, 0.27);
  snout.material = palette.ivory;
  snout.parent = headPivot;

  const snoutBridge = MeshBuilder.CreateBox(`${name}_bridge`, { width: 0.14, height: 0.08, depth: 0.24 }, scene);
  snoutBridge.position.set(0, 0.03, 0.25);
  snoutBridge.material = coatDarkMat;
  snoutBridge.parent = headPivot;

  const nose = MeshBuilder.CreateBox(`${name}_nose`, { width: 0.11, height: 0.075, depth: 0.06 }, scene);
  nose.position.set(0, 0.01, 0.40);
  nose.material = palette.kaabaBlack;
  nose.parent = headPivot;

  const tongue = MeshBuilder.CreateBox(`${name}_tongue`, { width: 0.085, height: 0.1, depth: 0.04 }, scene);
  tongue.position.set(0, -0.15, 0.33);
  tongue.rotation.x = -0.35;
  tongue.material = tongueMat;
  tongue.parent = headPivot;

  // Warm expressive eyes with white gleam
  [-0.105, 0.105].forEach((ex, i) => {
    const eye = MeshBuilder.CreateBox(`${name}_eye_${i}`, { width: 0.07, height: 0.07, depth: 0.03 }, scene);
    eye.position.set(ex, 0.06, 0.19);
    eye.material = palette.kaabaBlack;
    eye.parent = headPivot;

    const glint = MeshBuilder.CreateBox(`${name}_glint_${i}`, { width: 0.025, height: 0.025, depth: 0.035 }, scene);
    glint.position.set(ex + 0.015, 0.075, 0.195);
    glint.material = palette.robeWhite;
    glint.parent = headPivot;
  });

  // Pivoted Floppy Ears
  const earLPivot = new TransformNode(`${name}_earLP`, scene);
  earLPivot.position.set(-0.21, 0.1, 0);
  earLPivot.parent = headPivot;
  const earL = MeshBuilder.CreateBox(`${name}_earL`, { width: 0.09, height: 0.28, depth: 0.17 }, scene);
  earL.position.set(-0.04, -0.11, -0.02);
  earL.rotation.z = 0.22;
  earL.material = coatDarkMat;
  earL.parent = earLPivot;

  const earRPivot = new TransformNode(`${name}_earRP`, scene);
  earRPivot.position.set(0.21, 0.1, 0);
  earRPivot.parent = headPivot;
  const earR = MeshBuilder.CreateBox(`${name}_earR`, { width: 0.09, height: 0.28, depth: 0.17 }, scene);
  earR.position.set(0.04, -0.11, -0.02);
  earR.rotation.z = -0.22;
  earR.material = coatDarkMat;
  earR.parent = earRPivot;

  // 2-Segment Upright Curved Wagging Tail
  const tailPivot = new TransformNode(`${name}_tailP`, scene);
  tailPivot.position.set(0, 0.58, -0.43);
  tailPivot.parent = bodyPivot;

  const tailBase = MeshBuilder.CreateCylinder(`${name}_tailB`, { diameterTop: 0.085, diameterBottom: 0.115, height: 0.30, tessellation: 6 }, scene);
  tailBase.position.set(0, 0.12, -0.07);
  tailBase.rotation.x = -0.52;
  tailBase.material = coatDarkMat;
  tailBase.parent = tailPivot;

  const tailTipPivot = new TransformNode(`${name}_tailTipP`, scene);
  tailTipPivot.position.set(0, 0.25, -0.14);
  tailTipPivot.parent = tailPivot;

  const tailTip = MeshBuilder.CreateCylinder(`${name}_tailTip`, { diameterTop: 0.06, diameterBottom: 0.085, height: 0.24, tessellation: 6 }, scene);
  tailTip.position.set(0, 0.10, -0.03);
  tailTip.rotation.x = -0.2;
  tailTip.material = palette.ivory;
  tailTip.parent = tailTipPivot;

  // 4 Articulated Leg Pivots [FL, FR, BL, BR] with cream paws
  const legSpecs: [number, number, number][] = [
    [-0.17, 0.32, 0.30],
    [0.17, 0.32, 0.30],
    [-0.16, 0.32, -0.28],
    [0.16, 0.32, -0.28],
  ];
  const legs = legSpecs.map(([lx, ly, lz], i) => {
    const legP = new TransformNode(`${name}_legP_${i}`, scene);
    legP.position.set(lx, ly, lz);
    legP.parent = bodyPivot;

    const upper = MeshBuilder.CreateBox(`${name}_legU_${i}`, { width: 0.125, height: 0.24, depth: 0.13 }, scene);
    upper.position.y = -0.12;
    upper.material = coatGoldMat;
    upper.parent = legP;

    const paw = MeshBuilder.CreateBox(`${name}_paw_${i}`, { width: 0.135, height: 0.085, depth: 0.16 }, scene);
    paw.position.set(0, -0.275, 0.02);
    paw.material = palette.ivory;
    paw.parent = legP;

    return legP;
  });

  return { root, bodyPivot, tailPivot, tailTipPivot, headPivot, earLPivot, earRPivot, legs };
}

export function animateLowPolyDog(
  rig: LowPolyDogRig,
  state: 'idle' | 'walk' | 'patrol' | 'celebrate',
  phase: number,
  elapsedSec: number
) {
  const isRunning = state === 'walk' || state === 'patrol';
  const amp = state === 'patrol' ? 0.72 : state === 'walk' ? 0.62 : 0;

  if (rig.legs.length >= 4) {
    if (state === 'patrol') {
      // Energetic playful gallop/trot when darting left & right
      const fSwing = Math.sin(phase) * amp;
      const bSwing = Math.sin(phase + 0.65) * amp;
      rig.legs[0].rotation.x = fSwing;
      rig.legs[1].rotation.x = -fSwing * 0.9;
      rig.legs[2].rotation.x = -bSwing;
      rig.legs[3].rotation.x = bSwing * 0.9;
    } else {
      const s = isRunning ? Math.sin(phase) * amp : 0;
      rig.legs[0].rotation.x = s;
      rig.legs[3].rotation.x = s;
      rig.legs[1].rotation.x = -s;
      rig.legs[2].rotation.x = -s;
    }
  }

  // Vigorous tail wagging across ALL states (extra fast & wide during patrol & celebrate!)
  const wagFreq = state === 'celebrate' ? 16 : state === 'patrol' ? 13 : state === 'walk' ? 9 : 7.5;
  const wagAmp = state === 'celebrate' ? 0.62 : state === 'patrol' ? 0.56 : 0.40;
  rig.tailPivot.rotation.z = Math.sin(elapsedSec * wagFreq) * wagAmp;
  rig.tailPivot.rotation.y = Math.cos(elapsedSec * wagFreq) * (wagAmp * 0.38);
  rig.tailTipPivot.rotation.z = Math.sin(elapsedSec * wagFreq - 0.55) * (wagAmp * 0.85);

  if (state === 'patrol') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(phase * 2)) * 0.085;
    rig.bodyPivot.rotation.x = Math.sin(phase * 2) * 0.06;
    rig.headPivot.rotation.x = -0.06 + Math.sin(phase * 2) * 0.05;
    rig.headPivot.rotation.z = Math.sin(phase) * 0.08;
    const earBounce = Math.abs(Math.sin(phase * 2)) * 0.24;
    rig.earLPivot.rotation.z = earBounce;
    rig.earRPivot.rotation.z = -earBounce;
  } else if (state === 'walk') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(phase * 2)) * 0.06;
    rig.bodyPivot.rotation.x = 0.04;
    rig.headPivot.rotation.x = 0;
    rig.headPivot.rotation.z = Math.sin(phase) * 0.05;
    const earFlop = Math.abs(Math.sin(phase)) * 0.16;
    rig.earLPivot.rotation.z = earFlop;
    rig.earRPivot.rotation.z = -earFlop;
  } else if (state === 'celebrate') {
    rig.bodyPivot.position.y = Math.abs(Math.sin(elapsedSec * 12)) * 0.1;
    rig.bodyPivot.rotation.x = -0.08;
    rig.headPivot.rotation.x = -0.18;
    rig.headPivot.rotation.z = Math.sin(elapsedSec * 8) * 0.12;
    rig.earLPivot.rotation.z = 0.28;
    rig.earRPivot.rotation.z = -0.28;
  } else {
    rig.bodyPivot.position.y = Math.sin(elapsedSec * 4.5) * 0.018;
    rig.bodyPivot.rotation.x = 0;
    rig.headPivot.rotation.x = Math.sin(elapsedSec * 4.5) * 0.03;
    rig.headPivot.rotation.z = Math.sin(elapsedSec * 1.4) * 0.06;
    rig.earLPivot.rotation.z = 0.05;
    rig.earRPivot.rotation.z = -0.05;
  }
}

/**
 * Low-Poly Spider + Radial Cave Web
 */
export function createSpiderAndWeb(
  scene: Scene,
  palette: MaterialPalette
): { spider: TransformNode; webGroup: TransformNode } {
  const spider = new TransformNode('sevr_spider', scene);
  const abdomen = MeshBuilder.CreateBox('spider_body', { width: 0.28, height: 0.2, depth: 0.34 }, scene);
  abdomen.material = palette.kaabaBlack;
  abdomen.parent = spider;

  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = MeshBuilder.CreateBox(`sleg_${side}_${i}`, { width: 0.28, height: 0.04, depth: 0.04 }, scene);
      leg.position.set(side * 0.22, -0.02, (i - 1) * 0.1);
      leg.rotation.z = side * -0.4;
      leg.material = palette.kaabaBlack;
      leg.parent = spider;
    }
  }

  const webGroup = new TransformNode('sevr_web', scene);
  for (let i = 0; i < 6; i++) {
    const spoke = MeshBuilder.CreateBox(`web_spoke_${i}`, { width: 2.8, height: 0.04, depth: 0.04 }, scene);
    spoke.rotation.z = (i * Math.PI) / 6;
    spoke.material = palette.webSilk;
    spoke.parent = webGroup;
  }
  const ring = MeshBuilder.CreateTorus('web_ring', { diameter: 1.9, thickness: 0.04, tessellation: 12 }, scene);
  ring.material = palette.webSilk;
  ring.parent = webGroup;
  const ringInner = MeshBuilder.CreateTorus('web_ring_in', { diameter: 0.95, thickness: 0.04, tessellation: 10 }, scene);
  ringInner.material = palette.webSilk;
  ringInner.parent = webGroup;

  return { spider, webGroup };
}

/**
 * Instanced Marching Ant Colony (single draw call via Thin Instances!)
 */
export function createInstancedAntTrail(
  centerX: number,
  centerZ: number,
  count: number,
  scene: Scene,
  palette: MaterialPalette
): Mesh {
  const antProto = MeshBuilder.CreateBox('ant_proto', { width: 0.14, height: 0.1, depth: 0.26 }, scene);
  antProto.material = palette.kaabaBlack;
  antProto.isPickable = false;

  const matrices = new Float32Array(16 * count);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const rad = 2.1 + Math.sin(i * 1.7) * 0.25;
    const mx = Matrix.Translation(
      centerX + Math.cos(angle) * rad,
      0.06,
      centerZ + Math.sin(angle) * rad
    );
    mx.copyToArray(matrices, i * 16);
  }
  antProto.thinInstanceSetBuffer('matrix', matrices, 16, true);
  return antProto;
}

/**
 * Stylized Date Palm Tree (with LOD distance optimization)
 */
export function createDatePalmTemplate(
  scene: Scene,
  palette: MaterialPalette
): Mesh {
  const parts: Mesh[] = [];

  const trunk = MeshBuilder.CreateCylinder(
    'palm_trunk_part',
    { height: 5.5, diameterTop: 0.42, diameterBottom: 0.72, tessellation: 6 },
    scene
  );
  trunk.position.y = 2.75;
  trunk.material = palette.palmTrunk;
  trunk.convertToFlatShadedMesh();
  parts.push(trunk);

  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    const frond = MeshBuilder.CreateBox(
      `palm_frond_${i}`,
      { width: 0.85, height: 0.14, depth: 2.8 },
      scene
    );
    frond.position.set(Math.sin(ang) * 1.35, 5.45, Math.cos(ang) * 1.35);
    frond.rotation.y = ang;
    frond.rotation.x = 0.25;
    frond.material = palette.palmLeaf;
    parts.push(frond);
  }

  // Date cluster
  const dates = MeshBuilder.CreateBox('palm_dates', { width: 0.72, height: 0.4, depth: 0.72 }, scene);
  dates.position.y = 5.1;
  dates.material = palette.gold;
  parts.push(dates);

  const merged = Mesh.MergeMeshes(parts, true, true, undefined, false, true);
  if (!merged) {
    return trunk;
  }
  merged.name = 'palm_template';
  return merged;
}

/**
 * Stylized Low-Poly Desert Boulder with LOD support
 */
export function createDesertRock(
  name: string,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  scene: Scene,
  palette: MaterialPalette
): Mesh {
  const rock = MeshBuilder.CreatePolyhedron(name, { type: 1, size: 1.0 }, scene);
  rock.scaling.set(scaleX, scaleY, scaleZ);
  rock.position.y = scaleY * 0.45;
  rock.material = palette.canyonRock;
  rock.convertToFlatShadedMesh();

  // Simplified LOD mesh for far distance
  const lod = MeshBuilder.CreateBox(`${name}_lod`, { size: 1.6 }, scene);
  lod.scaling.set(scaleX, scaleY, scaleZ);
  lod.material = palette.canyonRock;
  lod.isVisible = false;
  rock.addLODLevel(55, lod);
  rock.addLODLevel(130, null);

  return rock;
}

/**
 * Vision Cone Floor Indicator for Patrol Scouts
 */
export function createVisionConeMesh(
  name: string,
  range: number,
  scene: Scene,
  palette: MaterialPalette
): Mesh {
  const cone = MeshBuilder.CreateDisc(
    name,
    { radius: range, arc: 0.26, tessellation: 14 },
    scene
  );
  cone.rotation.x = Math.PI / 2;
  // Center the 0.26 arc (~94 deg) around +Z
  cone.rotation.y = -Math.PI / 2 - (0.26 * Math.PI);
  cone.position.y = 0.06;
  cone.material = palette.visionAlert;
  cone.isPickable = false;
  return cone;
}

/**
 * Creates a crisp 3D Monolith / Plaque with Arabic letter or Title rendered via DynamicTexture
 */
export function createArabicSymbolMonolith(
  name: string,
  arabicSymbol: string,
  subtitle: string,
  scene: Scene,
  palette: MaterialPalette,
  accentColor: string = '#1B4D3E'
): { root: TransformNode; hitbox: Mesh; bannerMat: StandardMaterial } {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 1.35, palette, scene);

  const base = MeshBuilder.CreateBox(`${name}_base`, { width: 2.35, height: 0.4, depth: 1.45 }, scene);
  base.position.y = 0.2;
  base.material = palette.gold;
  base.parent = root;

  const pillar = MeshBuilder.CreateBox(`${name}_pillar`, { width: 2.15, height: 2.85, depth: 0.85 }, scene);
  pillar.position.y = 1.72;
  pillar.material = palette.ivory;
  pillar.parent = root;

  const cap = MeshBuilder.CreateBox(`${name}_cap`, { width: 2.35, height: 0.32, depth: 1.05 }, scene);
  cap.position.y = 3.25;
  cap.material = palette.emerald;
  cap.parent = root;

  // High-res large-typography DynamicTexture plaque (512x512)
  const tex = new DynamicTexture(`${name}_tex`, { width: 512, height: 512 }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = '#F4ECDA';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#9E7328';
  ctx.lineWidth = 22;
  ctx.strokeRect(14, 14, 484, 484);

  ctx.strokeStyle = 'rgba(27, 77, 62, 0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, 448, 448);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 242px "Amiri", "Scheherazade New", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(arabicSymbol, 256, 208);

  if (subtitle) {
    ctx.fillStyle = '#18181B';
    ctx.font = 'bold 54px "Nunito", sans-serif';
    ctx.fillText(subtitle, 256, 418);
  }
  tex.update();

  const bannerMat = new StandardMaterial(`${name}_bmat`, scene);
  bannerMat.diffuseTexture = tex;
  bannerMat.emissiveColor = new Color3(0.14, 0.12, 0.09);
  bannerMat.specularColor = Color3.Black();

  const face = MeshBuilder.CreatePlane(`${name}_face`, { width: 2.02, height: 2.48 }, scene);
  face.position.set(0, 1.78, -0.44);
  face.material = bannerMat;
  face.parent = root;

  const faceBack = MeshBuilder.CreatePlane(`${name}_faceB`, { width: 2.02, height: 2.48 }, scene);
  faceBack.position.set(0, 1.78, 0.44);
  faceBack.rotation.y = Math.PI;
  faceBack.material = bannerMat;
  faceBack.parent = root;

  return { root, hitbox: pillar, bannerMat };
}

/**
 * Floating 3D Golden Guidance Arrow pointing toward +Z in local space
 * so setting rotation.y = yaw points the player toward the next active objective.
 */
export function createGuideArrowMesh(
  scene: Scene,
  palette: MaterialPalette
): TransformNode {
  const root = new TransformNode('guide_arrow_root', scene);

  const shaft = MeshBuilder.CreateBox(
    'guide_arrow_shaft',
    { width: 0.24, height: 0.14, depth: 0.62 },
    scene
  );
  shaft.position.set(0, 0, -0.15);
  shaft.material = palette.gold;
  shaft.isPickable = false;
  shaft.parent = root;

  const head = MeshBuilder.CreateCylinder(
    'guide_arrow_head',
    { diameterTop: 0, diameterBottom: 0.62, height: 0.48, tessellation: 4 },
    scene
  );
  head.rotation.x = Math.PI / 2;
  head.rotation.y = Math.PI / 4;
  head.position.set(0, 0, 0.36);
  head.material = palette.gold;
  head.isPickable = false;
  head.parent = root;

  return root;
}

/**
 * Low-Poly Bone Barrier (Kemik Bariyer) for Kıtmir's Oasis
 */
export function createBoneBarrier(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  yaw: number = 0
): TransformNode {
  const root = new TransformNode(name, scene);
  root.rotation.y = yaw;
  attachContactShadow(root, 1.35, palette, scene);

  // Wooden fence posts
  [-1.15, 1.15].forEach((px, idx) => {
    const post = MeshBuilder.CreateBox(
      `${name}_post_${idx}`,
      { width: 0.28, height: 1.35, depth: 0.28 },
      scene
    );
    post.position.set(px, 0.675, 0);
    post.material = palette.palmTrunk;
    post.parent = root;

    const cap = MeshBuilder.CreateBox(
      `${name}_cap_${idx}`,
      { width: 0.36, height: 0.16, depth: 0.36 },
      scene
    );
    cap.position.set(px, 1.4, 0);
    cap.material = palette.gold;
    cap.parent = root;
  });

  // Giant Horizontal Dog Bone Crossbeam
  const shaft = MeshBuilder.CreateBox(
    `${name}_bone_shaft`,
    { width: 2.35, height: 0.28, depth: 0.28 },
    scene
  );
  shaft.position.set(0, 0.78, 0);
  shaft.material = palette.ivory;
  shaft.parent = root;

  // Bone knobs at left/right ends
  const knobOffsets: [number, number][] = [
    [-1.18, 0.94],
    [-1.18, 0.62],
    [1.18, 0.94],
    [1.18, 0.62],
  ];
  knobOffsets.forEach(([kx, ky], i) => {
    const knob = MeshBuilder.CreateBox(
      `${name}_knob_${i}`,
      { width: 0.28, height: 0.26, depth: 0.36 },
      scene
    );
    knob.position.set(kx, ky, 0);
    knob.material = palette.ivory;
    knob.parent = root;
  });

  return root;
}

/**
 * Bouncing Toy Chew Bone (Oyuncak Kemik) distraction for Kıtmir
 */
export function createChewBoneToy(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.55, palette, scene);

  const toyGroup = new TransformNode(`${name}_spin`, scene);
  toyGroup.position.y = 0.42;
  toyGroup.parent = root;

  const mid = MeshBuilder.CreateBox(`${name}_mid`, { width: 0.75, height: 0.22, depth: 0.22 }, scene);
  mid.material = palette.ivory;
  mid.parent = toyGroup;

  const band = MeshBuilder.CreateBox(`${name}_band`, { width: 0.22, height: 0.25, depth: 0.25 }, scene);
  band.material = palette.saddleRed;
  band.parent = toyGroup;

  [
    [-0.4, 0.12],
    [-0.4, -0.12],
    [0.4, 0.12],
    [0.4, -0.12],
  ].forEach(([kx, kz], i) => {
    const knob = MeshBuilder.CreateBox(
      `${name}_k_${i}`,
      { width: 0.2, height: 0.24, depth: 0.2 },
      scene
    );
    knob.position.set(kx, 0, kz);
    knob.material = palette.ivory;
    knob.parent = toyGroup;
  });

  return root;
}

/**
 * Low-Poly Yarn Ball (Renkli Yumak) distraction for Müezzâ
 */
export function createYarnBall(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  accentMat?: StandardMaterial
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.65, palette, scene);

  const mainMat = accentMat || palette.saddleRed;
  const ball = MeshBuilder.CreateIcoSphere(
    `${name}_ball`,
    { radius: 0.52, subdivisions: 1 },
    scene
  );
  ball.position.y = 0.52;
  ball.material = mainMat;
  ball.parent = root;

  // Crossed wool wraps
  const wrap1 = MeshBuilder.CreateTorus(
    `${name}_w1`,
    { diameter: 0.98, thickness: 0.12, tessellation: 10 },
    scene
  );
  wrap1.position.y = 0.52;
  wrap1.rotation.x = Math.PI / 3;
  wrap1.material = palette.gold;
  wrap1.parent = root;

  const wrap2 = MeshBuilder.CreateTorus(
    `${name}_w2`,
    { diameter: 0.96, thickness: 0.11, tessellation: 10 },
    scene
  );
  wrap2.position.y = 0.52;
  wrap2.rotation.z = Math.PI / 3;
  wrap2.material = palette.ivory;
  wrap2.parent = root;

  // Loose trailing yarn tail on floor
  const trail = MeshBuilder.CreateBox(
    `${name}_trail`,
    { width: 0.08, height: 0.05, depth: 0.95 },
    scene
  );
  trail.position.set(0.35, 0.04, 0.52);
  trail.rotation.y = 0.55;
  trail.material = mainMat;
  trail.parent = root;

  return root;
}

/**
 * Low-Poly Wind-Up Toy Mouse (Oyuncak Fare) scurrying distraction for Müezzâ
 */
export function createToyMouse(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.45, palette, scene);

  const body = MeshBuilder.CreateBox(
    `${name}_body`,
    { width: 0.36, height: 0.28, depth: 0.56 },
    scene
  );
  body.position.set(0, 0.2, 0);
  body.material = palette.darkRock;
  body.parent = root;

  const snout = MeshBuilder.CreateBox(
    `${name}_snout`,
    { width: 0.2, height: 0.16, depth: 0.22 },
    scene
  );
  snout.position.set(0, 0.16, 0.36);
  snout.material = palette.ivory;
  snout.parent = root;

  const nose = MeshBuilder.CreateBox(
    `${name}_nose`,
    { width: 0.09, height: 0.08, depth: 0.08 },
    scene
  );
  nose.position.set(0, 0.18, 0.48);
  nose.material = palette.saddleRed;
  nose.parent = root;

  [-0.14, 0.14].forEach((ex, i) => {
    const ear = MeshBuilder.CreateBox(
      `${name}_ear_${i}`,
      { width: 0.12, height: 0.14, depth: 0.06 },
      scene
    );
    ear.position.set(ex, 0.38, 0.16);
    ear.material = palette.saddleRed;
    ear.parent = root;
  });

  // Wind-up golden key on back
  const keyStem = MeshBuilder.CreateBox(
    `${name}_keyS`,
    { width: 0.06, height: 0.2, depth: 0.06 },
    scene
  );
  keyStem.position.set(0, 0.42, -0.05);
  keyStem.material = palette.gold;
  keyStem.parent = root;

  const keyHandle = MeshBuilder.CreateBox(
    `${name}_keyH`,
    { width: 0.22, height: 0.12, depth: 0.06 },
    scene
  );
  keyHandle.position.set(0, 0.52, -0.05);
  keyHandle.material = palette.gold;
  keyHandle.parent = root;

  // Tail
  const tail = MeshBuilder.CreateBox(
    `${name}_tail`,
    { width: 0.06, height: 0.06, depth: 0.42 },
    scene
  );
  tail.position.set(0, 0.16, -0.45);
  tail.rotation.x = 0.22;
  tail.material = palette.ivory;
  tail.parent = root;

  return root;
}

/**
 * Low-Poly Courtyard Barrier / Cat Arch (Avlu Bariyeri) between Müezzâ's stones
 */
export function createCatTreeBarrier(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  yaw: number = 0
): TransformNode {
  const root = new TransformNode(name, scene);
  root.rotation.y = yaw;
  attachContactShadow(root, 1.35, palette, scene);

  [-1.05, 1.05].forEach((px, i) => {
    const post = MeshBuilder.CreateCylinder(
      `${name}_post_${i}`,
      { diameter: 0.32, height: 1.5, tessellation: 8 },
      scene
    );
    post.position.set(px, 0.75, 0);
    post.material = palette.palmTrunk;
    post.parent = root;
  });

  const beam = MeshBuilder.CreateBox(
    `${name}_beam`,
    { width: 2.5, height: 0.26, depth: 0.42 },
    scene
  );
  beam.position.set(0, 1.5, 0);
  beam.material = palette.emerald;
  beam.parent = root;

  // Hanging gold bell toy from the arch
  const toy = MeshBuilder.CreateBox(
    `${name}_bell`,
    { width: 0.22, height: 0.24, depth: 0.22 },
    scene
  );
  toy.position.set(0, 1.12, 0);
  toy.material = palette.gold;
  toy.parent = root;

  return root;
}

/**
 * Sky Gradient Dome & Fluffy Drifting Clouds for Rich Atmospheric Horizon
 */
export type AtmosphereTheme = 'desert' | 'courtyard' | 'gorge' | 'mosque' | 'starry' | 'sunset';

const THEME_SKY_STOPS: Record<AtmosphereTheme, { top: string; mid: string; horizon: string; bottom: string; cloudRgb: Color3; duneColor: Color3; showStars?: boolean }> = {
  desert: {
    top: '#4A779C',
    mid: '#87A7B8',
    horizon: '#D4B686',
    bottom: '#B8945F',
    cloudRgb: new Color3(0.86, 0.84, 0.79),
    duneColor: new Color3(0.72, 0.54, 0.33),
  },
  courtyard: {
    top: '#4D7496',
    mid: '#8FAEC0',
    horizon: '#CBBBA6',
    bottom: '#9D7B5A',
    cloudRgb: new Color3(0.85, 0.84, 0.82),
    duneColor: new Color3(0.58, 0.42, 0.31),
  },
  gorge: {
    top: '#3B647D',
    mid: '#729BA8',
    horizon: '#B4C2AE',
    bottom: '#5E6B53',
    cloudRgb: new Color3(0.82, 0.86, 0.85),
    duneColor: new Color3(0.36, 0.44, 0.33),
  },
  mosque: {
    top: '#325E75',
    mid: '#6793A2',
    horizon: '#B5C5C1',
    bottom: '#768B8A',
    cloudRgb: new Color3(0.83, 0.87, 0.89),
    duneColor: new Color3(0.45, 0.55, 0.54),
  },
  starry: {
    top: '#121D38',
    mid: '#22365E',
    horizon: '#3B4D70',
    bottom: '#1F293D',
    cloudRgb: new Color3(0.36, 0.44, 0.58),
    duneColor: new Color3(0.18, 0.23, 0.34),
    showStars: true,
  },
  sunset: {
    top: '#493D6B',
    mid: '#915C65',
    horizon: '#CC8B5E',
    bottom: '#7B5A47',
    cloudRgb: new Color3(0.88, 0.73, 0.65),
    duneColor: new Color3(0.46, 0.38, 0.33),
  },
};

/**
 * Sky Gradient Dome, Theme-Matched Horizon & Soft Clouds
 */
export function createSkyAndAtmosphere(
  scene: Scene,
  theme: AtmosphereTheme = 'desert'
): TransformNode {
  const skyRoot = new TransformNode('sky_atmosphere_root', scene);
  const spec = THEME_SKY_STOPS[theme];

  const skyTex = new DynamicTexture('sky_grad_tex', { width: 64, height: 256 }, scene, false);
  const ctx = skyTex.getContext() as unknown as CanvasRenderingContext2D;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, spec.top);
  g.addColorStop(0.42, spec.mid);
  g.addColorStop(0.68, spec.horizon);
  g.addColorStop(1.0, spec.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);

  if (spec.showStars) {
    ctx.fillStyle = 'rgba(245, 232, 185, 0.82)';
    for (let i = 0; i < 48; i++) {
      const sx = (i * 19 + 7) % 62;
      const sy = (i * 23 + 5) % 135;
      const sz = i % 4 === 0 ? 2 : 1;
      ctx.fillRect(sx, sy, sz, sz);
    }
  }
  skyTex.update(false);

  const skyMat = new StandardMaterial('mat_sky_dome', scene);
  skyMat.emissiveTexture = skyTex;
  skyMat.disableLighting = true;
  skyMat.backFaceCulling = false;

  const dome = MeshBuilder.CreateSphere(
    'sky_dome',
    { diameter: 185, segments: 12, sideOrientation: Mesh.BACKSIDE },
    scene
  );
  dome.material = skyMat;
  dome.isPickable = false;
  dome.parent = skyRoot;

  // Soft textured pastel clouds (layered painted cumulus puffs)
  const cTex = new DynamicTexture('sky_cloud_tex', { width: 128, height: 128 }, scene, false);
  const cCtx = cTex.getContext() as unknown as CanvasRenderingContext2D;
  cCtx.clearRect(0, 0, 128, 128);
  const grad = cCtx.createRadialGradient(64, 62, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(255, 250, 242, 0.95)');
  grad.addColorStop(0.55, 'rgba(244, 236, 224, 0.72)');
  grad.addColorStop(1, 'rgba(244, 236, 224, 0)');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 128, 128);
  cTex.update(false);
  cTex.hasAlpha = true;

  const cloudMat = new StandardMaterial('mat_cloud', scene);
  cloudMat.emissiveColor = spec.cloudRgb;
  cloudMat.diffuseTexture = cTex;
  cloudMat.opacityTexture = cTex;
  cloudMat.useAlphaFromDiffuseTexture = true;
  cloudMat.disableLighting = true;
  cloudMat.backFaceCulling = false;
  cloudMat.alpha = spec.showStars ? 0.38 : 0.68;

  const cloudSpots: [number, number, number, number][] = [
    [-32, 26, 28, 1.5],
    [28, 29, 34, 1.75],
    [-22, 25, -30, 1.3],
    [35, 27, -20, 1.55],
    [0, 31, 52, 1.9],
  ];
  const cloudNodes: TransformNode[] = [];
  cloudSpots.forEach(([cx, cy, cz, sc], idx) => {
    const cg = new TransformNode(`cloud_${idx}`, scene);
    cg.position.set(cx, cy, cz);
    cg.scaling.setAll(sc);
    cg.parent = skyRoot;

    const p1 = MeshBuilder.CreateSphere(`cld_${idx}_a`, { diameterX: 6.2, diameterY: 2.2, diameterZ: 3.4, segments: 6 }, scene);
    p1.material = cloudMat;
    p1.isPickable = false;
    p1.parent = cg;

    const p2 = MeshBuilder.CreateSphere(`cld_${idx}_b`, { diameterX: 3.8, diameterY: 2.1, diameterZ: 2.5, segments: 6 }, scene);
    p2.position.set(1.0, 0.85, 0);
    p2.material = cloudMat;
    p2.isPickable = false;
    p2.parent = cg;
    cloudNodes.push(cg);
  });

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(0.05, scene.getEngine().getDeltaTime() / 1000);
    for (let i = 0; i < cloudNodes.length; i++) {
      const c = cloudNodes[i];
      c.position.x += (0.28 + (i % 3) * 0.1) * dt;
      if (c.position.x > 64) c.position.x = -64;
    }
  });

  // Distant grounded mountain/dune ridges framing the horizon
  const duneMat = new StandardMaterial('mat_distant_dune', scene);
  duneMat.diffuseColor = spec.duneColor;
  duneMat.emissiveColor = spec.duneColor.scale(0.18);
  duneMat.specularColor = Color3.Black();

  const duneAngles = [0.2, 0.9, 1.7, 2.4, 3.1, 3.9, 4.7, 5.5];
  duneAngles.forEach((ang, i) => {
    const h = 5.5 + (i % 3) * 1.8;
    const d = MeshBuilder.CreateCylinder(
      `horizon_dune_${i}`,
      { diameterTop: 2.2, diameterBottom: 18 + (i % 3) * 5, height: h, tessellation: 6 },
      scene
    );
    const dist = 54 + (i % 2) * 8;
    d.position.set(Math.cos(ang) * dist, h * 0.5 - 1.4, Math.sin(ang) * dist);
    d.rotation.y = ang;
    d.material = duneMat;
    d.isPickable = false;
    d.parent = skyRoot;
  });

  return skyRoot;
}

/**
 * Collectible 3D Golden Star / Blessing Pickup (Altın Yıldız)
 */
export function createGoldenStarPickup(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  accentMat?: StandardMaterial
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.48, palette, scene);

  const mat = accentMat || palette.gold;
  const gem1 = MeshBuilder.CreatePolyhedron(`${name}_g1`, { type: 1, size: 0.46 }, scene);
  gem1.position.y = 0.85;
  gem1.material = mat;
  gem1.isPickable = false;
  gem1.parent = root;

  const halo = MeshBuilder.CreateTorus(
    `${name}_halo`,
    { diameter: 0.95, thickness: 0.07, tessellation: 12 },
    scene
  );
  halo.position.y = 0.85;
  halo.rotation.x = Math.PI / 2;
  halo.material = palette.ivory;
  halo.isPickable = false;
  halo.parent = root;

  return root;
}

/**
 * Warm Brass & Glowing Lantern Post (İslami Avlu Feneri)
 */
export function createLanternPost(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): { root: TransformNode; glassMesh: Mesh } {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 0.55, palette, scene);

  const post = MeshBuilder.CreateCylinder(
    `${name}_pole`,
    { diameter: 0.2, height: 2.3, tessellation: 6 },
    scene
  );
  post.position.y = 1.15;
  post.material = palette.palmTrunk;
  post.parent = root;

  const cap = MeshBuilder.CreateCylinder(
    `${name}_cap`,
    { diameterTop: 0.15, diameterBottom: 0.65, height: 0.35, tessellation: 6 },
    scene
  );
  cap.position.y = 2.75;
  cap.material = palette.gold;
  cap.parent = root;

  const glassMesh = MeshBuilder.CreateBox(
    `${name}_glass`,
    { width: 0.4, height: 0.48, depth: 0.4 },
    scene
  );
  glassMesh.position.y = 2.38;
  glassMesh.material = palette.gold;
  glassMesh.parent = root;

  return { root, glassMesh };
}

/**
 * Playful Bounce Cushion (Zıplama Minderi) for joyful jumping
 */
export function createBounceCushion(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 1.1, palette, scene);

  const base = MeshBuilder.CreateCylinder(
    `${name}_base`,
    { diameter: 2.1, height: 0.26, tessellation: 12 },
    scene
  );
  base.position.y = 0.13;
  base.material = palette.emerald;
  base.parent = root;

  const pad = MeshBuilder.CreateCylinder(
    `${name}_pad`,
    { diameter: 1.65, height: 0.22, tessellation: 12 },
    scene
  );
  pad.position.y = 0.32;
  pad.material = palette.gold;
  pad.parent = root;

  return root;
}

/**
 * Lightweight 3D Celebration Sparkle Burst (auto-cleans after 750ms)
 */
export function spawnCelebrationBurst(
  pos: Vector3,
  scene: Scene,
  palette: MaterialPalette
) {
  const container = new TransformNode('celebrate_burst', scene);
  container.position.copyFrom(pos);
  const shards: Array<{ mesh: Mesh; vx: number; vy: number; vz: number }> = [];

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const m = MeshBuilder.CreateBox(`burst_${i}`, { size: 0.18 }, scene);
    m.material = i % 2 === 0 ? palette.gold : palette.emerald;
    m.position.set(0, 0.8, 0);
    m.isPickable = false;
    m.parent = container;
    shards.push({
      mesh: m,
      vx: Math.cos(ang) * 2.8,
      vy: 3.2 + (i % 3) * 0.8,
      vz: Math.sin(ang) * 2.8,
    });
  }

  let age = 0;
  const obs = scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(0.05, scene.getEngine().getDeltaTime() / 1000);
    age += dt;
    shards.forEach((s) => {
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.vy -= 7.5 * dt;
      s.mesh.rotation.x += 5 * dt;
      s.mesh.rotation.y += 5 * dt;
      const scale = Math.max(0.01, 1 - age / 0.72);
      s.mesh.scaling.setAll(scale);
    });
    if (age >= 0.72) {
      scene.onBeforeRenderObservable.remove(obs);
      container.dispose();
    }
  });
}

function makePatternGroundMat(
  name: string,
  scene: Scene,
  drawFn: (ctx: CanvasRenderingContext2D) => void,
  uScale: number = 8,
  vScale: number = 8
): StandardMaterial {
  const tex = new DynamicTexture(`${name}_tex`, { width: 256, height: 256 }, scene, false);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  drawFn(ctx);
  tex.update(false);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = uScale;
  tex.vScale = vScale;
  const mat = new StandardMaterial(name, scene);
  mat.diffuseTexture = tex;
  mat.specularColor = new Color3(0.08, 0.08, 0.07);
  mat.specularPower = 18;
  return mat;
}

/** Seljuk Terracotta Brick & Cream Stone Courtyard Floor (Müezzâ Medrese Courtyard) */
export function createCourtyardTileMaterial(scene: Scene): StandardMaterial {
  return makePatternGroundMat('mat_courtyard_tile', scene, (ctx) => {
    ctx.fillStyle = '#B89A7E';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 256; x += 64) {
        const shade = ((x + y) % 128 === 0) ? '#A37054' : '#966349';
        ctx.fillStyle = shade;
        ctx.fillRect(x + offset + 3, y + 3, 58, 26);
        ctx.fillStyle = 'rgba(220, 200, 175, 0.25)';
        ctx.fillRect(x + offset + 5, y + 5, 54, 4);
      }
    }
  }, 6, 6);
}

/** Mossy Gorge Slate & Clover Turf (Kıtmir Mountain Valley) */
export function createMossyStoneGroundMaterial(scene: Scene): StandardMaterial {
  return makePatternGroundMat('mat_gorge_moss', scene, (ctx) => {
    ctx.fillStyle = '#56694A';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4B5C40' : '#657856';
      ctx.fillRect((i * 53) % 240, (i * 89) % 240, 22, 18);
    }
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(98, 102, 96, 0.35)';
      ctx.fillRect((i * 71) % 230, (i * 41) % 230, 32, 20);
    }
  }, 7, 7);
}

/** Ottoman Cool Marble & Turquoise Iznik Courtyard Tiles (Abdest Mosque) */
export function createIznikMarbleGroundMaterial(scene: Scene): StandardMaterial {
  return makePatternGroundMat('mat_iznik_marble', scene, (ctx) => {
    ctx.fillStyle = '#C9C4BA';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#9BA7A5';
    ctx.lineWidth = 4;
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.fillStyle = (x + y) % 128 === 0 ? '#D4CFC4' : '#BEB9AE';
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.strokeRect(x + 2, y + 2, 60, 60);
        ctx.fillStyle = '#2A6B78';
        ctx.fillRect(x + 26, y + 26, 12, 12);
      }
    }
  }, 6, 6);
}

/** Deep Midnight Indigo Stone Floor with Soft Gold Geometry (Zekâ Observatory) */
export function createStarlightSlateMaterial(scene: Scene): StandardMaterial {
  return makePatternGroundMat('mat_starlight_slate', scene, (ctx) => {
    ctx.fillStyle = '#1E273D';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(182, 146, 68, 0.28)';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.fillStyle = (x + y) % 128 === 0 ? '#242F49' : '#1B2337';
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.strokeRect(x + 4, y + 4, 56, 56);
      }
    }
  }, 5, 5);
}

/** Natural Mediterranean Olive-Sage Garden Turf (Şartlar Terraced Garden) */
export function createGardenTurfMaterial(scene: Scene): StandardMaterial {
  return makePatternGroundMat('mat_garden_turf', scene, (ctx) => {
    ctx.fillStyle = '#4C6B46';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#587851' : '#405D3B';
      ctx.fillRect((i * 47) % 240, (i * 97) % 240, 18, 18);
    }
  }, 8, 8);
}

/** Tall Mediterranean Cypress Tree (distinct from Desert Date Palms) */
export function createCypressTreeTemplate(scene: Scene, palette: MaterialPalette): Mesh {
  const parts: Mesh[] = [];
  const trunk = MeshBuilder.CreateCylinder('cyp_trunk', { height: 2.0, diameter: 0.45, tessellation: 6 }, scene);
  trunk.position.y = 1.0;
  trunk.material = palette.palmTrunk;
  parts.push(trunk);

  const lower = MeshBuilder.CreateCylinder('cyp_low', { height: 2.8, diameterTop: 1.0, diameterBottom: 1.9, tessellation: 7 }, scene);
  lower.position.y = 2.8;
  lower.material = palette.emerald;
  lower.convertToFlatShadedMesh();
  parts.push(lower);

  const upper = MeshBuilder.CreateCylinder('cyp_top', { height: 2.6, diameterTop: 0.15, diameterBottom: 1.1, tessellation: 7 }, scene);
  upper.position.y = 5.1;
  upper.material = palette.palmLeaf;
  upper.convertToFlatShadedMesh();
  parts.push(upper);

  return Mesh.MergeMeshes(parts, true, true, undefined, false, true) || trunk;
}

/** Seljuk Brick & Limestone Courtyard Archway */
export function createBrickArchway(
  name: string,
  scene: Scene,
  palette: MaterialPalette,
  accentMat?: StandardMaterial
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 1.5, palette, scene);

  [-1.3, 1.3].forEach((px, i) => {
    const col = MeshBuilder.CreateBox(`${name}_col_${i}`, { width: 0.55, height: 2.8, depth: 0.55 }, scene);
    col.position.set(px, 1.4, 0);
    col.material = palette.canyonRock;
    col.parent = root;
  });

  const lintel = MeshBuilder.CreateBox(`${name}_lintel`, { width: 3.3, height: 0.55, depth: 0.65 }, scene);
  lintel.position.set(0, 3.0, 0);
  lintel.material = accentMat || palette.ivory;
  lintel.parent = root;

  const finial = MeshBuilder.CreatePolyhedron(`${name}_top`, { type: 1, size: 0.35 }, scene);
  finial.position.set(0, 3.55, 0);
  finial.material = palette.gold;
  finial.parent = root;

  return root;
}

/** Carved Treasure Chest with Letter/Syllable Plaque (Müezzâ Stage 3) */
export function createTreasureChest(
  name: string,
  arabicSymbol: string,
  subtitle: string,
  scene: Scene,
  palette: MaterialPalette
): { root: TransformNode; lid: TransformNode } {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 1.15, palette, scene);

  const base = MeshBuilder.CreateBox(name, { width: 1.75, height: 0.92, depth: 1.18 }, scene);
  base.position.y = 0.46;
  base.material = palette.palmTrunk;
  base.parent = root;

  const lid = new TransformNode(`${name}_lid_p`, scene);
  lid.position.set(0, 0.92, 0.56);
  lid.parent = root;

  const lidMesh = MeshBuilder.CreateBox(name, { width: 1.82, height: 0.34, depth: 1.24 }, scene);
  lidMesh.position.set(0, 0.17, -0.56);
  lidMesh.material = palette.gold;
  lidMesh.parent = lid;

  const tex = new DynamicTexture(`${name}_ctex`, { width: 512, height: 512 }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = '#F4ECDA';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#9E7328';
  ctx.lineWidth = 22;
  ctx.strokeRect(14, 14, 484, 484);
  ctx.fillStyle = '#1B4D3E';
  ctx.font = 'bold 235px "Amiri", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(arabicSymbol, 256, 208);
  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 54px "Nunito", sans-serif';
  ctx.fillText(subtitle, 256, 418);
  tex.update();

  const bMat = new StandardMaterial(`${name}_cbmat`, scene);
  bMat.diffuseTexture = tex;
  bMat.emissiveColor = new Color3(0.14, 0.12, 0.09);
  bMat.specularColor = Color3.Black();

  const plaque = MeshBuilder.CreatePlane(name, { width: 1.85, height: 1.85 }, scene);
  plaque.position.set(0, 2.02, 0);
  plaque.material = bMat;
  plaque.parent = root;

  const plaqueBack = MeshBuilder.CreatePlane(name, { width: 1.85, height: 1.85 }, scene);
  plaqueBack.position.set(0, 2.02, 0.02);
  plaqueBack.rotation.y = Math.PI;
  plaqueBack.material = bMat;
  plaqueBack.parent = root;

  return { root, lid };
}

/** Floating Golden Prayer Scroll Pedestal (Kıtmir Gorge Scrolls) */
export function createPrayerScrollPickup(
  name: string,
  orderLabel: string,
  word: string,
  scene: Scene,
  palette: MaterialPalette
): TransformNode {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 1.0, palette, scene);

  const plinth = MeshBuilder.CreateCylinder(name, { diameter: 1.4, height: 0.48, tessellation: 8 }, scene);
  plinth.position.y = 0.24;
  plinth.material = palette.darkRock;
  plinth.parent = root;

  const scrollBody = MeshBuilder.CreateCylinder(name, { diameter: 0.5, height: 1.5, tessellation: 10 }, scene);
  scrollBody.rotation.z = Math.PI / 2;
  scrollBody.position.y = 1.15;
  scrollBody.material = palette.robeCream;
  scrollBody.parent = root;

  [-0.8, 0.8].forEach((sx) => {
    const cap = MeshBuilder.CreateCylinder(name, { diameter: 0.62, height: 0.16, tessellation: 10 }, scene);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(sx, 1.15, 0);
    cap.material = palette.gold;
    cap.parent = root;
  });

  const tex = new DynamicTexture(`${name}_stex`, { width: 512, height: 256 }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = '#F5ECD8';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#9E7328';
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#1B4D3E';
  ctx.font = 'bold 44px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(orderLabel, 256, 76);
  ctx.fillStyle = '#141418';
  ctx.font = 'bold 68px "Nunito", sans-serif';
  ctx.fillText(word, 256, 178);
  tex.update();

  const sMat = new StandardMaterial(`${name}_smat`, scene);
  sMat.diffuseTexture = tex;
  sMat.emissiveColor = new Color3(0.18, 0.15, 0.10);
  sMat.specularColor = Color3.Black();

  const tag = MeshBuilder.CreatePlane(name, { width: 2.75, height: 1.42 }, scene);
  tag.position.set(0, 2.3, 0);
  tag.material = sMat;
  tag.parent = root;

  const tagBack = MeshBuilder.CreatePlane(name, { width: 2.75, height: 1.42 }, scene);
  tagBack.position.set(0, 2.3, 0.03);
  tagBack.rotation.y = Math.PI;
  tagBack.material = sMat;
  tagBack.parent = root;

  return root;
}

/** Step-On Gorge Pressure Plate Switch (Basınç Taşı) */
export function createPressurePlate(
  name: string,
  scene: Scene,
  palette: MaterialPalette
): { root: TransformNode; pad: Mesh } {
  const root = new TransformNode(name, scene);
  const frame = MeshBuilder.CreateBox(`${name}_frame`, { width: 1.9, height: 0.16, depth: 1.9 }, scene);
  frame.position.y = 0.08;
  frame.material = palette.darkRock;
  frame.isPickable = false;
  frame.parent = root;

  const pad = MeshBuilder.CreateBox(`${name}_pad`, { width: 1.4, height: 0.22, depth: 1.4 }, scene);
  pad.position.y = 0.18;
  pad.material = palette.saddleRed;
  pad.isPickable = false;
  pad.parent = root;

  return { root, pad };
}

/** Ornate Ottoman Bronze Faucet Washing Bench (Abdest Musluk İstasyonu) */
export function createMosqueFaucetStation(
  name: string,
  title: string,
  badge: string,
  scene: Scene,
  palette: MaterialPalette
): { root: TransformNode; orb: Mesh } {
  const root = new TransformNode(name, scene);
  attachContactShadow(root, 1.3, palette, scene);

  const basin = MeshBuilder.CreateBox(name, { width: 2.0, height: 0.9, depth: 1.0 }, scene);
  basin.position.y = 0.45;
  basin.material = palette.ivory;
  basin.parent = root;

  const wall = MeshBuilder.CreateBox(name, { width: 2.05, height: 1.95, depth: 0.36 }, scene);
  wall.position.set(0, 1.25, 0.36);
  wall.material = palette.emerald;
  wall.parent = root;

  const spout = MeshBuilder.CreateCylinder(name, { diameter: 0.14, height: 0.45, tessellation: 8 }, scene);
  spout.rotation.x = Math.PI / 2;
  spout.position.set(0, 1.18, -0.02);
  spout.material = palette.gold;
  spout.parent = root;

  const tex = new DynamicTexture(`${name}_ftex`, { width: 512, height: 256 }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = '#F3EAD8';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#9E7328';
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#0F4C5C';
  ctx.font = 'bold 52px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 256, 82);
  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 48px "Nunito", sans-serif';
  ctx.fillText(title, 256, 178);
  tex.update();

  const fMat = new StandardMaterial(`${name}_fmat`, scene);
  fMat.diffuseTexture = tex;
  fMat.emissiveColor = new Color3(0.15, 0.14, 0.11);
  fMat.specularColor = Color3.Black();

  const sign = MeshBuilder.CreatePlane(name, { width: 2.45, height: 1.25 }, scene);
  sign.position.set(0, 2.55, 0);
  sign.material = fMat;
  sign.parent = root;

  const signBack = MeshBuilder.CreatePlane(name, { width: 2.45, height: 1.25 }, scene);
  signBack.position.set(0, 2.55, 0.03);
  signBack.rotation.y = Math.PI;
  signBack.material = fMat;
  signBack.parent = root;

  const orb = MeshBuilder.CreatePolyhedron(`${name}_orb`, { type: 1, size: 0.36 }, scene);
  orb.position.set(0, 3.45, 0);
  orb.material = palette.darkRock;
  orb.isPickable = false;
  orb.parent = root;

  return { root, orb };
}




