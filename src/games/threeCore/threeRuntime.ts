import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getActiveQualityProfile } from '../../engine/qualitySettingsLogic';

/**
 * Probes WebGL2 renderer string cleanly and immediately releases the probe context.
 * Used strictly for software-WebGL performance tuning (pixelRatio, shadows, afterDraw loop).
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface ManagedThreeRuntime {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  startLoop: (onTick: (dt: number, elapsed: number) => void) => void;
  requestRender: () => void;
  resizeNow: () => void;
  dispose: () => void;
}

export function createManagedThreeRuntime(
  container: HTMLElement,
  opts?: {
    fov?: number;
    near?: number;
    far?: number;
    background?: number;
    exposure?: number;
  }
): ManagedThreeRuntime {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(320, container.clientWidth || window.innerWidth || 960);
  const height = Math.max(240, container.clientHeight || window.innerHeight || 540);

  const scene = new THREE.Scene();
  if (opts?.background !== undefined) {
    scene.background = new THREE.Color(opts.background);
  }

  const camera = new THREE.PerspectiveCamera(
    opts?.fov ?? 52,
    width / height,
    opts?.near ?? 0.2,
    opts?.far ?? 320
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    preserveDrawingBuffer: isSoftwareGl,
    powerPreference: 'high-performance',
  });
  const qualityProfile = getActiveQualityProfile();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts?.exposure ?? 0.88;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qualityProfile.threeDprCap)
  );
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !isSoftwareGl && qualityProfile.shadowsEnabled;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmremGenerator.dispose();

  let frameId = 0;
  let disposed = false;
  let loopStarted = false;
  let renderBusy = false;
  let renderDirty = false;
  let lastMs = performance.now();
  let elapsed = 0;

  const resizeNow = () => {
    if (disposed) return;
    const w = Math.max(320, container.clientWidth || window.innerWidth || 960);
    const h = Math.max(240, container.clientHeight || window.innerHeight || 540);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (loopStarted) {
      try {
        renderer.render(scene, camera);
      } catch {
        // ignore resize render error
      }
    }
  };

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resizeNow) : null;
  ro?.observe(container);
  window.addEventListener('resize', resizeNow);

  const onQualityUpdated = () => {
    if (disposed || isSoftwareGl) return;
    const qp = getActiveQualityProfile();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qp.threeDprCap));
    renderer.shadowMap.enabled = qp.shadowsEnabled;
    resizeNow();
  };
  window.addEventListener('iyilikler:settings-updated', onQualityUpdated);

  function afterDraw(cb: () => void) {
    if (disposed) return;
    try {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // Fallback below
    }
    frameId = window.setTimeout(cb, 80);
  }

  const startLoop = (onTick: (dt: number, elapsedSec: number) => void) => {
    loopStarted = true;
    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // ignore compile errors on restricted contexts
      }
    }
    lastMs = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastMs) / 1000;
      lastMs = now;
      const dt = Number.isFinite(rawDt) && rawDt > 0 ? Math.min(rawDt, 0.05) : 0.016;
      elapsed += dt;

      onTick(dt, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Paint initial frame immediately so WebGL canvas never flashes blank background
    try {
      onTick(0.016, 0);
      renderer.render(scene, camera);
    } catch {
      // Fallback to scheduled loop
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 40);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  const requestRender = () => {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      renderer.render(scene, camera);
      const done = () => {
        renderBusy = false;
        if (renderDirty) requestRender();
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    ro?.disconnect();
    window.removeEventListener('resize', resizeNow);
    window.removeEventListener('iyilikler:settings-updated', onQualityUpdated);

    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.bumpMap?.dispose();
          std.roughnessMap?.dispose();
          m.dispose();
        });
      }
    });
    envTarget.dispose();
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    isSoftwareGl,
    startLoop,
    requestRender,
    resizeNow,
    dispose,
  };
}

/**
 * Generates a variegated matte pastel beige ceramic/stone courtyard CanvasTexture
 * with deterministic mineral grain noise, organic travertine shading, and soft recessed grout seams.
 */
