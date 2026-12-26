import React, { useCallback } from 'react';
import { ArcadeCanvasShell, ArcadeGameController } from './ArcadeCanvasShell';
import { arcadeSfx } from '../../services/arcadeSfx';
import { sound } from '../../services/soundService';
import {
  BUBLET_BOARD_LEFT,
  BUBLET_BOARD_RIGHT,
  BUBLET_DANGER_Y,
  BUBLET_RADIUS,
  BUBLET_TOP_Y,
  ELIFBA_BUBBLE_PALETTE,
  computeAimTrajectory,
  findClosestOpenSnapCell,
  generateBubletLevelGrid,
  getHexBubbleCenter,
  resolveBubbleSnapAndPop,
} from './harfBubletLogic';

interface HarfBubletGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface FlyingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kindId: number;
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const CANNON_X = (BUBLET_BOARD_LEFT + BUBLET_BOARD_RIGHT) / 2;
const CANNON_Y = 492;

function pickRemainingKind(grid: Array<Array<{ kindId: number } | null>>, maxKind: number): number {
  const present: number[] = [];
  for (const row of grid) {
    for (const cell of row) {
      if (cell && !present.includes(cell.kindId)) {
        present.push(cell.kindId);
      }
    }
  }
  if (present.length > 0) {
    return present[Math.floor(Math.random() * present.length)];
  }
  return Math.floor(Math.random() * maxKind);
}

