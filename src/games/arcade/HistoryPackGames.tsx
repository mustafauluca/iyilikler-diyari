import React from 'react';
import { ArcadeCanvasShell, ArcadeGameController } from './ArcadeCanvasShell';
import {
  LevelDifficultyProfile,
  TAVAF_TARGET_LAPS,
  isTavafOrbitValid,
  stepTavafPilgrimAngle,
} from '../../engine/levelProgressionLogic';
import { computeMouseSteerVector } from '../../engine/hybridInputLogic';
import { getBedirStormProfile, getUhudStageConfig } from '../../engine/arcadeUpgradesLogic';
import { getActiveQualityProfile, stepSpring1D } from '../../engine/qualitySettingsLogic';
import {
  drawArticulatedArcher2D,
  drawArticulatedExplorerTopDown2D,
  drawArticulatedPerson2D,
} from './articulated2DRenderer';
import { arcadeSfx } from '../../services/arcadeSfx';

interface ArcadeProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

/* ============================================================================
 * 3. BEDİR: KUM FIRTINASI VE KALKAN (Kalkan Stratejisi & Ok Yansıtma)
 * ============================================================================ */
function createBedirController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let px = 480;
  let py = 365;
  let shieldTimer = 0;
  let shieldCooldown = 0;
  let wideShieldTimer = 0;
  let windCalmTimer = 0;
  let rainTimer = 0;
  let progress = 0;
  let spawnTimer = 0.7;
  let bonusTimer = 3.2;
  let walkPhase = 0;
  let speedNorm = 0;
  let facing: 1 | -1 = 1;
  let leanSpring = { value: 0, velocity: 0 };
  let finished = false;
  const wellX = [220, 480, 740];
  let arrows: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    reflected: boolean;
    kind: 'arrow' | 'bomb';
  }> = [];
  let bonuses: Array<{
    x: number;
    y: number;
    vy: number;
    kind: 'shield_boost' | 'heal' | 'calm_wind';
  }> = [];
  let targets: Array<{ x: number; y: number; vx: number; hp: number }> = [];
  let raindrops: Array<{ x: number; y: number; vy: number }> = [];
  let sandGrains: Array<{ x: number; y: number; len: number; speedMul: number; alpha: number }> = [];
  let sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }> = [];

  const initSandGrains = () => {
    sandGrains = Array.from({ length: 90 }, () => ({
      x: Math.random() * 960,
      y: Math.random() * 540,
      len: 10 + Math.random() * 24,
      speedMul: 0.75 + Math.random() * 0.65,
      alpha: 0.25 + Math.random() * 0.45,
    }));
  };

  const reset = () => {
    px = 480;
    py = 365;
    shieldTimer = 0;
    shieldCooldown = 0;
    wideShieldTimer = 0;
    windCalmTimer = 0;
    rainTimer = 0;
    progress = 0;
    spawnTimer = 0.85;
    bonusTimer = 3.0;
    walkPhase = 0;
    speedNorm = 0;
    facing = 1;
    leanSpring = { value: 0, velocity: 0 };
    finished = false;
    arrows = [];
    bonuses = [];
    const tSpd = 62 * difficulty.speedScale;
    targets = [
      { x: 260, y: 95, vx: tSpd, hp: 2 },
      { x: 520, y: 125, vx: -tSpd * 1.1, hp: 2 },
      { x: 740, y: 95, vx: tSpd * 0.9, hp: 2 },
    ];
    raindrops = [];
    initSandGrains();
    sparks = [];
  };
  reset();

  const burst = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      sparks.push({ x, y, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, life: 0.45, color });
    }
  };

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const storm = getBedirStormProfile(progress, level, rainTimer > 0 || windCalmTimer > 0 ? 1 : 0);

      tick.setObjective(
        `Sv.${level}/10 · ${storm.stageName} · Fırtına: ${Math.round(storm.windSpeed)} km/s · Savunma: %${Math.round(progress)}`
      );

      if (dt > 0) {
        let moveX = input.moveX;
        let moveY = input.moveY;
        if (Math.hypot(moveX, moveY) < 0.05 && input.pointerWorld.hoverActive) {
          const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, px, py, 14, 95);
          moveX = mv.x;
          moveY = mv.y;
        }
        px = Math.max(70, Math.min(width - 70, px + moveX * 405 * dt));
        py = Math.max(290, Math.min(415, py + moveY * 225 * dt));
        speedNorm = Math.min(1, Math.hypot(moveX, moveY));
        walkPhase += dt * (2.5 + speedNorm * 10);
        if (Math.abs(moveX) > 0.08) facing = moveX > 0 ? 1 : -1;
        const qp = getActiveQualityProfile();
        stepSpring1D(leanSpring, moveX * 0.22, qp.springStiffness, qp.springDamping, dt, qp.physicsSubsteps);

        if (shieldCooldown > 0) shieldCooldown -= dt;
        if (shieldTimer > 0) shieldTimer -= dt;
        if (wideShieldTimer > 0) wideShieldTimer -= dt;
        if (windCalmTimer > 0) windCalmTimer -= dt;
        if (rainTimer > 0) rainTimer -= dt;

        if ((input.consumeAction() || input.actionHeld || input.pointerWorld.justClicked) && shieldCooldown <= 0) {
          shieldTimer = 0.52;
          shieldCooldown = 0.52;
          arcadeSfx.playShieldReflect();
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          rainTimer = 4.5;
          tick.setHealth(Math.min(100, tick.getHealth() + 40));
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🌧️ Bereket Yağmuru! Fırtına dindi, sağlığın yenilendi!');
          for (const a of arrows) {
            if (!a.reflected) burst(a.x, a.y, '#60A5FA', 5);
          }
          arrows = arrows.filter((a) => a.reflected);
          progress = Math.min(100, progress + 11 / difficulty.goalScale);
          tick.addScore(80);
          if (tick.reportProgress(progress)) {
            finished = true;
            return;
          }
        }

        for (const t of targets) {
          t.x += t.vx * dt;
          if (t.x < 90 || t.x > width - 90) t.vx *= -1;
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = (rainTimer > 0 ? 1.55 : 1.15) / difficulty.spawnRateScale;
          const targetWell = wellX[Math.floor(Math.random() * wellX.length)];
          const sx = 80 + Math.random() * (width - 160);
          const dx = targetWell - sx;
          const dy = 450 - 30;
          const len = Math.hypot(dx, dy);
          const spd = (rainTimer > 0 ? 132 : 178) * difficulty.speedScale;
          const isBomb = Math.random() < (0.22 + (progress / 100) * 0.25);
          arrows.push({
            x: sx,
            y: 36,
            vx: (dx / len) * spd,
            vy: (dy / len) * spd,
            reflected: false,
            kind: isBomb ? 'bomb' : 'arrow',
          });
        }

        bonusTimer -= dt;
        if (bonusTimer <= 0) {
          bonusTimer = 5.4;
          const roll = Math.random();
          const kind = roll < 0.36 ? 'shield_boost' : roll < 0.72 ? 'heal' : 'calm_wind';
          bonuses.push({
            x: 110 + Math.random() * (width - 220),
            y: -15,
            vy: 96 + Math.random() * 35,
            kind,
          });
        }

        for (let i = bonuses.length - 1; i >= 0; i--) {
          const b = bonuses[i];
          b.y += b.vy * dt;
          if (Math.hypot(b.x - px, b.y - py) < 42) {
            bonuses.splice(i, 1);
            arcadeSfx.playCollect();
            tick.addScore(50);
            tick.addSpecialCharge(18);
            if (b.kind === 'shield_boost') {
              wideShieldTimer = 6.0;
              tick.triggerBanner('🛡️ Geniş Kalkan Güçlendiricisi (6 sn)!');
            } else if (b.kind === 'heal') {
              tick.setHealth(Math.min(100, tick.getHealth() + 35));
              tick.triggerBanner('💧 Vaha Şifası! Sağlığın +35 yenilendi!');
            } else {
              windCalmTimer = 4.5;
              tick.triggerBanner('🌬️ Rüzgar Durdurucu! Kum fırtınası yatıştı!');
            }
            continue;
          }
          if (b.y > height + 20) bonuses.splice(i, 1);
        }

        if (rainTimer > 0 && raindrops.length < 40) {
          raindrops.push({ x: Math.random() * width, y: -10, vy: 340 + Math.random() * 140 });
        }
        for (let i = raindrops.length - 1; i >= 0; i--) {
          raindrops[i].y += raindrops[i].vy * dt;
          if (raindrops[i].y > height) raindrops.splice(i, 1);
        }

        for (let i = 0; i < storm.density && i < sandGrains.length; i++) {
          const g = sandGrains[i];
          g.x += storm.windSpeed * g.speedMul * dt;
          g.y += 28 * dt;
          if (g.x > width + 30) {
            g.x = -30;
            g.y = Math.random() * height;
          }
          if (g.y > height) g.y = 0;
        }

        const baseShield = wideShieldTimer > 0 ? 115 : 54;
        const shieldRadius = shieldTimer > 0 ? baseShield + 28 : baseShield;

        for (let i = arrows.length - 1; i >= 0; i--) {
          const a = arrows[i];
          a.x += (a.vx + (a.reflected ? 0 : storm.arrowDriftX)) * dt;
          a.y += a.vy * dt;

          if (!a.reflected && Math.abs(a.x - px) < shieldRadius && Math.abs(a.y - (py - 18)) < 28) {
            if (a.kind === 'bomb' && shieldTimer <= 0) {
              // Bomb explodes if player didn't actively raise shield
              arrows.splice(i, 1);
              burst(a.x, a.y, '#EF4444', 12);
              progress = Math.max(0, progress - 6);
              if (tick.reportProgress(progress)) {
                finished = true;
                return;
              }
              const lost = tick.damageHealth(
                36,
                '💣 Ateş bombasına aktif kalkan aç! (-36 Sağlık)',
                {
                  title: 'Kuyular Dinlenmeye Alındı',
                  subtitle: 'Aktif kalkan açarak ateş bombalarını geri yansıtabilirsin!',
                }
              );
              if (lost) {
                finished = true;
                return;
              }
              continue;
            }
            a.reflected = true;
            a.vy = -Math.abs(a.vy) * 1.45;
            a.vx = (a.x - px) * 3.1;
            arcadeSfx.playShieldReflect();
            burst(a.x, a.y, '#FDE047', 8);
            tick.addScore(a.kind === 'bomb' ? 40 : 25);
            tick.addSpecialCharge(15);
            progress = Math.min(100, progress + 5.8 / difficulty.goalScale);
            if (tick.reportProgress(progress)) {
              finished = true;
              return;
            }
            continue;
          }

          if (a.reflected) {
            for (const t of targets) {
              if (Math.hypot(a.x - t.x, a.y - t.y) < 36) {
                t.hp -= 1;
                burst(t.x, t.y, '#34D399', 10);
                arcadeSfx.playCollect();
                tick.addScore(45);
                progress = Math.min(100, progress + 6.4 / difficulty.goalScale);
                arrows.splice(i, 1);
                if (t.hp <= 0) {
                  t.hp = 2;
                  t.x = 120 + Math.random() * (width - 240);
                }
                if (tick.reportProgress(progress)) {
                  finished = true;
                  return;
                }
                break;
              }
            }
            if (a.y < -20) arrows.splice(i, 1);
            continue;
          }

          if (a.y >= 445) {
            const hitWell = wellX.some((wx) => Math.abs(a.x - wx) < 42);
            arrows.splice(i, 1);
            if (hitWell) {
              burst(a.x, 450, '#FB7185', 8);
              progress = Math.max(0, progress - 5);
              if (tick.reportProgress(progress)) {
                finished = true;
                return;
              }
              const lost = tick.damageHealth(
                a.kind === 'bomb' ? 45 : 34,
                `💦 Kuyu isabet aldı! (-${a.kind === 'bomb' ? 45 : 34} Sağlık)`,
                {
                  title: 'Kuyular Dinlenmeye Alındı',
                  subtitle: 'Kalkan duvarını zamanında kurarak tüm kuyuları yeniden koruyabilirsin!',
                }
              );
              if (lost) {
                finished = true;
                return;
              }
            }
          }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          if (s.life <= 0) sparks.splice(i, 1);
        }

        if (progress >= 100) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Bedir Kuyuları Korundu!`,
            subtitle: 'Kum fırtınasını aşıp Bereket Yağmuru ve kalkanla tüm su kuyularını savundun!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // Dynamic Desert Stage Sky & Shifting Dunes
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      if (rainTimer > 0) {
        bg.addColorStop(0, '#1E3A8A');
        bg.addColorStop(0.55, '#0284C7');
        bg.addColorStop(1, '#4D7C0F');
      } else if (storm.desertStage === 1) {
        bg.addColorStop(0, '#7C2D12');
        bg.addColorStop(0.52, '#EA580C');
        bg.addColorStop(1, '#FCD34D');
      } else if (storm.desertStage === 2) {
        bg.addColorStop(0, '#0F172A');
        bg.addColorStop(0.55, '#312E81');
        bg.addColorStop(1, '#78350F');
      } else {
        bg.addColorStop(0, '#451A03');
        bg.addColorStop(0.55, '#D97706');
        bg.addColorStop(1, '#FDE68A');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      if (storm.desertStage === 2 && rainTimer <= 0) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(835, 68, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        for (let st = 0; st < 12; st++) {
          ctx.fillRect(80 + st * 76, 48 + (st % 3) * 28, 3, 3);
        }
      }

      // Parallax Desert Mountains / Palm Silhouette depending on desertStage
      ctx.fillStyle =
        rainTimer > 0
          ? 'rgba(63, 98, 18, 0.5)'
          : storm.desertStage === 1
          ? 'rgba(154, 52, 18, 0.52)'
          : storm.desertStage === 2
          ? 'rgba(30, 41, 59, 0.7)'
          : 'rgba(180, 83, 9, 0.38)';
      ctx.beginPath();
      ctx.moveTo(0, 420);
      ctx.quadraticCurveTo(220, storm.desertStage === 1 ? 330 : 370, 480, 420);
      ctx.quadraticCurveTo(730, storm.desertStage === 0 ? 345 : 378, width, 420);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle =
        rainTimer > 0 ? '#3F6212' : storm.desertStage === 1 ? '#C28B4E' : storm.desertStage === 2 ? '#92754F' : '#D9B382';
      ctx.fillRect(0, 420, width, 120);

      for (const wx of wellX) {
        ctx.fillStyle = '#57534E';
        ctx.beginPath();
        ctx.roundRect(wx - 34, 438, 68, 40, 10);
        ctx.fill();
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.ellipse(wx, 444, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#BAE6FD';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      for (const t of targets) {
        ctx.fillStyle = '#991B1B';
        ctx.beginPath();
        ctx.roundRect(t.x - 28, t.y - 16, 56, 32, 10);
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#FEF3C7';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎯', t.x, t.y + 5);
      }

      for (const b of bonuses) {
        ctx.fillStyle = b.kind === 'heal' ? '#10B981' : b.kind === 'shield_boost' ? '#D97706' : '#0284C7';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.kind === 'heal' ? '💧' : b.kind === 'shield_boost' ? '🛡️' : '🌬️', b.x, b.y + 7);
      }

      for (const a of arrows) {
        if (a.kind === 'bomb') {
          ctx.save();
          ctx.translate(a.x, a.y);
          ctx.fillStyle = a.reflected ? '#FDE047' : '#DC2626';
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💣', 0, 6);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(a.x, a.y);
          ctx.rotate(Math.atan2(a.vy, a.vx));
          ctx.strokeStyle = a.reflected ? '#FDE047' : '#FECACA';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-12, 0);
          ctx.lineTo(12, 0);
          ctx.stroke();
          ctx.fillStyle = a.reflected ? '#F59E0B' : '#EF4444';
          ctx.beginPath();
          ctx.moveTo(15, 0);
          ctx.lineTo(6, -5);
          ctx.lineTo(6, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      const qpDraw = getActiveQualityProfile();
      drawArticulatedPerson2D(ctx, {
        x: px,
        y: py + 28,
        facing,
        walkPhase: walkPhase || elapsed * 2,
        speedNorm,
        grounded: true,
        lean: leanSpring.value,
        scale: 1.05,
        robeColor: '#245848',
        cloakColor: '#316E5B',
        sashColor: '#D8BA6A',
        turbanColor: '#F3ECE0',
        prop: 'shield',
        propPulse: shieldTimer > 0 ? 1 : 0,
        quality: qpDraw,
      });

      ctx.save();
      ctx.translate(px, py);
      const baseDrawW = wideShieldTimer > 0 ? 156 : 86;
      const shieldW = shieldTimer > 0 ? baseDrawW + 40 : baseDrawW;
      ctx.fillStyle = shieldTimer > 0 ? '#F6D87B' : wideShieldTimer > 0 ? '#65B9E6' : '#D4AF37';
      ctx.beginPath();
      ctx.roundRect(-shieldW / 2, -26, shieldW, 15, 7.5);
      ctx.fill();
      ctx.strokeStyle = '#FFF8E7';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Dynamic blowing sandstorm grains & warm desert visibility veil
      if (rainTimer <= 0 && windCalmTimer <= 0) {
        ctx.fillStyle = `rgba(245, 198, 122, ${storm.visibilityAlpha})`;
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
        ctx.lineWidth = 2;
        for (let i = 0; i < storm.density && i < sandGrains.length; i++) {
          const g = sandGrains[i];
          ctx.globalAlpha = g.alpha;
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(g.x + g.len, g.y + 3);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (rainTimer > 0) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
        ctx.lineWidth = 2;
        for (const r of raindrops) {
          ctx.beginPath();
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - 3, r.y + 14);
          ctx.stroke();
        }
      }

      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, s.life * 2);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = 'rgba(18,19,22,0.72)';
      ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(width / 2 - 138, height - 22, (276 * progress) / 100, 8);
    },
  };
}

export const BedirGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="bedir"
    title="Bedir: Kum Fırtınası ve Kalkan"
    subtitle="3 Su Kuyusunu kalkan duvarınla koru, okları yansıt ve Bereket Yağmuru'nu çağır!"
    badgeEmoji="🛡️"
    actionLabel="Kalkan Kur"
    specialLabel="Bereket Yağmuru"
    createController={createBedirController}
    {...props}
  />
);

/* ============================================================================
 * 4. UHUD: OKÇULAR TEPESİ MUHAFIZI (Tepe Savunma & Nişan)
 * ============================================================================ */
function createUhudController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  const maxStages = level <= 2 ? 2 : 3;
  let stage = 1;
  let stageProgress = 0;
  let archerX = 165;
  let aimDeg = 12;
  let cooldown = 0;
  let spawnTimer = 0.9;
  let bombTimer = 3.2;
  let healTimer = 7.0;
  let walkPhase = 0;
  let speedNorm = 0;
  let drawPullSpring = { value: 0.7, velocity: 0 };
  let finished = false;
  let arrows: Array<{ x: number; y: number; vx: number; vy: number; golden: boolean }> = [];
  let targets: Array<{ x: number; y: number; vx: number; kind: 'target' | 'sneak'; hp: number }> = [];
  let firebombs: Array<{ x: number; y: number; vx: number; vy: number }> = [];
  let heals: Array<{ x: number; y: number; vx: number }> = [];
  let puffs: Array<{ x: number; y: number; life: number; color: string }> = [];

  const spawnStageWave = (st: number) => {
    const spd = (68 + st * 8) * difficulty.speedScale;
    targets = [
      { x: 560, y: 390, vx: -spd, kind: 'target', hp: 1 },
      { x: 780, y: 330, vx: -spd * 1.15, kind: 'sneak', hp: 1 },
    ];
    firebombs = [];
  };

  const reset = () => {
    stage = 1;
    stageProgress = 0;
    archerX = 165;
    aimDeg = 12;
    cooldown = 0;
    spawnTimer = 1.0;
    bombTimer = 3.4;
    healTimer = 7.5;
    walkPhase = 0;
    speedNorm = 0;
    drawPullSpring = { value: 0.7, velocity: 0 };
    finished = false;
    arrows = [];
    heals = [];
    puffs = [];
    spawnStageWave(1);
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, input } = tick;
      if (finished) return;

      // Scene changes STRICTLY per stage (never per arrow shot!)
      const stageCfg = getUhudStageConfig(level, stage);
      const hillTopY = stageCfg.hillTopY;
      const archerY = hillTopY - 18;
      const onHillTop = archerX >= 70 && archerX <= 260;
      const overallProgress = ((stage - 1 + stageProgress / 100) / maxStages) * 100;

      tick.setObjective(
        `Sv.${level}/10 · Aşama ${stage}/${maxStages}: ${stageCfg.elevationLabel} (${onHillTop ? '2x Bonus' : 'Tepeye Dön!'}) · %${Math.round(stageProgress)}`
      );

      if (dt > 0) {
        let moveX = input.moveX;
        if (Math.abs(moveX) < 0.05 && input.pointerWorld.hoverActive && input.pointerWorld.x < 330) {
          const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, archerX, archerY, 16, 85);
          moveX = mv.x;
        }
        archerX = Math.max(60, Math.min(310, archerX + moveX * 210 * dt));
        speedNorm = Math.min(1, Math.abs(moveX));
        walkPhase += dt * (2 + speedNorm * 9);
        aimDeg = Math.max(-46, Math.min(48, aimDeg + input.moveY * 60 * dt));
        if ((input.pointerWorld.down || input.pointerWorld.hoverActive) && input.pointerWorld.x > archerX + 18) {
          const ptrDeg =
            (Math.atan2(input.pointerWorld.y - archerY, input.pointerWorld.x - (archerX + 26)) * 180) /
            Math.PI;
          aimDeg = Math.max(-46, Math.min(48, ptrDeg));
        }
        if (cooldown > 0) cooldown -= dt;

        const wantShoot =
          input.consumeAction() || input.actionHeld || input.pointerWorld.justClicked;
        if (wantShoot && cooldown <= 0) {
          cooldown = 0.28;
          drawPullSpring.velocity = -14;
          const rad = (aimDeg * Math.PI) / 180;
          const spd = 650;
          arrows.push({
            x: archerX + 26,
            y: archerY,
            vx: Math.cos(rad) * spd,
            vy: Math.sin(rad) * spd,
            golden: false,
          });
          arcadeSfx.playDropStone();
        }
        const qpUhud = getActiveQualityProfile();
        stepSpring1D(
          drawPullSpring,
          cooldown > 0.14 ? 0.15 : 0.85,
          qpUhud.springStiffness,
          qpUhud.springDamping,
          dt,
          qpUhud.physicsSubsteps
        );

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🏹 Altın Ok Yağmuru! Geçitteki tüm engeller durduruldu!');
          firebombs = [];
          for (let k = -4; k <= 4; k++) {
            const rad = ((k * 8) * Math.PI) / 180;
            arrows.push({
              x: archerX + 24,
              y: archerY,
              vx: Math.cos(rad) * 710,
              vy: Math.sin(rad) * 710,
              golden: true,
            });
          }
        }

        spawnTimer -= dt;
        const maxTargets = Math.min(8, 3 + Math.ceil(level * 0.5) + (stage - 1));
        if (spawnTimer <= 0 && targets.length < maxTargets) {
          spawnTimer = Math.max(0.75, 1.55 / difficulty.spawnRateScale);
          targets.push({
            x: width + 30,
            y: 250 + Math.random() * 195,
            vx: -(68 + stage * 8 + Math.random() * 48) * difficulty.speedScale,
            kind: Math.random() > 0.45 ? 'sneak' : 'target',
            hp: 1,
          });
        }

        bombTimer -= dt;
        if (bombTimer <= 0) {
          bombTimer = Math.max(2.2, 4.2 - level * 0.14);
          firebombs.push({
            x: width - 40,
            y: 340,
            vx: -235 - stage * 18,
            vy: -(255 + Math.random() * 80),
          });
        }

        healTimer -= dt;
        if (healTimer <= 0) {
          healTimer = 8.5;
          heals.push({ x: 300, y: hillTopY - 24, vx: -85 });
        }

        for (let i = heals.length - 1; i >= 0; i--) {
          const h = heals[i];
          h.x += h.vx * dt;
          if (Math.hypot(archerX - h.x, archerY - h.y) < 38) {
            heals.splice(i, 1);
            tick.setHealth(Math.min(100, tick.getHealth() + 25));
            arcadeSfx.playCollect();
            tick.triggerBanner('❤️ Şifa Paketi! +25 Sağlık');
          } else if (h.x < 40) {
            heals.splice(i, 1);
          }
        }

        for (let i = arrows.length - 1; i >= 0; i--) {
          const a = arrows[i];
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.vy += 320 * dt;
          if (a.x > width + 30 || a.y > height + 20) {
            arrows.splice(i, 1);
            continue;
          }

          let arrowConsumed = false;
          for (let j = firebombs.length - 1; j >= 0; j--) {
            const fb = firebombs[j];
            if (Math.hypot(a.x - fb.x, a.y - fb.y) < 30) {
              arrows.splice(i, 1);
              firebombs.splice(j, 1);
              puffs.push({ x: fb.x, y: fb.y, life: 0.45, color: '#FB923C' });
              arcadeSfx.playCollect();
              tick.addScore(40);
              arrowConsumed = true;
              break;
            }
          }
          if (arrowConsumed) continue;

          for (let j = targets.length - 1; j >= 0; j--) {
            const t = targets[j];
            if (Math.hypot(a.x - t.x, a.y - t.y) < 32) {
              arrows.splice(i, 1);
              targets.splice(j, 1);
              puffs.push({ x: t.x, y: t.y, life: 0.45, color: '#FDE047' });
              arcadeSfx.playCollect();
              const bonus = onHillTop ? 1.5 : 1.0;
              tick.addScore(Math.round(35 * bonus));
              tick.addSpecialCharge(16);
              stageProgress = Math.min(100, stageProgress + (9.5 * bonus) / difficulty.goalScale);
              break;
            }
          }
        }

        for (let i = firebombs.length - 1; i >= 0; i--) {
          const fb = firebombs[i];
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;
          fb.vy += 245 * dt;
          if (Math.hypot(fb.x - archerX, fb.y - archerY) < 34) {
            firebombs.splice(i, 1);
            puffs.push({ x: fb.x, y: fb.y, life: 0.45, color: '#EF4444' });
            const lost = tick.damageHealth(36, '💣 Ateş güllesinden uzaklaş! (-36 Sağlık)', {
              title: 'Geçit Dinlenmeye Alındı',
              subtitle: 'Gelen ateş güllelerini okla vurarak tepeden ayrılmadan geçidi koru!',
            });
            if (lost) {
              finished = true;
              return;
            }
            continue;
          }
          if (fb.x < -30 || fb.y > height + 30) firebombs.splice(i, 1);
        }

        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          t.x += t.vx * dt;
          if (t.x < 280) {
            targets.splice(i, 1);
            stageProgress = Math.max(0, stageProgress - 8);
            const lost = tick.damageHealth(34, '⚠️ Geçide yaklaşan var! (-34 Sağlık)', {
              title: 'Geçit Dinlenmeye Alındı',
              subtitle: 'Ayneyn tepesinden ayrılmadan geçidi yeniden korumaya var mısın?',
            });
            if (lost) {
              finished = true;
              return;
            }
          }
        }

        for (let i = puffs.length - 1; i >= 0; i--) {
          puffs[i].life -= dt;
          if (puffs[i].life <= 0) puffs.splice(i, 1);
        }

        if (tick.reportProgress(((stage - 1 + stageProgress / 100) / maxStages) * 100)) {
          finished = true;
          return;
        }

        if (stageProgress >= 100) {
          if (stage < maxStages) {
            stage += 1;
            stageProgress = 0;
            tick.setHealth(Math.min(100, tick.getHealth() + 30));
            spawnStageWave(stage);
            const nextCfg = getUhudStageConfig(level, stage);
            arcadeSfx.playSpecialPower();
            tick.triggerBanner(`⛰️ Aşama ${stage}/${maxStages}: ${nextCfg.name}!`);
          } else {
            finished = true;
            tick.triggerFinish({
              won: true,
              title: `${level}. Seviye: Okçular Tepesi Korundu!`,
              subtitle: 'Tüm aşamalarda Ayneyn geçidini görev yerinden ayrılmadan emniyete aldın!',
              stars: difficulty.baseStars,
            });
            return;
          }
        }
      }

      // === RENDER STAGE-LOCKED UHUD TERRAIN & SKY ===
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, stageCfg.skyColors[0]);
      sky.addColorStop(0.52, stageCfg.skyColors[1]);
      sky.addColorStop(1, stageCfg.skyColors[2]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Sun / Moon orb per stage
      ctx.fillStyle = stageCfg.sunOrMoon === 'sunset' ? '#FB923C' : '#FEF08A';
      ctx.beginPath();
      ctx.arc(stageCfg.stageKey === 1 ? 790 : 660, stageCfg.stageKey === 2 ? 120 : 84, 28, 0, Math.PI * 2);
      ctx.fill();

      // Mountain Ridge
      ctx.fillStyle = stageCfg.mountainColor;
      ctx.beginPath();
      ctx.moveTo(260, 480);
      ctx.lineTo(440, stageCfg.stageKey === 2 ? 190 : 135);
      ctx.lineTo(670, stageCfg.stageKey === 1 ? 200 : 255);
      ctx.lineTo(860, stageCfg.stageKey === 1 ? 105 : 140);
      ctx.lineTo(width, 280);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Valley Ground
      ctx.fillStyle = stageCfg.groundColor;
      ctx.fillRect(0, 440, width, 100);

      // Archer's Elevation Hill (changes height ONLY between stages!)
      ctx.fillStyle = stageCfg.hillColor;
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, hillTopY);
      ctx.lineTo(275, hillTopY);
      ctx.lineTo(345, height);
      ctx.closePath();
      ctx.fill();

      if (stageCfg.fortressWall) {
        ctx.fillStyle = '#334155';
        for (let b = 20; b <= 230; b += 46) {
          ctx.fillRect(b, hillTopY - 18, 28, 18);
        }
      }

      ctx.strokeStyle = onHillTop ? '#34D399' : '#F87171';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(65, hillTopY - 14, 200, 16);
      ctx.setLineDash([]);

      const rad = (aimDeg * Math.PI) / 180;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
      for (let d = 1; d <= 5; d++) {
        const tt = d * 0.12;
        const dx = archerX + 26 + Math.cos(rad) * 650 * tt;
        const dy = archerY + Math.sin(rad) * 650 * tt + 0.5 * 320 * tt * tt;
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      drawArticulatedArcher2D(ctx, {
        x: archerX,
        y: hillTopY,
        aimRad: rad,
        walkPhase,
        speedNorm,
        drawPull: Math.max(0, Math.min(1, drawPullSpring.value)),
        quality: getActiveQualityProfile(),
      });

      for (const h of heals) {
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❤️', h.x, h.y);
      }

      for (const fb of firebombs) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💣', fb.x, fb.y + 8);
      }

      for (const t of targets) {
        ctx.fillStyle = t.kind === 'sneak' ? '#991B1B' : '#1E293B';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.kind === 'sneak' ? '🚩' : '🛡️', t.x, t.y + 6);
      }

      for (const a of arrows) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));
        ctx.strokeStyle = a.golden ? '#FDE047' : '#FFF8E7';
        ctx.lineWidth = a.golden ? 4 : 3;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of puffs) {
        ctx.globalAlpha = p.life * 2;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = 'rgba(18,19,22,0.72)';
      ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(width / 2 - 138, height - 22, (276 * overallProgress) / 100, 8);
    },
  };
}

export const UhudGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="uhud"
    title="Uhud: Okçular Tepesi Muhafızı"
    subtitle="Tepeden ayrılmadan nişan al, geçidi koru ve Altın Ok Yağmuru'nu kullan!"
    badgeEmoji="🏹"
    actionLabel="Ok At"
    specialLabel="Altın Ok Yağmuru"
    createController={createUhudController}
    {...props}
  />
);

/* ============================================================================
 * 5. MEKKE'NİN FETHİ: 4 KOLDAN BARIŞ YÜRÜYÜŞÜ
 * ============================================================================ */
function createMekkeFetihController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let px = 480;
  let py = 270;
  let progress = 0;
  let bannerTimer = 0;
  let spawnTimer = 0.9;
  let walkPhase = 0;
  let speedNorm = 0;
  let headingRad = 0;
  let finished = false;
  let lives = 3;
  let barricades: Array<{ x: number; y: number; vx: number; vy: number }> = [];
  let doves: Array<{ x: number; y: number; vx: number; vy: number }> = [];

  const reset = () => {
    px = 480;
    py = 270;
    progress = 0;
    bannerTimer = 0;
    spawnTimer = 0.9;
    walkPhase = 0;
    speedNorm = 0;
    headingRad = 0;
    finished = false;
    lives = 3;
    barricades = [];
    doves = [];
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const cx = width / 2;
      const cy = height / 2;
      tick.setObjective(`Sv.${level}/10 · 4 Vadiden Barış Yolunu Aç · İlerleme: %${Math.round(progress)}`);

      if (dt > 0) {
        let moveX = input.moveX;
        let moveY = input.moveY;
        if (Math.hypot(moveX, moveY) < 0.05 && input.pointerWorld.hoverActive) {
          const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, px, py, 14, 95);
          moveX = mv.x;
          moveY = mv.y;
        }
        px = Math.max(60, Math.min(width - 60, px + moveX * 375 * dt));
        py = Math.max(60, Math.min(height - 60, py + moveY * 375 * dt));
        speedNorm = Math.min(1, Math.hypot(moveX, moveY));
        walkPhase += dt * (2.2 + speedNorm * 10);
        if (speedNorm > 0.1) headingRad = Math.atan2(moveY, moveX);
        if (bannerTimer > 0) bannerTimer -= dt;

        if (input.consumeAction() || input.pointerWorld.justClicked) {
          arcadeSfx.playJump();
          let clearedAny = false;
          for (let i = barricades.length - 1; i >= 0; i--) {
            const b = barricades[i];
            if (Math.hypot(px - b.x, py - b.y) < 118) {
              doves.push({ x: b.x, y: b.y, vx: (cx - b.x) * 1.4, vy: (cy - b.y) * 1.4 });
              barricades.splice(i, 1);
              tick.addScore(40);
              tick.addSpecialCharge(18);
              progress = Math.min(100, progress + 10 / difficulty.goalScale);
              clearedAny = true;
            }
          }
          if (clearedAny) arcadeSfx.playCollect();
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          bannerTimer = 3.4;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🕊️ Genel Af Sancağı! Tüm engeller Barış Güvercinlerine dönüştü!');
          for (const b of barricades) {
            doves.push({ x: b.x, y: b.y, vx: (cx - b.x) * 1.5, vy: (cy - b.y) * 1.5 });
            tick.addScore(35);
            progress = Math.min(100, progress + 8 / difficulty.goalScale);
          }
          barricades = [];
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = Math.max(0.55, 1.35 / difficulty.spawnRateScale);
          const dir = Math.floor(Math.random() * 4);
          const spd = 65 * difficulty.speedScale;
          if (dir === 0) barricades.push({ x: cx, y: 20, vx: 0, vy: spd });
          if (dir === 1) barricades.push({ x: width - 20, y: cy, vx: -spd, vy: 0 });
          if (dir === 2) barricades.push({ x: cx, y: height - 20, vx: 0, vy: -spd });
          if (dir === 3) barricades.push({ x: 20, y: cy, vx: spd, vy: 0 });
        }

        for (let i = barricades.length - 1; i >= 0; i--) {
          const b = barricades[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (Math.hypot(b.x - cx, b.y - cy) < 42) {
            barricades.splice(i, 1);
            lives -= 1;
            tick.setLives(lives);
            arcadeSfx.playGentleHit();
            if (lives <= 0) {
              finished = true;
              tick.triggerFinish({
                won: false,
                title: 'Kervan Yolları Beklemede',
                subtitle: '4 vadideki barikatları zamanında kaldırıp barış yürüyüşünü tamamla!',
                stars: 2,
              });
              return;
            }
          }
        }

        for (let i = doves.length - 1; i >= 0; i--) {
          const d = doves[i];
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (Math.hypot(d.x - cx, d.y - cy) < 28) doves.splice(i, 1);
        }

        if (progress >= 100) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Barış Yürüyüşü Tamam!`,
            subtitle: 'Genel Af Sancağı altında tüm kollar huzurla buluştu ve beyaz güvercinler uçtu!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      ctx.fillStyle = bannerTimer > 0 ? '#14532D' : '#E7D3B0';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#D6B88D';
      ctx.fillRect(cx - 52, 0, 104, height);
      ctx.fillRect(0, cy - 52, width, 104);

      ctx.fillStyle = '#FAF7F0';
      ctx.beginPath();
      ctx.arc(cx, cy, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#121316';
      ctx.fillRect(cx - 22, cy - 22, 44, 44);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(cx - 22, cy - 12, 44, 6);

      const pulse = (elapsed * 32) % 60;
      const qpMekke = getActiveQualityProfile();
      for (let k = 0; k < 3; k++) {
        drawArticulatedExplorerTopDown2D(ctx, { x: cx - 18 + (k % 2) * 36, y: 60 + k * 58 + pulse * 0.4, headingRad: Math.PI / 2, walkPhase: elapsed * 6 + k, speedNorm: 0.7, radiusScale: 0.56, quality: qpMekke });
        drawArticulatedExplorerTopDown2D(ctx, { x: cx - 18 + (k % 2) * 36, y: height - 60 - k * 58 - pulse * 0.4, headingRad: -Math.PI / 2, walkPhase: elapsed * 6 + k, speedNorm: 0.7, radiusScale: 0.56, quality: qpMekke });
        drawArticulatedExplorerTopDown2D(ctx, { x: 90 + k * 85 + pulse * 0.4, y: cy - 16 + (k % 2) * 32, headingRad: 0, walkPhase: elapsed * 6 + k, speedNorm: 0.7, radiusScale: 0.56, quality: qpMekke });
        drawArticulatedExplorerTopDown2D(ctx, { x: width - 90 - k * 85 - pulse * 0.4, y: cy - 16 + (k % 2) * 32, headingRad: Math.PI, walkPhase: elapsed * 6 + k, speedNorm: 0.7, radiusScale: 0.56, quality: qpMekke });
      }

      for (const b of barricades) {
        ctx.fillStyle = '#78716C';
        ctx.beginPath();
        ctx.roundRect(b.x - 20, b.y - 16, 40, 32, 8);
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FEF3C7';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🪨', b.x, b.y + 5);
      }

      for (const d of doves) {
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🕊️', d.x, d.y + 6);
      }

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 56, 0, Math.PI * 2);
      ctx.stroke();
      drawArticulatedExplorerTopDown2D(ctx, {
        x: px,
        y: py,
        headingRad,
        walkPhase,
        speedNorm,
        robeColor: '#255F4D',
        accentColor: '#EAD07A',
        prop: 'flag',
        auraColor: 'rgba(234, 208, 122, 0.22)',
        radiusScale: 1.08,
        quality: qpMekke,
      });

      ctx.fillStyle = 'rgba(18,19,22,0.72)';
      ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(width / 2 - 138, height - 22, (276 * progress) / 100, 8);
    },
  };
}

