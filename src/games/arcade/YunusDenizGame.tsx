import React from 'react';
import { ArcadeCanvasShell, ArcadeGameController } from './ArcadeCanvasShell';
import { LevelDifficultyProfile } from '../../engine/levelProgressionLogic';
import { getActiveQualityProfile } from '../../engine/qualitySettingsLogic';
import { drawArticulatedFish2D } from './articulated2DRenderer';
import { arcadeSfx } from '../../services/arcadeSfx';

interface YunusProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface Pearl {
  x: number;
  y: number;
  r: number;
  taken: boolean;
}

interface SeaHazard {
  x: number;
  y: number;
  vx: number;
  kind: 'octopus' | 'shark' | 'mine';
  phase: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  friendly: boolean;
}

function createYunusController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let fx = 160;
  let fy = 270;
  let vx = 0;
  let vy = 0;
  let pearlShield = 0; // 0..3 shield hits
  let distancePct = 0; // 0..100 shore
  let lightTimer = 0; // Işık Parıltısı bright aura
  let dashTimer = 0; // Hız Baloncuğu boost
  let lives = 3;
  let invuln = 0;
  let spawnHazardTimer = 1.2;
  let spawnPearlTimer = 0.8;
  let scrollX = 0;
  let finished = false;

  let pearls: Pearl[] = [];
  let hazards: SeaHazard[] = [];
  let bubbles: Bubble[] = [];

  const reset = () => {
    fx = 160;
    fy = 270;
    vx = 0;
    vy = 0;
    pearlShield = 0;
    distancePct = 0;
    lightTimer = 0;
    dashTimer = 0;
    lives = 3;
    invuln = 0;
    spawnHazardTimer = 1.1;
    spawnPearlTimer = 0.7;
    scrollX = 0;
    finished = false;
    pearls = [];
    hazards = [];
    bubbles = [];
  };

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      tick.setObjective(
        `Sv.${level}/10 · Sahile Yolculuk: %${Math.round(distancePct)} · İnci Kalkanı: ${pearlShield}/3`
      );

      if (dt > 0) {
        const swimSpeed = dashTimer > 0 ? 375 : 260;
        scrollX += (dashTimer > 0 ? 190 : 115) * difficulty.speedScale * dt;
        distancePct = Math.min(
          100,
          distancePct + ((dashTimer > 0 ? 5.2 : 3.2) / difficulty.goalScale) * dt
        );

        if (invuln > 0) invuln -= dt;
        if (lightTimer > 0) lightTimer -= dt;
        if (dashTimer > 0) dashTimer -= dt;

        // Smooth swimming physics in current (keyboard/joystick OR desktop mouse cursor)
        let steerX = input.moveX;
        let steerY = input.moveY;
        if (input.pointerWorld.hoverActive && Math.abs(steerX) < 0.05 && Math.abs(steerY) < 0.05) {
          const dx = input.pointerWorld.x - fx;
          const dy = input.pointerWorld.y - fy;
          if (Math.hypot(dx, dy) > 10) {
            steerX = Math.max(-1, Math.min(1, dx / 65));
            steerY = Math.max(-1, Math.min(1, dy / 65));
          }
        }
        vx += (steerX * swimSpeed - vx) * Math.min(1, dt * 8);
        vy += (steerY * swimSpeed - vy) * Math.min(1, dt * 8);
        fx = Math.max(44, Math.min(width - 80, fx + vx * dt));
        fy = Math.max(54, Math.min(height - 54, fy + vy * dt));

        // Action: Hız Baloncuğu (speed boost + forward protective bubble)
        if (input.consumeAction() || input.pointerWorld.justClicked) {
          dashTimer = 0.7;
          arcadeSfx.playBubble();
          bubbles.push({ x: fx + 24, y: fy, r: 16, vx: 360, vy: 0, friendly: true });
        }

        // Special Power: Işık Parıltısı (illuminates dark caves & calms creatures)
        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100) {
          tick.setSpecialCharge(0);
          lightTimer = 4.5;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🌟 Işık Parıltısı! Karanlık Mağaralar Aydınlandı ve İnci Kalkanı Doldu!');
          pearlShield = Math.min(3, pearlShield + 1);
          hazards = hazards.slice(0, 1);
        }

        // Spawn Pearls
        spawnPearlTimer -= dt;
        if (spawnPearlTimer <= 0) {
          spawnPearlTimer = 0.95;
          pearls.push({
            x: width + 24,
            y: 70 + Math.random() * (height - 140),
            r: 12,
            taken: false,
          });
        }

        // Spawn Octopus / Shark / Naval Mine hazards
        spawnHazardTimer -= dt;
        if (spawnHazardTimer <= 0) {
          spawnHazardTimer = Math.max(0.65, (1.85 / difficulty.spawnRateScale) - (distancePct / 100) * 0.45);
          const roll = Math.random();
          hazards.push({
            x: width + 36,
            y: 75 + Math.random() * (height - 150),
            vx: -(105 + Math.random() * 55) * difficulty.speedScale,
            kind: roll < 0.36 ? 'octopus' : roll < 0.72 ? 'shark' : 'mine',
            phase: Math.random() * Math.PI * 2,
          });
        }

        // Update Pearls
        for (let i = pearls.length - 1; i >= 0; i--) {
          const p = pearls[i];
          p.x -= 130 * dt;
          if (Math.hypot(fx - p.x, fy - p.y) < 34) {
            pearls.splice(i, 1);
            arcadeSfx.playCollect();
            tick.addScore(30);
            tick.addSpecialCharge(18);
            tick.setHealth(tick.getHealth() + 18);
            if (pearlShield < 3) {
              pearlShield += 1;
            }
            continue;
          }
          if (p.x < -30) pearls.splice(i, 1);
        }

        // Update Bubbles
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          for (let j = hazards.length - 1; j >= 0; j--) {
            const h = hazards[j];
            if (Math.hypot(b.x - h.x, b.y - h.y) < 34) {
              hazards.splice(j, 1);
              bubbles.splice(i, 1);
              arcadeSfx.playBubble();
              tick.addScore(20);
              break;
            }
          }
          if (b && b.x > width + 30) bubbles.splice(i, 1);
        }

        // Update Hazards
        for (let i = hazards.length - 1; i >= 0; i--) {
          const h = hazards[i];
          h.x += h.vx * dt;
          h.phase += dt * 4;
          h.y += Math.sin(h.phase) * 35 * dt;

          if (invuln <= 0 && Math.hypot(fx - h.x, fy - h.y) < 36) {
            hazards.splice(i, 1);
            if (pearlShield > 0 && h.kind !== 'mine') {
              pearlShield -= 1;
              invuln = 1.05;
              arcadeSfx.playShieldReflect();
              tick.triggerBanner('🫧 İnci Kalkanı Seni Korudu!');
            } else {
              invuln = 1.15;
              const dmg = h.kind === 'mine' ? 55 : 42;
              if (h.kind === 'mine') arcadeSfx.playHazardAlert();
              const defeated = tick.damageHealth(
                dmg,
                h.kind === 'mine' ? '💣 Deniz Mayınına Çarpıldı!' : '🐙 Akıntıda Hasar!',
                {
                  title: 'Akıntıda Dinlenelim',
                  subtitle: 'İnci kalkanlarını toplayarak sahile tekrar yüzmeye ne dersin?',
                }
              );
              lives = tick.getLives();
              if (defeated) {
                finished = true;
                return;
              }
            }
          }
          if (h.x < -45) hazards.splice(i, 1);
        }

        // Victory at 100% shore under pumpkin leaves
        if (distancePct >= 100) {
          finished = true;
          tick.triggerFinish({
            won: true,
            title: `${level}. Seviye: Huzurlu Sahile Ulaşıldı!`,
            subtitle: 'Geniş kabak yapraklarının gölgesinde, inci kalkanın ve ışığınla güvenle karaya çıktın!',
            stars: difficulty.baseStars,
          });
          return;
        }
      }

      // === RENDER 3 CHANGING OCEAN ZONES (Coral Reef -> Bioluminescent Cave -> Sunlit Shore) ===
      const darkness = distancePct > 35 && distancePct < 72 && lightTimer <= 0 ? 0.34 : 0;
      const seaGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (lightTimer > 0) {
        seaGrad.addColorStop(0, '#0E7490');
        seaGrad.addColorStop(1, '#155E75');
      } else if (distancePct < 35) {
        seaGrad.addColorStop(0, '#0369A1');
        seaGrad.addColorStop(1, '#075985');
      } else if (distancePct < 72) {
        seaGrad.addColorStop(0, '#1E1B4B');
        seaGrad.addColorStop(1, '#090D16');
      } else {
        seaGrad.addColorStop(0, '#0D9488');
        seaGrad.addColorStop(1, '#115E59');
      }
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, width, height);

      // Coral arches & cave silhouettes
      ctx.fillStyle = distancePct < 35 ? '#0F766E' : distancePct < 72 ? '#0F172A' : '#134E4A';
      for (let rx = -100; rx < width + 140; rx += 160) {
        const xOff = rx - (scrollX % 160);
        ctx.beginPath();
        ctx.moveTo(xOff, height);
        ctx.lineTo(xOff + 45, height - 70);
        ctx.lineTo(xOff + 95, height);
        ctx.closePath();
        ctx.fill();
      }

      // Peaceful sunlit shore with pumpkin leaves preview near finish
      if (distancePct > 82) {
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(width - 20, height - 10, 140, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(width - 75 + k * 24, height - 125, 34, 18, 0.2 * k, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Pearls
      for (const p of pearls) {
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Draw Bubbles
      for (const b of bubbles) {
        ctx.strokeStyle = '#BAE6FD';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
        ctx.fill();
      }

      // Draw Hazards (Articulated Octopus tentacles, flexing Shark tail & Sea Mine)
      const qpDraw = getActiveQualityProfile();
      for (const h of hazards) {
        ctx.save();
        ctx.translate(h.x, h.y);
        if (h.kind === 'mine') {
          ctx.fillStyle = '#253142';
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E07587';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💣', 0, 6);
        } else if (h.kind === 'octopus') {
          const armSegs = qpDraw.enableElbowKneeFlex ? 4 : 2;
          ctx.strokeStyle = '#9D6CD6';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          for (const side of [-12, -4, 4, 12]) {
            ctx.beginPath();
            ctx.moveTo(side * 0.7, 6);
            let ax = side * 0.7;
            let ay = 6;
            for (let s = 1; s <= armSegs; s++) {
              ax += Math.sin(elapsed * 7 + h.phase + side + s) * 4.5;
              ay += 6.5;
              ctx.lineTo(ax, ay);
            }
            ctx.stroke();
          }
          ctx.fillStyle = '#A46FE0';
          ctx.beginPath();
          ctx.arc(0, -4, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-6, -6, 3.5, 0, Math.PI * 2);
          ctx.arc(4, -6, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const tailSwing = Math.sin(elapsed * 9 + h.phase) * 7;
          ctx.fillStyle = '#536275';
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(35, -10 + tailSwing);
          ctx.lineTo(35, 10 + tailSwing);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#5B6B7F';
          ctx.beginPath();
          ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(10, -24);
          ctx.lineTo(14, -10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-13, -3, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Articulated Player Fish + Protective Pearl Light Shield
      if (invuln <= 0 || Math.floor(elapsed * 16) % 2 === 0) {
        drawArticulatedFish2D(ctx, {
          x: fx,
          y: fy,
          vx,
          vy,
          elapsed,
          shieldCount: pearlShield,
          quality: qpDraw,
        });
      }

      // Dark cave atmosphere overlay softened around fish
      if (darkness > 0) {
        const radGrad = ctx.createRadialGradient(fx, fy, 70, fx, fy, 290);
        radGrad.addColorStop(0, 'rgba(4, 15, 30, 0)');
        radGrad.addColorStop(1, `rgba(4, 15, 30, ${darkness})`);
        ctx.fillStyle = radGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Journey progress bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fillRect(width / 2 - 140, height - 26, 280, 12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(width / 2 - 138, height - 24, (276 * distancePct) / 100, 8);
    },
  };
}

export const YunusDenizGame: React.FC<YunusProps> = ({ onBackToMenu, onAddStars }) => {
  return (
    <ArcadeCanvasShell
      gameId="yunus"
      title="Yunus’un Deniz Yolculuğu"
      subtitle="İnci tanelerini toplayarak koruyucu ışık kalkanı kur, Hız Baloncuğu ile sahile ulaş!"
      badgeEmoji="🐋"
      lifeTheme="rose"
      actionLabel="Hız Baloncuğu"
      specialLabel="Işık Parıltısı"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      createController={createYunusController}
    />
  );
};
