import React from 'react';
import { ArcadeCanvasShell, ArcadeGameController } from './ArcadeCanvasShell';
import { LevelDifficultyProfile } from '../../engine/levelProgressionLogic';
import { getActiveQualityProfile, stepSpring1D } from '../../engine/qualitySettingsLogic';
import { drawArticulatedPerson2D } from './articulated2DRenderer';
import { arcadeSfx } from '../../services/arcadeSfx';

interface SahiProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface FortBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  kind: 'wood' | 'stone' | 'shield' | 'crest';
  destroyed: boolean;
}

interface CannonBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  isMeteor: boolean;
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface StageTopo {
  name: string;
  skyColors: [string, string, string];
  isNight: boolean;
  cannonX: number;
  cannonY: number;
  fortBaseY: number;
  hill: { x: number; peakY: number; rx: number } | null;
}

const GROUND_Y = 472;

function getStageTopography(level: number, stage: number): StageTopo {
  const variant = (level + stage - 2) % 4;
  switch (variant) {
    case 1:
      // Kale yukarıda + arada tepe engeli (Gün Batımı)
      return {
        name: 'Yüksek Tepe Kalesi & Orta Sırt',
        skyColors: ['#431407', '#EA580C', '#FDE68A'],
        isNight: false,
        cannonX: 105,
        cannonY: GROUND_Y - 24,
        fortBaseY: 345,
        hill: { x: 405, peakY: 280, rx: 118 },
      };
    case 2:
      // Top yukarı tepede -> aşağıdaki deniz surlarına atış (Alacakaranlık)
      return {
        name: 'Yüksek Top Tabyası → Deniz Surları',
        skyColors: ['#1E1B4B', '#4F46E5', '#FCA5A5'],
        isNight: false,
        cannonX: 118,
        cannonY: 215,
        fortBaseY: GROUND_Y,
        hill: null,
      };
    case 3:
      // Yıldızlı Gece Kuşatması & İkiz Burçlar + Alçak Tepe
      return {
        name: 'Meşaleli Gece Kuşatması',
        skyColors: ['#090D16', '#1E293B', '#334155'],
        isNight: true,
        cannonX: 110,
        cannonY: GROUND_Y - 24,
        fortBaseY: 392,
        hill: { x: 375, peakY: 345, rx: 90 },
      };
    default:
      // Sahne 0: Sabah Boğaziçi Kıyısı
      return {
        name: 'Boğaziçi Kıyı Düzlüğü',
        skyColors: ['#1E3A8A', '#60A5FA', '#FDE68A'],
        isNight: false,
        cannonX: 115,
        cannonY: GROUND_Y - 24,
        fortBaseY: GROUND_Y,
        hill: null,
      };
  }
}

