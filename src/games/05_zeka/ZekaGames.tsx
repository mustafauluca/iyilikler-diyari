import React from 'react';
import {
  MeshBuilder,
  TransformNode,
  Mesh,
  DynamicTexture,
  StandardMaterial,
  Color3,
  Vector3,
} from '@babylonjs/core';
import { GameShell3D } from '../../engine/GameShell3D';
import {
  createMaterialPalette,
  createStarlightSlateMaterial,
  createLowPolyCompanionMesh,
  animateLowPolyCharacter,
  createLanternPost,
  createGoldenStarPickup,
  attachContactShadow,
} from '../../engine/lowPolyMeshes';
import { resolveObstacleCollisions, dampAngleYaw } from '../../engine/gameLogic';
import { sound } from '../../services/soundService';
import { storage } from '../../services/storageService';

interface ZekaGamesProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  variant?: string;
}

const SYMBOLS = ['ا', 'ب', 'ت', 'ج', '🌴', '⭐'];

const SYMBOL_TIPS: Record<string, string> = {
  'ا': 'Elif harfi! Alfabenin ilk harfidir.',
  'ب': 'Bâ harfi! Altında tek nokta vardır.',
  'ت': 'Tâ harfi! İçinde iki nokta bulunur.',
  'ج': 'Cim harfi! Ortasında tek nokta vardır.',
  '🌴': 'Hurma ağacı! Sabır ve bereket simgesidir.',
  '⭐': 'Yıldız! Gece yolculuklarda yön gösterir.',
};

const SYMBOL_CUE_IDS: Record<string, string> = {
  'ا': 'oyun:05_zeka:tip_elif',
  'ب': 'oyun:05_zeka:tip_ba',
  'ت': 'oyun:05_zeka:tip_ta',
  'ج': 'oyun:05_zeka:tip_cim',
};