export const MekkeFetihGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="mekke-fethi"
    title="Mekke’nin Fethi: Barış Yürüyüşü"
    subtitle="4 koldan ilerleyen birliklerin önündeki taşları kaldır ve Genel Af Sancağı'nı dalgalandır!"
    badgeEmoji="🕊️"
    lifeTheme="rose"
    actionLabel="Yol Aç"
    specialLabel="Genel Af Sancağı"
    createController={createMekkeFetihController}
    {...props}
  />
);

/* ============================================================================
 * 6. TAVAF YARDIMCISI: KABE AVLUSU (7 Tur Saat Yönü Tersi Yörünge & Yeşil Çıkış)
 * ============================================================================ */
interface Pilgrim {
  id: number;
  angle: number;
  radius: number;
  targetLaneRadius: number;
  angularSpeed: number;
  cumulativeRad: number;
  laps: number;
  drifting: boolean;
  driftRate: number;
  state: 'orbiting' | 'exiting_green' | 'exited';
  exitAlpha: number;
  robeHue: string;
}

function createTavafYardimcisiController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  const lanes = [108, 152, 196];
  const targetExits = Math.min(10, 2 + level); // Lv1 = 3 exits, Lv10 = 10 exits
  const maxActivePilgrims = Math.min(7, 3 + Math.floor(level / 2));

  let px = 480;
  let py = 445;
  let completedCount = 0;
  let nextPilgrimId = 1;
  let driftEventTimer = 1.6;
  let harmonyTimer = 0;
  let walkPhase = 0;
  let speedNorm = 0;
  let headingRad = -Math.PI / 2;
  let finished = false;
  let pilgrims: Pilgrim[] = [];
  let sparkles: Array<{ x: number; y: number; vy: number; life: number; color: string }> = [];

  const spawnPilgrim = (initialSpreadIdx = 0) => {
    const laneR = lanes[nextPilgrimId % lanes.length];
    const startAngle = (initialSpreadIdx * Math.PI * 2) / Math.max(3, maxActivePilgrims);
    // Kid-friendly rapid orbit speed so 7 laps finish briskly while staying visible
    const baseOmega = 1.65 + difficulty.speedScale * 0.55;
    const robes = ['#FAF7F0', '#F8FAFC', '#E2E8F0', '#FEF3C7'];
    pilgrims.push({
      id: nextPilgrimId++,
      angle: startAngle,
      radius: laneR,
      targetLaneRadius: laneR,
      angularSpeed: baseOmega + (Math.random() * 0.25 - 0.1),
      cumulativeRad: 0,
      laps: 0,
      drifting: false,
      driftRate: 0,
      state: 'orbiting',
      exitAlpha: 1,
      robeHue: robes[nextPilgrimId % robes.length],
    });
  };

  const reset = () => {
    px = 480;
    py = 445;
    completedCount = 0;
    nextPilgrimId = 1;
    driftEventTimer = 1.4;
    harmonyTimer = 0;
    finished = false;
    pilgrims = [];
    sparkles = [];
    for (let i = 0; i < Math.min(maxActivePilgrims, targetExits); i++) {
      spawnPilgrim(i);
    }
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const cx = width / 2;
      const cy = height / 2;
      const driftingCount = pilgrims.filter((p) => p.state === 'orbiting' && p.drifting).length;

      tick.setObjective(
        `Sv.${level}/10 · 7 Tur Yeşil Çıkış: ${completedCount}/${targetExits} · Yörünge Dışı: ${driftingCount}`
      );

      if (dt > 0) {
        if (harmonyTimer > 0) harmonyTimer -= dt;

        // Player movement around courtyard (keyboard, touch, or desktop mouse hover)
        let moveX = input.moveX;
        let moveY = input.moveY;
        if (Math.hypot(moveX, moveY) < 0.05 && input.pointerWorld.hoverActive) {
          const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, px, py, 16, 100);
          moveX = mv.x;
          moveY = mv.y;
        }
        px = Math.max(46, Math.min(width - 46, px + moveX * 370 * dt));
        py = Math.max(46, Math.min(height - 46, py + moveY * 370 * dt));
        speedNorm = Math.min(1, Math.hypot(moveX, moveY));
        walkPhase += dt * (2.2 + speedNorm * 10);
        if (speedNorm > 0.1) headingRad = Math.atan2(moveY, moveX);
        speedNorm = Math.min(1, Math.hypot(moveX, moveY));
        walkPhase += dt * (2.2 + speedNorm * 10);
        if (speedNorm > 0.1) headingRad = Math.atan2(moveY, moveX);

        // Direct tap/click on canvas guides nearest drifting pilgrim or walks toward target
        const tapGuide = input.pointerWorld.justClicked;
        const actionPressed = input.consumeAction();

        if (actionPressed || tapGuide) {
          const refX = tapGuide ? input.pointerWorld.x : px;
          const refY = tapGuide ? input.pointerWorld.y : py;
          let guidedAny = false;
          for (const p of pilgrims) {
            if (p.state !== 'orbiting') continue;
            const hx = cx + Math.cos(p.angle) * p.radius;
            const hy = cy + Math.sin(p.angle) * p.radius;
            if (Math.hypot(refX - hx, refY - hy) < 120) {
              p.radius = p.targetLaneRadius;
              p.drifting = false;
              p.driftRate = 0;
              guidedAny = true;
              tick.addScore(30);
              tick.addSpecialCharge(18);
              sparkles.push({ x: hx, y: hy, vy: -40, life: 0.7, color: '#FDE047' });
            }
          }
          if (guidedAny) {
            arcadeSfx.playCollect();
          } else if (actionPressed) {
            arcadeSfx.playBubble();
          }
        }

        // Special Power: Düzen Işığı (harmonizes all drifting pilgrims immediately!)
        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          harmonyTimer = 3.5;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🕌 Düzen Işığı! Tüm hacılar Tavaf yörüngesine girdi ve hızlandı!');
          for (const p of pilgrims) {
            if (p.state === 'orbiting') {
              p.radius = p.targetLaneRadius;
              p.drifting = false;
              p.driftRate = 0;
              p.cumulativeRad += Math.PI * 1.4; // helpful boost toward 7th lap!
              tick.addScore(25);
            }
          }
        }

        // Trigger gentle radial drift on random pilgrim
        driftEventTimer -= dt;
        if (driftEventTimer <= 0 && harmonyTimer <= 0) {
          driftEventTimer = Math.max(1.2, 2.8 / difficulty.spawnRateScale);
          const candidates = pilgrims.filter((p) => p.state === 'orbiting' && !p.drifting);
          if (candidates.length > 0) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            pick.drifting = true;
            pick.driftRate = (Math.random() > 0.5 ? 1 : -1) * (34 + level * 4.5);
          }
        }

        // Update all pilgrims
        for (let i = pilgrims.length - 1; i >= 0; i--) {
          const p = pilgrims[i];
          if (p.state === 'orbiting') {
            if (p.drifting) {
              p.radius = Math.max(78, Math.min(246, p.radius + p.driftRate * dt));
              // Auto-guide gently if player stands right next to them while moving
              const hx = cx + Math.cos(p.angle) * p.radius;
              const hy = cy + Math.sin(p.angle) * p.radius;
              if (Math.hypot(px - hx, py - hy) < 42) {
                p.radius += (p.targetLaneRadius - p.radius) * Math.min(1, dt * 8);
                if (Math.abs(p.radius - p.targetLaneRadius) < 12) {
                  p.radius = p.targetLaneRadius;
                  p.drifting = false;
                  p.driftRate = 0;
                  arcadeSfx.playCollect();
                  tick.addScore(25);
                  tick.addSpecialCharge(14);
                }
              }
            }

            const inOrbit = isTavafOrbitValid(p.radius, p.targetLaneRadius, 28);
            const speedMul = harmonyTimer > 0 ? 1.55 : 1.0;
            const step = stepTavafPilgrimAngle(
              p.angle,
              p.angularSpeed * speedMul,
              dt,
              inOrbit,
              p.cumulativeRad
            );
            p.angle = step.nextAngle;
            p.cumulativeRad = step.nextCumulativeRad;
            p.laps = step.lapsCompleted;

            if (step.completedSevenLaps) {
              p.state = 'exiting_green';
              p.drifting = false;
              p.laps = TAVAF_TARGET_LAPS;
              arcadeSfx.playCollect();
              tick.addScore(100);
              tick.addSpecialCharge(22);
              const gx = cx + Math.cos(p.angle) * p.radius;
              const gy = cy + Math.sin(p.angle) * p.radius;
              sparkles.push({ x: gx, y: gy, vy: -55, life: 1.0, color: '#22C55E' });
              tick.triggerBanner('✅ Bir hacı 7 turu tamamladı ve yeşile dönüp huzurla çıkıyor!');
            }
          } else if (p.state === 'exiting_green') {
            // Turn emerald green and glide gracefully outward to courtyard exit!
            p.radius += 135 * dt;
            p.exitAlpha = Math.max(0, 1 - (p.radius - 210) / 170);
            if (p.radius > 340 || p.exitAlpha <= 0.05) {
              p.state = 'exited';
              completedCount += 1;
              pilgrims.splice(i, 1);
              if (completedCount + pilgrims.length < targetExits && pilgrims.length < maxActivePilgrims) {
                spawnPilgrim(Math.floor(Math.random() * 6));
              }
            }
          }
        }

        for (let i = sparkles.length - 1; i >= 0; i--) {
          sparkles[i].y += sparkles[i].vy * dt;
          sparkles[i].life -= dt;
          if (sparkles[i].life <= 0) sparkles.splice(i, 1);
        }

        if (completedCount >= targetExits) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Tavaf Düzeni Sağlandı!`,
            subtitle: `Tüm hacılar saat yönünün tersine 7 turu tamamlayıp yeşile dönerek huzurla çıkış yaptı!`,
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // === RENDER GRAND MARBLE KAABA COURTYARD (MATAF) ===
      const courtyardTheme = (level + Math.floor(completedCount / Math.max(1, Math.ceil(targetExits / 3)))) % 3;
      ctx.fillStyle =
        courtyardTheme === 1 ? '#F6E8CC' : courtyardTheme === 2 ? '#1E293B' : '#F5EFE6';
      ctx.fillRect(0, 0, width, height);
      if (courtyardTheme === 2) {
        const innerGlow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 290);
        innerGlow.addColorStop(0, '#F5EFE6');
        innerGlow.addColorStop(0.75, '#E2D9C5');
        innerGlow.addColorStop(1, '#1E293B');
        ctx.fillStyle = innerGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle concentric marble orbit tracks
      for (const r of lanes) {
        ctx.strokeStyle = harmonyTimer > 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(212, 175, 55, 0.35)';
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(180, 138, 90, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Outer courtyard portico arches frame
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, width - 36, height - 36);

      // Counter-clockwise direction arrows subtly painted on marble floor
      ctx.fillStyle = 'rgba(27, 77, 62, 0.32)';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('↺ Saat Yönünün Tersi', cx, 44);

      // Hijr-i Ismail / Hatim semi-circular marble wall (top-left of Kaaba)
      ctx.strokeStyle = '#E5DEC9';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx - 28, cy - 28, 34, Math.PI * 0.75, Math.PI * 1.75);
      ctx.stroke();

      // Glowing Green Line starting at Hacerü'l-Esved corner (bottom-right of Kaaba)
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(cx + 28, cy + 28);
      ctx.lineTo(cx + 220, cy + 28);
      ctx.stroke();
      ctx.setLineDash([]);

      // Central Kaaba (Kâbe-i Muazzama)
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(cx - 28, cy - 24, 62, 62);
      ctx.fillStyle = '#121316';
      ctx.fillRect(cx - 32, cy - 32, 64, 64);
      // Golden Kiswah Hizam band
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 5;
      ctx.strokeRect(cx - 27, cy - 27, 54, 54);
      // Golden Door
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(cx + 12, cy - 10, 14, 18);
      // Hacerü'l-Esved glowing corner accent
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(cx + 30, cy + 30, 5, 0, Math.PI * 2);
      ctx.fill();

      // Draw Articulated Pilgrims (Hacılar) with 0/7..7/7 Lap Counters
      const qpTavaf = getActiveQualityProfile();
      for (const p of pilgrims) {
        const hx = cx + Math.cos(p.angle) * p.radius;
        const hy = cy + Math.sin(p.angle) * p.radius;
        const isGreen = p.state === 'exiting_green';
        const isOffLane = p.drifting && !isGreen;

        ctx.save();
        ctx.globalAlpha = isGreen ? p.exitAlpha : 1;

        if (isOffLane) {
          const pulseR = 22 + Math.sin(elapsed * 8) * 3;
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(hx, hy, pulseR, 0, Math.PI * 2);
          ctx.stroke();
        }

        drawArticulatedExplorerTopDown2D(ctx, {
          x: hx,
          y: hy,
          headingRad: isGreen ? p.angle : p.angle - Math.PI / 2,
          walkPhase: elapsed * p.angularSpeed * 4.5 + p.id,
          speedNorm: 0.85,
          robeColor: isGreen ? '#38A169' : isOffLane ? '#E9C56B' : p.robeHue,
          turbanColor: '#FAF5EC',
          accentColor: isGreen ? '#BBF7D0' : '#D4AF37',
          auraColor: isGreen ? 'rgba(56, 161, 105, 0.28)' : null,
          radiusScale: 0.78,
          quality: qpTavaf,
        });

        // Crisp 0/7..7/7 Lap Badge above each pilgrim
        ctx.fillStyle = isGreen ? '#15803D' : isOffLane ? '#B45309' : '#121316';
        ctx.beginPath();
        ctx.roundRect(hx - 16, hy - 30, 32, 14, 5);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isGreen ? '7/7✓' : `${p.laps}/7`, hx, hy - 20);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Guide Player Character (Multi-jointed Top-Down)
      ctx.strokeStyle = 'rgba(27, 77, 62, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 48, 0, Math.PI * 2);
      ctx.stroke();
      drawArticulatedExplorerTopDown2D(ctx, {
        x: px,
        y: py,
        headingRad,
        walkPhase,
        speedNorm,
        robeColor: '#255F4D',
        accentColor: '#D8BA6A',
        prop: 'compass',
        radiusScale: 1.02,
        quality: qpTavaf,
      });

      for (const s of sparkles) {
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = 'rgba(18,19,22,0.75)';
      ctx.fillRect(width / 2 - 140, height - 22, 280, 12);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(width / 2 - 138, height - 20, (276 * completedCount) / targetExits, 8);
    },
  };
}

export const TavafYardimcisiGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="tavaf-yardimcisi"
    title="Tavaf Yardımcısı: Kabe Avlusu"
    subtitle="Kabe etrafında saat yönünün tersine dönen hacıları yörüngede tut; 7 turu tamamlayanlar yeşile dönüp çıksın!"
    badgeEmoji="🕋"
    actionLabel="Yörüngeye Al"
    specialLabel="Düzen Işığı"
    createController={createTavafYardimcisiController}
    {...props}
  />
);

/* ============================================================================
 * 7. MUSA'NIN FİRAVUN'DAN KAÇIŞI: KIZILDENİZ (Önce Sahile Varış & Asa Mucizesi -> Geçiş)
 * ============================================================================ */
function createKizildenizController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let phase: 'shore' | 'splitting' | 'crossing' = 'shore';
  let splitAnim = 0; // 0..1 parting animation
  let px = 115;
  let py = 270;
  let progress = 0;
  let bridgeTimer = 0;
  let invuln = 0;
  let spawnTimer = 0.8;
  let starTimer = 1.4;
  let scrollX = 0;
  let walkPhase = 0;
  let speedNorm = 0;
  let facing: 1 | -1 = 1;
  let leanSpring = { value: 0, velocity: 0 };
  let finished = false;
  let rocks: Array<{ x: number; y: number; r: number; kind: 'rock' | 'mine' }> = [];
  let waves: Array<{ x: number; y: number; vx: number }> = [];
  let seaStars: Array<{ x: number; y: number }> = [];

  const reset = () => {
    phase = 'shore';
    splitAnim = 0;
    px = 115;
    py = 270;
    progress = 0;
    bridgeTimer = 0;
    invuln = 0;
    spawnTimer = 0.85;
    starTimer = 1.4;
    scrollX = 0;
    walkPhase = 0;
    speedNorm = 0;
    facing = 1;
    leanSpring = { value: 0, velocity: 0 };
    finished = false;
    rocks = [];
    waves = [];
    seaStars = [];
  };
  reset();

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const SHORE_X = 395;

      if (phase === 'shore') {
        const nearSea = px >= SHORE_X - 75;
        tick.setObjective(
          nearSea
            ? 'Deniz Kenarına Geldin! Asanı Kullan! (Boşluk / Asa Vur)'
            : `Sv.${level}/10 · Önce Deniz Kenarına İlerle (Sağa git)`
        );

        if (dt > 0) {
          let moveX = input.moveX;
          let moveY = input.moveY;
          if (Math.hypot(moveX, moveY) < 0.05 && input.pointerWorld.hoverActive) {
            const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, px, py, 14, 95);
            moveX = mv.x;
            moveY = mv.y;
          }
          px = Math.max(55, Math.min(SHORE_X - 24, px + moveX * 305 * dt));
          py = Math.max(100, Math.min(height - 100, py + moveY * 270 * dt));
          speedNorm = Math.min(1, Math.hypot(moveX, moveY));
          walkPhase += dt * (2.5 + speedNorm * 10);
          if (Math.abs(moveX) > 0.08) facing = moveX > 0 ? 1 : -1;
          const qpShore = getActiveQualityProfile();
          stepSpring1D(leanSpring, moveX * 0.2, qpShore.springStiffness, qpShore.springDamping, dt, qpShore.physicsSubsteps);

          if ((input.consumeAction() || input.pointerWorld.justClicked) && px >= SHORE_X - 95) {
            phase = 'splitting';
            splitAnim = 0;
            arcadeSfx.playSpecialPower();
            tick.triggerBanner('🪄 Asa Denize Vuruldu! Kızıldeniz İkiye Yarılıyor!');
          } else if (input.consumeAction() && px < SHORE_X - 95) {
            tick.triggerBanner('👉 Önce sağdaki deniz kıyısına yaklaş!');
          }
        }
      } else if (phase === 'splitting') {
        tick.setObjective('Mucize Gerçekleşiyor: Sular İkiye Çekiliyor...');
        if (dt > 0) {
          splitAnim = Math.min(1, splitAnim + dt * 0.85);
          if (splitAnim >= 1) {
            phase = 'crossing';
            px = 150;
            py = 270;
            tick.addScore(100);
            tick.addSpecialCharge(25);
            tick.triggerBanner('🌊 Yol Açıldı! Şimdi Karşı Kıyıya İlerle!');
          }
        }
      } else {
        tick.setObjective(
          `Sv.${level}/10 · İkiye Yarılan Denizden Karşı Kıyıya Ulaş · Mesafe: %${Math.round(progress)}`
        );

        if (dt > 0) {
          const speedBoost = bridgeTimer > 0 ? 1.5 : 1.0;
          scrollX = (scrollX + 195 * difficulty.speedScale * speedBoost * dt) % 120;
          progress = Math.min(
            100,
            progress + (3.6 / difficulty.goalScale) * speedBoost * dt
          );
          if (tick.reportProgress(progress)) {
            finished = true;
            return;
          }
          if (bridgeTimer > 0) bridgeTimer -= dt;
          if (invuln > 0) invuln -= dt;

          let moveX = input.moveX;
          let moveY = input.moveY;
          if (Math.hypot(moveX, moveY) < 0.05 && input.pointerWorld.hoverActive) {
            const mv = computeMouseSteerVector(input.pointerWorld.x, input.pointerWorld.y, px, py, 14, 95);
            moveX = mv.x;
            moveY = mv.y;
          }
          px = Math.max(60, Math.min(width - 140, px + moveX * 320 * dt));
          py = Math.max(125, Math.min(height - 125, py + moveY * 320 * dt));
          speedNorm = Math.max(0.45, Math.min(1, Math.hypot(moveX, moveY)));
          walkPhase += dt * (4 + speedNorm * 9);
          if (Math.abs(moveX) > 0.08) facing = moveX > 0 ? 1 : -1;
          const qpCross = getActiveQualityProfile();
          stepSpring1D(leanSpring, moveX * 0.2, qpCross.springStiffness, qpCross.springDamping, dt, qpCross.physicsSubsteps);

          if (input.consumeAction() || input.pointerWorld.justClicked) {
            waves.push({ x: px + 26, y: py, vx: 470 });
            arcadeSfx.playBubble();
          }

          if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
            tick.setSpecialCharge(0);
            bridgeTimer = 4.2;
            tick.setHealth(Math.min(100, tick.getHealth() + 30));
            arcadeSfx.playSpecialPower();
            tick.triggerBanner('🌊 Işık Köprüsü Kuruldu! Güvenle Hızlanıyorsun!');
            rocks = [];
          }

          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            spawnTimer = Math.max(0.5, 1.25 / difficulty.spawnRateScale);
            rocks.push({
              x: width + 40,
              y: 130 + Math.random() * (height - 260),
              r: 22,
              kind: Math.random() < 0.35 ? 'mine' : 'rock',
            });
          }

          starTimer -= dt;
          if (starTimer <= 0) {
            starTimer = 1.55;
            seaStars.push({ x: width + 30, y: 130 + Math.random() * (height - 260) });
          }

          for (let i = waves.length - 1; i >= 0; i--) {
            const w = waves[i];
            w.x += w.vx * dt;
            if (w.x > width + 30) {
              waves.splice(i, 1);
              continue;
            }
            for (let j = rocks.length - 1; j >= 0; j--) {
              if (Math.hypot(w.x - rocks[j].x, w.y - rocks[j].y) < 34) {
                rocks.splice(j, 1);
                waves.splice(i, 1);
                arcadeSfx.playCollect();
                tick.addScore(30);
                tick.addSpecialCharge(14);
                break;
              }
            }
          }

          for (let i = rocks.length - 1; i >= 0; i--) {
            const r = rocks[i];
            r.x -= 200 * difficulty.speedScale * speedBoost * dt;
            if (r.x < -40) {
              rocks.splice(i, 1);
              continue;
            }
            if (invuln <= 0 && bridgeTimer <= 0 && Math.hypot(px - r.x, py - r.y) < r.r + 16) {
              rocks.splice(i, 1);
              invuln = 1.3;
              const dmg = r.kind === 'mine' ? 46 : 34;
              progress = Math.max(0, progress - 4);
              if (tick.reportProgress(progress)) {
                finished = true;
                return;
              }
              const lost = tick.damageHealth(
                dmg,
                r.kind === 'mine' ? '💣 Deniz mayınına dikkat! (-46 Sağlık)' : '🪨 Mercan kayasına çarptın (-34 Sağlık)',
                {
                  title: 'Kıyıya Biraz Daha Yaklaşalım',
                  subtitle: 'Asa Dalgaları ile mercan kayalarını ve mayınları açarak yeniden yola çıkabilirsin!',
                }
              );
              if (lost) {
                finished = true;
                return;
              }
            }
          }

          for (let i = seaStars.length - 1; i >= 0; i--) {
            const s = seaStars[i];
            s.x -= 185 * difficulty.speedScale * dt;
            if (Math.hypot(px - s.x, py - s.y) < 34) {
              seaStars.splice(i, 1);
              arcadeSfx.playCollect();
              tick.setHealth(Math.min(100, tick.getHealth() + 16));
              tick.addScore(40);
              tick.addSpecialCharge(22);
            } else if (s.x < -30) {
              seaStars.splice(i, 1);
            }
          }

          if (progress >= 100) {
            finished = true;
            tick.triggerFinish({
              won: true,
              title: `${level}. Seviye: Karşı Kıyıya Ulaşıldı!`,
              subtitle: 'Asanı vurup denizi yardın ve tüm engelleri aşarak güvenle geçtin!',
              stars: difficulty.baseStars,
            });
            return;
          }
        }
      }

      // === RENDER KIZILDENİZ ===
      const seaStage = (level + Math.floor(progress / 34)) % 3;
      ctx.fillStyle =
        bridgeTimer > 0
          ? '#FEF08A'
          : seaStage === 1
          ? '#F3D7A5'
          : seaStage === 2
          ? '#D6B88D'
          : '#E5C48D';
      ctx.fillRect(0, 0, width, height);

      if (phase === 'shore' || phase === 'splitting') {
        const gapHalf = phase === 'shore' ? 0 : splitAnim * (height / 2 - 96);
        const topBottomY = height / 2 - gapHalf;
        const botTopY = height / 2 + gapHalf;

        ctx.fillStyle = seaStage === 1 ? '#0E7490' : seaStage === 2 ? '#1E3A8A' : '#0369A1';
        ctx.fillRect(SHORE_X, 0, width - SHORE_X, topBottomY);
        ctx.fillRect(SHORE_X, botTopY, width - SHORE_X, height - botTopY);

        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(SHORE_X - 8, 0, 12, topBottomY);
        ctx.fillRect(SHORE_X - 8, botTopY, 12, height - botTopY);

        if (phase === 'splitting') {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
          ctx.fillRect(px + 12, py - 14 - gapHalf * 0.4, (width - px) * splitAnim, 28);
        }

        const nearSea = px >= SHORE_X - 75;
        ctx.strokeStyle = nearSea ? '#FDE047' : '#0284C7';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(SHORE_X - 72, 110, 62, height - 220);
        ctx.setLineDash([]);

        if (phase === 'shore') {
          ctx.fillStyle = 'rgba(18, 19, 22, 0.82)';
          ctx.beginPath();
          ctx.roundRect(SHORE_X - 20, 48, 360, 40, 12);
          ctx.fill();
          ctx.fillStyle = nearSea ? '#FDE047' : '#BAE6FD';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            nearSea ? '🪄 Deniz Kenarına Geldin! Asanı Kullan!' : '👉 Sağa Yürüyüp Deniz Kenarına Gel!',
            SHORE_X + 160,
            73
          );
        }
      } else {
        const deepSea = seaStage === 1 ? '#0E7490' : seaStage === 2 ? '#1E3A8A' : '#0369A1';
        const crestSea = seaStage === 1 ? '#2DD4BF' : seaStage === 2 ? '#60A5FA' : '#38BDF8';
        const wallGradTop = ctx.createLinearGradient(0, 0, 0, 96);
        wallGradTop.addColorStop(0, deepSea);
        wallGradTop.addColorStop(1, crestSea);
        ctx.fillStyle = wallGradTop;
        ctx.fillRect(0, 0, width, 96);

        const wallGradBot = ctx.createLinearGradient(0, height - 96, 0, height);
        wallGradBot.addColorStop(0, crestSea);
        wallGradBot.addColorStop(1, deepSea);
        ctx.fillStyle = wallGradBot;
        ctx.fillRect(0, height - 96, width, 96);

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let x = -scrollX; x < width + 60; x += 60) {
          ctx.beginPath();
          ctx.arc(x, 96, 12, 0, Math.PI * 2);
          ctx.arc(x + 30, height - 96, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = '24px sans-serif';
        ctx.fillText('🐬', ((elapsed * 75) % (width + 80)) - 40, 56);
        ctx.fillText('🐠', ((elapsed * 95 + 240) % (width + 80)) - 40, height - 42);

        for (const r of rocks) {
          if (r.kind === 'mine') {
            ctx.fillStyle = '#DC2626';
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '22px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💣', r.x, r.y + 8);
          } else {
            ctx.fillStyle = '#9A3412';
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FDBA74';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        }

        for (const s of seaStars) {
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🌟', s.x, s.y + 8);
        }

        for (const w of waves) {
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(w.x, w.y, 18, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
      }

      if (invuln <= 0 || Math.floor(elapsed * 16) % 2 === 0) {
        drawArticulatedPerson2D(ctx, {
          x: px,
          y: py + 18,
          facing,
          walkPhase: walkPhase || elapsed * 2,
          speedNorm,
          grounded: true,
          lean: leanSpring.value,
          scale: 0.96,
          robeColor: '#255D4A',
          cloakColor: '#367A63',
          sashColor: '#D8BA6A',
          turbanColor: '#F3ECE0',
          prop: 'staff',
          auraColor: bridgeTimer > 0 || (phase === 'shore' && px >= SHORE_X - 75) ? 'rgba(253, 224, 71, 0.34)' : null,
          quality: getActiveQualityProfile(),
        });
      }

      if (phase === 'crossing') {
        ctx.fillStyle = 'rgba(18,19,22,0.72)';
        ctx.fillRect(width / 2 - 140, height - 24, 280, 12);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(width / 2 - 138, height - 22, (276 * progress) / 100, 8);
      }
    },
  };
}

export const KizildenizGame: React.FC<ArcadeProps> = (props) => (
  <ArcadeCanvasShell
    gameId="kizildeniz"
    title="Kızıldeniz Yolculuğu: Asa Mucizesi"
    subtitle="Önce deniz kenarına gelip asanı kullan, ardından ikiye yarılan yoldan karşı kıyıya geç!"
    badgeEmoji="🌊"
    actionLabel="Asa Vur / Dalga"
    specialLabel="Işık Köprüsü"
    createController={createKizildenizController}
    {...props}
  />
);
