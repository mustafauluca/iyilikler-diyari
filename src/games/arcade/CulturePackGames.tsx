import React from 'react';
import { ArcadeCanvasShell, ArcadeGameController } from './ArcadeCanvasShell';
import { LevelDifficultyProfile } from '../../engine/levelProgressionLogic';
import { computeMouseSteerVector } from '../../engine/hybridInputLogic';
import {
  GearSizeId,
  SequenceToken,
  SymmetrySymbolId,
  countConnectedGears,
  countSymmetrySolved,
  createGearPuzzle,
  createSequencePuzzle,
  createSymmetryPuzzle,
  getChiniStageKind,
  isGearPuzzleSolved,
  isSymmetryCellCorrect,
  isSymmetrySolved,
} from '../../engine/chiniPuzzleLogic';
import {
  ElifBaMemoryCard,
  MedinePlatformWorld,
  checkPlayerHitFromBelow,
  createElifBaMemoryDeck,
  createMedinePlatformWorld,
  getElifBaStageGrid,
} from '../../engine/arcadeUpgradesLogic';
import { getActiveQualityProfile, stepSpring1D } from '../../engine/qualitySettingsLogic';
import { drawArticulatedExplorerTopDown2D, drawArticulatedPerson2D } from './articulated2DRenderer';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';

interface ArcadeProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

/* ============================================================================
 * 9. MEDİNE POSTACISI: ZEYD (Subway Surfers Tarzı 3 Şerit Koşu & Teslimat)
 * ============================================================================ */