export const HarfBubletGame: React.FC<HarfBubletGameProps> = ({
  onBackToMenu,
  onAddStars,
}) => {
  const createController = useCallback(
    (level: number): ArcadeGameController => {
      let state = generateBubletLevelGrid(level);
      let grid = state.grid;
      let totalInitial = Math.max(1, state.initialCount);
      let poppedTotal = 0;
      let currentKind = pickRemainingKind(grid, state.activeKindsCount);
      let nextKind = pickRemainingKind(grid, state.activeKindsCount);
      let aimAngle = -Math.PI / 2;
      let projectile: FlyingBubble | null = null;
      let particles: PopParticle[] = [];
      let missCount = 0;
      let fireCooldown = 0;
      let completed = false;

      const spawnBurst = (x: number, y: number, color: string, count: number = 8) => {
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const spd = 70 + Math.random() * 140;
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.55,
            color,
          });
        }
      };

      const drawBubble = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        r: number,
        kindId: number
      ) => {
        const spec = ELIFBA_BUBBLE_PALETTE[kindId % ELIFBA_BUBBLE_PALETTE.length];
        ctx.save();
        const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, 2, x, y, r);
        grad.addColorStop(0, spec.highlight);
        grad.addColorStop(0.55, spec.color);
        grad.addColorStop(1, spec.border);

        ctx.beginPath();
        ctx.arc(x, y, r - 1, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FAF7F0';
        ctx.stroke();

        // Arabic letter
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${Math.round(r * 0.95)}px 'Amiri', 'Nunito', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(spec.letter, x, y + 2);
        ctx.restore();
      };

      return {
        reset: () => {
          state = generateBubletLevelGrid(level);
          grid = state.grid;
          totalInitial = Math.max(1, state.initialCount);
          poppedTotal = 0;
          currentKind = pickRemainingKind(grid, state.activeKindsCount);
          nextKind = pickRemainingKind(grid, state.activeKindsCount);
          aimAngle = -Math.PI / 2;
          projectile = null;
          particles = [];
          missCount = 0;
          fireCooldown = 0;
          completed = false;
        },

        updateAndDraw: (tick) => {
          const { ctx, width, height, dt, input } = tick;
          fireCooldown = Math.max(0, fireCooldown - dt);

          // Aim with mouse/touch or Left/Right keys
          if (input.pointerWorld.hoverActive) {
            const dx = input.pointerWorld.x - CANNON_X;
            const dy = input.pointerWorld.y - CANNON_Y;
            if (dy < -18) {
              const raw = Math.atan2(dy, dx);
              aimAngle = Math.max(-Math.PI + 0.22, Math.min(-0.22, raw));
            }
          }
          if (Math.abs(input.moveX) > 0.1) {
            aimAngle = Math.max(-Math.PI + 0.22, Math.min(-0.22, aimAngle + input.moveX * dt * 2.1));
          }

          // Special power: Clear lowest occupied row
          if (input.consumeSpecial() && tick.getSpecialCharge() >= 100 && !completed) {
            for (let r = grid.length - 1; r >= 0; r--) {
              if (grid[r].some((c) => c !== null)) {
                for (let c = 0; c < grid[r].length; c++) {
                  const cell = grid[r][c];
                  if (cell) {
                    const pos = getHexBubbleCenter(r, c);
                    const spec = ELIFBA_BUBBLE_PALETTE[cell.kindId];
                    spawnBurst(pos.x, pos.y, spec.color, 6);
                    grid[r][c] = null;
                  }
                }
                break;
              }
            }
            tick.setSpecialCharge(0);
            tick.addScore(180);
            arcadeSfx.playSpecialPower();
            tick.triggerBanner('✨ Nur Patlaması! Alt sıra temizlendi!');
          }

          // Shoot bubble on click or Action/Space
          const wantsFire =
            !completed &&
            !projectile &&
            fireCooldown <= 0 &&
            (input.consumeAction() || input.pointerWorld.justClicked);

          if (wantsFire) {
            const speed = 590;
            projectile = {
              x: CANNON_X + Math.cos(aimAngle) * 32,
              y: CANNON_Y + Math.sin(aimAngle) * 32,
              vx: Math.cos(aimAngle) * speed,
              vy: Math.sin(aimAngle) * speed,
              kindId: currentKind,
            };
            currentKind = nextKind;
            nextKind = pickRemainingKind(grid, state.activeKindsCount);
            fireCooldown = 0.22;
            arcadeSfx.playJump();
          }

          // Update flying projectile
          if (projectile && !completed) {
            const steps = 3;
            const subDt = dt / steps;
            let hit = false;

            for (let s = 0; s < steps && !hit; s++) {
              projectile.x += projectile.vx * subDt;
              projectile.y += projectile.vy * subDt;

              if (projectile.x - BUBLET_RADIUS <= BUBLET_BOARD_LEFT) {
                projectile.x = BUBLET_BOARD_LEFT + BUBLET_RADIUS;
                projectile.vx = Math.abs(projectile.vx);
                arcadeSfx.playBubble();
              } else if (projectile.x + BUBLET_RADIUS >= BUBLET_BOARD_RIGHT) {
                projectile.x = BUBLET_BOARD_RIGHT - BUBLET_RADIUS;
                projectile.vx = -Math.abs(projectile.vx);
                arcadeSfx.playBubble();
              }

              if (projectile.y <= BUBLET_TOP_Y + 4) {
                hit = true;
                break;
              }

              outer: for (let r = 0; r < grid.length; r++) {
                for (let c = 0; c < grid[r].length; c++) {
                  if (!grid[r][c]) continue;
                  const center = getHexBubbleCenter(r, c);
                  const dist = Math.hypot(projectile.x - center.x, projectile.y - center.y);
                  if (dist <= BUBLET_RADIUS * 1.88) {
                    hit = true;
                    break outer;
                  }
                }
              }
            }

            if (hit) {
              const target = findClosestOpenSnapCell(projectile.x, projectile.y, grid);
              const res = resolveBubbleSnapAndPop(
                grid,
                target.row,
                target.col,
                projectile.kindId
              );
              grid = res.nextGrid;
              projectile = null;

              if (res.popped.length > 0) {
                missCount = 0;
                const firstKind = ELIFBA_BUBBLE_PALETTE[res.popped[0].kindId];
                for (const p of res.popped) {
                  const pos = getHexBubbleCenter(p.row, p.col);
                  spawnBurst(pos.x, pos.y, ELIFBA_BUBBLE_PALETTE[p.kindId].color, 9);
                }
                for (const d of res.dropped) {
                  const pos = getHexBubbleCenter(d.row, d.col);
                  spawnBurst(pos.x, pos.y, '#FDE047', 7);
                }
                const poppedAll = res.popped.length + res.dropped.length;
                poppedTotal += poppedAll;
                tick.addScore(res.popped.length * 35 + res.dropped.length * 60);
                tick.addSpecialCharge(poppedAll * 8);
                arcadeSfx.playCollect();
                if (!sound.getMuted()) {
                  void sound.playSynchronizedItem({
                    arapcaYazi: firstKind.letter,
                    turkceOkunus: firstKind.name,
                  });
                }
                tick.triggerBanner(
                  `${firstKind.letter} (${firstKind.name}) ×${res.popped.length} patladı!`
                );
              } else {
                missCount++;
                arcadeSfx.playDropStone();
                if (missCount >= 6) {
                  missCount = 0;
                  tick.damageHealth(18, '⚠️ Baloncuklar birikiyor, aynı harfleri eşleştir!');
                }
              }

              // Check win or danger line
              const pct = Math.min(100, Math.round((poppedTotal / totalInitial) * 100));
              tick.reportProgress(pct);

              if (res.remainingCount === 0 && !completed) {
                completed = true;
                arcadeSfx.playVictoryFanfare();
                tick.triggerFinish({
                  won: true,
                  title: `${level}. Baloncuk Parkuru Temizlendi!`,
                  subtitle: 'Tüm Elif-Ba baloncuklarını ustalıkla eşleştirdin!',
                  stars: 3,
                });
              } else if (res.reachedDangerRow && !completed) {
                // Soft rescue: clear bottom 2 rows & lose 1 life
                for (let r = grid.length - 1; r >= Math.max(2, grid.length - 4); r--) {
                  for (let c = 0; c < grid[r].length; c++) {
                    grid[r][c] = null;
                  }
                }
                tick.deductLife('⚠️ Baloncuklar alt çizgiye ulaştı! Alt sıralar temizlendi.', {
                  title: 'Baloncuklar Çizgiyi Aştı',
                  subtitle: 'Aynı harf ve renkteki baloncukları 3’lü eşleştirerek tekrar dene!',
                });
              }
            }
          }

          // Update particles
          particles = particles
            .map((p) => ({
              ...p,
              x: p.x + p.vx * dt,
              y: p.y + p.vy * dt,
              vy: p.vy + 220 * dt,
              life: p.life - dt,
            }))
            .filter((p) => p.life > 0);

          // ---- DRAW SCENE ----
          const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
          bgGrad.addColorStop(0, '#0B1D19');
          bgGrad.addColorStop(1, '#142923');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, width, height);

          // Arena Side Panels
          ctx.fillStyle = '#0B1412';
          ctx.fillRect(0, 0, BUBLET_BOARD_LEFT, height);
          ctx.fillRect(BUBLET_BOARD_RIGHT, 0, width - BUBLET_BOARD_RIGHT, height);

          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(BUBLET_BOARD_LEFT, 24);
          ctx.lineTo(BUBLET_BOARD_LEFT, height - 18);
          ctx.moveTo(BUBLET_BOARD_RIGHT, 24);
          ctx.lineTo(BUBLET_BOARD_RIGHT, height - 18);
          ctx.stroke();

          // Danger Threshold Line
          ctx.save();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(BUBLET_BOARD_LEFT + 6, BUBLET_DANGER_Y);
          ctx.lineTo(BUBLET_BOARD_RIGHT - 6, BUBLET_DANGER_Y);
          ctx.stroke();
          ctx.restore();

          // Aim Trajectory Preview
          if (!projectile && !completed) {
            const pts = computeAimTrajectory(
              CANNON_X,
              CANNON_Y,
              aimAngle,
              BUBLET_BOARD_LEFT + BUBLET_RADIUS,
              BUBLET_BOARD_RIGHT - BUBLET_RADIUS,
              BUBLET_TOP_Y
            );
            ctx.save();
            ctx.setLineDash([5, 8]);
            ctx.strokeStyle = 'rgba(243, 229, 171, 0.65)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.stroke();
            ctx.restore();
          }

          // Grid Bubbles
          for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < grid[r].length; c++) {
              const cell = grid[r][c];
              if (!cell) continue;
              const center = getHexBubbleCenter(r, c);
              drawBubble(ctx, center.x, center.y, BUBLET_RADIUS, cell.kindId);
            }
          }

          // Flying Projectile
          if (projectile) {
            drawBubble(ctx, projectile.x, projectile.y, BUBLET_RADIUS, projectile.kindId);
          }

          // Particles
          for (const p of particles) {
            ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Cannon Base & Barrel
          ctx.save();
          ctx.translate(CANNON_X, CANNON_Y);
          ctx.rotate(aimAngle + Math.PI / 2);
          ctx.fillStyle = '#D4AF37';
          ctx.fillRect(-10, -44, 20, 44);
          ctx.fillStyle = '#1B4D3E';
          ctx.fillRect(-7, -38, 14, 34);
          ctx.restore();

          // Current & Next Bubble Preview
          drawBubble(ctx, CANNON_X, CANNON_Y, BUBLET_RADIUS + 2, currentKind);

          ctx.fillStyle = '#F3E5AB';
          ctx.font = 'bold 12px Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('SONRAKİ', BUBLET_BOARD_LEFT - 95, CANNON_Y - 36);
          drawBubble(ctx, BUBLET_BOARD_LEFT - 95, CANNON_Y, BUBLET_RADIUS - 2, nextKind);

          // Side Legend
          ctx.textAlign = 'left';
          ctx.fillStyle = '#D4AF37';
          ctx.font = '900 13px Nunito, sans-serif';
          ctx.fillText('HARF REHBERİ', BUBLET_BOARD_RIGHT + 20, 74);
          ELIFBA_BUBBLE_PALETTE.slice(0, state.activeKindsCount).forEach((k, idx) => {
            const ly = 112 + idx * 46;
            drawBubble(ctx, BUBLET_BOARD_RIGHT + 38, ly, 16, k.id);
            ctx.fillStyle = '#FAF7F0';
            ctx.font = 'bold 14px Nunito, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(k.name, BUBLET_BOARD_RIGHT + 64, ly + 1);
          });
        },
      };
    },
    []
  );

  return (
    <ArcadeCanvasShell
      gameId="harf-bublet"
      title="Harf Bublet: Elif-Ba Baloncuk"
      subtitle="Aynı Arapça harf ve renkteki baloncukları 3’lü eşleştir, harfleri sesli öğren!"
      badgeEmoji="🫧"
      touchMode="pointer"
      actionLabel="Baloncuk At"
      specialLabel="Nur Patlaması"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      createController={createController}
    />
  );
};
