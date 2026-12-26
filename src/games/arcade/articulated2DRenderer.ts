import { QualityPhysicsProfile, getActiveQualityProfile } from '../../engine/qualitySettingsLogic';

export type ArticulatedPropKind2D =
  | 'none'
  | 'staff'
  | 'scroll'
  | 'shield'
  | 'lantern'
  | 'wings'
  | 'flag';

export interface ArticulatedPerson2DParams {
  x: number;
  y: number; // ground/foot contact Y
  facing?: 1 | -1;
  walkPhase: number;
  speedNorm: number; // 0..1
  grounded?: boolean;
  vy?: number;
  squashY?: number; // spring squash factor (~1.0)
  lean?: number; // extra body tilt rad
  scale?: number;
  robeColor?: string;
  cloakColor?: string;
  sashColor?: string;
  turbanColor?: string;
  skinColor?: string;
  prop?: ArticulatedPropKind2D;
  propPulse?: number;
  auraColor?: string | null;
  quality?: QualityPhysicsProfile;
}

function drawCapsuleBone(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string,
  outline?: string
) {
  ctx.lineCap = 'round';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width + 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * Multi-jointed 2D side-view human character (Hip->Knee->Ankle, Waist->Torso->Neck->Head,
 * Shoulder->Elbow->Wrist + Cloak + Props) dynamically scaled by Quality level 1..5.
 */
export function drawArticulatedPerson2D(
  ctx: CanvasRenderingContext2D,
  p: ArticulatedPerson2DParams
) {
  const qp = p.quality ?? getActiveQualityProfile();
  const facing = p.facing ?? 1;
  const scale = p.scale ?? 1;
  const speed = Math.max(0, Math.min(1.3, p.speedNorm));
  const grounded = p.grounded ?? true;
  const vy = p.vy ?? 0;
  const squashY = p.squashY ?? 1;
  const stretchX = 1 / Math.max(0.75, Math.min(1.25, squashY));

  const robe = p.robeColor ?? '#286452';
  const cloak = p.cloakColor ?? '#377C68';
  const sash = p.sashColor ?? '#D8BA6A';
  const turban = p.turbanColor ?? '#F3ECE0';
  const skin = p.skinColor ?? '#DFBE9D';

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(facing * scale * stretchX, scale * squashY);

  if (p.auraColor) {
    ctx.fillStyle = p.auraColor;
    ctx.beginPath();
    ctx.arc(0, -28, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft contact shadow on ground when grounded
  if (grounded) {
    ctx.fillStyle = 'rgba(18, 24, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Airborne wings (e.g. Hezarfen wooden glider rig behind torso)
  if (p.prop === 'wings') {
    const flap = Math.sin(p.walkPhase * 1.4) * (grounded ? 3 : 8);
    const wingSegs = qp.enableElbowKneeFlex ? 2 : 1;
    ctx.fillStyle = '#C98E46';
    ctx.strokeStyle = '#6D451B';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -28);
      if (wingSegs === 2) {
        ctx.lineTo(side * 22, -36 - flap * 0.5);
        ctx.lineTo(side * 44, -26 - flap);
        ctx.lineTo(side * 24, -17 - flap * 0.3);
      } else {
        ctx.lineTo(side * 38, -28 - flap);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  const stride = grounded ? Math.sin(p.walkPhase) * (0.1 + 0.62 * speed) : vy < 0 ? 0.55 : -0.35;
  const kneeL = qp.enableElbowKneeFlex
    ? grounded
      ? Math.max(0.08, -Math.cos(p.walkPhase) * 0.68 * speed)
      : 0.72
    : 0;
  const kneeR = qp.enableElbowKneeFlex
    ? grounded
      ? Math.max(0.08, Math.cos(p.walkPhase) * 0.68 * speed)
      : 0.48
    : 0;

  const legHipY = -18;
  const thighLen = 10;
  const shinLen = 9.5;

  const drawLeg = (hipAngle: number, kneeBend: number, isBack: boolean) => {
    const colThigh = isBack ? '#2B3646' : '#3B4A5E';
    const colShin = isBack ? '#242D3B' : '#334052';
    const kx = Math.sin(hipAngle) * thighLen;
    const ky = legHipY + Math.cos(hipAngle) * thighLen;
    const shinAngle = hipAngle - kneeBend;
    const fx = kx + Math.sin(shinAngle) * shinLen;
    const fy = ky + Math.cos(shinAngle) * shinLen;
    drawCapsuleBone(ctx, 0, legHipY, kx, ky, 6.2, colThigh);
    drawCapsuleBone(ctx, kx, ky, fx, fy, 5.2, colShin);

    // Articulated ankle boot tilt
    const ankleTilt = qp.enableMicroFootAnkleWave ? shinAngle * 0.55 : 0;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(ankleTilt);
    ctx.fillStyle = isBack ? '#4F3524' : '#6C4A32';
    ctx.beginPath();
    ctx.roundRect(-3, -2.5, 9.5, 4.8, 2.2);
    ctx.fill();
    ctx.restore();
  };

  // Back leg & back arm first
  drawLeg(-stride, kneeR, true);

  const torsoTilt =
    (qp.enableSpineNeckTwist ? speed * 0.14 + Math.sin(p.walkPhase * 2) * 0.03 * speed : speed * 0.08) +
    (p.lean ?? 0);
  const bobY = grounded ? Math.abs(Math.sin(p.walkPhase * 2)) * 2.4 * speed : 0;

  ctx.save();
  ctx.translate(0, legHipY - bobY);
  ctx.rotate(torsoTilt);

  // Flowing cloak / sash wave behind back
  if (qp.enableSecondaryClothSpring) {
    const wave = Math.sin(p.walkPhase * 1.8) * (2.5 + 3.5 * speed);
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.quadraticCurveTo(-14 - speed * 8, -7 + wave * 0.4, -12 - speed * 11, 6 + wave);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Back Arm (Shoulder -> Elbow -> Forearm)
  const shoulderY = -17;
  const armBase = grounded ? -stride * 0.78 : -0.45;
  const elbowBendBack = qp.enableElbowKneeFlex ? 0.42 + Math.max(0, -armBase) * 0.45 : 0;
  const bEx = Math.sin(armBase) * 9;
  const bEy = shoulderY + Math.cos(armBase) * 9;
  const bHx = bEx + Math.sin(armBase + elbowBendBack) * 8.5;
  const bHy = bEy + Math.cos(armBase + elbowBendBack) * 8.5;
  drawCapsuleBone(ctx, -2, shoulderY, bEx, bEy, 5.2, robe);
  drawCapsuleBone(ctx, bEx, bEy, bHx, bHy, 4.4, robe);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(bHx, bHy, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Tunic / Torso with sash
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.roundRect(-8.5, -21, 17, 23, 6);
  ctx.fill();
  ctx.fillStyle = sash;
  ctx.fillRect(-8.5, -5, 17, 4.5);

  // Neck + Head + Turban (stabilized against torso bob)
  const neckAngle = qp.enableSpineNeckTwist ? -torsoTilt * 0.45 : 0;
  ctx.save();
  ctx.translate(0, -22);
  ctx.rotate(neckAngle);
  ctx.fillStyle = skin;
  ctx.fillRect(-3, -3, 6, 4);
  ctx.beginPath();
  ctx.arc(0, -9, 8.2, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(3.6, -9.8, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Soft pastel turban/headwear
  ctx.fillStyle = turban;
  ctx.beginPath();
  ctx.ellipse(-0.5, -15, 9.2, 5.4, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sash;
  ctx.fillRect(-7.5, -13.5, 14.5, 2.4);
  ctx.restore();

  // Front Arm (holding staff/scroll/lantern/shield if requested)
  let fAngle = grounded ? stride * 0.78 : 0.35;
  if (p.prop === 'staff' || p.prop === 'lantern' || p.prop === 'flag') fAngle = 0.68 + Math.sin(p.walkPhase) * 0.14;
  if (p.prop === 'shield') fAngle = 0.85;
  const fElbowBend = qp.enableElbowKneeFlex ? 0.55 + Math.max(0, fAngle) * 0.35 : 0;
  const fEx = 2 + Math.sin(fAngle) * 9;
  const fEy = shoulderY + Math.cos(fAngle) * 9;
  const fHx = fEx + Math.sin(fAngle + fElbowBend) * 8.5;
  const fHy = fEy + Math.cos(fAngle + fElbowBend) * 8.5;
  drawCapsuleBone(ctx, 2, shoulderY, fEx, fEy, 5.4, cloak);
  drawCapsuleBone(ctx, fEx, fEy, fHx, fHy, 4.6, cloak);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(fHx, fHy, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Attached 2D Prop
  if (p.prop === 'staff') {
    ctx.strokeStyle = '#8F5B32';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(fHx + 2, fHy - 20);
    ctx.lineTo(fHx + 2, fHy + 22);
    ctx.stroke();
    ctx.fillStyle = '#F6D87B';
    ctx.beginPath();
    ctx.arc(fHx + 2, fHy - 21, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.prop === 'scroll') {
    ctx.fillStyle = '#F7EFE0';
    ctx.strokeStyle = '#C9963A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(fHx - 2, fHy - 6, 11, 8, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (p.prop === 'flag') {
    ctx.strokeStyle = '#78502B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fHx + 1, fHy + 10);
    ctx.lineTo(fHx + 1, fHy - 26);
    ctx.stroke();
    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.moveTo(fHx + 1, fHy - 26);
    ctx.lineTo(fHx + 18, fHy - 20 + Math.sin(p.walkPhase * 2) * 2.5);
    ctx.lineTo(fHx + 1, fHy - 13);
    ctx.closePath();
    ctx.fill();
  } else if (p.prop === 'lantern') {
    ctx.fillStyle = '#E8BE5E';
    ctx.beginPath();
    ctx.roundRect(fHx - 3, fHy + 1, 7, 10, 2);
    ctx.fill();
  } else if (p.prop === 'shield') {
    ctx.fillStyle = p.propPulse ? '#F3DA78' : '#C8A352';
    ctx.strokeStyle = '#FAF5E8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(fHx + 4, fHy - 2, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // torso
  // Front leg on top
  drawLeg(stride, kneeL, false);
  ctx.restore();
}

/**
 * Top-down / 2.5D articulated explorer (for Beytülhikme, Endülüs, Mekke-Fetih, Tavaf Yardımcısı)
 */
export function drawArticulatedExplorerTopDown2D(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    headingRad: number;
    walkPhase: number;
    speedNorm: number;
    robeColor?: string;
    turbanColor?: string;
    accentColor?: string;
    prop?: 'lantern' | 'compass' | 'flag' | 'sun' | 'water' | 'none';
    auraColor?: string | null;
    radiusScale?: number;
    quality?: QualityPhysicsProfile;
  }
) {
  const qp = opts.quality ?? getActiveQualityProfile();
  const speed = Math.max(0, Math.min(1, opts.speedNorm));
  const robe = opts.robeColor ?? '#286452';
  const turban = opts.turbanColor ?? '#F3ECE0';
  const accent = opts.accentColor ?? '#D8BA6A';
  const sc = opts.radiusScale ?? 1;

  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.scale(sc, sc);

  if (opts.auraColor) {
    ctx.fillStyle = opts.auraColor;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(opts.headingRad);

  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-2, 3, 18, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trailing sash behind shoulders
  if (qp.enableSecondaryClothSpring) {
    const tailWave = Math.sin(opts.walkPhase * 1.9) * (3 + 4 * speed);
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.quadraticCurveTo(-18 - speed * 6, tailWave, -15 - speed * 8, 5 + tailWave * 0.5);
    ctx.lineTo(-4, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Alternating Striding Boots peeking under robe
  const step = Math.sin(opts.walkPhase) * 6.5 * speed;
  ctx.fillStyle = '#4F3524';
  ctx.beginPath();
  ctx.ellipse(5 + step, -7, 5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(5 - step, 7, 5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Articulated Upper + Forearms swinging smoothly
  const armSwing = Math.sin(opts.walkPhase) * 7 * speed;
  const elbowBend = qp.enableElbowKneeFlex ? 4.5 : 0;
  drawCapsuleBone(ctx, 0, -11, 6 - armSwing * 0.4, -15, 5, robe);
  drawCapsuleBone(ctx, 6 - armSwing * 0.4, -15, 13 - armSwing + elbowBend * 0.3, -11, 4.2, '#DFBE9D');

  drawCapsuleBone(ctx, 0, 11, 6 + armSwing * 0.4, 15, 5, robe);
  drawCapsuleBone(ctx, 6 + armSwing * 0.4, 15, 14 + armSwing * 0.6, 10, 4.2, '#DFBE9D');

  // Torso Shoulders (subtle torso twist)
  const twist = qp.enableSpineNeckTwist ? Math.sin(opts.walkPhase) * 0.14 * speed : 0;
  ctx.save();
  ctx.rotate(twist);
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Head + Turban facing forward (+X)
  ctx.fillStyle = '#DFBE9D';
  ctx.beginPath();
  ctx.arc(3, 0, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = turban;
  ctx.beginPath();
  ctx.arc(1.5, 0, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(1.5, 0, 5.2, 0, Math.PI * 2);
  ctx.stroke();

  // Held Prop in front hand
  if (opts.prop === 'lantern') {
    ctx.fillStyle = '#F6D87B';
    ctx.beginPath();
    ctx.arc(16, 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.prop === 'compass') {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(15, 10, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.prop === 'flag') {
    ctx.fillStyle = '#FAF5E8';
    ctx.fillRect(12, 8, 9, 6);
  } else if (opts.prop === 'sun') {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(15, 9, 4.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.prop === 'water') {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(15, 9, 4.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Multi-jointed Ebabil Bird with 2-segment wing flexion & articulated tail feathers
 */
export function drawArticulatedBird2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  scale = 1,
  isGolden = false,
  bankAngle = 0,
  quality?: QualityPhysicsProfile
) {
  const qp = quality ?? getActiveQualityProfile();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bankAngle);
  ctx.scale(scale, scale);

  const flapA = Math.sin(t * 15);
  const flap = flapA * 9;
  const wristLag = qp.enableElbowKneeFlex ? Math.sin(t * 15 - 0.65) * 8 : flap * 0.7;

  if (isGolden) {
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(246, 210, 106, 0.30)';
    ctx.fill();
  }

  // Tail feathers (spreads wider at high quality)
  const tailSpread = qp.enableSecondaryClothSpring ? 7.5 : 5.5;
  ctx.fillStyle = isGolden ? '#C8852B' : '#253142';
  ctx.beginPath();
  ctx.moveTo(-tailSpread, 11);
  ctx.lineTo(0, 25);
  ctx.lineTo(tailSpread, 11);
  ctx.closePath();
  ctx.fill();

  // Articulated 2-joint wings (Shoulder -> Elbow/Wrist -> Primary Feathers)
  for (const side of [-1, 1]) {
    const sx = side * 5;
    const sy = -2;
    const wx = side * 18;
    const wy = 4 - flap * 0.55;
    const tx = side * 32;
    const ty = -4 - wristLag * 0.95;

    ctx.fillStyle = isGolden ? '#F2D679' : '#314054';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy - 4);
    ctx.lineTo(tx, ty);
    ctx.quadraticCurveTo(wx, wy + 7, sx, sy + 5);
    ctx.closePath();
    ctx.fill();

    if (qp.enableElbowKneeFlex) {
      ctx.strokeStyle = isGolden ? '#D4A138' : '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(wx, wy - 2);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }

  // Sleek body + cream chest
  ctx.fillStyle = isGolden ? '#E09D35' : '#1F2A3A';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F5EFE3';
  ctx.beginPath();
  ctx.ellipse(0, 2, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beak & expressive eyes
  ctx.fillStyle = '#EAB348';
  ctx.beginPath();
  ctx.moveTo(-3.5, -13);
  ctx.lineTo(3.5, -13);
  ctx.lineTo(0, -21);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-4, -8, 2.2, 0, Math.PI * 2);
  ctx.arc(4, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(-4, -8.5, 1, 0, Math.PI * 2);
  ctx.arc(4, -8.5, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Multi-jointed Descending Elephant for EbabilGame (knee joints + ear flap + 3-segment trunk)
 */
export function drawArticulatedElephant2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wobble: number,
  scale: number,
  hp: number,
  maxHp: number,
  quality?: QualityPhysicsProfile
) {
  const qp = quality ?? getActiveQualityProfile();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const stepL = Math.sin(wobble * 1.4) * 5;
  const stepR = -stepL;
  const kneeL = qp.enableElbowKneeFlex ? Math.max(0, Math.cos(wobble * 1.4) * 4) : 0;
  const kneeR = qp.enableElbowKneeFlex ? Math.max(0, -Math.cos(wobble * 1.4) * 4) : 0;
  const earFlap = qp.enableSecondaryClothSpring ? Math.sin(wobble * 1.6) * 0.14 : 0;
  const trunkSway = Math.sin(wobble * 1.1) * 7;

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 26, 36, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 29, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back articulated legs
  drawCapsuleBone(ctx, -15, 8, -17, 18 + stepR * 0.4, 9.5, '#59677A');
  drawCapsuleBone(ctx, -17, 18 + stepR * 0.4, -15, 26 + stepR * 0.6 - kneeR * 0.4, 9, '#495668');
  drawCapsuleBone(ctx, 15, 8, 17, 18 + stepL * 0.4, 9.5, '#59677A');
  drawCapsuleBone(ctx, 17, 18 + stepL * 0.4, 15, 26 + stepL * 0.6 - kneeL * 0.4, 9, '#495668');

  // Tail
  ctx.strokeStyle = '#495668';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.quadraticCurveTo(27, -22 + trunkSway * 0.3, 25, -28);
  ctx.stroke();

  // Flapping Ears
  ctx.fillStyle = '#738296';
  ctx.beginPath();
  ctx.ellipse(-25, 2, 13, 18, -0.25 + earFlap, 0, Math.PI * 2);
  ctx.ellipse(25, 2, 13, 18, 0.25 - earFlap, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D6DEE8';
  ctx.beginPath();
  ctx.ellipse(-24, 3, 7, 11, -0.25 + earFlap, 0, Math.PI * 2);
  ctx.ellipse(24, 3, 7, 11, 0.25 - earFlap, 0, Math.PI * 2);
  ctx.fill();

  // Rounded body
  ctx.fillStyle = '#718093';
  ctx.beginPath();
  ctx.ellipse(0, -2, 23, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#455264';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Front Articulated Legs + Knee Joints + Toenails
  drawCapsuleBone(ctx, -11, 10, -12, 20 + stepL * 0.5, 11, '#718093');
  drawCapsuleBone(ctx, -12, 20 + stepL * 0.5, -11, 28 + stepL - kneeL * 0.5, 10.5, '#647387');
  drawCapsuleBone(ctx, 11, 10, 12, 20 + stepR * 0.5, 11, '#718093');
  drawCapsuleBone(ctx, 12, 20 + stepR * 0.5, 11, 28 + stepR - kneeR * 0.5, 10.5, '#647387');
  ctx.fillStyle = '#E8EEF5';
  ctx.fillRect(-14, 27 + stepL - kneeL * 0.5, 3, 3);
  ctx.fillRect(-9, 27 + stepL - kneeL * 0.5, 3, 3);
  ctx.fillRect(8, 27 + stepR - kneeR * 0.5, 3, 3);
  ctx.fillRect(13, 27 + stepR - kneeR * 0.5, 3, 3);

  // Ornate Matte Howdah Saddle
  ctx.fillStyle = '#B84A44';
  ctx.beginPath();
  ctx.roundRect(-14, -27, 28, 15, 5);
  ctx.fill();
  ctx.strokeStyle = '#E5BE5C';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#F2DA82';
  ctx.fillRect(-10, -22, 20, 4);

  // Head
  ctx.fillStyle = '#8090A5';
  ctx.beginPath();
  ctx.arc(0, 6, 16, 0, Math.PI * 2);
  ctx.fill();

  // Ivory Tusks
  ctx.strokeStyle = '#FAF5E4';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 13);
  ctx.quadraticCurveTo(-16, 24, -10, 29);
  ctx.moveTo(9, 13);
  ctx.quadraticCurveTo(16, 24, 10, 29);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-7, 4, 3.2, 0, Math.PI * 2);
  ctx.arc(7, 4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(-7, 4.5, 1.7, 0, Math.PI * 2);
  ctx.arc(7, 4.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // 3-Segment Articulated Curving Trunk
  const seg1X = trunkSway * 0.35;
  const seg2X = trunkSway * 0.78;
  const seg3X = trunkSway * 1.15;
  drawCapsuleBone(ctx, 0, 10, seg1X, 19, 8, '#718093');
  drawCapsuleBone(ctx, seg1X, 19, seg2X, 27, 6.8, '#657588');
  if (qp.enableSpineNeckTwist) {
    drawCapsuleBone(ctx, seg2X, 27, seg3X, 34, 5.5, '#59697B');
  }

  if (maxHp > 1) {
    for (let h = 0; h < maxHp; h++) {
      ctx.fillStyle = h < hp ? '#ECC65B' : 'rgba(15,23,42,0.45)';
      ctx.fillRect(-12 + h * 9, -34, 7, 4);
    }
  }
  ctx.restore();
}

/**
 * Multi-segment articulated Fish for YunusDenizGame
 */
export function drawArticulatedFish2D(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    elapsed: number;
    shieldCount: number;
    quality?: QualityPhysicsProfile;
  }
) {
  const qp = opts.quality ?? getActiveQualityProfile();
  const segCount = Math.max(2, Math.min(5, Math.ceil(qp.jointSegments * 0.7)));
  const speed = Math.hypot(opts.vx, opts.vy);
  const swimTilt = Math.max(-0.35, Math.min(0.35, opts.vy / 480));
  const wagFreq = 10 + Math.min(8, speed * 0.025);

  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.rotate(swimTilt);

  if (opts.shieldCount > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(248, 224, 118, 0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(248, 224, 118, 0.14)';
    ctx.fill();
  }

  // Draw articulated spine segments back-to-front
  let prevX = -18;
  let prevY = 0;
  for (let s = segCount; s >= 1; s--) {
    const tNorm = s / segCount;
    const offX = 14 - tNorm * 32;
    const waveY = Math.sin(opts.elapsed * wagFreq - tNorm * 2.2) * (tNorm * 6.5);
    const rx = 18 - tNorm * 7;
    const ry = 13.5 - tNorm * 6.5;
    ctx.fillStyle = s % 2 === 0 ? '#54B6E8' : '#3C9ED6';
    ctx.beginPath();
    ctx.ellipse(offX, waveY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    prevX = offX;
    prevY = waveY;
  }

  // Articulated caudal tail fin
  const tailWag = Math.sin(opts.elapsed * wagFreq - 2.8) * 7.5;
  ctx.fillStyle = '#EAA73D';
  ctx.beginPath();
  ctx.moveTo(prevX - 2, prevY);
  ctx.lineTo(prevX - 16, prevY - 12 + tailWag);
  ctx.lineTo(prevX - 11, prevY + tailWag * 0.5);
  ctx.lineTo(prevX - 16, prevY + 12 + tailWag);
  ctx.closePath();
  ctx.fill();

  // Pectoral side fin
  if (qp.enableElbowKneeFlex) {
    const finWave = Math.sin(opts.elapsed * 9) * 0.25;
    ctx.save();
    ctx.translate(2, 6);
    ctx.rotate(finWave);
    ctx.fillStyle = '#F2CF6B';
    ctx.beginPath();
    ctx.ellipse(-3, 5, 7, 3.8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Head + gold band + joyful eye
  ctx.fillStyle = '#F4D873';
  ctx.fillRect(-3, -11, 6, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(11, -3, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(12, -3, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Multi-jointed Bowman for UhudGame aiming along target elevation angle
 */
export function drawArticulatedArcher2D(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    aimRad: number;
    walkPhase: number;
    speedNorm: number;
    drawPull: number; // 0..1 bow draw tension
    quality?: QualityPhysicsProfile;
  }
) {
  const qp = opts.quality ?? getActiveQualityProfile();
  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Stance legs with knee bends
  const s = Math.sin(opts.walkPhase) * 0.45 * opts.speedNorm;
  drawCapsuleBone(ctx, -5, -16, -8 + s * 6, -7, 5.5, '#2E3B4E');
  drawCapsuleBone(ctx, -8 + s * 6, -7, -9 + s * 9, 0, 5, '#232D3C');
  drawCapsuleBone(ctx, 5, -16, 8 - s * 6, -7, 5.5, '#3A4A60');
  drawCapsuleBone(ctx, 8 - s * 6, -7, 9 - s * 9, 0, 5, '#2F3C4F');

  // Tunic + sash
  ctx.fillStyle = '#255D4A';
  ctx.beginPath();
  ctx.roundRect(-10, -40, 20, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#D8BA6A';
  ctx.fillRect(-10, -22, 20, 4.5);

  // Head + Turban
  ctx.fillStyle = '#DFBE9D';
  ctx.beginPath();
  ctx.arc(0, -48, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F3ECE0';
  ctx.beginPath();
  ctx.ellipse(0, -54, 10, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Articulated aiming shoulder -> bow arm -> flexing bow + drawing elbow
  ctx.save();
  ctx.translate(2, -33);
  ctx.rotate(opts.aimRad);
  drawCapsuleBone(ctx, 0, 0, 12, 0, 5, '#2E7059');
  drawCapsuleBone(ctx, 12, 0, 22, 0, 4.5, '#DFBE9D');

  // Bow & string tension
  const flex = qp.enableSecondaryClothSpring ? opts.drawPull * 3.5 : 0;
  ctx.strokeStyle = '#C9893B';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(16 - flex * 0.4, 0, 16, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  const pullBack = 6 + opts.drawPull * 9;
  ctx.strokeStyle = '#EFE9DC';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(16, -15);
  ctx.lineTo(16 - pullBack, 0);
  ctx.lineTo(16, 15);
  ctx.stroke();

  // Drawing rear arm with elbow joint
  if (qp.enableElbowKneeFlex) {
    drawCapsuleBone(ctx, -2, -2, 4, -8, 4.6, '#255D4A');
    drawCapsuleBone(ctx, 4, -8, 16 - pullBack, 0, 4.2, '#DFBE9D');
  }
  ctx.restore();

  ctx.restore();
}