function createMedinePostacisiController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let world: MedinePlatformWorld = createMedinePlatformWorld(level, difficulty.goalScale, difficulty.speedScale);
  let px = 110;
  let py = world.groundY;
  let vx = 0;
  let vy = 0;
  let facing: 1 | -1 = 1;
  let grounded = true;
  let camX = 0;
  let invuln = 0;
  let salamTimer = 0;
  let delivered = 0;
  let walkPhase = 0;
  let speedNorm = 0;
  let squashSpring = { value: 1, velocity: 0 };
  let finished = false;
  let popups: Array<{ x: number; y: number; text: string; color: string; life: number }> = [];

  const addPopup = (x: number, y: number, text: string, color: string) => {
    popups.push({ x, y, text, color, life: 1.05 });
  };

  const reset = () => {
    world = createMedinePlatformWorld(level, difficulty.goalScale, difficulty.speedScale);
    px = 110;
    py = world.groundY;
    vx = 0;
    vy = 0;
    facing = 1;
    grounded = true;
    camX = 0;
    invuln = 0;
    salamTimer = 0;
    delivered = 0;
    walkPhase = 0;
    speedNorm = 0;
    squashSpring = { value: 1, velocity: 0 };
    finished = false;
    popups = [];
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      tick.setObjective(
        `Sv.${level}/10 · Evlere Zıplayıp Vurarak Teslimat: ${delivered}/${world.targetDeliveries}`
      );

      if (dt > 0) {
        if (invuln > 0) invuln -= dt;
        if (salamTimer > 0) salamTimer -= dt;

        let moveX = input.moveX;
        if (Math.abs(moveX) < 0.06 && input.pointerWorld.hoverActive) {
          const worldPtrX = camX + input.pointerWorld.x;
          const mv = computeMouseSteerVector(worldPtrX, py, px, py, 20, 120);
          moveX = mv.x;
        }
        if (Math.abs(moveX) > 0.08) facing = moveX > 0 ? 1 : -1;

        const maxMoveSpd = (salamTimer > 0 ? 355 : 290) * Math.min(1.25, 0.85 + difficulty.speedScale * 0.25);
        vx = moveX * maxMoveSpd;
        px = Math.max(40, Math.min(world.worldWidth - 60, px + vx * dt));

        // Mario jump via Action button, click, or Up input
        const wantJump = input.consumeAction() || input.pointerWorld.justClicked || input.moveY < -0.58;
        if (wantJump && grounded) {
          vy = -565;
          grounded = false;
          arcadeSfx.playJump();
        }

        // Special Power: Selamun Aleyküm Aura
        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          salamTimer = 4.5;
          tick.setHealth(Math.min(100, tick.getHealth() + 30));
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🌟 Selamun Aleyküm! Hızlandın ve yakındaki evlere emanet ulaştı!');
          for (const h of world.houses) {
            if (!h.delivered && Math.abs(h.x + h.w / 2 - px) < 340) {
              h.delivered = true;
              delivered += 1;
              tick.addScore(75);
              addPopup(h.x + h.w / 2, h.y - 16, '📜 Teslim!', '#22C55E');
            }
          }
        }

        // Gravity & Platform Collision
        const prevY = py;
        const wasGrounded = grounded;
        vy += 1260 * dt;
        py += vy * dt;
        grounded = false;

        if (py >= world.groundY) {
          py = world.groundY;
          vy = 0;
          grounded = true;
        }

        // Land on brick/wood platforms
        for (const p of world.platforms) {
          if (
            vy >= 0 &&
            prevY <= p.y + 10 &&
            py >= p.y &&
            px + 16 > p.x &&
            px - 16 < p.x + p.w
          ) {
            py = p.y;
            vy = 0;
            grounded = true;
          }
        }

        if (!wasGrounded && grounded) {
          squashSpring.velocity = -3.8;
        }
        const qpZeyd = getActiveQualityProfile();
        stepSpring1D(
          squashSpring,
          1,
          qpZeyd.springStiffness,
          qpZeyd.springDamping,
          dt,
          qpZeyd.physicsSubsteps
        );
        speedNorm = Math.min(1, Math.abs(vx) / Math.max(1, maxMoveSpd));
        walkPhase += dt * (2 + speedNorm * 12);

        const playerTopY = py - 46;

        // Bump '?' Question Blocks from below!
        for (const qb of world.qBlocks) {
          if (!qb.hit && checkPlayerHitFromBelow(px, playerTopY, vy, qb.x, qb.y, qb.w, qb.h)) {
            qb.hit = true;
            vy = 90;
            arcadeSfx.playCollect();
            tick.addSpecialCharge(18);
            if (qb.reward === 'heart') {
              tick.setHealth(Math.min(100, tick.getHealth() + 30));
              tick.addScore(45);
              addPopup(qb.x + qb.w / 2, qb.y - 10, '+30 ❤️', '#34D399');
            } else if (qb.reward === 'star') {
              tick.addScore(85);
              addPopup(qb.x + qb.w / 2, qb.y - 10, '+85 ⭐', '#FDE047');
            } else {
              tick.addScore(55);
              addPopup(qb.x + qb.w / 2, qb.y - 10, '+55 🌴', '#FBBF24');
            }
          }
        }

        // Jump & hit Medine Houses (bump awning/window from below or deliver at door)
        for (const h of world.houses) {
          if (h.delivered) continue;
          const bumpedFromBelow = checkPlayerHitFromBelow(px, playerTopY, vy, h.x, h.y, h.w, h.h);
          const touchedPorch =
            Math.abs(px - (h.x + h.w / 2)) < h.w * 0.55 && Math.abs(py - 20 - (h.y + h.h / 2)) < 48;
          if (bumpedFromBelow || touchedPorch) {
            h.delivered = true;
            if (bumpedFromBelow) vy = 95;
            delivered += 1;
            arcadeSfx.playCollect();
            tick.addScore(bumpedFromBelow ? 100 : 75);
            tick.addSpecialCharge(20);
            addPopup(h.x + h.w / 2, h.y - 14, '📜 Emanet Teslim!', '#34D399');
            tick.triggerBanner(`📜 Mektup Teslim Edildi! (${delivered}/${world.targetDeliveries})`);
          }
        }

        // Collect floating dates/letters
        for (const c of world.collectibles) {
          if (!c.taken && Math.hypot(px - c.x, py - 24 - c.y) < 34) {
            c.taken = true;
            arcadeSfx.playCollect();
            tick.addScore(35);
            tick.addSpecialCharge(12);
            addPopup(c.x, c.y - 10, '+35', '#FDE047');
          }
        }

        // Patrolling ground hazards (mines, thorns, fire)
        for (const hz of world.hazards) {
          hz.x += hz.vx * dt;
          if (hz.x < hz.patrolMinX) {
            hz.x = hz.patrolMinX;
            hz.vx = Math.abs(hz.vx);
          } else if (hz.x > hz.patrolMaxX) {
            hz.x = hz.patrolMaxX;
            hz.vx = -Math.abs(hz.vx);
          }

          if (
            invuln <= 0 &&
            salamTimer <= 0 &&
            Math.abs(px - hz.x) < 28 &&
            py > hz.y - 6 &&
            py - 42 < hz.y + hz.h
          ) {
            invuln = 1.45;
            vy = -280;
            arcadeSfx.playHazardAlert();
            const lost = tick.damageHealth(
              45,
              hz.kind === 'mine'
                ? '💣 Kum mayınına basma! Üzerinden zıpla! (-45 Sağlık)'
                : hz.kind === 'fire'
                ? '🔥 Ateş közünden zıplayarak geç! (-45 Sağlık)'
                : '🌵 Dikenli çalıya dikkat! (-45 Sağlık)',
              {
                title: 'Zeyd Dinlenme Molasında',
                subtitle: 'Engellerin üzerinden zıplayarak Medine evlerine emanet ulaştırabilirsin!',
              }
            );
            if (lost) {
              finished = true;
              return;
            }
          }
        }

        for (let i = popups.length - 1; i >= 0; i--) {
          popups[i].y -= 38 * dt;
          popups[i].life -= dt;
          if (popups[i].life <= 0) popups.splice(i, 1);
        }

        camX = Math.max(0, Math.min(world.worldWidth - width, px - width * 0.34));
        const pct = (delivered / Math.max(1, world.targetDeliveries)) * 100;
        if (tick.reportProgress(pct)) {
          finished = true;
          return;
        }

        if (delivered >= world.targetDeliveries) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Medine Emanetleri Ulaştı!`,
            subtitle: 'Zeyd ile zıplayarak tüm evlere selam ve mektupları güvenle teslim ettin!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // === RENDER MEDINA MARIO-STYLE PLATFORMER ===
      const stageBiome = (level + Math.floor((delivered / Math.max(1, world.targetDeliveries)) * 2.9)) % 3;
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      if (stageBiome === 1) {
        sky.addColorStop(0, '#EA580C');
        sky.addColorStop(0.65, '#FDBA74');
        sky.addColorStop(1, '#FDE68A');
      } else if (stageBiome === 2) {
        sky.addColorStop(0, '#0F172A');
        sky.addColorStop(0.65, '#312E81');
        sky.addColorStop(1, '#6366F1');
      } else {
        sky.addColorStop(0, '#0284C7');
        sky.addColorStop(0.65, '#7DD3FC');
        sky.addColorStop(1, '#E0F2FE');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Sun / Moon & Clouds (parallax)
      ctx.fillStyle = stageBiome === 2 ? '#FEF08A' : '#FDE047';
      ctx.beginPath();
      ctx.arc(810 - camX * 0.08, 86, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = stageBiome === 2 ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.72)';
      for (let c = 0; c < 6; c++) {
        const cx = ((c * 240 - camX * 0.22) % (width + 180)) - 90;
        const cy = 78 + (c % 2) * 42;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 48, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(-camX, 0);

      // Background Date Palms
      for (let pxTree = 160; pxTree < world.worldWidth; pxTree += 260) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(pxTree - 6, world.groundY - 125, 12, 125);
        ctx.fillStyle = stageBiome === 1 ? '#166534' : '#15803D';
        ctx.beginPath();
        ctx.ellipse(pxTree, world.groundY - 130, 40, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Medina Ground
      ctx.fillStyle = stageBiome === 2 ? '#855E3A' : '#C99B63';
      ctx.fillRect(0, world.groundY, world.worldWidth, height - world.groundY);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, world.groundY, world.worldWidth, 10);

      // Platforms
      for (const p of world.platforms) {
        ctx.fillStyle = p.kind === 'brick' ? '#B45309' : '#92400E';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Mario '?' Question Blocks
      for (const qb of world.qBlocks) {
        ctx.fillStyle = qb.hit ? '#78716C' : '#F59E0B';
        ctx.beginPath();
        ctx.roundRect(qb.x, qb.y, qb.w, qb.h, 8);
        ctx.fill();
        ctx.strokeStyle = qb.hit ? '#A8A29E' : '#FEF08A';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(qb.hit ? '✓' : '?', qb.x + qb.w / 2, qb.y + 30);
      }

      // Medine Houses (jump up underneath to ring lantern & deliver parcel!)
      for (const h of world.houses) {
        // Vertical pillar supporting house balcony so Mario jump-up feels crisp
        ctx.fillStyle = h.variant === 1 ? '#E7D3B0' : h.variant === 2 ? '#F5EFE6' : '#D9B382';
        ctx.beginPath();
        ctx.roundRect(h.x, h.y, h.w, h.h, 10);
        ctx.fill();
        ctx.strokeStyle = h.delivered ? '#22C55E' : '#D97706';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Mud-brick arch roof
        ctx.fillStyle = h.delivered ? '#15803D' : '#92400E';
        ctx.beginPath();
        ctx.roundRect(h.x - 6, h.y - 14, h.w + 12, 18, 6);
        ctx.fill();

        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(h.delivered ? '✅' : '🏡', h.x + h.w / 2 - 14, h.y + 31);
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = h.delivered ? '#15803D' : '#991B1B';
        ctx.fillText(h.delivered ? 'TAM' : '📜', h.x + h.w / 2 + 18, h.y + 29);

        if (!h.delivered) {
          const bob = Math.sin(elapsed * 5 + h.id) * 4;
          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 14px sans-serif';
          ctx.fillText('▲ Zıpla', h.x + h.w / 2, h.y + h.h + 18 + bob);
        }
      }

      // Collectibles
      for (const c of world.collectibles) {
        if (c.taken) continue;
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.kind === 'dates' ? '🌴' : '✉️', c.x, c.y);
      }

      // Patrolling Hazards
      for (const hz of world.hazards) {
        ctx.fillStyle = hz.kind === 'mine' ? 'rgba(220,38,38,0.25)' : 'rgba(245,158,11,0.25)';
        ctx.beginPath();
        ctx.arc(hz.x, hz.y + hz.h / 2, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hz.kind === 'mine' ? '💣' : hz.kind === 'fire' ? '🔥' : '🌵', hz.x, hz.y + 24);
      }

      // Articulated Runner Zeyd
      if (invuln <= 0 || Math.floor(elapsed * 14) % 2 === 0) {
        drawArticulatedPerson2D(ctx, {
          x: px,
          y: py,
          facing,
          walkPhase: grounded ? walkPhase : elapsed * 4,
          speedNorm,
          grounded,
          vy,
          squashY: Math.max(0.78, Math.min(1.18, squashSpring.value)),
          scale: 1.0,
          robeColor: salamTimer > 0 ? '#C98A3A' : '#255D4A',
          cloakColor: salamTimer > 0 ? '#E2A44D' : '#327560',
          sashColor: '#D8BA6A',
          turbanColor: '#F3ECE0',
          prop: 'scroll',
          auraColor: salamTimer > 0 ? 'rgba(253, 224, 71, 0.28)' : null,
          quality: getActiveQualityProfile(),
        });
      }

      for (const p of popups) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      const progressPct = (delivered / Math.max(1, world.targetDeliveries)) * 100;
      ctx.fillStyle = 'rgba(18,19,22,0.72)';
      ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(width / 2 - 138, height - 22, (276 * progressPct) / 100, 8);
    },
  };
}

export const MedinePostacisiGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="medine-postacisi"
    title="Medine Postacısı: Zeyd"
    subtitle="Zıplayarak soru bloklarına ve Medine evlerine vur; mayın ve dikenlerden kaçarak emanetleri ulaştır!"
    badgeEmoji="📜"
    actionLabel="Zıpla"
    specialLabel="Selamun Aleyküm"
    createController={createMedinePostacisiController}
    {...props}
  />
);

/* ============================================================================
 * 10. ENDÜLÜS KAŞİFLERİ: GÜNEŞ VE SU (Alhambra 2 Kişilik Bulmaca)
 * ============================================================================ */
function createEndulusController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let stage = 1;
  const maxStages = level <= 2 ? 1 : level <= 6 ? 2 : 3;
  let activeChar: 'sun' | 'water' = 'sun';
  let sunPos = { x: 160, y: 360 };
  let waterPos = { x: 160, y: 180 };
  let sunSolved = false;
  let waterSolved = false;
  let hintTimer = 0;
  let finished = false;
  let mirrorAngle = 1; // 0..3 -> target 0
  let valveTurn = 2; // 0..3 -> target 0
  let tapTarget: { x: number; y: number } | null = null;
  let sunWalk = 0;
  let waterWalk = 0;
  let sunHeading = 0;
  let waterHeading = 0;
  let sunSpeed = 0;
  let waterSpeed = 0;

  const setupStage = (s: number) => {
    activeChar = 'sun';
    sunPos = { x: 150, y: 380 };
    waterPos = { x: 150, y: 165 };
    sunSolved = false;
    waterSolved = false;
    mirrorAngle = (s % 3) + 1;
    valveTurn = ((s + 1) % 3) + 1;
    tapTarget = null;
    sunWalk = 0;
    waterWalk = 0;
    sunHeading = 0;
    waterHeading = 0;
    sunSpeed = 0;
    waterSpeed = 0;
  };

  const reset = () => {
    stage = 1;
    hintTimer = 0;
    finished = false;
    setupStage(1);
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, input } = tick;
      if (finished) return;

      const endulusLayout = (stage + level - 1) % 3;
      const mirrorSpot =
        endulusLayout === 1 ? { x: 540, y: 390 } : endulusLayout === 2 ? { x: 430, y: 185 } : { x: 460, y: 380 };
      const valveSpot =
        endulusLayout === 1 ? { x: 390, y: 165 } : endulusLayout === 2 ? { x: 520, y: 375 } : { x: 460, y: 165 };
      const gateSpot =
        endulusLayout === 1 ? { x: 800, y: 210 } : endulusLayout === 2 ? { x: 785, y: 325 } : { x: 800, y: 270 };

      tick.setObjective(
        `Elhamra Avlu ${stage}/${maxStages} · Aktif: ${activeChar === 'sun' ? '☀️ Güneş' : '💧 Su'} · Aynayı & Çeşmeyi Hizala`
      );

      if (dt > 0) {
        if (hintTimer > 0) hintTimer -= dt;
        let triggerAction = input.consumeAction();

        if (input.pointerWorld.justClicked) {
          const px = input.pointerWorld.x;
          const py = input.pointerWorld.y;
          const otherPos = activeChar === 'sun' ? waterPos : sunPos;
          if (Math.hypot(px - otherPos.x, py - otherPos.y) < 46) {
            activeChar = activeChar === 'sun' ? 'water' : 'sun';
            tapTarget = null;
            arcadeSfx.playDropStone();
          } else if (
            activeChar === 'sun' &&
            Math.hypot(px - mirrorSpot.x, py - mirrorSpot.y) < 70 &&
            Math.hypot(sunPos.x - mirrorSpot.x, sunPos.y - mirrorSpot.y) < 82
          ) {
            triggerAction = true;
            tapTarget = null;
          } else if (
            activeChar === 'water' &&
            Math.hypot(px - valveSpot.x, py - valveSpot.y) < 70 &&
            Math.hypot(waterPos.x - valveSpot.x, waterPos.y - valveSpot.y) < 82
          ) {
            triggerAction = true;
            tapTarget = null;
          } else {
            tapTarget = {
              x: Math.max(70, Math.min(width - 70, px)),
              y: Math.max(85, Math.min(height - 75, py)),
            };
          }
        }

        const p = activeChar === 'sun' ? sunPos : waterPos;
        const prevExX = p.x;
        const prevExY = p.y;
        if (Math.hypot(input.moveX, input.moveY) > 0.1) {
          tapTarget = null;
          p.x = Math.max(70, Math.min(width - 70, p.x + input.moveX * 260 * dt));
          p.y = Math.max(85, Math.min(height - 75, p.y + input.moveY * 260 * dt));
        } else if (tapTarget) {
          const dx = tapTarget.x - p.x;
          const dy = tapTarget.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            tapTarget = null;
          } else {
            const step = Math.min(dist, 260 * dt);
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
          }
        } else if (input.pointerWorld.hoverActive) {
          const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, p.x, p.y, 16, 110);
          p.x = Math.max(70, Math.min(width - 70, p.x + mv.x * 235 * dt));
          p.y = Math.max(85, Math.min(height - 75, p.y + mv.y * 235 * dt));
        }
        const exDx = p.x - prevExX;
        const exDy = p.y - prevExY;
        const exDist = Math.hypot(exDx, exDy);
        const exSpd = Math.min(1, exDist / Math.max(0.001, 260 * dt));
        if (activeChar === 'sun') {
          sunSpeed = exSpd;
          sunWalk += dt * (2 + exSpd * 10);
          if (exDist > 0.3) sunHeading = Math.atan2(exDy, exDx);
          waterSpeed *= 0.85;
        } else {
          waterSpeed = exSpd;
          waterWalk += dt * (2 + exSpd * 10);
          if (exDist > 0.3) waterHeading = Math.atan2(exDy, exDx);
          sunSpeed *= 0.85;
        }

        if (triggerAction) {
          if (activeChar === 'sun' && Math.hypot(sunPos.x - mirrorSpot.x, sunPos.y - mirrorSpot.y) < 75) {
            mirrorAngle = (mirrorAngle + 1) % 4;
            arcadeSfx.playShieldReflect();
            if (mirrorAngle === 0) {
              sunSolved = true;
              arcadeSfx.playCollect();
              tick.addScore(80);
              tick.addSpecialCharge(30);
              tick.triggerBanner('☀️ Güneş Aynası Hizalandı! Şimdi Su Kaşifine Geç!');
              activeChar = 'water';
            }
          } else if (
            activeChar === 'water' &&
            Math.hypot(waterPos.x - valveSpot.x, waterPos.y - valveSpot.y) < 75
          ) {
            valveTurn = (valveTurn + 1) % 4;
            arcadeSfx.playBubble();
            if (valveTurn === 0) {
              waterSolved = true;
              arcadeSfx.playCollect();
              tick.addScore(80);
              tick.addSpecialCharge(30);
              tick.triggerBanner('💧 Su Kanalı Açıldı! Kapı Açılıyor!');
            }
          } else {
            activeChar = activeChar === 'sun' ? 'water' : 'sun';
            arcadeSfx.playDropStone();
          }
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          hintTimer = 3.5;
          mirrorAngle = 0;
          sunSolved = true;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🧭 Usturlab Rehberi: Güneş ışını hizalandı!');
        }

        // Advance stage when both aligned & either explorer reaches gate
        if (
          sunSolved &&
          waterSolved &&
          (Math.hypot(sunPos.x - gateSpot.x, sunPos.y - gateSpot.y) < 95 ||
            Math.hypot(waterPos.x - gateSpot.x, waterPos.y - gateSpot.y) < 95 ||
            Math.hypot(waterPos.x - valveSpot.x, waterPos.y - valveSpot.y) < 95)
        ) {
          // Give brief visual celebration then progress
          if (stage < maxStages) {
            stage += 1;
            setupStage(stage);
            tick.triggerBanner(`🕌 Avlu ${stage} Kapısı Açıldı!`);
          } else {
            finished = true;
            tick.triggerFinish({
              won: true,
              title: `${level}. Seviye: Elhamra Avluları Aydınlandı!`,
              subtitle: 'Güneş aynalarını ve su kanallarını bilimsel uyumla tamamladın!',
              stars: difficulty.baseStars,
            });
            return;
          }
        }
      }

      // Draw Alhambra Courtyard (unique palette & aqueduct geometry per stage)
      ctx.fillStyle =
        endulusLayout === 1 ? '#F7EAD7' : endulusLayout === 2 ? '#E2E8F0' : '#F5EFE6';
      ctx.fillRect(0, 0, width, height);

      // Decorative geometric border
      ctx.strokeStyle =
        endulusLayout === 1 ? '#B45309' : endulusLayout === 2 ? '#1E3A8A' : '#0F766E';
      ctx.lineWidth = 14;
      ctx.strokeRect(24, 34, width - 48, height - 68);

      // Water channel path
      ctx.fillStyle = waterSolved ? '#38BDF8' : '#CBD5E1';
      ctx.fillRect(150, valveSpot.y - 14, gateSpot.x - 150, 28);

      // Sun beam path
      ctx.strokeStyle = sunSolved ? '#F59E0B' : '#CBD5E1';
      ctx.lineWidth = sunSolved ? 10 : 4;
      ctx.beginPath();
      ctx.moveTo(150, endulusLayout === 2 ? 185 : 380);
      ctx.lineTo(mirrorSpot.x, mirrorSpot.y);
      if (sunSolved) ctx.lineTo(gateSpot.x, gateSpot.y);
      ctx.stroke();

      // Mirror Pedestal
      ctx.save();
      ctx.translate(mirrorSpot.x, mirrorSpot.y);
      ctx.rotate((mirrorAngle * Math.PI) / 4);
      ctx.fillStyle = sunSolved ? '#FDE047' : '#94A3B8';
      ctx.fillRect(-26, -8, 52, 16);
      ctx.restore();

      // Water Valve
      ctx.save();
      ctx.translate(valveSpot.x, valveSpot.y);
      ctx.rotate((valveTurn * Math.PI) / 4);
      ctx.fillStyle = waterSolved ? '#0284C7' : '#64748B';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
      ctx.restore();

      // Alhambra Horseshoe Arch Gate
      ctx.fillStyle = sunSolved && waterSolved ? '#10B981' : '#78350F';
      ctx.beginPath();
      ctx.roundRect(gateSpot.x - 36, gateSpot.y - 54, 72, 108, [36, 36, 6, 6]);
      ctx.fill();
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sunSolved && waterSolved ? '🔓' : '🕌', gateSpot.x, gateSpot.y + 10);

      // Two Articulated Explorers (Sun & Water)
      const qpEndulus = getActiveQualityProfile();
      const drawArticulatedEndulus = (
        pos: { x: number; y: number },
        heading: number,
        walk: number,
        spd: number,
        active: boolean,
        robe: string,
        prop: 'sun' | 'water'
      ) => {
        if (active) {
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 29, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawArticulatedExplorerTopDown2D(ctx, {
          x: pos.x,
          y: pos.y,
          headingRad: heading,
          walkPhase: walk,
          speedNorm: spd,
          robeColor: robe,
          accentColor: active ? '#F6D87B' : '#D8BA6A',
          prop,
          auraColor: active ? 'rgba(216, 186, 106, 0.22)' : null,
          radiusScale: 1.0,
          quality: qpEndulus,
        });
      };
      drawArticulatedEndulus(sunPos, sunHeading, sunWalk, sunSpeed, activeChar === 'sun', '#C98332', 'sun');
      drawArticulatedEndulus(waterPos, waterHeading, waterWalk, waterSpeed, activeChar === 'water', '#2E709B', 'water');

      if (hintTimer > 0) {
        ctx.fillStyle = 'rgba(27, 77, 62, 0.9)';
        ctx.fillRect(width / 2 - 190, 48, 380, 30);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Aynanın veya Çeşmenin üzerine gelip Aksiyon tuşuna bas!', width / 2, 68);
      }
    },
  };
}

export const EndulusKasifleriGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="endulus"
    title="Endülüs Kaşifleri: Güneş ve Su"
    subtitle="Güneş ve Su kaşiflerini sırayla yönet, ayna ve su çeşmesini hizalayıp kapıyı aç!"
    badgeEmoji="☀️"
    actionLabel="Çevir / Değiş"
    specialLabel="Usturlab Rehberi"
    createController={createEndulusController}
    {...props}
  />
);

/* ============================================================================
 * 11. BEYTÜLHİKME MUHAFIZI (Bağdat Kütüphanesi Pac-Man Labirenti)
 * ============================================================================ */
function createBeytulhikmeController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let px = 480;
  let py = 270;
  let kandilTimer = 0;
  let walkPhase = 0;
  let speedNorm = 0;
  let headingRad = 0;
  let finished = false;
  const wallTheme = level % 3;
  const walls =
    wallTheme === 1
      ? [
          { x: 190, y: 105, w: 36, h: 195 },
          { x: 730, y: 235, w: 36, h: 195 },
          { x: 380, y: 155, w: 200, h: 32 },
          { x: 380, y: 345, w: 200, h: 32 },
        ]
      : wallTheme === 2
      ? [
          { x: 240, y: 130, w: 140, h: 32 },
          { x: 580, y: 130, w: 140, h: 32 },
          { x: 240, y: 370, w: 140, h: 32 },
          { x: 580, y: 370, w: 140, h: 32 },
          { x: 350, y: 235, w: 260, h: 36 },
        ]
      : [
          { x: 160, y: 120, w: 210, h: 32 },
          { x: 590, y: 120, w: 210, h: 32 },
          { x: 160, y: 380, w: 210, h: 32 },
          { x: 590, y: 380, w: 210, h: 32 },
          { x: 455, y: 165, w: 50, h: 170 },
        ];
  let scrolls: Array<{ x: number; y: number; collected: boolean }> = [];
  let worms: Array<{ x: number; y: number; vx: number; vy: number }> = [];
  let mines: Array<{ x: number; y: number }> = [];
  let mineCooldown = 0;

  const reset = () => {
    px = 110;
    py = 270;
    kandilTimer = 0;
    mineCooldown = 0;
    walkPhase = 0;
    speedNorm = 0;
    headingRad = 0;
    finished = false;
    scrolls = [];
    const stepX = level <= 2 ? 150 : level <= 5 ? 115 : 95;
    for (let gx = 100; gx <= 860; gx += stepX) {
      for (let gy = 80; gy <= 460; gy += 95) {
        const insideWall = walls.some(
          (w) => gx > w.x - 20 && gx < w.x + w.w + 20 && gy > w.y - 20 && gy < w.y + w.h + 20
        );
        if (!insideWall) scrolls.push({ x: gx, y: gy, collected: false });
      }
    }
    const wSpd = difficulty.speedScale;
    worms = [
      { x: 840, y: 90, vx: -105 * wSpd, vy: 80 * wSpd },
      { x: 840, y: 450, vx: -90 * wSpd, vy: -95 * wSpd },
    ];
    if (level >= 4) {
      worms.push({ x: 380, y: 80, vx: 100 * wSpd, vy: 85 * wSpd });
    }
    if (level >= 8) {
      worms.push({ x: 600, y: 460, vx: -105 * wSpd, vy: -85 * wSpd });
    }
    mines = [
      { x: 310, y: 270 },
      { x: 650, y: 270 },
    ];
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, input } = tick;
      if (finished) return;

      const remaining = scrolls.filter((s) => !s.collected).length;
      const pct = ((scrolls.length - remaining) / Math.max(1, scrolls.length)) * 100;
      tick.setObjective(`Sv.${level}/10 · Kalan El Yazması: ${remaining} · Kandil ile Kelebeğe Çevir!`);

      if (dt > 0) {
        if (kandilTimer > 0) kandilTimer -= dt;
        if (mineCooldown > 0) mineCooldown -= dt;

        let moveX = input.moveX;
        let moveY = input.moveY;
        if (Math.hypot(moveX, moveY) < 0.05 && input.pointerWorld.hoverActive) {
          const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, px, py, 14, 95);
          moveX = mv.x;
          moveY = mv.y;
        }

        const nx = Math.max(52, Math.min(width - 52, px + moveX * 275 * dt));
        const ny = Math.max(52, Math.min(height - 52, py + moveY * 275 * dt));
        const hitsWall = (cx: number, cy: number) =>
          walls.some((w) => cx > w.x - 18 && cx < w.x + w.w + 18 && cy > w.y - 18 && cy < w.y + w.h + 18);

        const prevPx = px;
        const prevPy = py;
        if (!hitsWall(nx, py)) px = nx;
        if (!hitsWall(px, ny)) py = ny;
        const dxB = px - prevPx;
        const dyB = py - prevPy;
        speedNorm = Math.min(1, Math.hypot(dxB, dyB) / Math.max(0.001, 275 * dt));
        walkPhase += dt * (2.2 + speedNorm * 10);
        if (Math.hypot(dxB, dyB) > 0.25) headingRad = Math.atan2(dyB, dxB);

        if (input.consumeAction() || input.pointerWorld.justClicked) {
          kandilTimer = 2.6;
          arcadeSfx.playSpecialPower();
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          kandilTimer = 6.0;
          tick.setHealth(Math.min(100, tick.getHealth() + 30));
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🪔 Bilgelik Nuru! Kitap kurtları kelebeğe dönüştü!');
          for (const s of scrolls) {
            if (!s.collected && Math.hypot(px - s.x, py - s.y) < 220) {
              s.collected = true;
              tick.addScore(35);
            }
          }
        }

        for (const s of scrolls) {
          if (!s.collected && Math.hypot(px - s.x, py - s.y) < 30) {
            s.collected = true;
            arcadeSfx.playCollect();
            tick.setHealth(Math.min(100, tick.getHealth() + 6));
            tick.addScore(25);
            tick.addSpecialCharge(10);
          }
        }

        if (mineCooldown <= 0 && kandilTimer <= 0) {
          for (const m of mines) {
            if (Math.hypot(px - m.x, py - m.y) < 28) {
              mineCooldown = 1.4;
              arcadeSfx.playHazardAlert();
              const lost = tick.damageHealth(42, '💣 Mürekkep mayınına basma! (-42 Sağlık)', {
                title: 'Kütüphane Molası',
                subtitle: 'Kandil ışığını yakarak tuzakları ve kitap kurtlarını aşabilirsin!',
              });
              if (lost) {
                finished = true;
                return;
              }
              break;
            }
          }
        }

        for (const w of worms) {
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          if (w.x < 54 || w.x > width - 54) w.vx *= -1;
          if (w.y < 54 || w.y > height - 54) w.vy *= -1;
          if (Math.hypot(px - w.x, py - w.y) < 30) {
            if (kandilTimer > 0) {
              tick.addScore(65);
              arcadeSfx.playCollect();
              w.x = width - 90;
              w.y = 90;
            } else {
              px = 110;
              py = 270;
              const lost = tick.damageHealth(45, '🐛 Kitap kurdu çarptı! Kandil yak! (-45 Sağlık)', {
                title: 'Kütüphane Molası',
                subtitle: 'Kandil ışığını yakarak tüm el yazmalarını yeniden koruyabilirsin!',
              });
              if (lost) {
                finished = true;
                return;
              }
            }
          }
        }

        if (tick.reportProgress(pct)) {
          finished = true;
          return;
        }

        if (scrolls.every((s) => s.collected)) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Beytülhikme Korundu!`,
            subtitle: 'Bağdat Bilgelik Evi’ndeki tüm değerli el yazmalarını topladın!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // Draw Baghdad Library Hall (hall tint varies by level)
      ctx.fillStyle =
        kandilTimer > 0
          ? '#1E1B4B'
          : wallTheme === 1
          ? '#064E3B'
          : wallTheme === 2
          ? '#3F1D14'
          : '#172554';
      ctx.fillRect(0, 0, width, height);

      // Ornate rug tiles
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, width - 72, height - 72);

      // Cedar Bookshelves
      for (const w of walls) {
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Manuscripts
      for (const s of scrolls) {
        if (s.collected) continue;
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('📜', s.x, s.y + 7);
      }

      // Ink Mines
      for (const m of mines) {
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(kandilTimer > 0 ? '🌸' : '💣', m.x, m.y + 8);
      }

      // Bookworms or Butterflies
      for (const w of worms) {
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(kandilTimer > 0 ? '🦋' : '🐛', w.x, w.y + 9);
      }

      // Articulated Scholar Hero
      drawArticulatedExplorerTopDown2D(ctx, {
        x: px,
        y: py,
        headingRad,
        walkPhase,
        speedNorm,
        robeColor: '#255F4D',
        accentColor: '#EAD07A',
        prop: 'lantern',
        auraColor: kandilTimer > 0 ? 'rgba(253, 224, 71, 0.28)' : null,
        radiusScale: 1.02,
        quality: getActiveQualityProfile(),
      });
    },
  };
}

