/**
 * Pure decoupled game logic, quality presets, stealth cone-of-vision math,
 * caravan kinematics, and state helpers for all 3D Low-Poly Babylon.js games.
 * Zero DOM/WebGL imports so this module is 100% unit-testable in Node.
 */

export type QualityTier = 'low' | 'medium' | 'high';
export type CameraMode = 'follow' | 'isometric' | 'topdown' | 'cinematic';
export type GameRunState = 'title' | 'playing' | 'paused' | 'gameover';

export interface QualityProfile {
  tier: QualityTier;
  label: string;
  hardwareScalingLevel: number; // higher = lower internal resolution
  shadowsEnabled: boolean;
  shadowMapSize: number;
  maxDrawDistance: number;
  particleCapacity: number;
  lodDistance: number;
  glowEnabled: boolean;
  targetFps: number;
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  low: {
    tier: 'low',
    label: 'Düşük (Mobil / Tasarruf)',
    hardwareScalingLevel: 1.5,
    shadowsEnabled: false,
    shadowMapSize: 256,
    maxDrawDistance: 80,
    particleCapacity: 15,
    lodDistance: 28,
    glowEnabled: false,
    targetFps: 30,
  },
  medium: {
    tier: 'medium',
    label: 'Orta (Tablet / Standart)',
    hardwareScalingLevel: 1.1,
    shadowsEnabled: true,
    shadowMapSize: 512,
    maxDrawDistance: 120,
    particleCapacity: 35,
    lodDistance: 45,
    glowEnabled: true,
    targetFps: 45,
  },
  high: {
    tier: 'high',
    label: 'Yüksek (Masaüstü)',
    hardwareScalingLevel: 1.0,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    maxDrawDistance: 180,
    particleCapacity: 60,
    lodDistance: 70,
    glowEnabled: true,
    targetFps: 60,
  },
};

export interface DeviceCapabilitiesInput {
  isMobileUserAgent: boolean;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  rendererString?: string;
}

export function isSoftwareWebGLRenderer(rendererString?: string): boolean {
  if (!rendererString) return false;
  const r = rendererString.toLowerCase();
  return (
    r.includes('swiftshader') ||
    r.includes('llvmpipe') ||
    r.includes('software') ||
    r.includes('mesa offscreen') ||
    r.includes('microsoft basic render')
  );
}

export function detectOptimalQualityTier(caps: DeviceCapabilitiesInput): QualityTier {
  if (isSoftwareWebGLRenderer(caps.rendererString)) {
    return 'low';
  }
  const cores = caps.hardwareConcurrency ?? 4;
  const mem = caps.deviceMemoryGb ?? 4;
  if (caps.isMobileUserAgent || cores <= 2 || mem <= 2) {
    return 'low';
  }
  if (cores >= 8 && mem >= 8 && !caps.isMobileUserAgent) {
    return 'high';
  }
  return 'medium';
}

export interface Vec2 {
  x: number;
  z: number;
}

export function distance2D(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

export function clampDt(rawSeconds: number): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds < 0) return 0;
  return Math.min(rawSeconds, 0.05);
}

export function dampFactor(k: number, dt: number): number {
  return 1 - Math.exp(-k * dt);
}

/**
 * Checks if player is detected by a patrolling scout's vision cone,
 * taking into account hiding rocks/caves (stealth cover).
 */
export interface ScoutVisionInput {
  scoutPos: Vec2;
  scoutForwardAngleRad: number; // angle in XZ plane: 0 = +Z, PI/2 = +X
  playerPos: Vec2;
  visionRange: number;
  visionHalfAngleRad: number;
  isPlayerHiddenInCover: boolean;
}

export function isPlayerInScoutCone(input: ScoutVisionInput): boolean {
  if (input.isPlayerHiddenInCover) return false;
  const dx = input.playerPos.x - input.scoutPos.x;
  const dz = input.playerPos.z - input.scoutPos.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist > input.visionRange) return false;
  if (dist < 0.001) return true;

  const fwdX = Math.sin(input.scoutForwardAngleRad);
  const fwdZ = Math.cos(input.scoutForwardAngleRad);
  const dot = (dx / dist) * fwdX + (dz / dist) * fwdZ;
  const cosThreshold = Math.cos(input.visionHalfAngleRad);
  return dot >= cosThreshold;
}

