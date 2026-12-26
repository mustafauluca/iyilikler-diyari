import React from 'react';
import { MeshBuilder, Vector3, TransformNode } from '@babylonjs/core';
import { GameShell3D } from '../../engine/GameShell3D';
import {
  createMaterialPalette,
  createMossyStoneGroundMaterial,
  createLowPolyCompanionMesh,
  animateLowPolyCharacter,
  createLowPolyDog,
  animateLowPolyDog,
  createCypressTreeTemplate,
  createDesertRock,
  createPrayerScrollPickup,
  createPressurePlate,
  createBoneBarrier,
  createChewBoneToy,
  createGoldenStarPickup,
  createLanternPost,
} from '../../engine/lowPolyMeshes';
import {
  computeFollowerStep,
  resolveObstacleCollisions,
  computeJumpArcY,
  dampAngleYaw,
  computeDogIdlePatrol,
} from '../../engine/gameLogic';
import { sound } from '../../services/soundService';
import { storage } from '../../services/storageService';

const DUA_WORD_CUE_MAP: Record<string, string> = {
  'Bismillâh': 'oyun:03_kitmir:dua_bismillah',
  'Ve Alâ': 'oyun:03_kitmir:dua_ve_ala',
  'Bereketillâh': 'oyun:03_kitmir:dua_bereketillah',
  'Elhamdülillâh': 'oyun:03_kitmir:dua_elhamdulillah',
  'Şükran': 'oyun:03_kitmir:dua_sukran',
  'Yâ Rabb': 'oyun:03_kitmir:dua_ya_rabb',
  'Tevekkeltü': 'oyun:03_kitmir:dua_tevekkeltu',
  'Alallâh': 'oyun:03_kitmir:dua_alallah',
};

interface KitmirGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

interface DuaQuest {
  title: string;
  meaning: string;
  parts: string[];
}

const DUA_QUESTS: DuaQuest[] = [
  {
    title: 'Yemek Başlangıç Duası',
    meaning: 'Yemeğe Allahın adıyla başlanır.',
    parts: ['Bismillâh', 'Ve Alâ', 'Bereketillâh'],
  },
  {
    title: 'Şükür ve Yemek Sonu',
    meaning: 'Nimeti veren Allaha hamdolsun.',
    parts: ['Elhamdülillâh', 'Şükran', 'Yâ Rabb'],
  },
  {
    title: 'Evden Çıkış Duası',
    meaning: 'Evden çıkarken Allaha tevekkül ederiz.',
    parts: ['Bismillâh', 'Tevekkeltü', 'Alallâh'],
  },
];