export const BeytulhikmeGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="beytulhikme"
    title="Beytülhikme Muhafızı"
    subtitle="Raflar arasındaki el yazmalarını topla, Kandil ışığıyla kitap kurtlarını kelebeğe dönüştür!"
    badgeEmoji="📚"
    actionLabel="Kandil Flaş"
    specialLabel="Bilgelik Nuru"
    createController={createBeytulhikmeController}
    {...props}
  />
);

/* ============================================================================
 * 12. ELİF-BA HAFIZA VAHASI (Arapça Harf Eşleştirme & Tuzak Kartları)
 * ============================================================================ */
function createVahaController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  const maxStages = level <= 2 ? 2 : 3;
  let stage = 1;
  let cards: ElifBaMemoryCard[] = [];
  let gridMeta = getElifBaStageGrid(level, 1);
  let curR = 0;
  let curC = 0;
  let moveCd = 0;
  let firstIdx: number | null = null;
  let secondIdx: number | null = null;
  let mismatchTimer = 0;
  let peekTimer = 0;
  let trapFlashIdx: number | null = null;
  let trapFlashTimer = 0;
  let finished = false;

  const setupStage = (st: number) => {
    gridMeta = getElifBaStageGrid(level, st);
    cards = createElifBaMemoryDeck(level, st);
    curR = 0;
    curC = 0;
    firstIdx = null;
    secondIdx = null;
    mismatchTimer = 0;
    peekTimer = 0;
    trapFlashIdx = null;
    trapFlashTimer = 0;
  };

  const reset = () => {
    stage = 1;
    finished = false;
    setupStage(1);
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, input } = tick;
      if (finished) return;

      const matchedPairs = cards.filter((c) => c.kind === 'letter' && c.matched).length / 2;
      const totalPairs = gridMeta.pairsCount;
      const overallPct = ((stage - 1 + matchedPairs / Math.max(1, totalPairs)) / maxStages) * 100;

      tick.setObjective(
        `Sv.${level}/10 · Aşama ${stage}/${maxStages} · Elif-Ba Eşleşme: ${matchedPairs}/${totalPairs}`
      );

      const cellW = gridMeta.cols === 4 ? 148 : 132;
      const cellH = gridMeta.rows <= 2 ? 132 : gridMeta.rows === 3 ? 104 : 84;
      const gap = 14;
      const totalGridW = gridMeta.cols * cellW + (gridMeta.cols - 1) * gap;
      const totalGridH = gridMeta.rows * cellH + (gridMeta.rows - 1) * gap;
      const startX = (width - totalGridW) / 2;
      const startY = Math.max(66, (height - totalGridH) / 2);

      if (dt > 0) {
        if (moveCd > 0) moveCd -= dt;
        if (peekTimer > 0) peekTimer -= dt;
        if (trapFlashTimer > 0) {
          trapFlashTimer -= dt;
          if (trapFlashTimer <= 0 && trapFlashIdx !== null) {
            cards[trapFlashIdx].revealed = false;
            trapFlashIdx = null;
          }
        }

        if (mismatchTimer > 0) {
          mismatchTimer -= dt;
          if (mismatchTimer <= 0 && firstIdx !== null && secondIdx !== null) {
            cards[firstIdx].revealed = false;
            cards[secondIdx].revealed = false;
            firstIdx = null;
            secondIdx = null;
          }
        }

        if (moveCd <= 0) {
          if (input.moveX > 0.45 && curC < gridMeta.cols - 1) { curC += 1; moveCd = 0.17; }
          else if (input.moveX < -0.45 && curC > 0) { curC -= 1; moveCd = 0.17; }
          else if (input.moveY > 0.45 && curR < gridMeta.rows - 1) { curR += 1; moveCd = 0.17; }
          else if (input.moveY < -0.45 && curR > 0) { curR -= 1; moveCd = 0.17; }
        }

        if (input.pointerWorld.hoverActive || input.pointerWorld.justClicked) {
          const px = input.pointerWorld.x;
          const py = input.pointerWorld.y;
          const tc = Math.floor((px - startX) / (cellW + gap));
          const tr = Math.floor((py - startY) / (cellH + gap));
          if (tc >= 0 && tc < gridMeta.cols && tr >= 0 && tr < gridMeta.rows) {
            const idx = tr * gridMeta.cols + tc;
            if (idx < cards.length) {
              curR = tr;
              curC = tc;
            }
          }
        }

        if ((input.consumeAction() || input.pointerWorld.justClicked) && mismatchTimer <= 0) {
          const idx = curR * gridMeta.cols + curC;
          const card = cards[idx];
          if (card && !card.matched && !card.revealed && idx !== firstIdx) {
            card.revealed = true;
            if (card.kind === 'trap') {
              card.trapTriggered = true;
              trapFlashIdx = idx;
              trapFlashTimer = 0.9;
              arcadeSfx.playHazardAlert();
              const lost = tick.damageHealth(
                45,
                '💣 Kum Mayınına bastın! (-45 Sağlık)',
                {
                  title: 'Hafıza Vahası Dinleniyor',
                  subtitle: 'Kum mayınlarına dikkat ederek Elif-Ba harflerini eşleştir!',
                }
              );
              if (lost) {
                finished = true;
                return;
              }
            } else {
              void sound.playSynchronizedItem({ arapcaYazi: card.arabic, turkceOkunus: card.nameTr });
              if (firstIdx === null) {
                firstIdx = idx;
                arcadeSfx.playDropStone();
              } else {
                secondIdx = idx;
                const firstCard = cards[firstIdx];
                if (firstCard.letterId === card.letterId) {
                  firstCard.matched = true;
                  card.matched = true;
                  firstIdx = null;
                  secondIdx = null;
                  arcadeSfx.playCollect();
                  tick.setHealth(Math.min(100, tick.getHealth() + 12));
                  tick.addScore(85);
                  tick.addSpecialCharge(24);
                  tick.triggerBanner(`✨ Harika! ${card.nameTr} (${card.arabic}) eşleşti!`);
                } else {
                  mismatchTimer = 0.85;
                  arcadeSfx.playGentleHit();
                  const lost = tick.damageHealth(
                    18,
                    '🤔 Farklı harfler! Tekrar dene (-18 Sağlık)',
                    {
                      title: 'Hafıza Vahası Dinleniyor',
                      subtitle: 'Harflerin yerlerini aklında tutup yeniden eşleştirebilirsin!',
                    }
                  );
                  if (lost) {
                    finished = true;
                    return;
                  }
                }
              }
            }
          }
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          peekTimer = 2.4;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🌟 Hafıza Nuru! Tüm harfler 2.4 saniye göründü!');
        }

        if (tick.reportProgress(overallPct)) {
          finished = true;
          return;
        }

        if (matchedPairs >= totalPairs) {
          if (stage < maxStages) {
            stage += 1;
            setupStage(stage);
            tick.setHealth(Math.min(100, tick.getHealth() + 28));
            arcadeSfx.playSpecialPower();
            tick.triggerBanner(`🌴 Harika Hafıza! Aşama ${stage}/${maxStages} Başlıyor!`);
          } else {
            finished = true;
            tick.triggerFinish({
              won: true,
              title: `${level}. Seviye: Elif-Ba Harfleri Tamam!`,
              subtitle: 'Tüm Kur’an harflerini sesli telaffuzlarıyla eşleştirip vahanı aydınlattın!',
              stars: difficulty.baseStars,
            });
            return;
          }
        }
      }

      // === RENDER ELİF-BA MEMORY OASIS ===
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#0F3D2E');
      bg.addColorStop(1, '#1B4D3E');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 20, width - 36, height - 40);

      for (let idx = 0; idx < cards.length; idx++) {
        const card = cards[idx];
        const r = Math.floor(idx / gridMeta.cols);
        const c = idx % gridMeta.cols;
        const x = startX + c * (cellW + gap);
        const y = startY + r * (cellH + gap);
        const isSel = r === curR && c === curC;
        const showFace = card.revealed || card.matched || (peekTimer > 0 && card.kind === 'letter');

        if (card.matched) {
          ctx.fillStyle = '#065F46';
        } else if (showFace && card.kind === 'trap') {
          ctx.fillStyle = '#991B1B';
        } else if (showFace) {
          ctx.fillStyle = '#FFF8E7';
        } else {
          ctx.fillStyle = '#1E293B';
        }

        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 14);
        ctx.fill();

        ctx.strokeStyle = isSel ? '#FDE047' : card.matched ? '#34D399' : '#D4AF37';
        ctx.lineWidth = isSel ? 5 : 2.5;
        ctx.stroke();

        if (showFace) {
          if (card.kind === 'trap') {
            ctx.font = '40px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💣', x + cellW / 2, y + cellH / 2 + 12);
          } else {
            ctx.fillStyle = card.matched ? '#FEF08A' : '#121316';
            ctx.font = `bold ${cellH >= 100 ? 48 : 38}px "Amiri", "Scheherazade New", serif`;
            ctx.textAlign = 'center';
            ctx.fillText(card.arabic, x + cellW / 2, y + cellH * 0.56);

            ctx.fillStyle = card.matched ? '#A7F3D0' : '#92400E';
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText(card.nameTr, x + cellW / 2, y + cellH - 12);
          }
        } else {
          ctx.fillStyle = '#D4AF37';
          ctx.font = 'bold 28px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('☪️', x + cellW / 2, y + cellH / 2 + 10);
        }
      }

      ctx.fillStyle = 'rgba(18,19,22,0.72)';
      ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(width / 2 - 138, height - 22, (276 * overallPct) / 100, 8);
    },
  };
}

