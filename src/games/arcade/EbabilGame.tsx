import React from 'react';
import { ArcadeCanvasShell, ArcadeGameController } from './ArcadeCanvasShell';
import { LevelDifficultyProfile } from '../../engine/levelProgressionLogic';
import { getActiveQualityProfile, stepSpring1D } from '../../engine/qualitySettingsLogic';
import { drawArticulatedBird2D, drawArticulatedElephant2D } from './articulated2DRenderer';
import { arcadeSfx } from '../../services/arcadeSfx';

interface EbabilProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface Stone {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface ObstacleColumn {
  x: number;
  y: number;
  vy: number;
  hp: number;
  maxHp: number;
  kind: 'elephant' | 'shield' | 'rock' | 'bomb';
  wobble: number;
  scale: number;
}

interface NurRing {
  x: number;
  y: number;
  vy: number;
  pulse: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  r: number;
}

function createEbabilController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let px = 480;
  let py = 445;
  let wingmen = 0; // 0..3 wingman birds
  let fireCooldown = 0;
  let wave = 1;
  let progress = 0; // 0..100 target
  let lives = 3;
  let specialTimer = 0;
  let spawnTimer = 0.8;
  let ringTimer = 3.8;
  let invuln = 0;
  let scrollY = 0;

  let stones: Stone[] = [];
  let obstacles: ObstacleColumn[] = [];
  let rings: NurRing[] = [];
  let puffs: Puff[] = [];
  let bankSpring = { value: 0, velocity: 0 };
  let finished = false;