/**
 * Checks if player is concealed behind a rock or inside Sevr cave radius.
 */
export function isBehindCover(
  playerPos: Vec2,
  coverZones: Array<{ x: number; z: number; radius: number }>
): boolean {
  for (const zone of coverZones) {
    if (distance2D(playerPos, zone) <= zone.radius) {
      return true;
    }
  }
  return false;
}

/**
 * Computes trailing caravan follower position (camels & Nur entity)
 * maintaining fixed spacing along path without sudden snapping.
 */
export function computeFollowerStep(
  leaderPos: Vec2,
  followerPos: Vec2,
  desiredSpacing: number,
  maxStepDist: number
): { x: number; z: number; yaw: number; moved: boolean } {
  const dx = leaderPos.x - followerPos.x;
  const dz = leaderPos.z - followerPos.z;
  const dist = Math.sqrt(dx * dx + dz * dz);

  if (dist <= desiredSpacing + 0.05) {
    return {
      x: followerPos.x,
      z: followerPos.z,
      yaw: Math.atan2(dx, dz),
      moved: false,
    };
  }

  const moveAmount = Math.min(maxStepDist, dist - desiredSpacing);
  const nx = dx / dist;
  const nz = dz / dist;
  return {
    x: followerPos.x + nx * moveAmount,
    z: followerPos.z + nz * moveAmount,
    yaw: Math.atan2(nx, nz),
    moved: true,
  };
}

/**
 * Resolves 2D circular obstacle collision (rocks, canyon walls, palm trunks)
 * so the player slides cleanly around obstacles and never clips through them.
 */
export function resolveObstacleCollisions(
  pos: Vec2,
  playerRadius: number,
  obstacles: Array<{ x: number; z: number; radius: number }>,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): Vec2 {
  let x = Math.max(bounds.minX, Math.min(bounds.maxX, pos.x));
  let z = Math.max(bounds.minZ, Math.min(bounds.maxZ, pos.z));

  for (const obs of obstacles) {
    const dx = x - obs.x;
    const dz = z - obs.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const minDist = playerRadius + obs.radius;
    if (dist < minDist) {
      if (dist < 0.0001) {
        z = obs.z + minDist;
      } else {
        const push = (minDist - dist) / dist;
        x += dx * push;
        z += dz * push;
      }
    }
  }

  x = Math.max(bounds.minX, Math.min(bounds.maxX, x));
  z = Math.max(bounds.minZ, Math.min(bounds.maxZ, z));
  return { x, z };
}

/**
 * Hicret 4-Stage Completion Checkers
 */
export interface HicretStageProgress {
  stage: 1 | 2 | 3 | 4;
  suppliesCollected: number;
  suppliesTotal: number;
  camelsConnected: number;
  camelsRequired: number;
  webWoven: boolean;
  dovesFed: boolean;
  catWatered: boolean;
  goodDeedsDone: number;
  goodDeedsTotal: number;
  reachedMedinaGate: boolean;
}

export function isHicretStageComplete(p: HicretStageProgress): boolean {
  switch (p.stage) {
    case 1:
      return p.suppliesCollected >= p.suppliesTotal && p.camelsConnected >= p.camelsRequired;
    case 2:
      return p.webWoven && p.dovesFed && p.catWatered;
    case 3:
      return p.goodDeedsDone >= p.goodDeedsTotal;
    case 4:
      return p.reachedMedinaGate;
    default:
      return false;
  }
}

/**
 * Maps standalone game folder slugs (e.g. from /oyunlar/<slug>/) to the 6 rich 3D engines + variant presets
 */
export type ResolvedWorldConfig = {
  engineId:
    | '01_hicret'
    | '02_muezza'
    | '03_kitmir'
    | '04_abdest'
    | '05_zeka'
    | '06_sartlar'
    | 'arcade_ebabil'
    | 'arcade_sahi_topu'
    | 'arcade_bedir'
    | 'arcade_uhud'
    | 'arcade_mekke_fethi'
    | 'arcade_tavaf_yardimcisi'
    | 'arcade_kizildeniz'
    | 'arcade_yunus'
    | 'arcade_medine_postacisi'
    | 'arcade_endulus'
    | 'arcade_beytulhikme'
    | 'arcade_vaha'
    | 'arcade_hezarfen'
    | 'arcade_cini_cezeri'
    | 'arcade_kedi_sudoku'
    | 'arcade_harf_bublet'
    | 'arcade_kelime_avcisi'
    | 'arcade_blok_mozaik'
    | 'tavaf_macerasi'
    | 'saglikli_kosu';
  variant?: string;
  title: string;
};