export const VahaKoruyuculariGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="vaha"
    title="Elif-Ba Hafıza Vahası"
    subtitle="Kartları çevirerek büyük Arapça Elif-Ba harflerini sesli telaffuzlarıyla eşleştir, mayınlardan kaçın!"
    badgeEmoji="ا"
    lifeTheme="rose"
    actionLabel="Kart Çevir"
    specialLabel="Hafıza Nuru"
    createController={createVahaController}
    {...props}
  />
);

/* ============================================================================
 * 13. HAZERFAN'IN KANATLARI (Super Mario Tarzı Çatı Zıplama & Süzülme)
 * ============================================================================ */
function createHezarfenController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let px = 140;
  let py = 310;
  let vy = 0;
  let grounded = false;
  let camX = 0;
  let petals = 0;
  let lodosTimer = 0;
  let walkPhase = 0;
  let speedNorm = 0;
  let squashSpring = { value: 1, velocity: 0 };
  let finished = false;
  const allRoofs = [
    { x: 40, y: 360, w: 220 },
    { x: 310, y: 325, w: 195 },
    { x: 560, y: 280, w: 190 },
    { x: 820, y: 320, w: 200 },
    { x: 1090, y: 255, w: 185 },
    { x: 1340, y: 300, w: 220 },
    { x: 1620, y: 270, w: 260 },
  ];
  const roofCount = Math.max(4, Math.min(allRoofs.length, 3 + Math.ceil(level * 0.45)));
  const roofs = allRoofs.slice(0, roofCount);
  const finishX = roofs[roofs.length - 1].x + 70;
  let roses: Array<{ x: number; y: number; collected: boolean }> = [];
  let stormBolts: Array<{ x: number; y: number; baseY: number }> = [];
  let boltCd = 0;

  const reset = () => {
    px = 140;
    py = 310;
    vy = 0;
    grounded = false;
    camX = 0;
    petals = 0;
    lodosTimer = 0;
    boltCd = 0;
    walkPhase = 0;
    speedNorm = 0;
    squashSpring = { value: 1, velocity: 0 };
    finished = false;
    roses = roofs.slice(1).map((r) => ({ x: r.x + r.w / 2, y: r.y - 52, collected: false }));
    stormBolts = roofs.slice(1, -1).map((r, idx) => ({
      x: r.x + r.w + 26,
      y: 195 + (idx % 2) * 55,
      baseY: 195 + (idx % 2) * 55,
    }));
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const progress = Math.min(100, (px / finishX) * 100);
      tick.setObjective(`Sv.${level}/10 · Üsküdar'a Süzül · Gül: 🌹${petals} · Mesafe: %${Math.round(progress)}`);

      if (dt > 0) {
        if (lodosTimer > 0) lodosTimer -= dt;
        if (boltCd > 0) boltCd -= dt;
        let moveX = input.moveX;
        if (Math.abs(moveX) < 0.05 && input.pointerWorld.hoverActive) {
          const worldMouseX = camX + input.pointerWorld.x;
          const mv = computeMouseSteerVector(worldMouseX, py, px, py, 18, 120);
          moveX = mv.x;
        }
        const prevHezX = px;
        px = Math.max(60, px + moveX * 270 * dt);
        speedNorm = Math.min(1, Math.abs(px - prevHezX) / Math.max(0.001, 270 * dt));
        walkPhase += dt * (2 + speedNorm * 11);

        if ((input.consumeAction() || input.pointerWorld.justClicked) && grounded) {
          vy = -485;
          grounded = false;
          arcadeSfx.playJump();
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          lodosTimer = 3.2;
          vy = -420;
          grounded = false;
          tick.setHealth(Math.min(100, tick.getHealth() + 25));
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('💨 Lodos Yükselişi! Kanatların Boğaz semalarında süzülüyor!');
        }

        const gliding =
          !grounded && (input.actionHeld || input.pointerWorld.down || lodosTimer > 0) && vy > 0;
        const grav = gliding ? 180 : 960;
        vy += grav * dt;
        if (gliding && vy > 95) vy = 95;
        py += vy * dt;

        const wasGroundedHez = grounded;
        grounded = false;
        for (const r of roofs) {
          if (px >= r.x - 14 && px <= r.x + r.w + 14 && py >= r.y - 8 && py <= r.y + 22 && vy >= 0) {
            py = r.y;
            vy = 0;
            grounded = true;
          }
        }
        if (!wasGroundedHez && grounded) {
          squashSpring.velocity = -3.8;
        }
        const qpHez = getActiveQualityProfile();
        stepSpring1D(
          squashSpring,
          1,
          qpHez.springStiffness,
          qpHez.springDamping,
          dt,
          qpHez.physicsSubsteps
        );

        if (py > height + 30) {
          const safeRoof = roofs.filter((r) => r.x <= px).slice(-1)[0] || roofs[0];
          px = safeRoof.x + 50;
          py = safeRoof.y - 30;
          vy = 0;
          const lost = tick.damageHealth(40, '🌊 Boğaz serinliğine düştün! (-40 Sağlık)', {
            title: 'Uçuş Molası',
            subtitle: 'Çatılar arasında kanatlarını açık tutarak yeniden Üsküdar’a süzülebilirsin!',
          });
          if (lost) {
            finished = true;
            return;
          }
        }

        for (let i = 0; i < stormBolts.length; i++) {
          const b = stormBolts[i];
          b.y = b.baseY + Math.sin(elapsed * 2.5 + i) * 32;
          if (boltCd <= 0 && lodosTimer <= 0 && Math.hypot(px - b.x, py - 22 - b.y) < 32) {
            boltCd = 1.4;
            arcadeSfx.playHazardAlert();
            const lost = tick.damageHealth(38, '⚡ Fırtına bulutuna çarptın! (-38 Sağlık)', {
              title: 'Uçuş Molası',
              subtitle: 'Fırtına bulutlarının altından veya üstünden süzülerek Üsküdar’a ulaş!',
            });
            if (lost) {
              finished = true;
              return;
            }
          }
        }

        for (const ro of roses) {
          if (!ro.collected && Math.hypot(px - ro.x, py - 24 - ro.y) < 38) {
            ro.collected = true;
            petals += 1;
            arcadeSfx.playCollect();
            tick.setHealth(Math.min(100, tick.getHealth() + 14));
            tick.addScore(55);
            tick.addSpecialCharge(28);
          }
        }

        if (tick.reportProgress(progress)) {
          finished = true;
          return;
        }

        camX = Math.max(0, Math.min(980, px - 260));

        if (px >= finishX && grounded) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Üsküdar’a Uçuş Başarılı!`,
            subtitle: 'Hezarfen’in ahşap kanatlarıyla İstanbul çatılarından Boğaz’ı aşarak indin!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // Draw Istanbul Bosphorus Sky & Galata -> Üsküdar (shifts across distance/level)
      const istanbulTheme = (level + Math.floor(progress / 36)) % 3;
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      if (istanbulTheme === 1) {
        sky.addColorStop(0, '#7C2D12');
        sky.addColorStop(0.65, '#FB923C');
        sky.addColorStop(1, '#FDE68A');
      } else if (istanbulTheme === 2) {
        sky.addColorStop(0, '#0F172A');
        sky.addColorStop(0.65, '#312E81');
        sky.addColorStop(1, '#93C5FD');
      } else {
        sky.addColorStop(0, '#1D4ED8');
        sky.addColorStop(0.65, '#93C5FD');
        sky.addColorStop(1, '#FDE68A');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Bosphorus water
      ctx.fillStyle = istanbulTheme === 2 ? '#1E3A8A' : '#0369A1';
      ctx.fillRect(0, height - 65, width, 65);

      ctx.save();
      ctx.translate(-camX, 0);

      // Galata Tower silhouette on start
      ctx.fillStyle = '#78716C';
      ctx.fillRect(28, 175, 58, 300);
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(24, 175);
      ctx.lineTo(57, 118);
      ctx.lineTo(90, 175);
      ctx.closePath();
      ctx.fill();

      // Tiled Ottoman rooftops
      for (let i = 0; i < roofs.length; i++) {
        const r = roofs[i];
        ctx.fillStyle = '#E7E5E4';
        ctx.fillRect(r.x + 12, r.y + 12, r.w - 24, height - r.y);
        ctx.fillStyle = i === roofs.length - 1 ? '#1B4D3E' : '#B91C1C';
        ctx.beginPath();
        ctx.roundRect(r.x, r.y - 6, r.w, 22, 8);
        ctx.fill();
      }

      // Üsküdar landing banner
      ctx.font = '30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🏁', finishX + 30, roofs[roofs.length - 1].y - 30);

      // Storm Lightning Hazards
      for (const b of stormBolts) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', b.x, b.y + 8);
      }

      // Rose petals
      for (const ro of roses) {
        if (!ro.collected) {
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🌹', ro.x, ro.y);
        }
      }

      // Articulated Hezarfen with 2-jointed Wooden Wings
      drawArticulatedPerson2D(ctx, {
        x: px,
        y: py,
        facing: 1,
        walkPhase: grounded ? walkPhase : elapsed * 6.5,
        speedNorm: grounded ? speedNorm : 0.75,
        grounded,
        vy,
        squashY: Math.max(0.78, Math.min(1.18, squashSpring.value)),
        scale: 0.96,
        robeColor: '#2B3A4E',
        cloakColor: lodosTimer > 0 ? '#D9A13B' : '#3C4D66',
        sashColor: '#D8BA6A',
        turbanColor: '#F3ECE0',
        prop: 'wings',
        auraColor: lodosTimer > 0 ? 'rgba(253, 224, 71, 0.28)' : null,
        quality: getActiveQualityProfile(),
      });

      ctx.restore();

      ctx.fillStyle = 'rgba(18,19,22,0.72)';
      ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(width / 2 - 138, height - 22, (276 * progress) / 100, 8);
    },
  };
}

export const HezarfenGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="hezarfen"
    title="Hezarfen’in Kanatları"
    subtitle="Çatılardan zıpla, havada tuşu basılı tutarak kanatlarınla süzül ve Üsküdar'a in!"
    badgeEmoji="🪽"
    lifeTheme="rose"
    actionLabel="Zıpla / Süzül"
    specialLabel="Lodos Yükselişi"
    createController={createHezarfenController}
    {...props}
  />
);

/* ============================================================================
 * 14. ÇİNİ USTASI & EL-CEZERİ ATÖLYESİ (3 Farklı Zekâ Aşaması)
 *   Aşama 1: Selçuklu Simetri Zekası (Ayna Deseni Tamamlama)
 *   Aşama 2: El-Cezeri Dişli & Su Aktarımı (Doğru Boy Dişli Zinciri)
 *   Aşama 3: Geometrik Örüntü & Mantık Dizisi (IQ Sınavı)
 * ============================================================================ */
function drawSymmetrySymbol(
  ctx: CanvasRenderingContext2D,
  sym: SymmetrySymbolId,
  x: number,
  y: number,
  r: number
) {
  ctx.save();
  ctx.translate(x, y);
  if (sym === 0) {
    // Turkuaz Karo (Elmas)
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (sym === 1) {
    // Altın 8 Köşeli Yıldız
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36);
    ctx.strokeRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36);
  } else if (sym === 2) {
    // Zümrüt Hilal
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#132A24';
    ctx.beginPath();
    ctx.arc(r * 0.36, -r * 0.14, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Yakut Çiçek
    ctx.fillStyle = '#FB7185';
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGearWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  teeth: number,
  rot: number,
  fill: string,
  stroke: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  const innerR = outerR * 0.78;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i * Math.PI * 2) / teeth;
    const step = (Math.PI * 2) / teeth;
    ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    ctx.lineTo(Math.cos(a0 + step * 0.25) * outerR, Math.sin(a0 + step * 0.25) * outerR);
    ctx.lineTo(Math.cos(a0 + step * 0.65) * outerR, Math.sin(a0 + step * 0.65) * outerR);
    ctx.lineTo(Math.cos(a0 + step * 0.85) * innerR, Math.sin(a0 + step * 0.85) * innerR);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSequenceShape(
  ctx: CanvasRenderingContext2D,
  tok: SequenceToken,
  x: number,
  y: number,
  r: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = tok.color;
  ctx.strokeStyle = '#FFF8E7';
  ctx.lineWidth = 3;

  const drawPoly = (sides: number, offsetAngle = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = offsetAngle + (i * Math.PI * 2) / sides;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  if (tok.kind === 'diamond') {
    drawPoly(4, 0);
  } else if (tok.kind === 'square') {
    drawPoly(4, Math.PI / 4);
  } else if (tok.kind === 'triangle') {
    drawPoly(3);
  } else if (tok.kind === 'pentagon') {
    drawPoly(5);
  } else if (tok.kind === 'hexagon') {
    drawPoly(6);
  } else if (tok.kind === 'octagon') {
    drawPoly(8);
  } else if (tok.kind === 'star') {
    ctx.fillRect(-r * 0.66, -r * 0.66, r * 1.32, r * 1.32);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.66, -r * 0.66, r * 1.32, r * 1.32);
    ctx.strokeRect(-r * 0.66, -r * 0.66, r * 1.32, r * 1.32);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(r * 0.34, -r * 0.14, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createCiniCezeriController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  const maxStages = 3;
  let stage = 1;
  let selected = 0;
  let moveCd = 0;
  let finished = false;
  let wrongFlashTimer = 0;
  let symState = createSymmetryPuzzle(level);
  let gearState = createGearPuzzle(level);
  let seqState = createSequencePuzzle(level);

  const setupStage = (st: number) => {
    selected = 0;
    wrongFlashTimer = 0;
    const kind = getChiniStageKind(st);
    if (kind === 'symmetry') symState = createSymmetryPuzzle(level);
    else if (kind === 'gears') gearState = createGearPuzzle(level);
    else seqState = createSequencePuzzle(level);
  };

  const reset = () => {
    stage = 1;
    finished = false;
    setupStage(1);
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const stageKind = getChiniStageKind(stage);
      if (wrongFlashTimer > 0) wrongFlashTimer = Math.max(0, wrongFlashTimer - dt);

      if (stageKind === 'symmetry') {
        const okCount = countSymmetrySolved(symState);
        tick.setObjective(
          `Sv.${level}/10 · Aşama 1/3: Simetri Zekası (${okCount}/${symState.rightCells.length}) · Sağ Panoyu Aynala!`
        );
      } else if (stageKind === 'gears') {
        const conn = countConnectedGears(gearState);
        tick.setObjective(
          `Sv.${level}/10 · Aşama 2/3: El-Cezeri Dişli Zinciri (${conn}/${gearState.targetSizes.length})`
        );
      } else {
        tick.setObjective(
          `Sv.${level}/10 · Aşama 3/3: Mantık & Örüntü Dizisi (${seqState.currentIndex + 1}/${seqState.questions.length})`
        );
      }

      const advanceStageOrWin = () => {
        if (stage < maxStages) {
          stage += 1;
          setupStage(stage);
          tick.setHealth(Math.min(100, tick.getHealth() + 25));
          const nextName =
            getChiniStageKind(stage) === 'gears'
              ? 'El-Cezeri Dişli Çark Mantığı'
              : 'Geometrik IQ Örüntüsü';
          tick.triggerBanner(`🧠 Harika Zekâ! Aşama ${stage}/3: ${nextName}!`);
        } else {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Usta Mühendis & Çini Dehası!`,
            subtitle: 'Simetri, mekanik dişli aktarımı ve geometrik mantık bulmacalarının hepsini çözdün!',
            stars: difficulty.baseStars,
          });
        }
      };

      // Stage Layouts
      const symCellSize = symState.rows === 2 ? 104 : 84;
      const symGap = 14;
      const symRightCoords = symState.rightCells.map((_, idx) => {
        const r = Math.floor(idx / symState.colsPerSide);
        const c = idx % symState.colsPerSide;
        return {
          x: 565 + c * (symCellSize + symGap),
          y: (symState.rows === 2 ? 205 : 165) + r * (symCellSize + symGap),
        };
      });

      const gearSlots = gearState.targetSizes.map((_, i) => {
        const count = gearState.targetSizes.length;
        const startX = count === 2 ? 390 : 325;
        const stepX = count === 2 ? 185 : 155;
        return { x: startX + i * stepX, y: 270 };
      });

      const seqOptionCoords = [0, 1, 2, 3].map((i) => ({
        x: 245 + i * 156,
        y: 382,
      }));

      if (dt > 0) {
        if (moveCd > 0) moveCd -= dt;
        const itemCount =
          stageKind === 'symmetry'
            ? symState.rightCells.length
            : stageKind === 'gears'
            ? gearState.targetSizes.length
            : 4;

        if (moveCd <= 0) {
          if (input.moveX > 0.45) {
            selected = (selected + 1) % itemCount;
            moveCd = 0.18;
          } else if (input.moveX < -0.45) {
            selected = (selected + itemCount - 1) % itemCount;
            moveCd = 0.18;
          } else if (stageKind === 'symmetry' && (input.moveY > 0.45 || input.moveY < -0.45)) {
            selected = (selected + symState.colsPerSide) % itemCount;
            moveCd = 0.18;
          }
        }

        if (input.pointerWorld.hoverActive || input.pointerWorld.justClicked) {
          const hitCoords =
            stageKind === 'symmetry'
              ? symRightCoords
              : stageKind === 'gears'
              ? gearSlots
              : seqOptionCoords;
          const hitR = stageKind === 'symmetry' ? symCellSize * 0.56 : 70;
          hitCoords.forEach((pt, idx) => {
            if (Math.hypot(input.pointerWorld.x - pt.x, input.pointerWorld.y - pt.y) < hitR) {
              selected = idx;
            }
          });
        }

        if (input.consumeAction() || input.pointerWorld.justClicked) {
          if (stageKind === 'symmetry') {
            symState.rightCells[selected] = ((symState.rightCells[selected] + 1) % 4) as SymmetrySymbolId;
            arcadeSfx.playDropStone();
            if (isSymmetryCellCorrect(symState, selected)) {
              arcadeSfx.playCollect();
              tick.addScore(45);
              tick.addSpecialCharge(22);
            }
            if (isSymmetrySolved(symState)) {
              arcadeSfx.playSpecialPower();
              tick.addScore(90);
              advanceStageOrWin();
              return;
            }
          } else if (stageKind === 'gears') {
            gearState.currentSizes[selected] = ((gearState.currentSizes[selected] + 1) % 3) as GearSizeId;
            arcadeSfx.playDropStone();
            if (gearState.currentSizes[selected] === gearState.targetSizes[selected]) {
              arcadeSfx.playCollect();
              tick.addScore(60);
              tick.addSpecialCharge(28);
            }
            if (isGearPuzzleSolved(gearState)) {
              arcadeSfx.playSpecialPower();
              tick.addScore(110);
              advanceStageOrWin();
              return;
            }
          } else {
            const q = seqState.questions[seqState.currentIndex];
            if (selected === q.correctOptionIndex) {
              arcadeSfx.playCollect();
              tick.addScore(100);
              tick.addSpecialCharge(35);
              if (seqState.currentIndex + 1 < seqState.questions.length) {
                seqState.currentIndex += 1;
                selected = 0;
                tick.triggerBanner('🌟 Doğru Mantık! İkinci Örüntü Geliyor!');
              } else {
                advanceStageOrWin();
                return;
              }
            } else {
              wrongFlashTimer = 0.7;
              const lost = tick.damageHealth(
                34,
                '🤔 Örüntüdeki şekilleri sırayla incele, tekrar dene! (-34 Sağlık)',
                {
                  title: 'Atölye Dinlenme Molasında',
                  subtitle: 'Simetri ve örüntü ipuçlarını inceleyerek tekrar deneyebilirsin!',
                }
              );
              if (lost) {
                finished = true;
                return;
              }
            }
          }
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          arcadeSfx.playSpecialPower();
          if (stageKind === 'symmetry') {
            let fixed = 0;
            for (let i = 0; i < symState.rightCells.length && fixed < 2; i++) {
              if (!isSymmetryCellCorrect(symState, i)) {
                const col = i % symState.colsPerSide;
                const row = Math.floor(i / symState.colsPerSide);
                const mirrorIdx = row * symState.colsPerSide + (symState.colsPerSide - 1 - col);
                symState.rightCells[i] = symState.leftPattern[mirrorIdx];
                fixed++;
                tick.addScore(40);
              }
            }
            tick.triggerBanner('⚙️ Altın Çark! Ayna desenleri yerleşti!');
            if (isSymmetrySolved(symState)) {
              advanceStageOrWin();
              return;
            }
          } else if (stageKind === 'gears') {
            for (let i = 0; i < gearState.targetSizes.length; i++) {
              if (gearState.currentSizes[i] !== gearState.targetSizes[i]) {
                gearState.currentSizes[i] = gearState.targetSizes[i];
                tick.addScore(55);
                break;
              }
            }
            tick.triggerBanner('⚙️ Altın Çark! Dişli yuvası kilitlendi!');
            if (isGearPuzzleSolved(gearState)) {
              advanceStageOrWin();
              return;
            }
          } else {
            const q = seqState.questions[seqState.currentIndex];
            selected = q.correctOptionIndex;
            tick.triggerBanner('⚙️ Altın Çark doğru cevabı işaretledi! Tıkla!');
          }
        }
      }

      // Draw Background & Stage Header
      ctx.fillStyle =
        stageKind === 'symmetry' ? '#0F2922' : stageKind === 'gears' ? '#171C2E' : '#1E1B4B';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.strokeRect(20, 28, width - 40, height - 56);

      // Stage Progress Badges
      ['1. Simetri', '2. Dişli Mantığı', '3. IQ Örüntü'].forEach((label, idx) => {
        const bx = 250 + idx * 230;
        const active = idx + 1 === stage;
        const done = idx + 1 < stage;
        ctx.fillStyle = done ? '#16A34A' : active ? '#D4AF37' : '#1E293B';
        ctx.beginPath();
        ctx.roundRect(bx - 90, 44, 180, 32, 16);
        ctx.fill();
        ctx.fillStyle = active || done ? '#0F172A' : '#94A3B8';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(done ? `✓ ${label}` : label, bx, 65);
      });

      if (stageKind === 'symmetry') {
        // Mirror divider line
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(width / 2, 105);
        ctx.lineTo(width / 2, 468);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#F3E5AB';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Örnek Desen (Sol)', 340, 120);
        ctx.fillText('Ayna Yansımasını Kur (Sağ)', 625, 120);

        // Left Reference Grid
        symState.leftPattern.forEach((sym, idx) => {
          const r = Math.floor(idx / symState.colsPerSide);
          const c = idx % symState.colsPerSide;
          const x = 285 + c * (symCellSize + symGap);
          const y = (symState.rows === 2 ? 205 : 165) + r * (symCellSize + symGap);
          ctx.fillStyle = '#134E4A';
          ctx.beginPath();
          ctx.roundRect(x - symCellSize / 2, y - symCellSize / 2, symCellSize, symCellSize, 14);
          ctx.fill();
          ctx.strokeStyle = '#2DD4BF';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          drawSymmetrySymbol(ctx, sym, x, y, symCellSize * 0.28);
        });

        // Right Interactive Mirror Grid
        symState.rightCells.forEach((sym, idx) => {
          const pt = symRightCoords[idx];
          const ok = isSymmetryCellCorrect(symState, idx);
          const isSel = idx === selected;
          ctx.fillStyle = ok ? '#065F46' : '#1E293B';
          ctx.beginPath();
          ctx.roundRect(pt.x - symCellSize / 2, pt.y - symCellSize / 2, symCellSize, symCellSize, 14);
          ctx.fill();
          ctx.strokeStyle = isSel ? '#FDE047' : ok ? '#34D399' : '#64748B';
          ctx.lineWidth = isSel ? 5 : 3;
          ctx.stroke();
          drawSymmetrySymbol(ctx, sym, pt.x, pt.y, symCellSize * 0.28);
        });

        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Kutunun üzerine gel ve tıklayarak sol tarafın ayna simetrisini oluştur!', width / 2, height - 42);
      } else if (stageKind === 'gears') {
        const connected = countConnectedGears(gearState);
        const gearRadii = [34, 48, 62];
        const gearTeeth = [10, 14, 18];
        const gearNames = ['Küçük (10)', 'Orta (14)', 'Büyük (18)'];

        // Water Channel & Drive Shaft Bar
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(95, 256, width - 190, 28);

        // Source Waterwheel on Left
        drawGearWheel(ctx, 160, 270, 56, 16, elapsed * 1.9, '#0284C7', '#7DD3FC');
        ctx.fillStyle = '#BAE6FD';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Su Çarkı', 160, 355);

        // Center Gear Sockets
        gearSlots.forEach((pt, idx) => {
          const targetSz = gearState.targetSizes[idx];
          const curSz = gearState.currentSizes[idx];
          const isPowered = idx < connected;
          const isMatch = curSz === targetSz;
          const isSel = idx === selected;

          // Dotted Target Silhouette Ring so logic is visual & solvable by kids
          ctx.save();
          ctx.strokeStyle = isMatch ? '#34D399' : '#FDE047';
          ctx.lineWidth = isSel ? 4 : 2.5;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, gearRadii[targetSz] + 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          if (isSel) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.strokeRect(pt.x - 74, pt.y - 84, 148, 168);
          }

          const dir = idx % 2 === 0 ? -1 : 1;
          const spin = isPowered ? elapsed * 2.1 * dir : 0;
          drawGearWheel(
            ctx,
            pt.x,
            pt.y,
            gearRadii[curSz],
            gearTeeth[curSz],
            spin,
            isPowered ? '#D4AF37' : '#334155',
            isMatch ? '#FEF08A' : '#94A3B8'
          );

          ctx.fillStyle = isMatch ? '#6EE7B7' : '#F3E5AB';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Hedef: ${gearNames[targetSz]}`, pt.x, 152);
          ctx.fillText(`Takılı: ${gearNames[curSz]}`, pt.x, 382);
        });

        // Elephant Clock Bell on Right
        const allPowered = connected === gearState.targetSizes.length;
        ctx.fillStyle = allPowered ? '#FACC15' : '#475569';
        ctx.beginPath();
        ctx.arc(800, 270, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFF8E7';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔔', 800, 280);
        ctx.fillStyle = '#F3E5AB';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('Fil Saati Çanı', 800, 355);

        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Kesikli altın halkaya tam uyan dişli boyunu seçerek enerjiyi çana ulaştır!', width / 2, height - 42);
      } else {
        // Stage 3: Geometric IQ Pattern Sequence
        const q = seqState.questions[seqState.currentIndex];
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(q.prompt, width / 2, 122);

        // Draw 4 sequence items + [?] box
        const seqXs = [155, 315, 475, 635, 800];
        q.items.forEach((tok, idx) => {
          const sx = seqXs[idx];
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.roundRect(sx - 56, 152, 112, 112, 16);
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 3;
          ctx.stroke();
          drawSequenceShape(ctx, tok, sx, 200, 30);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(tok.label, sx, 250);

          // Arrow between items
          ctx.fillStyle = '#D4AF37';
          ctx.font = 'bold 22px sans-serif';
          ctx.fillText('→', sx + 80, 214);
        });

        // Mystery '?' slot
        ctx.fillStyle = wrongFlashTimer > 0 ? '#7F1D1D' : '#134E4A';
        ctx.beginPath();
        ctx.roundRect(seqXs[4] - 56, 152, 112, 112, 16);
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 48px sans-serif';
        ctx.fillText('?', seqXs[4], 224);

        // 4 Answer Option Tiles below
        ctx.fillStyle = '#CBD5E1';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Doğru şeklin üzerine gel ve tıkla:', width / 2, 304);

        q.options.forEach((opt, idx) => {
          const pt = seqOptionCoords[idx];
          const isSel = idx === selected;
          ctx.fillStyle = isSel ? '#1B4D3E' : '#1E293B';
          ctx.beginPath();
          ctx.roundRect(pt.x - 62, pt.y - 58, 124, 116, 16);
          ctx.fill();
          ctx.strokeStyle = isSel ? '#FDE047' : '#64748B';
          ctx.lineWidth = isSel ? 5 : 3;
          ctx.stroke();
          drawSequenceShape(ctx, opt, pt.x, pt.y - 10, 28);
          ctx.fillStyle = '#F3E5AB';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(opt.label, pt.x, pt.y + 42);
        });
      }
    },
  };
}

export const CiniCezeriGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="cini-cezeri"
    title="Çini Ustası & El-Cezeri Atölyesi"
    subtitle="3 farklı zekâ aşaması: Simetri Aynası, Dişli Mantığı ve Geometrik Örüntü Dizisi!"
    badgeEmoji="⚙️"
    actionLabel="Seç / Değiştir"
    specialLabel="Altın Çark"
    createController={createCiniCezeriController}
    {...props}
  />
);