  const spawnBurst = (x: number, y: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 40 + Math.random() * 110;
      puffs.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.25,
        color,
        r: 4 + Math.random() * 4,
      });
    }
  };

  const reset = () => {
    px = 480;
    py = 445;
    wingmen = 0;
    fireCooldown = 0;
    wave = 1;
    progress = 0;
    lives = 3;
    specialTimer = 0;
    spawnTimer = 0.85;
    ringTimer = 3.2;
    invuln = 0;
    scrollY = 0;
    stones = [];
    obstacles = [];
    rings = [];
    puffs = [];
    bankSpring = { value: 0, velocity: 0 };
    finished = false;
  };

  /**
   * Ebabil birds positioned at the bottom facing UPWARD (-Y)
   */
  const drawBird = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    t: number,
    scale = 1,
    isGolden = false
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const flap = Math.sin(t * 15) * 9;

    if (isGolden) {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.fill();
    }

    // Tail feathers pointing downward
    ctx.fillStyle = isGolden ? '#D97706' : '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 24);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();

    // Wings swept gracefully
    ctx.fillStyle = isGolden ? '#FDE047' : '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-24, 10 - flap, -31, -4 - flap * 0.6);
    ctx.quadraticCurveTo(-16, -8, -4, -4);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(24, 10 - flap, 31, -4 - flap * 0.6);
    ctx.quadraticCurveTo(16, -8, 4, -4);
    ctx.fill();

    // Sleek dark-slate body
    ctx.fillStyle = isGolden ? '#F59E0B' : '#0F172A';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm cream chest
    ctx.fillStyle = '#FAF7F0';
    ctx.beginPath();
    ctx.ellipse(0, 2, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Beak & eyes pointing UPWARD toward descending elephants
    ctx.fillStyle = '#F59E0B';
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
  };

  /**
   * Unmistakable stylized front/3-4 Elephant descending from the top:
   * wide ears, 4 animated legs, curved swaying trunk, ivory tusks, tail, golden howdah!
   */
  const drawRealisticElephant = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    wobble: number,
    scale: number,
    hp: number,
    maxHp: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const stepL = Math.sin(wobble * 1.4) * 4;
    const stepR = -stepL;
    const trunkSway = Math.sin(wobble * 1.1) * 6;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 28, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back legs (darker gray)
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-20, 10 + stepR * 0.5, 11, 18, 4);
    ctx.roundRect(9, 10 + stepL * 0.5, 11, 18, 4);
    ctx.fill();

    // Thin wagging tail peeking on top-right
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, -14);
    ctx.quadraticCurveTo(26, -22 + trunkSway * 0.3, 24, -27);
    ctx.stroke();

    // Wide floppy elephant ears
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.ellipse(-25, 2, 13, 18, -0.25, 0, Math.PI * 2);
    ctx.ellipse(25, 2, 13, 18, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Inner warm ear tint
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(-24, 3, 7, 11, -0.25, 0, Math.PI * 2);
    ctx.ellipse(24, 3, 7, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Heavy rounded body
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.ellipse(0, -2, 23, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Front sturdy legs + round toenails
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.roundRect(-16, 13 + stepL, 12, 17, 5);
    ctx.roundRect(4, 13 + stepR, 12, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-14, 27 + stepL, 3, 3);
    ctx.fillRect(-9, 27 + stepL, 3, 3);
    ctx.fillRect(6, 27 + stepR, 3, 3);
    ctx.fillRect(11, 27 + stepR, 3, 3);

    // Ornate Howdah / Golden Saddle on back
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.roundRect(-14, -27, 28, 15, 5);
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(-10, -22, 20, 4);

    // Large Elephant Head facing downward
    ctx.fillStyle = '#75859B';
    ctx.beginPath();
    ctx.arc(0, 6, 16, 0, Math.PI * 2);
    ctx.fill();

    // Curved Ivory Tusks framing the trunk
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, 13);
    ctx.quadraticCurveTo(-16, 24, -10, 29);
    ctx.moveTo(9, 13);
    ctx.quadraticCurveTo(16, 24, 10, 29);
    ctx.stroke();

    // Expressive eyes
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

    // Animated Curved Trunk (Hortum) extending downward
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(trunkSway * 0.7, 23, trunkSway, 33);
    ctx.stroke();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, 18);
    ctx.lineTo(2 + trunkSway * 0.3, 18);
    ctx.moveTo(-1, 24);
    ctx.lineTo(2 + trunkSway * 0.5, 24);
    ctx.stroke();

    // HP indicator pips for multi-hit armored elephants on higher levels
    if (maxHp > 1) {
      for (let h = 0; h < maxHp; h++) {
        ctx.fillStyle = h < hp ? '#FBBF24' : 'rgba(15,23,42,0.5)';
        ctx.fillRect(-12 + h * 9, -34, 7, 4);
      }
    }

    ctx.restore();
  };

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      tick.setObjective(
        `Sv.${level}/10 (${difficulty.label}) · Dalga ${wave} · ${wingmen + 1} Ebabil · Savunma: %${Math.round(progress)}`
      );

      if (dt > 0) {
        scrollY = (scrollY + 60 * difficulty.speedScale * dt) % 160;
        if (invuln > 0) invuln -= dt;
        if (fireCooldown > 0) fireCooldown -= dt;

        // Player movement near BOTTOM of screen protecting Kabe below (keyboard/joystick OR smooth desktop mouse cursor)
        const speed = 365;
        let stepX = input.moveX;
        let stepY = input.moveY;
        if (input.pointerWorld.hoverActive && Math.abs(stepX) < 0.05 && Math.abs(stepY) < 0.05) {
          const tx = Math.max(46, Math.min(width - 46, input.pointerWorld.x));
          const ty = Math.max(height - 190, Math.min(height - 54, input.pointerWorld.y));
          const dx = tx - px;
          const dy = ty - py;
          if (Math.hypot(dx, dy) > 8) {
            stepX = Math.max(-1, Math.min(1, dx / 48));
            stepY = Math.max(-1, Math.min(1, dy / 48));
          }
        }
        px = Math.max(46, Math.min(width - 46, px + stepX * speed * dt));
        py = Math.max(height - 190, Math.min(height - 54, py + stepY * speed * dt));
        const qp = getActiveQualityProfile();
        stepSpring1D(
          bankSpring,
          stepX * 0.28,
          qp.springStiffness,
          qp.springDamping,
          dt,
          qp.physicsSubsteps
        );

        // Shoot Siccil clay stones UPWARD toward descending elephants!
        if ((input.consumeAction() || input.actionHeld || input.pointerWorld.justClicked) && fireCooldown <= 0) {
          fireCooldown = Math.max(0.18, 0.26 - level * 0.005);
          arcadeSfx.playDropStone();
          stones.push({ x: px, y: py - 20, vx: 0, vy: -510 });
          if (wingmen >= 1) stones.push({ x: px - 36, y: py - 12, vx: -18, vy: -500 });
          if (wingmen >= 2) stones.push({ x: px + 36, y: py - 12, vx: 18, vy: -500 });
          if (wingmen >= 3) stones.push({ x: px, y: py - 28, vx: 0, vy: -560 });
        }

        // Special Power: Dua Parşömeni
        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          specialTimer = 3.2;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('📜 Dua Parşömeni Açıldı! Ebabil Filosu Gökyüzünü Aydınlatıyor!');
          for (const ob of obstacles) {
            spawnBurst(ob.x, ob.y, '#FDE047', 12);
            tick.addScore(35);
            progress = Math.min(100, progress + 5 / difficulty.goalScale);
          }
          obstacles = [];
        }
        if (specialTimer > 0) specialTimer -= dt;

        tick.reportProgress(progress);
        // Spawn elephants, desert shields & fiery mine bombs descending from TOP downward
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const baseInterval = 1.65 / difficulty.spawnRateScale;
          spawnTimer = Math.max(0.52, baseInterval - wave * 0.05);
          const roll = Math.random();
          // Elephants dominate (64%+), with shields, rocks, and fiery mine bombs
          const kind: ObstacleColumn['kind'] =
            roll < 0.64 ? 'elephant' : roll < 0.78 ? 'bomb' : roll < 0.9 ? 'shield' : 'rock';
          const baseHp =
            kind === 'elephant'
              ? level <= 2
                ? 1
                : level <= 6
                ? 2
                : 3
              : kind === 'shield' && level >= 4
              ? 2
              : 1;
          obstacles.push({
            x: 78 + Math.random() * (width - 156),
            y: -48,
            vy: (60 + wave * 7 + Math.random() * 18) * difficulty.speedScale * (kind === 'bomb' ? 1.15 : 1),
            hp: baseHp,
            maxHp: baseHp,
            kind,
            wobble: Math.random() * Math.PI * 2,
            scale: kind === 'elephant' ? 0.95 + Math.random() * 0.14 : 1,
          });
        }

        // Spawn Nur Rings descending gently for player to collect
        ringTimer -= dt;
        if (ringTimer <= 0) {
          ringTimer = 4.6;
          rings.push({
            x: 90 + Math.random() * (width - 180),
            y: -24,
            vy: 95 + difficulty.speedScale * 25,
            pulse: 0,
          });
        }

        // Update Siccil stones flying UPWARD
        for (let i = stones.length - 1; i >= 0; i--) {
          const s = stones[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y < -30) {
            stones.splice(i, 1);
            continue;
          }
          for (let j = obstacles.length - 1; j >= 0; j--) {
            const o = obstacles[j];
            if (Math.hypot(s.x - o.x, s.y - o.y) < 34) {
              o.hp -= 1;
              stones.splice(i, 1);
              spawnBurst(s.x, s.y, '#F59E0B', 6);
              if (o.hp <= 0) {
                arcadeSfx.playCollect();
                spawnBurst(o.x, o.y, '#D4AF37', 14);
                obstacles.splice(j, 1);
                tick.addScore(25 + level * 3);
                tick.addSpecialCharge(13);
                progress = Math.min(100, progress + 6.5 / difficulty.goalScale);
                wave = 1 + Math.floor(progress / 25);
              } else {
                arcadeSfx.playDropStone();
              }
              break;
            }
          }
        }

        // Update descending Elephants & Obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.y += o.vy * dt;
          o.wobble += dt * 4.5;

          const hitPlayer =
            invuln <= 0 && specialTimer <= 0 && Math.hypot(px - o.x, py - o.y) < 36;
          const breachedSanctuary = o.y > height - 30;

          if (hitPlayer || breachedSanctuary) {
            obstacles.splice(i, 1);
            if (specialTimer > 0) continue;
            invuln = 1.1;
            const dmg = o.kind === 'bomb' ? 55 : breachedSanctuary ? 45 : 50;
            if (o.kind === 'bomb') arcadeSfx.playHazardAlert();
            spawnBurst(hitPlayer ? px : o.x, hitPlayer ? py : height - 45, '#FB7185', 10);
            const defeated = tick.damageHealth(
              dmg,
              o.kind === 'bomb' ? '💣 Alevli Mayın Hasarı!' : '🐘 Fil Ordusu Yaklaştı!',
              {
                title: 'Filo Dinlenmeye Çekildi',
                subtitle: `${level}. seviyede Kabe vadisini savunmak için tekrar havalanmaya hazır mısın?`,
              }
            );
            lives = tick.getLives();
            if (defeated) {
              finished = true;
              return;
            }
          }
        }

        // Update Nur Rings
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.y += r.vy * dt;
          r.pulse += dt * 5;
          if (Math.hypot(px - r.x, py - r.y) < 38) {
            rings.splice(i, 1);
            arcadeSfx.playSpecialPower();
            if (wingmen < 3) {
              wingmen += 1;
              tick.triggerBanner(`✨ Nur Halkası! Filona Yeni Ebabil Katıldı (${wingmen + 1} Kuş)`);
            } else {
              tick.triggerBanner('🌟 Nur Halkası +25 Sağlık & +50 Puan!');
            }
            tick.setHealth(tick.getHealth() + 25);
            tick.addScore(50);
            tick.addSpecialCharge(26);
            progress = Math.min(100, progress + 4.5 / difficulty.goalScale);
            continue;
          }
          if (r.y > height + 30) rings.splice(i, 1);
        }

        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) puffs.splice(i, 1);
        }

        if (progress >= 100) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Kabe Vadisi Korundu!`,
            subtitle: 'Alttan yükselen Ebabil filosuyla fil ordusunu durdurup Nur Halkalarını topladın!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // === RENDER MEKKE SKY & BOTTOM SANCTUARY (Dynamic by wave & level) ===
      const skyTheme = (level + wave) % 3;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (specialTimer > 0) {
        skyGrad.addColorStop(0, '#78350F');
        skyGrad.addColorStop(0.5, '#D97706');
        skyGrad.addColorStop(1, '#FDE68A');
      } else if (skyTheme === 1) {
        // Altın İkindi Vadisi
        skyGrad.addColorStop(0, '#431407');
        skyGrad.addColorStop(0.55, '#B45309');
        skyGrad.addColorStop(1, '#FDE68A');
      } else if (skyTheme === 2) {
        // Yıldızlı Huzur Gecesi
        skyGrad.addColorStop(0, '#090D16');
        skyGrad.addColorStop(0.55, '#1E1B4B');
        skyGrad.addColorStop(1, '#475569');
      } else {
        // Sabah Mekke Gökyüzü
        skyGrad.addColorStop(0, '#0F2942');
        skyGrad.addColorStop(0.55, '#1E40AF');
        skyGrad.addColorStop(1, '#FDE68A');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      if (skyTheme === 2 && specialTimer <= 0) {
        ctx.fillStyle = '#FEF9C3';
        for (let st = 0; st < 18; st++) {
          ctx.fillRect(((st * 151) % (width - 40)) + 20, ((st * 67) % 240) + 15, 2.5, 2.5);
        }
      }

      // Desert canyon path at top & mid sky clouds
      ctx.fillStyle = skyTheme === 2 ? 'rgba(148, 163, 184, 0.14)' : 'rgba(217, 179, 130, 0.24)';
      ctx.fillRect(48, 0, width - 96, height - 60);

      // Scrolling clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      for (let c = 0; c < 6; c++) {
        const cy = ((c * 110 + scrollY) % (height + 80)) - 40;
        const cx = ((c * 193) % (width - 120)) + 60;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 46, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Protected Sanctuary Floor & Kaaba silhouette safely at the BOTTOM center
      ctx.fillStyle = '#D9B382';
      ctx.fillRect(0, height - 56, width, 56);
      ctx.fillStyle = '#B48A5A';
      for (let gx = 0; gx < width; gx += 90) {
        ctx.beginPath();
        ctx.arc(gx + 45, height - 56, 48, Math.PI, 0);
        ctx.fill();
      }
      // Kaaba Sanctuary Emblem protected beneath player defense line
      ctx.fillStyle = '#121316';
      ctx.fillRect(width / 2 - 24, height - 48, 48, 36);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(width / 2 - 24, height - 38, 48, 5);

      // Draw Nur Halkaları
      for (const r of rings) {
        const rr = 18 + Math.sin(r.pulse) * 3;
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
        ctx.fill();
      }

      // Draw Descending Elephants, Shields & Rocks
      const qpDraw = getActiveQualityProfile();
      for (const o of obstacles) {
        if (o.kind === 'elephant') {
          drawArticulatedElephant2D(ctx, o.x, o.y, o.wobble, o.scale, o.hp, o.maxHp, qpDraw);
        } else if (o.kind === 'bomb') {
          ctx.save();
          ctx.translate(o.x, o.y);
          ctx.fillStyle = '#253142';
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E06D6D';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.font = '20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💣', 0, 7);
          ctx.restore();
        } else if (o.kind === 'shield') {
          ctx.save();
          ctx.translate(o.x, o.y);
          ctx.fillStyle = '#9E5433';
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ECC65B';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(o.x, o.y);
          ctx.fillStyle = '#847B72';
          ctx.beginPath();
          ctx.moveTo(-20, 14);
          ctx.lineTo(0, -18);
          ctx.lineTo(20, 14);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw Siccil baked clay stones firing UPWARD
      for (const s of stones) {
        ctx.fillStyle = '#E7A53F';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FAF2D8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw Ebabil Player + Wingmen Fleet at BOTTOM facing UPWARD
      if (invuln <= 0 || Math.floor(elapsed * 16) % 2 === 0) {
        const isGold = specialTimer > 0;
        const bank = bankSpring.value;
        if (wingmen >= 1) drawArticulatedBird2D(ctx, px - 42, py + 12, elapsed + 0.4, 0.78, isGold, bank * 0.85, qpDraw);
        if (wingmen >= 2) drawArticulatedBird2D(ctx, px + 42, py + 12, elapsed + 0.8, 0.78, isGold, bank * 0.85, qpDraw);
        if (wingmen >= 3) drawArticulatedBird2D(ctx, px, py + 30, elapsed + 1.2, 0.75, isGold, bank * 0.75, qpDraw);
        drawArticulatedBird2D(ctx, px, py, elapsed, 1.05, isGold, bank, qpDraw);
      }

      // Dust puffs
      for (const p of puffs) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Bottom defense progress strip below Kaaba floor so sky stays clear for elephants
      ctx.fillStyle = 'rgba(18, 19, 22, 0.8)';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 140, height - 10, 280, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 139, height - 9, Math.max(4, (278 * progress) / 100), 4, 2);
      ctx.fill();
    },
  };
}

export const EbabilGame: React.FC<EbabilProps> = ({ onBackToMenu, onAddStars }) => {
  return (
    <ArcadeCanvasShell
      gameId="ebabil"
      title="Ebabil: Kabe Muhafızları"
      subtitle="Ekranın altından yukarı Siccil taşları at, gelen fil ordusunu durdur ve Kabe'yi koru!"
      badgeEmoji="🐦"
      lifeTheme="crescent"
      actionLabel="Siccil At"
      specialLabel="Dua Parşömeni"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      createController={createEbabilController}
    />
  );
};