function createSahiController(
  level: number,
  difficulty: LevelDifficultyProfile
): ArcadeGameController {
  let stage = 1;
  const maxStages = level <= 2 ? 1 : level <= 5 ? 2 : 3;
  let angleDeg = 38;
  let power = 74;
  let meteorLoaded = false;
  let galleysOnLogs = 0;
  let doveCelebration = 0;
  let shotsLeft = 6;
  let cannon: CannonBall | null = null;
  let blocks: FortBlock[] = [];
  let particles: Particle[] = [];
  let recoilSpring = { value: 0, velocity: 0 };
  let finished = false;
  let topo = getStageTopography(level, 1);

  const buildFortStage = (st: number) => {
    topo = getStageTopography(level, st);
    blocks = [];
    const baseX = 635;
    const fy = topo.fortBaseY;
    const armorBonus = level >= 7 ? 1 : 0;

    if (topo.cannonY < 300) {
      angleDeg = 18;
      power = 68;
    } else if (topo.hill) {
      angleDeg = 48;
      power = 78;
    } else {
      angleDeg = 38;
      power = 74;
    }

    if (st === 1) {
      blocks.push(
        { x: baseX, y: fy - 70, w: 34, h: 70, vx: 0, vy: 0, hp: 1, kind: 'wood', destroyed: false },
        { x: baseX + 90, y: fy - 70, w: 34, h: 70, vx: 0, vy: 0, hp: 1, kind: 'wood', destroyed: false },
        { x: baseX + 45, y: fy - 102, w: 120, h: 24, vx: 0, vy: 0, hp: 1 + armorBonus, kind: 'stone', destroyed: false },
        { x: baseX + 45, y: fy - 140, w: 36, h: 38, vx: 0, vy: 0, hp: 1, kind: 'crest', destroyed: false },
        { x: baseX + 165, y: fy - 56, w: 28, h: 56, vx: 0, vy: 0, hp: 1, kind: 'shield', destroyed: false }
      );
      shotsLeft = level <= 3 ? 7 : 6;
    } else if (st === 2) {
      blocks.push(
        { x: baseX - 25, y: fy - 80, w: 32, h: 80, vx: 0, vy: 0, hp: 2 + armorBonus, kind: 'stone', destroyed: false },
        { x: baseX + 65, y: fy - 80, w: 32, h: 80, vx: 0, vy: 0, hp: 1, kind: 'wood', destroyed: false },
        { x: baseX + 155, y: fy - 80, w: 32, h: 80, vx: 0, vy: 0, hp: 2 + armorBonus, kind: 'stone', destroyed: false },
        { x: baseX + 20, y: fy - 110, w: 110, h: 22, vx: 0, vy: 0, hp: 1, kind: 'wood', destroyed: false },
        { x: baseX + 110, y: fy - 110, w: 110, h: 22, vx: 0, vy: 0, hp: 1, kind: 'wood', destroyed: false },
        { x: baseX + 65, y: fy - 148, w: 38, h: 38, vx: 0, vy: 0, hp: 1, kind: 'crest', destroyed: false }
      );
      shotsLeft = 6;
    } else {
      blocks.push(
        { x: baseX - 35, y: fy - 85, w: 34, h: 85, vx: 0, vy: 0, hp: 2 + armorBonus, kind: 'stone', destroyed: false },
        { x: baseX + 45, y: fy - 85, w: 34, h: 85, vx: 0, vy: 0, hp: 2, kind: 'shield', destroyed: false },
        { x: baseX + 125, y: fy - 85, w: 34, h: 85, vx: 0, vy: 0, hp: 2 + armorBonus, kind: 'stone', destroyed: false },
        { x: baseX + 205, y: fy - 85, w: 34, h: 85, vx: 0, vy: 0, hp: 1, kind: 'wood', destroyed: false },
        { x: baseX + 85, y: fy - 118, w: 190, h: 24, vx: 0, vy: 0, hp: 2, kind: 'stone', destroyed: false },
        { x: baseX + 85, y: fy - 165, w: 42, h: 42, vx: 0, vy: 0, hp: 1, kind: 'crest', destroyed: false }
      );
      shotsLeft = 6;
    }
  };

  const spawnDust = (x: number, y: number, color: string, n = 12) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        life: 0.65,
        color,
        size: 4 + Math.random() * 5,
      });
    }
  };

  const reset = () => {
    stage = 1;
    meteorLoaded = false;
    galleysOnLogs = 0;
    doveCelebration = 0;
    cannon = null;
    particles = [];
    recoilSpring = { value: 0, velocity: 0 };
    finished = false;
    buildFortStage(1);
  };

  buildFortStage(1);

  return {
    reset,
    updateAndDraw: (tick) => {
      const { ctx, width, height, dt, elapsed, input } = tick;
      if (finished) return;

      const maxShotsPerStage = level <= 3 ? 7 : 6;
      tick.setHealth(Math.round((shotsLeft / maxShotsPerStage) * 100));
      tick.setObjective(
        `Sv.${level}/10 · ${topo.name} (${stage}/${maxStages}) · Açı: ${Math.round(angleDeg)}° · Barut: %${Math.round(power)} · Gülle: ${shotsLeft}`
      );

      if (dt > 0) {
        if (doveCelebration > 0) doveCelebration -= dt;

        if (!cannon) {
          angleDeg = Math.max(-18, Math.min(76, angleDeg - input.moveY * 46 * dt));
          power = Math.max(38, Math.min(100, power + input.moveX * 44 * dt));

          // Both mouse hover & drag/touch on canvas aim smoothly toward cursor
          if ((input.pointerWorld.down || input.pointerWorld.hoverActive) && input.pointerWorld.x > topo.cannonX + 35) {
            const dx = input.pointerWorld.x - topo.cannonX;
            const dy = topo.cannonY - input.pointerWorld.y;
            const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
            angleDeg = Math.max(-18, Math.min(76, rawAngle));
            power = Math.max(42, Math.min(100, Math.hypot(dx, dy) / 5.2));
          }
        }

        if (input.consumeSpecial() && tick.getSpecialCharge() >= 100 && !meteorLoaded) {
          tick.setSpecialCharge(0);
          meteorLoaded = true;
          arcadeSfx.playSpecialPower();
          tick.triggerBanner('🥁 Mehter Marşı! Alevli Meteor Gülle Yüklendi!');
        }

        const wantFire = input.consumeAction() || input.pointerWorld.justClicked;
        if (wantFire && !cannon && shotsLeft > 0) {
          const rad = (angleDeg * Math.PI) / 180;
          const speed = 420 + (power / 100) * 530;
          cannon = {
            x: topo.cannonX + Math.cos(rad) * 44,
            y: topo.cannonY - Math.sin(rad) * 44,
            vx: Math.cos(rad) * speed,
            vy: -Math.sin(rad) * speed,
            r: meteorLoaded ? 18 : 13,
            isMeteor: meteorLoaded,
            active: true,
          };
          meteorLoaded = false;
          shotsLeft -= 1;
          recoilSpring.velocity = -140;
          arcadeSfx.playCannonBlast();
          spawnDust(cannon.x, cannon.y, '#FDE047', 10);
        }

        const qpPhys = getActiveQualityProfile();
        stepSpring1D(
          recoilSpring,
          0,
          qpPhys.springStiffness,
          qpPhys.springDamping,
          dt,
          qpPhys.physicsSubsteps
        );

        if (cannon && cannon.active) {
          cannon.vy += 680 * dt;
          cannon.x += cannon.vx * dt;
          cannon.y += cannon.vy * dt;

          if (cannon.isMeteor) {
            particles.push({
              x: cannon.x,
              y: cannon.y,
              vx: -20,
              vy: -20,
              life: 0.3,
              color: '#FB923C',
              size: 7,
            });
          }

          // Check collision with central hill ridge if present
          if (topo.hill) {
            const h = topo.hill;
            const dxH = (cannon.x - h.x) / h.rx;
            if (Math.abs(dxH) < 1) {
              const hillTopY = GROUND_Y - (GROUND_Y - h.peakY) * Math.sqrt(Math.max(0, 1 - dxH * dxH));
              if (cannon.y + cannon.r >= hillTopY) {
                spawnDust(cannon.x, hillTopY, '#78716C', 10);
                arcadeSfx.playDropStone();
                cannon = null;
              }
            }
          }

          if (cannon) {
            for (const b of blocks) {
              if (b.destroyed) continue;
              const halfW = b.w / 2;
              if (
                cannon.x + cannon.r > b.x - halfW &&
                cannon.x - cannon.r < b.x + halfW &&
                cannon.y + cannon.r > b.y &&
                cannon.y - cannon.r < b.y + b.h
              ) {
                const dmg = cannon.isMeteor ? 3 : 1;
                b.hp -= dmg;
                b.vx += cannon.vx * 0.28;
                b.vy -= 90;
                spawnDust(cannon.x, cannon.y, b.kind === 'wood' ? '#D97706' : '#CBD5E1', 12);
                arcadeSfx.playCollect();
                tick.addScore(35);
                tick.addSpecialCharge(24);

                if (cannon.isMeteor) {
                  for (const adj of blocks) {
                    if (!adj.destroyed && Math.hypot(adj.x - cannon.x, adj.y - cannon.y) < 120) {
                      adj.hp -= 2;
                      adj.vx += 110;
                      if (adj.hp <= 0) {
                        adj.destroyed = true;
                        tick.addScore(40);
                      }
                    }
                  }
                }

                if (b.hp <= 0) {
                  b.destroyed = true;
                  tick.addScore(50);
                }
                if (!cannon.isMeteor) {
                  cannon.vx *= 0.45;
                  cannon.vy *= -0.35;
                }
              }
            }

            const hitFloorY =
              cannon.x > 550 && topo.fortBaseY < GROUND_Y ? topo.fortBaseY : GROUND_Y;
            if (cannon.y >= hitFloorY - cannon.r || cannon.x > width + 40) {
              spawnDust(cannon.x, Math.min(hitFloorY, cannon.y), '#D6D3D1', 8);
              cannon = null;
            }
          }
        }

        // Update block tumble & gravity relative to fortress plateau
        for (const b of blocks) {
          if (b.destroyed) continue;
          b.vx *= 0.94;
          b.x += b.vx * dt;
          const floorY = b.x >= 540 ? topo.fortBaseY : GROUND_Y;
          if (b.y + b.h < floorY) {
            b.vy += 520 * dt;
            b.y += b.vy * dt;
            if (b.y + b.h >= floorY) {
              b.y = floorY - b.h;
              b.vy = 0;
            }
          }
          if (b.x > width + 30) b.destroyed = true;
        }

        const crestAlive = blocks.some((b) => !b.destroyed && (b.kind === 'crest' || b.kind === 'shield'));
        if (!crestAlive) {
          galleysOnLogs = Math.min(3, stage);
          doveCelebration = 2.4;
          if (stage < maxStages) {
            stage += 1;
            cannon = null;
            buildFortStage(stage);
            tick.triggerBanner(`⛵ Kadırga Haliç’e İndi! Yeni Cephe: ${topo.name}`);
            arcadeSfx.playSpecialPower();
          } else {
            finished = true;
            tick.triggerFinish({
              won: true,
              title: `${level}. Seviye: İstanbul Surlarına Sancak Dikildi!`,
              subtitle: 'Farklı yükseklikteki tüm tabyalardan isabetli atışlarla fetih coşkusu tamamlandı!',
              stars: difficulty.baseStars,
            });
            return;
          }
        } else if (!cannon && shotsLeft <= 0) {
          const defeated = tick.deductLife('💣 Gülle Tükendi! Yeni Barut Sandığı Açıldı!', {
            title: 'Barut Tükendi',
            subtitle: 'Açıyı tepe ve sur yüksekliğine göre ayarlayıp tekrar deneyelim mi?',
          });
          if (defeated) {
            finished = true;
            return;
          }
          shotsLeft = level <= 3 ? 7 : 6;
          tick.setHealth(100);
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }
      }

      // === RENDER DYNAMIC STAGE TOPOGRAPHY ===
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, topo.skyColors[0]);
      sky.addColorStop(0.55, topo.skyColors[1]);
      sky.addColorStop(1, topo.skyColors[2]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, GROUND_Y);

      if (topo.isNight) {
        ctx.fillStyle = '#FDE68A';
        for (let s = 0; s < 22; s++) {
          const sx = ((s * 137) % (width - 40)) + 20;
          const sy = ((s * 83) % 210) + 18;
          ctx.fillRect(sx, sy, 2.5, 2.5);
        }
        ctx.beginPath();
        ctx.arc(width - 95, 70, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bosphorus waterway strip
      ctx.fillStyle = topo.isNight ? '#0C4A6E' : '#0284C7';
      ctx.fillRect(240, GROUND_Y - 32, 330, 32);

      // Galleys on logs
      for (let g = 0; g < galleysOnLogs; g++) {
        const gx = 270 + g * 88 + Math.sin(elapsed * 2 + g) * 6;
        const gy = GROUND_Y - 26;
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.moveTo(gx - 24, gy);
        ctx.lineTo(gx + 24, gy);
        ctx.lineTo(gx + 16, gy + 12);
        ctx.lineTo(gx - 16, gy + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FAF7F0';
        ctx.beginPath();
        ctx.moveTo(gx, gy - 26);
        ctx.lineTo(gx + 18, gy - 4);
        ctx.lineTo(gx, gy - 4);
        ctx.closePath();
        ctx.fill();
      }

      // Left elevated battery plateau when cannon is perched up high
      if (topo.cannonY < GROUND_Y - 60) {
        ctx.fillStyle = '#3F6212';
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        ctx.lineTo(0, topo.cannonY + 26);
        ctx.lineTo(topo.cannonX + 75, topo.cannonY + 26);
        ctx.lineTo(topo.cannonX + 160, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#57534E';
        ctx.fillRect(topo.cannonX - 42, topo.cannonY + 18, 92, 12);
      } else {
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(155, GROUND_Y, 138, Math.PI, 0);
        ctx.fill();
      }

      // Central obstacle hill when present (forces arcing trajectory!)
      if (topo.hill) {
        const h = topo.hill;
        ctx.fillStyle = '#4D7C0F';
        ctx.beginPath();
        ctx.ellipse(h.x, GROUND_Y, h.rx, GROUND_Y - h.peakY, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Right elevated stone plateau when fort is up high
      if (topo.fortBaseY < GROUND_Y) {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(525, GROUND_Y);
        ctx.lineTo(555, topo.fortBaseY);
        ctx.lineTo(width, topo.fortBaseY);
        ctx.lineTo(width, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(555, topo.fortBaseY, width - 555, 10);
      }

      // Ground
      ctx.fillStyle = '#365314';
      ctx.fillRect(0, GROUND_Y, width, height - GROUND_Y);

      // Trajectory preview dots
      if (!cannon) {
        const rad = (angleDeg * Math.PI) / 180;
        const spd = 420 + (power / 100) * 530;
        const vx = Math.cos(rad) * spd;
        const vy = -Math.sin(rad) * spd;
        ctx.fillStyle = meteorLoaded ? '#F59E0B' : 'rgba(255,255,255,0.7)';
        for (let step = 1; step <= 10; step++) {
          const t = step * 0.08;
          const tx = topo.cannonX + vx * t;
          const ty = topo.cannonY + vy * t + 0.5 * 680 * t * t;
          if (ty < GROUND_Y) {
            ctx.beginPath();
            ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Articulated Ottoman Artillery Engineer next to Şahi Cannon
      const qpDraw = getActiveQualityProfile();
      drawArticulatedPerson2D(ctx, {
        x: topo.cannonX - 42,
        y: topo.cannonY + 26,
        facing: 1,
        walkPhase: elapsed * 2.2,
        speedNorm: cannon ? 0.55 : 0.12,
        grounded: true,
        lean: recoilSpring.value * 0.015,
        scale: 0.92,
        robeColor: '#7A2E2E',
        cloakColor: '#983B3B',
        sashColor: '#D8BA6A',
        turbanColor: '#F3ECE0',
        prop: meteorLoaded ? 'lantern' : 'none',
        quality: qpDraw,
      });

      // Şahi Cannon (with recoil spring displacement)
      ctx.save();
      ctx.translate(topo.cannonX + recoilSpring.value * 0.55, topo.cannonY);
      ctx.save();
      ctx.rotate((-angleDeg * Math.PI) / 180);
      ctx.fillStyle = meteorLoaded ? '#B45309' : '#334155';
      ctx.beginPath();
      ctx.roundRect(-12 + recoilSpring.value * 0.6, -14, 58, 28, 8);
      ctx.fill();
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(0, 14, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Fortress Blocks
      for (const b of blocks) {
        if (b.destroyed) continue;
        ctx.save();
        if (b.kind === 'wood') {
          ctx.fillStyle = '#B45309';
          ctx.strokeStyle = '#78350F';
        } else if (b.kind === 'stone') {
          ctx.fillStyle = '#94A3B8';
          ctx.strokeStyle = '#475569';
        } else if (b.kind === 'shield') {
          ctx.fillStyle = '#1E293B';
          ctx.strokeStyle = '#D4AF37';
        } else {
          ctx.fillStyle = '#1B4D3E';
          ctx.strokeStyle = '#FDE047';
        }
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(b.x - b.w / 2, b.y, b.w, b.h, 6);
        ctx.fill();
        ctx.stroke();
        if (b.kind === 'crest') {
          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🏴', b.x, b.y + b.h * 0.65);
        }
        ctx.restore();
      }

      if (cannon) {
        ctx.fillStyle = cannon.isMeteor ? '#F97316' : '#1E293B';
        ctx.beginPath();
        ctx.arc(cannon.x, cannon.y, cannon.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cannon.isMeteor ? '#FEF08A' : '#CBD5E1';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      if (doveCelebration > 0) {
        ctx.fillStyle = '#FFFFFF';
        for (let d = 0; d < 6; d++) {
          const dx = 450 + d * 65 + Math.sin(elapsed * 5 + d) * 20;
          const dy = 130 - d * 12 + Math.cos(elapsed * 6 + d) * 14;
          ctx.beginPath();
          ctx.ellipse(dx, dy, 12, 5, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}

export const SahiTopuGame: React.FC<SahiProps> = ({ onBackToMenu, onAddStars }) => {
  return (
    <ArcadeCanvasShell
      gameId="sahi-topu"
      title="Şahi Topu: İstanbul’un Fethi"
      subtitle="Farklı yükseklikteki surlara ve tepe engellerinin üstüne nişan al, taş güllelerle fethi tamamla!"
      badgeEmoji="💣"
      lifeTheme="crescent"
      touchMode="pointer"
      actionLabel="Ateşle"
      specialLabel="Mehter Ateşi"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      createController={createSahiController}
    />
  );
};