export function resolveGameSlug(slug: string): ResolvedWorldConfig {
  switch (slug) {
    case 'ebabil':
    case 'arcade_ebabil':
      return { engineId: 'arcade_ebabil', title: 'Ebabil: Kabe Muhafızları' };
    case 'sahi-topu':
    case 'arcade_sahi_topu':
      return { engineId: 'arcade_sahi_topu', title: 'Şahi Topu: İstanbul’un Fethi' };
    case 'bedir':
    case 'arcade_bedir':
      return { engineId: 'arcade_bedir', title: 'Bedir: Kum Fırtınası ve Kalkan' };
    case 'uhud':
    case 'arcade_uhud':
      return { engineId: 'arcade_uhud', title: 'Uhud: Okçular Tepesi Muhafızı' };
    case 'mekke-fethi':
    case 'arcade_mekke_fethi':
      return { engineId: 'arcade_mekke_fethi', title: 'Mekke’nin Fethi: Barış Yürüyüşü' };
    case 'tavaf-yardimcisi':
    case 'kabe-gezgin':
    case 'arcade_tavaf_yardimcisi':
      return { engineId: 'arcade_tavaf_yardimcisi', title: 'Kâbe ve Çevresi 3D Gezgin' };
    case 'kizildeniz':
    case 'arcade_kizildeniz':
      return { engineId: 'arcade_kizildeniz', title: 'Kızıldeniz Yolculuğu: Asa Mucizesi' };
    case 'yunus':
    case 'arcade_yunus':
      return { engineId: 'arcade_yunus', title: 'Yunus’un Deniz Yolculuğu' };
    case 'medine-postacisi':
    case 'arcade_medine_postacisi':
      return { engineId: 'arcade_medine_postacisi', title: 'Medine Postacısı: Zeyd' };
    case 'endulus':
    case 'arcade_endulus':
      return { engineId: 'arcade_endulus', title: 'Endülüs Kaşifleri: Simya Atölyesi' };
    case 'beytulhikme':
    case 'arcade_beytulhikme':
      return { engineId: 'arcade_beytulhikme', title: 'Beytülhikme Muhafızı' };
    case 'vaha':
    case 'arcade_vaha':
      return { engineId: 'arcade_vaha', title: 'Elif-Ba Hafıza Vahası' };
    case 'hezarfen':
    case 'arcade_hezarfen':
      return { engineId: 'arcade_hezarfen', title: 'Hezarfen’in Kanatları' };
    case 'cini-cezeri':
    case 'arcade_cini_cezeri':
      return { engineId: 'arcade_cini_cezeri', title: 'Çini Ustası & El-Cezeri Atölyesi' };
    case 'kedi-sudoku':
    case 'kedi_sudoku':
    case 'arcade_kedi_sudoku':
      return { engineId: 'arcade_kedi_sudoku', title: 'Müezzâ Kedi Sudoku' };
    case 'harf-bublet':
    case 'harf_bublet':
    case 'arcade_harf_bublet':
      return { engineId: 'arcade_harf_bublet', title: 'Harf Bublet: Elif-Ba Baloncuk' };
    case 'kelime-avcisi':
    case 'kelime_avcisi':
    case 'arcade_kelime_avcisi':
      return { engineId: 'arcade_kelime_avcisi', title: 'İyilik Kelime Bulmaca' };
    case 'blok-mozaik':
    case 'blok_mozaik':
    case 'arcade_blok_mozaik':
      return { engineId: 'arcade_blok_mozaik', title: 'Yıldız Blok Bulmaca' };
    case 'tavaf-macerasi':
    case 'tavaf_macerasi':
      return { engineId: 'tavaf_macerasi', title: 'Tavaf Macerası 3D: İlim Halkası' };
    case 'saglikli-kosu':
    case 'saglikli_kosu':
      return { engineId: 'saglikli_kosu', title: 'Sağlıklı Koşu: İyilik ve Şifa 3D' };
    case '01_hicret':
    case 'hac-macerasi':
      return {
        engineId: '01_hicret',
        variant: slug === 'hac-macerasi' ? 'hac' : 'hicret',
        title: slug === 'hac-macerasi' ? 'Kervan & Hicret 3D Macera' : 'Hicret: İyilik Kervanı 3D',
      };
    case '02_muezza':
    case 'muezza':
    case 'elifba':
    case 'harf-tanima':
    case 'hece-oyunlari':
    case 'kelime-oyunlari':
      return {
        engineId: '02_muezza',
        variant: slug,
        title: 'Müezzâ ile 3D Elif-Ba Avlusu',
      };
    case '03_kitmir':
    case 'kitmir':
    case 'dualar':
    case 'dua-oyunlari':
      return {
        engineId: '03_kitmir',
        variant: 'dualar',
        title: 'Kıtmir ile 3D Dua Vahası',
      };
    case '04_abdest':
    case 'abdest':
    case 'namaz':
    case 'oruc':
      return {
        engineId: '04_abdest',
        variant: slug,
        title:
          slug === 'namaz'
            ? '3D Şadırvan & Namaz Vakitleri'
            : slug === 'oruc'
            ? '3D Ramazan Avlusu & Oruç'
            : '3D Abdest Temizlik Avlusu',
      };
    case '05_zeka':
      return {
        engineId: '05_zeka',
        variant: 'hafiza',
        title: '3D Zekâ & İslami Hafıza Tapınağı',
      };
    case '06_sartlar':
    case 'islamin-sartlari':
    case 'imanin-sartlari':
      return {
        engineId: '06_sartlar',
        variant: slug,
        title: '3D İslam & İman Şartları Bahçesi',
      };
    default:
      return {
        engineId: '01_hicret',
        variant: 'hicret',
        title: 'Hicret: İyilik Kervanı 3D',
      };
  }
}