export const ZekaGames: React.FC<ZekaGamesProps> = ({ onBackToMenu, onAddStars }) => {
  return (
    <GameShell3D
      gameId="05_zeka"
      title="Yıldızlı Rasathane: Zekâ ve Hafıza Terası"
      subtitle="Gece rasathanesinde 3 aşamalı hafıza turunu tamamla, seri yakala ve harfleri öğren!"
      badgeEmoji="🧠"
      atmosphereTheme="starry"
      defaultCameraMode="isometric"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      onSetupScene={({ scene, shadowGenerator, quality, onPointerAction }) => {
        const pal = createMaterialPalette(scene);
        const starFloor = createStarlightSlateMaterial(scene);

        // Elevated Octagonal Starlit Sky-Deck Observatory Platform (floating in cosmic night!)
        const ground = MeshBuilder.CreateCylinder(
          'zeka_sky_deck',
          { diameter: 34, height: 1.2, tessellation: 8 },
          scene
        );
        ground.position.y = -0.6;
        ground.rotation.y = Math.PI / 8;
        ground.material = starFloor;
        ground.receiveShadows = quality.shadowsEnabled;

        // Golden Octagon Rim Balustrade & 8 Celestial Obelisks
        const deckRim = MeshBuilder.CreateTorus(
          'obs_deck_rim',
          { diameter: 32.8, thickness: 0.45, tessellation: 8 },
          scene
        );
        deckRim.position.y = 0.08;
        deckRim.rotation.y = Math.PI / 8;
        deckRim.material = pal.gold;
        deckRim.isPickable = false;

        for (let oi = 0; oi < 8; oi++) {
          const ang = (oi * Math.PI) / 4 + Math.PI / 8;
          const obelisk = MeshBuilder.CreateCylinder(
            `obs_obelisk_${oi}`,
            { diameterTop: 0.18, diameterBottom: 0.72, height: 3.6, tessellation: 4 },
            scene
          );
          obelisk.position.set(Math.sin(ang) * 15.2, 1.8, Math.cos(ang) * 15.2);
          obelisk.material = oi % 2 === 0 ? pal.darkRock : pal.emerald;
          obelisk.isPickable = false;
        }

        // Giant Overhead Rotating Brass Astrolabe Armillary Rings (elevated clear above the deck)
        const armillaryA = MeshBuilder.CreateTorus(
          'obs_armillary_a',
          { diameter: 17.5, thickness: 0.22, tessellation: 32 },
          scene
        );
        armillaryA.position.set(0, 11.4, 1.0);
        armillaryA.rotation.x = Math.PI / 3.2;
        armillaryA.material = pal.gold;
        armillaryA.isPickable = false;

        // Brass Observatory Compass Ring inlaid flat on Floor
        const outerRing = MeshBuilder.CreateTorus(
          'obs_ring_outer',
          { diameter: 14.2, thickness: 0.18, tessellation: 32 },
          scene
        );
        outerRing.position.set(0, 0.02, 1.2);
        outerRing.scaling.y = 0.14;
        outerRing.material = pal.gold;
        outerRing.isPickable = false;

        // Observatory North Astrolabe Arch & Golden Crescent
        const astroGate = new TransformNode('astro_arch', scene);
        astroGate.position.set(0, 0, 11.2);
        [-4.5, 4.5].forEach((ax, i) => {
          const col = MeshBuilder.CreateCylinder(`astro_col_${i}`, { diameter: 0.9, height: 5.0, tessellation: 8 }, scene);
          col.position.set(ax, 2.5, 0);
          col.material = pal.darkRock;
          col.parent = astroGate;
        });
        const archBeam = MeshBuilder.CreateBox('astro_beam', { width: 10.2, height: 0.8, depth: 1.0 }, scene);
        archBeam.position.set(0, 5.2, 0);
        archBeam.material = pal.gold;
        archBeam.parent = astroGate;

        const moonOrb = MeshBuilder.CreateTorus('astro_crescent', { diameter: 2.1, thickness: 0.25, tessellation: 18 }, scene);
        moonOrb.position.set(0, 6.8, 0);
        moonOrb.material = pal.gold;
        moonOrb.parent = astroGate;

        // 4 Brass Observatory Corner Lanterns
        [
          [-10.2, -5.8],
          [10.2, -5.8],
          [-10.2, 8.8],
          [10.2, 8.8],
        ].forEach(([lx, lz], i) => {
          const lp = createLanternPost(`z_lantern_${i}`, scene, pal);
          lp.root.position.set(lx, 0, lz);
        });

        // 3 Collectible Floating Star Gems
        const bonusStars = [
          { x: -8.8, z: 1.5 },
          [8.8, 1.5] as [number, number],
          { x: 0, z: 9.2 },
        ].map((item, i) => {
          const sx = Array.isArray(item) ? item[0] : item.x;
          const sz = Array.isArray(item) ? item[1] : item.z;
          const node = createGoldenStarPickup(`zeka_star_${i}`, scene, pal);
          node.position.set(sx, 0, sz);
          return { node, x: sx, z: sz, collected: false };
        });

        const player = createLowPolyCompanionMesh('zeka_player', scene, pal, {
          variant: 'child',
          robeMat: pal.robeCream,
          shadowGen: shadowGenerator,
        });
        player.root.position.set(0, 0, -8.8);

        interface TabletCard {
          idx: number;
          symbol: string;
          root: TransformNode;
          pivot: TransformNode;
          pedestal: Mesh;
          flipped: boolean;
          matched: boolean;
          curYaw: number;
          x: number;
          z: number;
        }

        const emberOrbs = [
          { baseX: 0, baseZ: -4.2, amp: 5.5, speed: 1.5, phase: 0 },
          { baseX: 0, baseZ: 7.4, amp: 5.5, speed: 1.75, phase: 2.2 },
        ].map((cfg, idx) => {
          const mesh = MeshBuilder.CreateSphere(`zeka_ember_${idx}`, { diameter: 0.85, segments: 10 }, scene);
          mesh.material = pal.saddleRed;
          mesh.isPickable = false;
          const ring = MeshBuilder.CreateTorus(`zeka_ember_ring_${idx}`, { diameter: 1.1, thickness: 0.08, tessellation: 14 }, scene);
          ring.material = pal.gold;
          ring.parent = mesh;
          return { ...cfg, mesh, x: cfg.baseX, z: cfg.baseZ };
        });

        // Progressive Stages:
        // Round 1: 3 Pairs (6 rune slabs)
        // Round 2: 4 Pairs (8 rune slabs)
        // Round 3: 6 Pairs (12 rune slabs)
        const ROUND_PAIR_COUNTS = [3, 4, 6];
        let stageRound = 0; // 0, 1, 2
        let tablets: TabletCard[] = [];
        let activeObstacles: Array<{ x: number; z: number; radius: number }> = [];
        let selectedIndices: number[] = [];
        let lockBoard = false;
        let matchedPairs = 0;
        let totalPairsForRound = 3;
        let streak = 0;
        let starsFound = 0;
        let walkPhase = 0;
        let hazardCooldown = 0;

        // Pre-create huge ultra-crisp 512x512 symbol front faces
        const frontMats: Record<string, StandardMaterial> = {};
        SYMBOLS.forEach((sym, sIdx) => {
          const tex = new DynamicTexture(`zcard_tex_${sIdx}`, { width: 512, height: 512 }, scene, true);
          const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
          ctx.fillStyle = '#F5ECD8';
          ctx.fillRect(0, 0, 512, 512);
          ctx.strokeStyle = '#9E7328';
          ctx.lineWidth = 22;
          ctx.strokeRect(14, 14, 484, 484);
          ctx.fillStyle = '#1B4D3E';
          ctx.font = 'bold 265px "Amiri", "Nunito", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sym, 256, 268);
          tex.update();
          const m = new StandardMaterial(`zcard_mat_${sIdx}`, scene);
          m.diffuseTexture = tex;
          m.emissiveColor = new Color3(0.15, 0.13, 0.09);
          m.specularColor = Color3.Black();
          frontMats[sym] = m;
        });

        const backTex = new DynamicTexture('zcard_back_tex', { width: 512, height: 512 }, scene, true);
        const bCtx = backTex.getContext() as unknown as CanvasRenderingContext2D;
        bCtx.fillStyle = '#17223B';
        bCtx.fillRect(0, 0, 512, 512);
        bCtx.strokeStyle = '#B8923A';
        bCtx.lineWidth = 20;
        bCtx.strokeRect(18, 18, 476, 476);
        bCtx.fillStyle = '#D4AF37';
        bCtx.font = 'bold 185px "Nunito", sans-serif';
        bCtx.textAlign = 'center';
        bCtx.textBaseline = 'middle';
        bCtx.fillText('✦', 256, 268);
        backTex.update();
        const backMat = new StandardMaterial('zcard_back_mat', scene);
        backMat.diffuseTexture = backTex;
        backMat.emissiveColor = new Color3(0.14, 0.12, 0.05);

        const buildDeck = () => {
          tablets.forEach((t) => t.root.dispose());
          tablets = [];
          selectedIndices = [];
          lockBoard = false;
          matchedPairs = 0;

          totalPairsForRound = ROUND_PAIR_COUNTS[stageRound];
          const chosenSymbols = SYMBOLS.slice(0, totalPairsForRound);
          const deckSymbols = [...chosenSymbols, ...chosenSymbols].sort(() => Math.random() - 0.5);

          const cols = totalPairsForRound === 3 ? 3 : 4;
          const rows = Math.ceil(deckSymbols.length / cols);
          const coords: [number, number][] = [];
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              coords.push([
                (c - (cols - 1) / 2) * 4.2,
                (r - (rows - 1) / 2) * 4.1 + 1.4,
              ]);
            }
          }
          activeObstacles = coords.map(([x, z]) => ({ x, z, radius: 1.15 }));

          deckSymbols.forEach((sym, idx) => {
            const [tx, tz] = coords[idx];
            const root = new TransformNode(`zcard_root_${idx}`, scene);
            root.position.set(tx, 0, tz);
            attachContactShadow(root, 1.1, pal, scene);

            const pedestal = MeshBuilder.CreateBox(
              `zcard_${idx}`,
              { width: 2.2, height: 0.4, depth: 1.35 },
              scene
            );
            pedestal.position.y = 0.2;
            pedestal.material = pal.darkRock;
            pedestal.parent = root;

            const pivot = new TransformNode(`zcard_pivot_${idx}`, scene);
            pivot.position.y = 1.75;
            pivot.parent = root;

            const slab = MeshBuilder.CreateBox(
              `zcard_${idx}`,
              { width: 2.05, height: 2.6, depth: 0.28 },
              scene
            );
            slab.material = pal.ivory;
            slab.parent = pivot;

            const backPlane = MeshBuilder.CreatePlane(`zcard_${idx}`, { width: 1.9, height: 2.45 }, scene);
            backPlane.position.z = -0.15;
            backPlane.material = backMat;
            backPlane.parent = pivot;

            const frontPlane = MeshBuilder.CreatePlane(`zcard_${idx}`, { width: 1.9, height: 2.45 }, scene);
            frontPlane.position.z = 0.15;
            frontPlane.rotation.y = Math.PI;
            frontPlane.material = frontMats[sym];
            frontPlane.parent = pivot;

            tablets.push({
              idx,
              symbol: sym,
              root,
              pivot,
              pedestal,
              flipped: false,
              matched: false,
              curYaw: 0,
              x: tx,
              z: tz,
            });
          });
        };

        buildDeck();

        let pendingVictory: any = null;
        let pendingAlert: any = null;
        let pendingBurst: ((p: Vector3) => void) | undefined;
        let pendingDamageHealth: any = null;

        const flipCard = (idx: number) => {
          if (lockBoard) return;
          const card = tablets[idx];
          if (!card || card.flipped || card.matched) return;

          card.flipped = true;
          sound.playEffect('secim');
          selectedIndices.push(idx);

          if (selectedIndices.length === 2) {
            lockBoard = true;
            const [firstIdx, secondIdx] = selectedIndices;
            const c1 = tablets[firstIdx];
            const c2 = tablets[secondIdx];

            if (c1.symbol === c2.symbol) {
              setTimeout(() => {
                c1.matched = true;
                c2.matched = true;
                c1.pedestal.material = pal.gold;
                c2.pedestal.material = pal.gold;
                matchedPairs++;
                streak++;
                selectedIndices = [];
                lockBoard = false;
                pendingBurst?.(new Vector3(c1.x, 1.5, c1.z));
                pendingBurst?.(new Vector3(c2.x, 1.5, c2.z));
                sound.playEffect('dogru');

                const tip = SYMBOL_TIPS[c1.symbol] || `${c1.symbol} eşleşti!`;
                const streakLabel = streak >= 2 ? ` · 🔥 Seri x${streak}` : '';
                pendingAlert?.(`✨ ${tip}${streakLabel}`);
                const cueId = SYMBOL_CUE_IDS[c1.symbol];
                if (cueId) {
                  sound.playVoiceCue(cueId, tip);
                } else {
                  sound.speakTurkish(tip);
                }

                if (matchedPairs >= totalPairsForRound) {
                  if (stageRound >= ROUND_PAIR_COUNTS.length - 1) {
                    storage.addStars(15);
                    sound.playVoiceCue('oyun:05_zeka:victory', 'Mâşâallah! Rasathanedeki tüm hafıza turlarını kazandın!');
                    pendingVictory?.({
                      title: 'Yıldızlı Rasathane Şampiyonu!',
                      subtitle: '3 aşamalı hafıza bulmacasını yüksek seriyle tamamladın.',
                      stars: 15,
                    });
                  } else {
                    stageRound++;
                    sound.playEffect('gecis');
                    pendingAlert?.(`🔭 Tur ${stageRound + 1} Başlıyor: Daha fazla rün taşı belirdi!`);
                    setTimeout(buildDeck, 900);
                  }
                }
              }, 420);
            } else {
              setTimeout(() => {
                c1.flipped = false;
                c2.flipped = false;
                streak = 0;
                selectedIndices = [];
                lockBoard = false;
                sound.playEffect('yanlis');
                pendingDamageHealth?.(20, '🌟 Eşleşmedi! Tekrar odaklanalım (-20 Sağlık)');
              }, 850);
            }
          }
        };

        onPointerAction((meshName) => {
          if (meshName.startsWith('zcard_')) {
            const idx = parseInt(meshName.replace('zcard_', ''), 10);
            if (!isNaN(idx)) flipCard(idx);
          }
        });

        return {
          reset: () => {
            stageRound = 0;
            streak = 0;
            starsFound = 0;
            hazardCooldown = 0;
            player.root.position.set(0, 0, -7.8);
            bonusStars.forEach((bs) => {
              bs.collected = false;
              bs.node.setEnabled(true);
            });
            buildDeck();
          },
          update: (ctx) => {
            pendingVictory = ctx.triggerVictory;
            pendingAlert = ctx.triggerAlert;
            pendingBurst = ctx.triggerBurst;
            pendingDamageHealth = ctx.damageHealth;
            const { dt, elapsedTime, input } = ctx;
            hazardCooldown = Math.max(0, hazardCooldown - dt);

            emberOrbs.forEach((eo, idx) => {
              eo.x = eo.baseX + Math.sin(elapsedTime * eo.speed + eo.phase) * eo.amp;
              eo.mesh.position.set(eo.x, 0.65 + Math.sin(elapsedTime * 5 + idx) * 0.1, eo.z);
              eo.mesh.rotation.y += dt * 3;
              if (
                ctx.runState === 'playing' &&
                hazardCooldown <= 0 &&
                Math.hypot(player.root.position.x - eo.x, player.root.position.z - eo.z) < 1.05
              ) {
                hazardCooldown = 1.4;
                sound.playEffect('yanlis');
                ctx.triggerBurst(new Vector3(eo.x, 0.8, eo.z));
                ctx.damageHealth(35, '☄️ Göktaşı kıvılcımına dokundun! (-35 Sağlık)');
              }
            });

            moonOrb.rotation.y = elapsedTime * 0.4;
            armillaryA.rotation.y = elapsedTime * 0.18;
            armillaryA.rotation.z = Math.sin(elapsedTime * 0.25) * 0.15;

            bonusStars.forEach((bs, i) => {
              if (!bs.collected) {
                bs.node.rotation.y += dt * 2.2;
                bs.node.position.y = Math.sin(elapsedTime * 3 + i) * 0.14;
                if (
                  ctx.runState === 'playing' &&
                  Math.hypot(player.root.position.x - bs.x, player.root.position.z - bs.z) < 1.65
                ) {
                  bs.collected = true;
                  bs.node.setEnabled(false);
                  starsFound++;
                  storage.addStars(1);
                  ctx.triggerBurst(new Vector3(bs.x, 0.8, bs.z));
                  sound.playEffect('secim');
                  ctx.triggerAlert(`⭐ Rasathane Yıldızı! (${starsFound}/3)`);
                }
              }
            });

            tablets.forEach((t) => {
              const targetYaw = t.flipped || t.matched ? Math.PI : 0;
              t.curYaw += (targetYaw - t.curYaw) * Math.min(1, dt * 10);
              t.pivot.rotation.y = t.curYaw;
              t.pivot.position.y = t.matched ? 1.9 : 1.75;
            });

            let moving = false;
            if (ctx.runState === 'playing') {
              if (Math.abs(input.moveX) > 0.05 || Math.abs(input.moveZ) > 0.05) {
                moving = true;
                const spd = 7.2;
                const res = resolveObstacleCollisions(
                  {
                    x: player.root.position.x + input.moveX * spd * dt,
                    z: player.root.position.z + input.moveZ * spd * dt,
                  },
                  0.55,
                  activeObstacles,
                  { minX: -14, maxX: 14, minZ: -13, maxZ: 13 }
                );
                player.root.position.x = res.x;
                player.root.position.z = res.z;
                player.root.rotation.y = dampAngleYaw(
                  player.root.rotation.y,
                  Math.atan2(input.moveX, input.moveZ),
                  14,
                  dt
                );
                walkPhase += dt * spd * 1.3;
              }

              const near = tablets.find(
                (t) =>
                  !t.flipped &&
                  !t.matched &&
                  Math.hypot(player.root.position.x - t.x, player.root.position.z - t.z) < 2.9
              );
              ctx.setInteractHint(near ? 'Rün Taşını Çevir [E] veya Dokun' : null);

              if (input.consumeInteract() && near) {
                flipCard(near.idx);
              }
            }

            animateLowPolyCharacter(player, moving, walkPhase, false, elapsedTime);
            ctx.setProgressBadge(
              `Tur ${stageRound + 1}/3 · Çift ${matchedPairs}/${totalPairsForRound}${
                streak >= 2 ? ` · 🔥x${streak}` : ''
              } · ⭐${starsFound}`
            );
            ctx.setObjectiveText(
              `🔭 ${stageRound + 1}. Tur: Rasathane taşlarını çevirip aynı ${totalPairsForRound} çifti eşleştir!`
            );
            ctx.desiredTarget.set(player.root.position.x * 0.25, 1.4, player.root.position.z * 0.25 + 0.5);
          },
        };
      }}
    />
  );
};