export const KitmirGame: React.FC<KitmirGameProps> = ({ onBackToMenu, onAddStars }) => {
  return (
    <GameShell3D
      gameId="03_kitmir"
      title="Kıtmir: Zümrüt Kanyon ve Mağara Geçidi"
      subtitle="Yosunlu kanyon deresini ahşap köprülerle geç, basınç taşlarıyla kapıları aç ve dua parşömenlerini topla!"
      badgeEmoji="🐶"
      atmosphereTheme="gorge"
      defaultCameraMode="follow"
      defaultCameraBeta={1.26}
      defaultCameraRadius={13.5}
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      onSetupScene={({ scene, shadowGenerator, quality, onPointerAction }) => {
        const pal = createMaterialPalette(scene);
        const mossMat = createMossyStoneGroundMaterial(scene);

        // Sculpted Narrow Mountain Gorge Valley flanked by stepped rocky cliff rims
        const ground = MeshBuilder.CreateGround('gorge_ground', { width: 32, height: 34, subdivisions: 2 }, scene);
        ground.material = mossMat;
        ground.receiveShadows = quality.shadowsEnabled;

        // Twin Canyon Cliff Ridges framing West (-X) and East (+X) sides of the ravine
        [-17.2, 17.2].forEach((cx, sideIdx) => {
          [-12, -5, 2, 9].forEach((cz, ri) => {
            const h = 3.6 + (ri % 2) * 1.4;
            const cliff = createDesertRock(
              `gorge_cliff_${sideIdx}_${ri}`,
              2.6,
              h,
              3.4,
              scene,
              pal
            );
            cliff.position.set(cx + (ri % 2 === 0 ? 0 : (sideIdx === 0 ? -1.1 : 1.1)), h * 0.42, cz);
            cliff.isPickable = false;
          });
        });

        // Curved North Gorge Amphitheater Backing Ridge behind Cave
        [-11.5, -6.5, 6.5, 11.5].forEach((bx, bi) => {
          const backCliff = createDesertRock(`gorge_north_ridge_${bi}`, 3.0, 4.5, 2.4, scene, pal);
          backCliff.position.set(bx, 1.9, 14.8);
          backCliff.isPickable = false;
        });

        // Flowing Gorge River Trench & Stone Banks dividing South Valley & North Cave Ridge across z = 0
        const streamBankN = MeshBuilder.CreateBox('gorge_bank_n', { width: 32, height: 0.12, depth: 0.5 }, scene);
        streamBankN.position.set(0, 0.06, 1.75);
        streamBankN.material = pal.darkRock;
        streamBankN.isPickable = false;

        const streamBankS = MeshBuilder.CreateBox('gorge_bank_s', { width: 32, height: 0.12, depth: 0.5 }, scene);
        streamBankS.position.set(0, 0.06, -1.75);
        streamBankS.material = pal.darkRock;
        streamBankS.isPickable = false;

        const stream = MeshBuilder.CreateBox('gorge_stream', { width: 32, height: 0.1, depth: 3.4 }, scene);
        stream.position.set(0, 0.03, 0);
        stream.material = pal.water;
        stream.isPickable = false;

        // West Open Bridge (x = -5.5) & East Gated Bridge (x = +5.5)
        const bridgeXCoords = [-5.5, 5.5];
        bridgeXCoords.forEach((bx, idx) => {
          const deck = MeshBuilder.CreateBox(`gorge_bridge_${idx}`, { width: 2.8, height: 0.2, depth: 4.4 }, scene);
          deck.position.set(bx, 0.14, 0);
          deck.material = pal.palmTrunk;
          deck.isPickable = false;

          [-1.3, 1.3].forEach((rx) => {
            const rail = MeshBuilder.CreateBox(`rail_${idx}_${rx}`, { width: 0.14, height: 0.55, depth: 4.2 }, scene);
            rail.position.set(bx + rx, 0.44, 0);
            rail.material = pal.gold;
            rail.isPickable = false;
          });
        });

        // Sliding Wooden Gate guarding the East Bridge until Pressure Plate is stepped on!
        const bridgeGate = new TransformNode('east_bridge_gate', scene);
        bridgeGate.position.set(5.5, 0, -2.0);
        const gateBeam = MeshBuilder.CreateBox('east_gate_beam', { width: 2.8, height: 1.5, depth: 0.3 }, scene);
        gateBeam.position.y = 0.75;
        gateBeam.material = pal.saddleRed;
        gateBeam.parent = bridgeGate;

        // Step-on Emerald Pressure Plate on South Bank
        const pressurePlate = createPressurePlate('gorge_switch', scene, pal);
        pressurePlate.root.position.set(8.6, 0, -6.2);

        // Ashâb-ı Kehf Stone Cave Archway on North Ridge (z = 11.5)
        const caveArch = new TransformNode('kehf_cave_arch', scene);
        caveArch.position.set(0, 0, 11.5);
        [-2.8, 2.8].forEach((cx, i) => {
          const r = createDesertRock(`cave_col_${i}`, 2.0, 3.2, 1.8, scene, pal);
          r.position.set(cx, 1.4, 0);
          r.parent = caveArch;
        });
        const caveTop = createDesertRock('cave_lintel', 4.8, 1.4, 2.2, scene, pal);
        caveTop.position.set(0, 3.3, 0);
        caveTop.parent = caveArch;

        // Cypress trees & gorge boulders instead of desert palms
        const cypressTpl = createCypressTreeTemplate(scene, pal);
        cypressTpl.position.set(-12.5, 0, -11.5);
        [
          [12.5, -11.5],
          [-13, 8.5],
          [13, 8.5],
          [-9.5, 11.5],
          [9.5, 11.5],
        ].forEach(([cx, cz], i) => {
          const inst = cypressTpl.createInstance(`k_cyp_${i}`);
          inst.position.set(cx, 0, cz);
        });

        [
          [-10.5, -4.5],
          [10.5, -4.5],
          [-4.2, 10.2],
          [4.2, 10.2],
        ].forEach(([lx, lz], i) => {
          const lp = createLanternPost(`k_lantern_${i}`, scene, pal);
          lp.root.position.set(lx, 0, lz);
        });

        // Gorge Canyon Boulders framing the paths
        const boulderSpots: [number, number, number][] = [
          [-10.5, 4.0, 1.6],
          [10.5, 4.0, 1.6],
          [0, -5.2, 1.5],
        ];
        boulderSpots.forEach(([rx, rz, sc], i) => {
          const rock = createDesertRock(`gorge_rock_${i}`, sc, sc * 1.1, sc, scene, pal);
          rock.position.set(rx, sc * 0.45, rz);
        });

        // Bone Barriers & Distracting Toy Chew Bones
        const boneBarrierSpecs: Array<{ x: number; z: number; yaw: number }> = [
          { x: -5.5, z: -4.2, yaw: 0 },
          { x: 0, z: 5.2, yaw: 0 },
        ];
        boneBarrierSpecs.forEach((b, i) => {
          const barrier = createBoneBarrier(`bone_barrier_${i}`, scene, pal, b.yaw);
          barrier.position.set(b.x, 0, b.z);
        });

        const toyBoneCoords: [number, number][] = [
          [-2.8, -7.2],
          [3.4, -7.0],
          [-1.5, 3.2],
        ];
        const toyBones = toyBoneCoords.map(([tx, tz], i) => {
          const bone = createChewBoneToy(`toy_bone_${i}`, scene, pal);
          bone.position.set(tx, 0, tz);
          return { node: bone, x: tx, z: tz };
        });

        // 3 Collectible Golden Stars across bridges & gorge corners
        const bonusStars = [
          { x: -5.5, z: 0, y: 0.24 },
          { x: 5.5, z: 0, y: 0.24 },
          { x: 0, z: 9.2, y: 0 },
        ].map(({ x, z, y }, i) => {
          const node = createGoldenStarPickup(`kitmir_star_${i}`, scene, pal);
          node.position.set(x, y, z);
          return { node, x, z, baseY: y, collected: false };
        });

        const player = createLowPolyCompanionMesh('kitmir_player', scene, pal, {
          variant: 'child',
          robeMat: pal.robeCream,
          shadowGen: shadowGenerator,
        });
        player.root.position.set(-5.5, 0, -9.5);

        const kitmir = createLowPolyDog('kitmir_dog', scene, pal);
        kitmir.root.position.set(-4.0, 0, -8.2);

        // 3 Prayer Scroll Locations spread across the Gorge Valley (South-West, North-West, North-East behind gated bridge!)
        const scrollSpots: [number, number][] = [
          [-8.8, -6.5],
          [-6.2, 7.6],
          [6.8, 7.6],
        ];

        // River walls leave exact bridge lanes x in [-6.8..-4.2] and [4.2..6.8] open!
        const riverObstacles = [
          { x: -11.5, z: 0, radius: 1.85 },
          { x: -8.8, z: 0, radius: 1.75 },
          { x: -1.8, z: 0, radius: 1.85 },
          { x: 0, z: 0, radius: 1.85 },
          { x: 1.8, z: 0, radius: 1.85 },
          { x: 9.0, z: 0, radius: 1.85 },
          { x: 12.0, z: 0, radius: 1.85 },
        ];

        const baseObstacles = [
          ...riverObstacles,
          ...boulderSpots.map(([x, z, r]) => ({ x, z, radius: r * 0.9 })),
          ...boneBarrierSpecs.map((b) => ({ x: b.x, z: b.z, radius: 1.3 })),
          ...toyBoneCoords.map(([x, z]) => ({ x, z, radius: 0.65 })),
        ];

        const emberOrbs = [
          { baseX: -2.5, baseZ: -4.2, amp: 3.4, speed: 1.7, phase: 0.4 },
          { baseX: 1.5, baseZ: 6.4, amp: 4.2, speed: 1.85, phase: 2.0 },
        ].map((cfg, idx) => {
          const mesh = MeshBuilder.CreateSphere(`kitmir_ember_${idx}`, { diameter: 0.85, segments: 10 }, scene);
          mesh.position.set(cfg.baseX, 0.65, cfg.baseZ);
          mesh.material = pal.saddleRed;
          mesh.isPickable = false;
          const ring = MeshBuilder.CreateTorus(`kitmir_ember_ring_${idx}`, { diameter: 1.1, thickness: 0.08, tessellation: 14 }, scene);
          ring.material = pal.gold;
          ring.parent = mesh;
          return { ...cfg, mesh, x: cfg.baseX, z: cfg.baseZ };
        });

        let questIdx = 0;
        let nextWordIdx = 0;
        let gateOpen = false;
        let distractionCooldown = 0;
        let hazardCooldown = 0;
        let dogCelebrateTimer = 0;
        let starsFound = 0;
        let walkPhase = 0;
        let dogRunPhase = 0;
        let dogPatrolPhase = 0;
        let nodes: Array<{ root: TransformNode; word: string; orderIdx: number; collected: boolean; x: number; z: number }> = [];

        const spawnQuestScrolls = () => {
          nodes.forEach((n) => n.root.dispose());
          nodes = [];
          nextWordIdx = 0;
          const q = DUA_QUESTS[questIdx];
          // Place part 1 on South/West bank, part 2 & 3 across the canyon bridges!
          q.parts.forEach((word, orderIdx) => {
            const [sx, sz] = scrollSpots[(orderIdx + questIdx) % 3];
            const scroll = createPrayerScrollPickup(
              `dua_scroll_${orderIdx}`,
              `(${orderIdx + 1}. Bölüm)`,
              word,
              scene,
              pal
            );
            scroll.position.set(sx, 0, sz);
            scroll.getChildMeshes().forEach((m) => {
              m.name = `dua_scroll_${orderIdx}`;
            });
            nodes.push({ root: scroll, word, orderIdx, collected: false, x: sx, z: sz });
          });
        };

        spawnQuestScrolls();

        let pendingVictory: any = null;
        let pendingAlert: any = null;
        let pendingBurst: ((p: Vector3) => void) | undefined;
        let pendingDamageHealth: any = null;

        const collectScroll = (orderIdx: number) => {
          const target = nodes.find((n) => n.orderIdx === orderIdx);
          if (!target || target.collected) return;

          if (orderIdx === nextWordIdx) {
            target.collected = true;
            target.root.setEnabled(false);
            dogCelebrateTimer = 0.85;
            pendingBurst?.(new Vector3(target.x, 1.4, target.z));
            sound.playEffect('dogru');
            const cueId = DUA_WORD_CUE_MAP[target.word];
            if (cueId) {
              sound.playVoiceCue(cueId, target.word);
            } else {
              sound.speakTurkish(target.word);
            }
            nextWordIdx++;

            if (nextWordIdx >= DUA_QUESTS[questIdx].parts.length) {
              if (questIdx >= DUA_QUESTS.length - 1) {
                storage.addStars(15);
                pendingVictory?.({
                  title: 'Kıtmir ile Kanyon Duaları Tamamlandı!',
                  subtitle: 'Köprüleri ve kapı bulmacasını aşarak tüm dua parşömenlerini topladın.',
                  stars: 15,
                });
              } else {
                const finishedTitle = DUA_QUESTS[questIdx].title;
                questIdx++;
                pendingAlert?.(`📜 ${finishedTitle} tamamlandı! Yeni parşömenler vadide belirdi!`);
                setTimeout(spawnQuestScrolls, 900);
              }
            }
          } else {
            sound.playEffect('yanlis');
            const expected = DUA_QUESTS[questIdx].parts[nextWordIdx];
            pendingDamageHealth?.(20, `🐶 Kıtmir: Önce "${expected}" parşömenini almalıyız! (-20 Sağlık)`);
          }
        };

        onPointerAction((meshName) => {
          if (meshName.startsWith('dua_scroll_')) {
            const idx = parseInt(meshName.replace('dua_scroll_', ''), 10);
            if (!isNaN(idx)) collectScroll(idx);
          }
        });

        return {
          reset: () => {
            questIdx = 0;
            starsFound = 0;
            gateOpen = false;
            bridgeGate.position.y = 0;
            pressurePlate.pad.material = pal.saddleRed;
            distractionCooldown = 0;
            hazardCooldown = 0;
            dogCelebrateTimer = 0;
            dogPatrolPhase = 0;
            player.root.position.set(-5.5, 0, -9.5);
            player.root.rotation.y = 0;
            kitmir.root.position.set(-7.0, 0, -10.0);
            bonusStars.forEach((bs) => {
              bs.collected = false;
              bs.node.setEnabled(true);
            });
            spawnQuestScrolls();
          },
          update: (ctx) => {
            pendingVictory = ctx.triggerVictory;
            pendingAlert = ctx.triggerAlert;
            pendingBurst = ctx.triggerBurst;
            pendingDamageHealth = ctx.damageHealth;
            const { dt, elapsedTime, input } = ctx;
            distractionCooldown = Math.max(0, distractionCooldown - dt);
            hazardCooldown = Math.max(0, hazardCooldown - dt);
            dogCelebrateTimer = Math.max(0, dogCelebrateTimer - dt);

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
                ctx.damageHealth(35, '🔥 Kanyon kıvılcımına dokundun! (-35 Sağlık)');
              }
            });

            // Step on Pressure Plate Switch to unlock East Bridge Gate!
            if (
              !gateOpen &&
              ctx.runState === 'playing' &&
              Math.hypot(player.root.position.x - 8.6, player.root.position.z + 6.2) < 1.35
            ) {
              gateOpen = true;
              pressurePlate.pad.material = pal.emerald;
              ctx.triggerBurst(new Vector3(8.6, 0.3, -6.2));
              ctx.triggerBurst(new Vector3(5.5, 1.0, -2.0));
              sound.playEffect('gecis');
              ctx.triggerAlert('🔓 Basınç taşına bastın! Doğu ahşap köprü kapısı açıldı!');
            }

            // Animate gate lowering smoothly into the earth when unlocked
            const targetGateY = gateOpen ? -2.2 : 0;
            bridgeGate.position.y += (targetGateY - bridgeGate.position.y) * Math.min(1, dt * 6);

            toyBones.forEach((tb, idx) => {
              tb.node.rotation.y = elapsedTime * 1.4 + idx;
              tb.node.position.y = Math.abs(Math.sin(elapsedTime * 3.0 + idx)) * 0.16;
            });

            nodes.forEach((n, idx) => {
              if (!n.collected) {
                n.root.rotation.y = Math.sin(elapsedTime * 1.5 + idx) * 0.25;
              }
            });

            bonusStars.forEach((bs, i) => {
              if (!bs.collected) {
                bs.node.rotation.y += dt * 2.2;
                bs.node.position.y = bs.baseY + Math.sin(elapsedTime * 3 + i) * 0.14;
                if (
                  ctx.runState === 'playing' &&
                  Math.hypot(player.root.position.x - bs.x, player.root.position.z - bs.z) < 1.65
                ) {
                  bs.collected = true;
                  bs.node.setEnabled(false);
                  starsFound++;
                  storage.addStars(1);
                  ctx.triggerBurst(new Vector3(bs.x, 0.9, bs.z));
                  sound.playEffect('secim');
                  ctx.triggerAlert(`⭐ Kanyon Yıldızı! (${starsFound}/3)`);
                }
              }
            });

            let moving = false;
            if (ctx.runState === 'playing') {
              if (Math.abs(input.moveX) > 0.05 || Math.abs(input.moveZ) > 0.05) {
                moving = true;
                const spd = 7.2;
                const dynamicObstacles = gateOpen
                  ? baseObstacles
                  : [...baseObstacles, { x: 5.5, z: -2.0, radius: 1.5 }];
                const res = resolveObstacleCollisions(
                  {
                    x: player.root.position.x + input.moveX * spd * dt,
                    z: player.root.position.z + input.moveZ * spd * dt,
                  },
                  0.55,
                  dynamicObstacles,
                  { minX: -14.5, maxX: 14.5, minZ: -13.5, maxZ: 11.5 }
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

              if (distractionCooldown <= 0) {
                const hitToy = toyBones.find(
                  (tb) => Math.hypot(player.root.position.x - tb.x, player.root.position.z - tb.z) < 1.38
                );
                if (hitToy) {
                  distractionCooldown = 3.0;
                  dogCelebrateTimer = 0.55;
                  sound.playEffect('secim');
                  ctx.triggerAlert('🐶 Kıtmir: Hav hav! Kemik oyuncağını bırakıp parşömen arayalım!');
                }
              }

              const near = nodes.find(
                (n) => !n.collected && Math.hypot(player.root.position.x - n.x, player.root.position.z - n.z) < 3.0
              );
              ctx.setInteractHint(near ? `"${near.word}" Parşömenini Al [E]` : null);

              if (input.consumeInteract() && near) {
                collectScroll(near.orderIdx);
              }
            }

            const onBridge =
              Math.abs(player.root.position.z) < 2.1 &&
              (Math.abs(player.root.position.x + 5.5) < 1.4 || Math.abs(player.root.position.x - 5.5) < 1.4);
            player.root.position.y = onBridge ? 0.22 : 0;
            animateLowPolyCharacter(player, moving, walkPhase, false, elapsedTime);

            // Realistic Kıtmir Companion Behavior:
            // - While owner walks -> Kıtmir trots beside owner
            // - While owner stops -> Kıtmir playfully runs left & right while wagging his tail!
            let dogAnimState: 'idle' | 'walk' | 'patrol' | 'celebrate' = 'idle';
            if (moving) {
              const dogStep = computeFollowerStep(
                { x: player.root.position.x - 1.4, z: player.root.position.z - 0.8 },
                { x: kitmir.root.position.x, z: kitmir.root.position.z },
                0.3,
                7.2 * dt
              );
              kitmir.root.position.x = dogStep.x;
              kitmir.root.position.z = dogStep.z;
              if (dogStep.moved) {
                kitmir.root.rotation.y = dampAngleYaw(kitmir.root.rotation.y, dogStep.yaw, 12, dt);
                dogRunPhase += dt * 11;
                dogAnimState = 'walk';
              }
            } else {
              dogPatrolPhase += dt * 3.1;
              const patrol = computeDogIdlePatrol(
                { x: player.root.position.x, z: player.root.position.z },
                player.root.rotation.y,
                dogPatrolPhase + 0.85,
                2.4,
                1.55
              );
              const safeZ =
                Math.abs(patrol.z) < 1.9
                  ? player.root.position.z >= 0
                    ? 2.1
                    : -2.1
                  : patrol.z;
              const clampedX = Math.max(-13.8, Math.min(13.8, patrol.x));
              const clampedZ = Math.max(-13.0, Math.min(10.8, safeZ));
              const blend = Math.min(1, dt * 6.0);
              kitmir.root.position.x += (clampedX - kitmir.root.position.x) * blend;
              kitmir.root.position.z += (clampedZ - kitmir.root.position.z) * blend;
              kitmir.root.rotation.y = dampAngleYaw(kitmir.root.rotation.y, patrol.yaw, 11, dt);
              dogRunPhase += dt * 14.5;
              dogAnimState = dogCelebrateTimer > 0 ? 'celebrate' : 'patrol';
            }

            if (dogCelebrateTimer > 0 && moving) {
              dogAnimState = 'celebrate';
            }

            const dogOnBridge =
              Math.abs(kitmir.root.position.z) < 2.1 &&
              (Math.abs(kitmir.root.position.x + 5.5) < 1.4 || Math.abs(kitmir.root.position.x - 5.5) < 1.4);
            kitmir.root.position.y =
              (dogOnBridge ? 0.22 : 0) + computeJumpArcY(dogCelebrateTimer, 0.85, 1.3);
            animateLowPolyDog(kitmir, dogAnimState, dogRunPhase, elapsedTime);

            const q = DUA_QUESTS[questIdx];
            const expectedScroll = nodes.find((n) => n.orderIdx === nextWordIdx && !n.collected);
            // If expected scroll is across the locked east bridge, guide player to the Pressure Plate first!
            const needsGate =
              !gateOpen &&
              expectedScroll &&
              expectedScroll.x > 2 &&
              expectedScroll.z > 2 &&
              player.root.position.z < 0;
            ctx.setGuideTarget(
              player.root.position,
              needsGate
                ? new Vector3(8.6, 0, -6.2)
                : expectedScroll
                ? new Vector3(expectedScroll.x, 0, expectedScroll.z)
                : null
            );
            const expectedWord = q.parts[nextWordIdx] || 'Tamamlandı';
            ctx.setProgressBadge(`Dua ${questIdx + 1}/${DUA_QUESTS.length} · Sıra ${nextWordIdx + 1}/3 · ⭐${starsFound}`);
            ctx.setObjectiveText(
              needsGate
                ? '🔓 Kırmızı Basınç Taşına basarak Doğu Köprü Kapısını aç!'
                : `🐶 ${q.title}: Sıradaki parşömen "${expectedWord}"`
            );
            ctx.desiredTarget.set(
              player.root.position.x * 0.72,
              1.35,
              player.root.position.z * 0.72 + 1.4
            );
          },
        };
      }}
    />
  );
};