/**
 * Projects screen-aligned input (moveX: right, moveZ: up) into world XZ coordinates
 * relative to Babylon ArcRotateCamera horizontal alpha angle, so Up Arrow / W always
 * walks into the screen regardless of camera orbit angle.
 */
export function projectInputToWorldXZ(
  moveX: number,
  moveZ: number,
  cameraAlpha: number
): Vec2 {
  if (Math.abs(moveX) < 0.001 && Math.abs(moveZ) < 0.001) {
    return { x: 0, z: 0 };
  }
  const fwdX = -Math.cos(cameraAlpha);
  const fwdZ = -Math.sin(cameraAlpha);
  // In Babylon left-handed XZ plane, screen-right relative to (fwdX, fwdZ) is (fwdZ, -fwdX)
  const rightX = fwdZ;
  const rightZ = -fwdX;

  let wx = rightX * moveX + fwdX * moveZ;
  let wz = rightZ * moveX + fwdZ * moveZ;
  const len = Math.sqrt(wx * wx + wz * wz);
  if (len > 1) {
    wx /= len;
    wz /= len;
  }
  return { x: wx, z: wz };
}

/**
 * Computes yaw and distance from player to an objective target in XZ plane.
 */
export function computeCompassYaw(
  from: Vec2,
  to: Vec2
): { yaw: number; distance: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return {
    yaw: Math.atan2(dx, dz),
    distance: Math.sqrt(dx * dx + dz * dz),
  };
}

/**
 * Wrap-around index navigation for arrow keys in game menus & pause/victory overlays.
 */
export function cycleMenuIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return ((current + delta) % total + total) % total;
}

/**
 * Kid-friendly gentle knockback along Z when spotted in Hicret Stage 2
 * instead of punishing full-stage resets.
 */
export function computeGentleKnockbackZ(
  currentZ: number,
  minStageZ: number = -18.0,
  stepBack: number = 3.2
): number {
  return Math.max(minStageZ, currentZ - stepBack);
}

/**
 * Parabolic bounce height for playful 3D trampoline/cushion jumps.
 */
export function computeJumpArcY(
  remainingTime: number,
  totalDuration: number = 0.7,
  peakHeight: number = 2.6
): number {
  if (remainingTime <= 0 || totalDuration <= 0) return 0;
  const t = Math.max(0, Math.min(1, 1 - remainingTime / totalDuration));
  return 4 * peakHeight * t * (1 - t);
}

/**
 * Shortest-arc smooth angular damping in radians so characters & companions turn naturally.
 */