export function createMarbleTileTexture(
  renderer: THREE.WebGLRenderer,
  baseHex = '#CFC1AE',
  veinHex = '#B3A28B',
  accentHex = '#B89B62'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle per-tile warm pastel ceramic shade variation across a 4x4 mosaic
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shade = rand();
      ctx.fillStyle =
        shade > 0.66
          ? 'rgba(244, 236, 224, 0.22)'
          : shade < 0.33
          ? 'rgba(148, 130, 108, 0.14)'
          : 'rgba(216, 202, 182, 0.12)';
      ctx.fillRect(tx * 128 + 3, ty * 128 + 3, 122, 122);
    }
  }

  // Organic cloudy ceramic/travertine patches
  for (let i = 0; i < 42; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const r = 24 + rand() * 48;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const warm = rand() > 0.5;
    grad.addColorStop(0, warm ? 'rgba(238, 228, 212, 0.18)' : 'rgba(154, 136, 114, 0.14)');
    grad.addColorStop(1, 'rgba(207, 193, 174, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft natural stone veining
  ctx.strokeStyle = 'rgba(146, 129, 106, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 53) % 512, 0);
    ctx.bezierCurveTo((i * 97) % 512, 170, (i * 151) % 512, 340, (i * 211) % 512, 512);
    ctx.stroke();
  }

  // Fine mineral grain / ceramic surface speckles so floor reads tactile, never flat
  for (let i = 0; i < 3800; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const sz = rand() > 0.86 ? 3 : 2;
    ctx.fillStyle = rand() > 0.48 ? 'rgba(124, 108, 88, 0.13)' : 'rgba(248, 242, 232, 0.18)';
    ctx.fillRect(x, y, sz, sz);
  }

  // Recessed warm stone grout seams
  ctx.strokeStyle = veinHex;
  ctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Muted matte diamond inlays at tile intersections
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.72;
  for (let x = 128; x < 512; x += 128) {
    for (let y = 128; y < 512; y += 128) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates a tileable grayscale ceramic micro-relief bump texture with recessed grout seams
 * and fine surface stone grain (no SRGBColorSpace since bumpMap uses linear luminance).
 */
export function createMatteCeramicBumpTexture(
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#C8C8C8';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 3191;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 3600; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const sz = rand() > 0.85 ? 3 : 2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(235, 235, 235, 0.28)' : 'rgba(135, 135, 135, 0.28)';
    ctx.fillRect(x, y, sz, sz);
  }

  ctx.strokeStyle = '#585858';
  ctx.lineWidth = 5;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates a realistic matte pastel asphalt road CanvasTexture with fine aggregate grain,
 * gentle tire wear tracks, warm pastel stone curbs, and soft muted lane dashes.
 */
export function createAsphaltRoadTexture(
  renderer: THREE.WebGLRenderer,
  opts?: {
    roadHex?: string;
    shoulderHex?: string;
    laneHex?: string;
  }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const roadHex = opts?.roadHex ?? '#6C6865';
  const shoulderHex = opts?.shoulderHex ?? '#D8C7AF';
  const laneHex = opts?.laneHex ?? '#EAE0D0';

  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte tire wear channels along the 3 lanes
  ctx.fillStyle = 'rgba(255, 250, 240, 0.045)';
  ctx.fillRect(68, 0, 54, 512);
  ctx.fillRect(229, 0, 54, 512);
  ctx.fillRect(390, 0, 54, 512);

  // Deterministic asphalt mineral speckle & fine sandy grit
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3600; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const sz = rand() > 0.85 ? 3 : 2;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? 'rgba(245, 238, 224, 0.09)' : 'rgba(38, 36, 35, 0.14)';
    ctx.fillRect(x, y, sz, sz);
  }

  // Soft pastel limestone curb shoulders with stone joints
  ctx.fillStyle = shoulderHex;
  ctx.fillRect(0, 0, 32, 512);
  ctx.fillRect(480, 0, 32, 512);
  ctx.fillStyle = 'rgba(120, 102, 82, 0.25)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 32, 3);
    ctx.fillRect(480, y, 32, 3);
  }
  ctx.fillStyle = 'rgba(255, 248, 235, 0.32)';
  ctx.fillRect(32, 0, 4, 512);
  ctx.fillRect(476, 0, 4, 512);

  // Soft weathered lane dashes
  ctx.fillStyle = laneHex;
  ctx.globalAlpha = 0.58;
  for (let y = 18; y < 512; y += 64) {
    ctx.beginPath();
    ctx.roundRect(168, y, 8, 34, 3);
    ctx.roundRect(336, y, 8, 34, 3);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates a neutral light wind-rippled desert sand & pebble CanvasTexture
 * meant to pair with matte pastel terrain material tints without flat solid surfaces.
 */
export function createSandTerrainTexture(
  renderer: THREE.WebGLRenderer,
  opts?: {
    baseHex?: string;
    rippleHex?: string;
  }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts?.baseHex ?? '#D6C5AA';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Organic radial dune tint patches for natural desert depth
  for (let i = 0; i < 36; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const r = 36 + rand() * 64;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const lighter = rand() > 0.45;
    grad.addColorStop(0, lighter ? 'rgba(232, 218, 194, 0.22)' : 'rgba(162, 138, 108, 0.16)');
    grad.addColorStop(1, 'rgba(214, 197, 170, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle diagonal wind ripples (seamless across y=0..512)
  ctx.strokeStyle = opts?.rippleHex ?? 'rgba(150, 128, 100, 0.22)';
  ctx.lineWidth = 6;
  for (let y = 16; y < 512; y += 32) {
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin((x / 512) * Math.PI * 4) * 5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Fine mineral sand grains & soft desert pebbles
  for (let i = 0; i < 4000; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const r = rand() > 0.88 ? 3 : 2;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(128, 108, 84, 0.16)' : 'rgba(244, 236, 222, 0.20)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates a soft textured matte cloud CanvasTexture (warm sunlit top, muted pastel underside).
 */
export function createSkyCloudTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  const puffs: Array<[number, number, number]> = [
    [66, 76, 40],
    [108, 56, 48],
    [154, 60, 44],
    [194, 78, 34],
    [130, 78, 52],
  ];
  for (const [cx, cy, r] of puffs) {
    const grad = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.12, cx, cy, r);
    grad.addColorStop(0, 'rgba(252, 248, 241, 0.92)');
    grad.addColorStop(0.65, 'rgba(235, 228, 220, 0.72)');
    grad.addColorStop(1, 'rgba(218, 210, 206, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export interface SkyGradientDomeController {
  mesh: THREE.Mesh;
  updateGradient: (topHex: number, midHex: number, horizonHex: number) => void;
}

const _skyTopC = new THREE.Color();
const _skyMidC = new THREE.Color();
const _skyHorizC = new THREE.Color();
const _skyWorkC = new THREE.Color();

/**
 * Vertex-colored 360° sky gradient dome supporting smooth biome transitions with zero allocations.
 */
export function buildSkyGradientDome(
  topHex: number,
  midHex: number,
  horizonHex: number,
  radius = 195
): SkyGradientDomeController {
  const geo = new THREE.SphereGeometry(radius, 24, 16);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const colorAttr = new THREE.BufferAttribute(colors, 3);
  geo.setAttribute('color', colorAttr);

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;

  const updateGradient = (tHex: number, mHex: number, hHex: number) => {
    _skyTopC.setHex(tHex);
    _skyMidC.setHex(mHex);
    _skyHorizC.setHex(hHex);

    for (let i = 0; i < posAttr.count; i++) {
      const ny = Math.max(-0.2, Math.min(1, posAttr.getY(i) / radius));
      if (ny <= 0.08) {
        _skyWorkC.copy(_skyHorizC);
      } else if (ny <= 0.42) {
        const u = (ny - 0.08) / 0.34;
        _skyWorkC.copy(_skyHorizC).lerp(_skyMidC, u);
      } else {
        const u = (ny - 0.42) / 0.58;
        _skyWorkC.copy(_skyMidC).lerp(_skyTopC, u);
      }
      colorAttr.setXYZ(i, _skyWorkC.r, _skyWorkC.g, _skyWorkC.b);
    }
    colorAttr.needsUpdate = true;
  };

  updateGradient(topHex, midHex, horizonHex);
  return { mesh, updateGradient };
}

/**
 * Builds soft textured clouds positioned high or flanking the corridor so center camera sightlines stay open.
 */
export function buildTexturedCloudGroup(
  renderer: THREE.WebGLRenderer,
  opts?: {
    count?: number;
    spreadX?: number;
    minY?: number;
    maxY?: number;
    minZ?: number;
    maxZ?: number;
    avoidCenterHalfWidth?: number;
  }
): THREE.Group {
  const g = new THREE.Group();
  const qp = getActiveQualityProfile();
  const baseCount = opts?.count ?? 14;
  const count = Math.max(4, Math.round(baseCount * qp.cloudCountScale));
  const spreadX = opts?.spreadX ?? 65;
  const minY = opts?.minY ?? 18;
  const maxY = opts?.maxY ?? 30;
  const minZ = opts?.minZ ?? -90;
  const maxZ = opts?.maxZ ?? 40;
  const avoidCenter = opts?.avoidCenterHalfWidth ?? 0;

  const cloudTex = createSkyCloudTexture(renderer);
  const mat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const puffGeo = new THREE.PlaneGeometry(11, 5.5);

  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Group();
    const layers = qp.level >= 4 ? 2 : 1;
    for (let l = 0; l < layers; l++) {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(l * 2.2 - 1.1, l * 0.4, l * 0.7);
      m.scale.setScalar(1 - l * 0.18);
      cloud.add(m);
    }

    let cx = (((i * 73) % 100) / 100 - 0.5) * spreadX * 2;
    if (avoidCenter > 0 && Math.abs(cx) < avoidCenter) {
      cx = (cx >= 0 ? 1 : -1) * (avoidCenter + 4 + (i % 4) * 3.5);
    }
    const cy = minY + ((i * 29) % 100) / 100 * (maxY - minY);
    const cz = minZ + ((i * 47) % 100) / 100 * (maxZ - minZ);
    const sc = 0.85 + ((i * 19) % 10) * 0.08;

    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(sc);
    cloud.userData.driftSpeed = 0.35 + (i % 4) * 0.14;
    cloud.userData.baseX = cx;
    cloud.userData.spreadX = spreadX;
    g.add(cloud);
  }
  return g;
}

/**
 * Generates Kiswah textured black brocade cloth with golden calligraphy Hizam band.
 */
export function createKiswahSideTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111317';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven chevron silk pattern
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 28) {
    for (let x = 0; x < 512; x += 32) {
      ctx.strokeRect(x + 4, y + 4, 24, 20);
    }
  }

  // Golden Hizam calligraphy belt (upper third)
  const beltY = 122;
  const beltH = 74;
  ctx.fillStyle = '#B8891E';
  ctx.fillRect(0, beltY, 512, beltH);
  ctx.fillStyle = '#F2CE63';
  ctx.fillRect(0, beltY + 6, 512, 5);
  ctx.fillRect(0, beltY + beltH - 11, 512, 5);

  // Ornamental cartouches inside the belt
  ctx.strokeStyle = '#6E4E0B';
  ctx.lineWidth = 3;
  for (let x = 18; x < 500; x += 96) {
    ctx.fillStyle = '#18191D';
    ctx.beginPath();
    ctx.roundRect(x, beltY + 17, 78, 40, 12);
    ctx.fill();
    ctx.stroke();

    // Stylized golden calligraphy flourishes
    ctx.fillStyle = '#F5D675';
    ctx.fillRect(x + 14, beltY + 33, 50, 5);
    ctx.fillRect(x + 22, beltY + 25, 4, 18);
    ctx.fillRect(x + 40, beltY + 24, 4, 20);
    ctx.fillRect(x + 56, beltY + 26, 4, 16);
  }

  // Subtle lower golden medallions
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 3;
  for (let x = 85; x < 460; x += 170) {
    ctx.beginPath();
    ctx.arc(x, 300, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates crisp badge / gate sign CanvasTexture for 3D floating gates and markers.
 */
export function createSignTexture(
  renderer: THREE.WebGLRenderer,
  label: string,
  bgColor: string,
  borderColor: string,
  textColor: string = '#FFFFFF'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 112, 24);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66, 212);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates a tileable 3-lane track / desert road CanvasTexture.
 */
export function createTrackTexture(
  renderer: THREE.WebGLRenderer,
  roadHex: string,
  stripeHex: string,
  shoulderHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 512, 512);

  // Side borders
  ctx.fillStyle = shoulderHex;
  ctx.fillRect(0, 0, 28, 512);
  ctx.fillRect(484, 0, 28, 512);

  // Dashed lane dividers at 1/3 and 2/3
  ctx.fillStyle = stripeHex;
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(170, y, 8, 36);
    ctx.fillRect(334, y, 8, 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