export function dampAngleYaw(
  currentYaw: number,
  targetYaw: number,
  rate: number,
  dt: number
): number {
  let diff = ((targetYaw - currentYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return currentYaw + diff * dampFactor(rate, dt);
}

/**
 * Cat Idle Orbit Behavior: When owner stops moving, Müezzâ gently circles/orbits
 * around her owner, facing along the tangent direction with smooth trot motion.
 */
export function computeCatIdleOrbit(
  ownerPos: Vec2,
  currentAngle: number,
  orbitRadius: number,
  orbitSpeedRadPerSec: number,
  dt: number
): { x: number; z: number; yaw: number; nextAngle: number } {
  const nextAngle = currentAngle + orbitSpeedRadPerSec * dt;
  const x = ownerPos.x + Math.cos(nextAngle) * orbitRadius;
  const z = ownerPos.z + Math.sin(nextAngle) * orbitRadius;
  // Tangent vector d/dAngle (cos, sin) = (-sin, cos)
  const dir = orbitSpeedRadPerSec >= 0 ? 1 : -1;
  const tx = -Math.sin(nextAngle) * dir;
  const tz = Math.cos(nextAngle) * dir;
  return {
    x,
    z,
    yaw: Math.atan2(tx, tz),
    nextAngle,
  };
}

/**
 * Dog Idle Patrol Behavior: When owner stops moving, Kıtmir playfully runs back-and-forth
 * left-and-right around the owner's side/front while wagging his tail.
 */
export function computeDogIdlePatrol(
  ownerPos: Vec2,
  ownerYaw: number,
  phase: number,
  lateralAmplitude: number = 2.35,
  forwardOffset: number = 1.45
): { x: number; z: number; yaw: number } {
  const rightX = Math.cos(ownerYaw);
  const rightZ = -Math.sin(ownerYaw);
  const fwdX = Math.sin(ownerYaw);
  const fwdZ = Math.cos(ownerYaw);

  const lateral = Math.sin(phase) * lateralAmplitude;
  const lateralVel = Math.cos(phase) * lateralAmplitude;

  const x = ownerPos.x + rightX * lateral + fwdX * forwardOffset;
  const z = ownerPos.z + rightZ * lateral + fwdZ * forwardOffset;

  const vx = rightX * lateralVel;
  const vz = rightZ * lateralVel;
  const speedSq = vx * vx + vz * vz;

  return {
    x,
    z,
    yaw: speedSq > 0.0001 ? Math.atan2(vx, vz) : ownerYaw,
  };
}

/**
 * Intersects a 3D picking ray with the horizontal ground plane (y = 0).
 * Clamps world XZ within arena bounds so ground clicks always map cleanly.
 */
export function raycastGroundPlaneXZ(
  rayOrigin: { x: number; y: number; z: number },
  rayDir: { x: number; y: number; z: number },
  maxBound: number = 44
): Vec2 | null {
  if (!Number.isFinite(rayOrigin.y) || !Number.isFinite(rayDir.y)) return null;
  if (Math.abs(rayDir.y) < 0.0001) return null;
  const t = -rayOrigin.y / rayDir.y;
  if (!Number.isFinite(t) || t <= 0) return null;
  const x = rayOrigin.x + rayDir.x * t;
  const z = rayOrigin.z + rayDir.z * t;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return {
    x: Math.max(-maxBound, Math.min(maxBound, x)),
    z: Math.max(-maxBound, Math.min(maxBound, z)),
  };
}

/**
 * Computes unit world XZ direction toward a clicked destination marker
 * and reports arrival once within `arrivalRadius`.
 */
export function stepClickToMoveXZ(
  playerPos: Vec2,
  targetPos: Vec2 | null,
  arrivalRadius: number = 0.55
): { moveX: number; moveZ: number; arrived: boolean } {
  if (!targetPos) return { moveX: 0, moveZ: 0, arrived: false };
  const dx = targetPos.x - playerPos.x;
  const dz = targetPos.z - playerPos.z;
  const dist = Math.hypot(dx, dz);
  if (!Number.isFinite(dist) || dist <= arrivalRadius) {
    return { moveX: 0, moveZ: 0, arrived: true };
  }
  return {
    moveX: dx / dist,
    moveZ: dz / dist,
    arrived: false,
  };
}
