import React from 'react';
import { MeshBuilder, Vector3, TransformNode } from '@babylonjs/core';
import { GameShell3D } from '../../engine/GameShell3D';
import {
  createMaterialPalette,
  createCourtyardTileMaterial,
  createLowPolyCompanionMesh,
  animateLowPolyCharacter,
  createLowPolyCat,
  animateLowPolyCat,
  createCypressTreeTemplate,
  createArabicSymbolMonolith,
  createBrickArchway,
  createTreasureChest,
  createYarnBall,
  createToyMouse,
  createCatTreeBarrier,
  createBounceCushion,
  createGoldenStarPickup,
  createLanternPost,
} from '../../engine/lowPolyMeshes';
import {
  computeFollowerStep,
  resolveObstacleCollisions,
  computeJumpArcY,
  dampAngleYaw,
  computeCatIdleOrbit,
} from '../../engine/gameLogic';
import { sound } from '../../services/soundService';
import { storage } from '../../services/storageService';

interface MuezzaGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  variant?: string;
}

interface TargetSymbol {
  yazi: string;
  ad: string;
  okunus: string;
  ses?: string;
}

const ELIFBA_SET: TargetSymbol[] = [
  { yazi: 'ا', ad: 'Elif', okunus: 'Elif', ses: 'dersler/ders1_harfler/ses/01.mp3' },
  { yazi: 'ب', ad: 'Bâ', okunus: 'Be', ses: 'dersler/ders1_harfler/ses/02.mp3' },
  { yazi: 'ت', ad: 'Tâ', okunus: 'Te', ses: 'dersler/ders1_harfler/ses/03.mp3' },
  { yazi: 'ث', ad: 'Sâ', okunus: 'Peltek Se', ses: 'dersler/ders1_harfler/ses/04.mp3' },
  { yazi: 'ج', ad: 'Cim', okunus: 'Cim', ses: 'dersler/ders1_harfler/ses/05.mp3' },
  { yazi: 'ح', ad: 'Hâ', okunus: 'Ha', ses: 'dersler/ders1_harfler/ses/06.mp3' },
  { yazi: 'د', ad: 'Dâl', okunus: 'Dal', ses: 'dersler/ders1_harfler/ses/08.mp3' },
  { yazi: 'ر', ad: 'Ra', okunus: 'Ra', ses: 'dersler/ders1_harfler/ses/10.mp3' },
  { yazi: 'س', ad: 'Sin', okunus: 'Sin', ses: 'dersler/ders1_harfler/ses/12.mp3' },
  { yazi: 'م', ad: 'Mim', okunus: 'Mim', ses: 'dersler/ders1_harfler/ses/24.mp3' },
];

const HECE_SET: TargetSymbol[] = [
  { yazi: 'بَ', ad: 'Üstün Be', okunus: 'Be' },
  { yazi: 'تِ', ad: 'Esre Ti', okunus: 'Ti' },
  { yazi: 'ثُ', ad: 'Ötre Sü', okunus: 'Sü' },
  { yazi: 'جَ', ad: 'Üstün Ce', okunus: 'Ce' },
  { yazi: 'دُ', ad: 'Ötre Dü', okunus: 'Dü' },
  { yazi: 'كَتَبَ', ad: 'Ketebe', okunus: 'Ketebe' },
];

export const MuezzaGame: React.FC<MuezzaGameProps> = ({
  onBackToMenu,
  onAddStars,
  variant = '02_muezza',
}) => {
  const isHece = variant === 'hece-oyunlari' || variant === 'kelime-oyunlari';
  const pool = isHece ? HECE_SET : ELIFBA_SET;

  return (
    <GameShell3D
      gameId="02_muezza"
      title={isHece ? 'Müezzâ: Selçuklu Hece Avlusu' : 'Müezzâ: Selçuklu Medrese Avlusu'}
      subtitle="3 farklı eğlenceli aşama: Kemer Avcısı, Teras Zıplaması ve Harf Sandıkları!"
      badgeEmoji="🐱"
      atmosphereTheme="courtyard"
      defaultCameraMode="follow"
      defaultCameraBeta={1.26}
      defaultCameraRadius={13.5}
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      onSetupScene={({ scene, shadowGenerator, quality, onPointerAction }) => {
        const pal = createMaterialPalette(scene);
        const tileMat = createCourtyardTileMaterial(scene);

        // Octagonal Seljuk Medrese Courtyard Plinth & Inlaid Marble Rosette
        const ground = MeshBuilder.CreateCylinder(
          'courtyard_octagon',
          { diameter: 35, height: 0.4, tessellation: 8 },
          scene
        );
        ground.position.y = -0.2;
        ground.rotation.y = Math.PI / 8;
        ground.material = tileMat;
        ground.receiveShadows = quality.shadowsEnabled;

        // Octagonal Seljuk Courtyard Parapet Walls (framing 7 edges, opening South-facing camera side)
        const wallR = 16.0;
        for (let i = 0; i < 8; i++) {
          if (i === 6) continue; // Keep front camera vista unobstructed
          const ang = (i * Math.PI) / 4;
          const wall = MeshBuilder.CreateBox(
            `courtyard_wall_${i}`,
            { width: 13.4, height: 1.85, depth: 0.75 },
            scene
          );
          wall.position.set(Math.sin(ang) * wallR, 0.92, Math.cos(ang) * wallR);
          wall.rotation.y = ang;
          wall.material = i % 2 === 0 ? pal.canyonRock : pal.ivory;
          wall.isPickable = false;

          const coping = MeshBuilder.CreateBox(
            `courtyard_cap_${i}`,
            { width: 13.6, height: 0.25, depth: 0.95 },
            scene
          );
          coping.position.set(Math.sin(ang) * wallR, 1.95, Math.cos(ang) * wallR);
          coping.rotation.y = ang;
          coping.material = pal.emerald;
          coping.isPickable = false;
        }

        // Central Inlaid Octagonal Medrese Rosette Medallion
        const rosetteOuter = MeshBuilder.CreateCylinder(
          'medrese_rosette_out',
          { diameter: 7.4, height: 0.05, tessellation: 8 },
          scene
        );
        rosetteOuter.position.set(0, 0.025, -1.5);
        rosetteOuter.material = pal.gold;
        rosetteOuter.isPickable = false;

        const rosetteInner = MeshBuilder.CreateCylinder(
          'medrese_rosette_in',
          { diameter: 5.8, height: 0.06, tessellation: 8 },
          scene
        );
        rosetteInner.position.set(0, 0.032, -1.5);
        rosetteInner.material = pal.ivory;
        rosetteInner.isPickable = false;

        // Crimson Anatolian runner rug along central courtyard lane
        const rug = MeshBuilder.CreateBox('medrese_rug', { width: 4.4, height: 0.04, depth: 18 }, scene);
        rug.position.set(0, 0.038, 0.5);
        rug.material = pal.saddleRed;
        rug.isPickable = false;

        // Raised North Stone Terrace (y = 0.65) used in Stage 2!
        const terrace = MeshBuilder.CreateBox('north_terrace', { width: 17.5, height: 0.65, depth: 5.2 }, scene);
        terrace.position.set(0, 0.325, 7.6);
        terrace.material = pal.ivory;
        terrace.receiveShadows = quality.shadowsEnabled;
        terrace.isPickable = false;

        // Wide central stone steps leading onto terrace
        const step1 = MeshBuilder.CreateBox('terrace_step_1', { width: 5.0, height: 0.32, depth: 1.4 }, scene);
        step1.position.set(0, 0.16, 4.5);
        step1.material = pal.ivory;
        step1.isPickable = false;

        // Cypress trees & Courtyard Lanterns framing brick walls
        const cypressTpl = createCypressTreeTemplate(scene, pal);
        cypressTpl.position.set(-12.5, 0, -11.5);
        [
          [12.5, -11.5],
          [-12.5, 11.5],
          [12.5, 11.5],
        ].forEach(([cx, cz], i) => {
          const inst = cypressTpl.createInstance(`m_cyp_${i}`);
          inst.position.set(cx, 0, cz);
        });

        [
          [-8.5, -7.5],
          [8.5, -7.5],
          [-8.8, 4.2],
          [8.8, 4.2],
        ].forEach(([lx, lz], i) => {
          const lp = createLanternPost(`m_lantern_${i}`, scene, pal);
          lp.root.position.set(lx, 0, lz);
        });

        // Seljuk Brick Archways framing Stage 1 letter slots
        const archCoords: [number, number][] = [
          [-6.6, 2.2],
          [0, 3.2],
          [6.6, 2.2],
        ];
        archCoords.forEach(([ax, az], i) => {
          const arch = createBrickArchway(`brick_arch_${i}`, scene, pal);
          arch.position.set(ax, 0, az);
          arch.rotation.y = ax < 0 ? 0.3 : ax > 0 ? -0.3 : 0;
        });

        // Cat Arch Barriers & Playful Yarn Balls & Toy Mice
        const barrierSpecs: Array<{ x: number; z: number; yaw: number }> = [
          { x: -4.2, z: -1.8, yaw: 0.25 },
          { x: 4.2, z: -1.8, yaw: -0.25 },
        ];
        barrierSpecs.forEach((b, i) => {
          const arch = createCatTreeBarrier(`cat_barrier_${i}`, scene, pal, b.yaw);
          arch.position.set(b.x, 0, b.z);
        });

        const bounceCushion = createBounceCushion('muezza_bounce', scene, pal);
        bounceCushion.position.set(0, 0, 1.4);

        const yarnCoords: Array<{ x: number; z: number; mat: any }> = [
          { x: -2.6, z: -4.0, mat: pal.saddleRed },
          { x: 2.6, z: -4.0, mat: pal.emerald },
          { x: 0, z: -4.8, mat: pal.gold },
        ];
        const yarnNodes = yarnCoords.map((y, i) => {
          const node = createYarnBall(`yarn_ball_${i}`, scene, pal, y.mat);
          node.position.set(y.x, 0, y.z);
          return { node, x: y.x, z: y.z };
        });

        const mouse1 = createToyMouse('toy_mouse_1', scene, pal);
        mouse1.position.set(0, 0, -2.5);
        const mouse2 = createToyMouse('toy_mouse_2', scene, pal);
        mouse2.position.set(0, 0, 3.6);

        const bonusStars = [
          { x: -8.5, z: 0.2, y: 0 },
          { x: 8.5, z: 0.2, y: 0 },
          { x: 0, z: 9.6, y: 0.65 },
        ].map(({ x, z, y }, i) => {
          const node = createGoldenStarPickup(`muezza_star_${i}`, scene, pal);
          node.position.set(x, y, z);
          return { node, x, z, baseY: y, collected: false };
        });

        const player = createLowPolyCompanionMesh('player_child', scene, pal, {
          variant: 'child',
          robeMat: pal.robeGreen,
          shadowGen: shadowGenerator,
        });
        player.root.position.set(0, 0, -8.0);

        const muezza = createLowPolyCat('muezza_cat', scene, pal);
        muezza.root.position.set(1.5, 0, -8.5);

        const obstacles = [
          ...barrierSpecs.map((b) => ({ x: b.x, z: b.z, radius: 1.3 })),
          ...yarnCoords.map((y) => ({ x: y.x, z: y.z, radius: 0.7 })),
        ];

        // 2 Patrolling Courtyard Ember Hazards
        const emberOrbs = [
          { baseX: -5.5, baseZ: -0.5, amp: 3.2, speed: 1.7, phase: 0 },
          { baseX: 5.5, baseZ: 3.0, amp: 3.0, speed: 1.85, phase: 2.1 },
        ].map((cfg, idx) => {
          const mesh = MeshBuilder.CreateSphere(`muezza_ember_${idx}`, { diameter: 0.85, segments: 10 }, scene);
          mesh.position.set(cfg.baseX, 0.65, cfg.baseZ);
          mesh.material = pal.saddleRed;
          mesh.isPickable = false;
          const ring = MeshBuilder.CreateTorus(`muezza_ember_ring_${idx}`, { diameter: 1.1, thickness: 0.08, tessellation: 14 }, scene);
          ring.material = pal.gold;
          ring.parent = mesh;
          return { ...cfg, mesh, x: cfg.baseX, z: cfg.baseZ };
        });

        // 3 Distinct Gameplay Stages (longer 8 rounds!):
        // Stage 1: Brick Archways (3 rounds)
        // Stage 2: High Terrace Jump (3 rounds — targets on terrace y=0.65!)
        // Stage 3: Golden Treasure Chests (2 rounds — chests pop open when picked!)
        let round = 1;
        const maxRounds = 8;
        let currentOptions: TargetSymbol[] = [];
        let targetSymbol: TargetSymbol = pool[0];
        let catCelebrateTimer = 0;
        let distractionCooldown = 0;
        let hazardCooldown = 0;
        let bounceTimer = 0;
        let bounceCooldown = 0;
        let starsFound = 0;
        let walkPhase = 0;
        let catWalkPhase = 0;
        let catOrbitAngle = 0.4;
        let roundAudioToken = 0;

        interface InteractiveSlot {
          root: TransformNode;
          lid?: TransformNode;
          sym: TargetSymbol;
          x: number;
          y: number;
          z: number;
          opened?: boolean;
        }
        let slotNodes: InteractiveSlot[] = [];

        const announceRoundAudio = async (prefixPraise?: string) => {
          const myToken = ++roundAudioToken;
          if (!prefixPraise) {
            await sound.playVoiceCue(
              'oyun:02_muezza:intro',
              `Miyav! Bugün ${targetSymbol.ad} işaretini arıyoruz!`
            );
          } else if (round === 4) {
            await sound.playVoiceCue(
              'oyun:02_muezza:stage2',
              `${prefixPraise} Şimdi 2. Aşama: Zıplama minderinden atlayıp terastaki ${targetSymbol.ad} harfini bul!`
            );
          } else if (round === 7) {
            await sound.playVoiceCue(
              'oyun:02_muezza:stage3',
              `${prefixPraise} Son Aşama: Doğru harf hazine sandığını aç!`
            );
          } else {
            await sound.speakTurkish(`${prefixPraise} Hadi ${targetSymbol.ad} işaretini bulalım!`);
          }
          if (myToken !== roundAudioToken) return;
          await sound.playSynchronizedItem({
            audioUrls: [targetSymbol.ses],
            turkceOkunus: targetSymbol.okunus,
          });
        };

        const buildRoundTargets = (announce: boolean, praisePrefix?: string) => {
          slotNodes.forEach((n) => n.root.dispose());
          slotNodes = [];

          const shuffled = [...pool].sort(() => Math.random() - 0.5);
          currentOptions = shuffled.slice(0, 3);
          targetSymbol = currentOptions[Math.floor(Math.random() * currentOptions.length)];

          if (round <= 3) {
            // Stage 1: Targets sit inside Seljuk Brick Archways
            currentOptions.forEach((sym, idx) => {
              const [sx, sz] = archCoords[idx];
              const mono = createArabicSymbolMonolith(
                `interact_slot_${idx}`,
                sym.yazi,
                sym.ad,
                scene,
                pal,
                '#1B4D3E'
              );
              mono.root.position.set(sx, 0, sz);
              mono.root.getChildMeshes().forEach((m) => {
                m.name = `interact_slot_${idx}`;
              });
              slotNodes.push({ root: mono.root, sym, x: sx, y: 0, z: sz });
            });
          } else if (round <= 6) {
            // Stage 2: Targets sit on the Raised North Terrace!
            const terraceSpots: [number, number][] = [
              [-5.5, 7.8],
              [0, 8.2],
              [5.5, 7.8],
            ];
            currentOptions.forEach((sym, idx) => {
              const [sx, sz] = terraceSpots[idx];
              const mono = createArabicSymbolMonolith(
                `interact_slot_${idx}`,
                sym.yazi,
                sym.ad,
                scene,
                pal,
                '#7C2D12'
              );
              mono.root.position.set(sx, 0.65, sz);
              mono.root.getChildMeshes().forEach((m) => {
                m.name = `interact_slot_${idx}`;
              });
              slotNodes.push({ root: mono.root, sym, x: sx, y: 0.65, z: sz });
            });
          } else {
            // Stage 3: Carved Wooden Treasure Chests in the Courtyard!
            const chestSpots: [number, number][] = [
              [-5.2, 0.4],
              [0, 5.2],
              [5.2, 0.4],
            ];
            currentOptions.forEach((sym, idx) => {
              const [sx, sz] = chestSpots[idx];
              const baseY = idx === 1 ? 0.65 : 0;
              const chest = createTreasureChest(
                `interact_slot_${idx}`,
                sym.yazi,
                sym.ad,
                scene,
                pal
              );
              chest.root.position.set(sx, baseY, sz);
              chest.root.getChildMeshes().forEach((m) => {
                m.name = `interact_slot_${idx}`;
              });
              slotNodes.push({
                root: chest.root,
                lid: chest.lid,
                sym,
                x: sx,
                y: baseY,
                z: sz,
                opened: false,
              });
            });
          }

          if (announce) {
            announceRoundAudio(praisePrefix);
          }
        };

        buildRoundTargets(false);

        const handlePickSlot = (
          slotIdx: number,
          triggerVictory: any,
          triggerAlert: any,
          triggerBurst?: (p: Vector3) => void,
          damageHealth?: any
        ) => {
          const picked = slotNodes[slotIdx];
          if (!picked) return;

          if (picked.sym.yazi === targetSymbol.yazi) {
            catCelebrateTimer = 1.4;
            if (picked.lid) picked.opened = true;
            const foundName = targetSymbol.ad;
            triggerBurst?.(new Vector3(picked.x, picked.y + 1.4, picked.z));
            sound.playEffect('dogru');

            if (round >= maxRounds) {
              sound.playVoiceCue(
                'oyun:02_muezza:victory',
                `Miyav! Aferin sana! Bu ${foundName}! Medrese avlusundaki tüm aşamaları başardın!`
              );
              storage.addStars(15);
              triggerVictory({
                title: 'Müezzâ Medrese Şampiyonu!',
                subtitle: 'Kemer avcısı, teras zıplaması ve harf sandığı aşamalarının hepsini tamamladın.',
                stars: 15,
              });
            } else {
              round += 1;
              setTimeout(() => buildRoundTargets(true, `Harika, ${foundName} doğru!`), picked.lid ? 650 : 120);
            }
          } else {
            sound.playEffect('yanlis');
            damageHealth?.(
              25,
              `🐱 Müezzâ: Bu ${picked.sym.ad}. Hadi ${targetSymbol.ad} işaretini bulalım! (-25 Sağlık)`
            );
            sound.speakTurkish(`Bu ${picked.sym.ad}. Hadi birlikte ${targetSymbol.ad} işaretini arayalım!`);
          }
        };

        let pendingTriggerVictory: any = null;
        let pendingTriggerAlert: any = null;
        let pendingTriggerBurst: any = null;
        let pendingDamageHealth: any = null;

        onPointerAction((meshName) => {
          if (meshName.startsWith('interact_slot_')) {
            const idx = parseInt(meshName.replace('interact_slot_', ''), 10);
            if (!isNaN(idx)) {
              handlePickSlot(idx, pendingTriggerVictory, pendingTriggerAlert, pendingTriggerBurst, pendingDamageHealth);
            }
          }
        });

        return {
          reset: () => {
            roundAudioToken++;
            round = 1;
            starsFound = 0;
            distractionCooldown = 0;
            hazardCooldown = 0;
            bounceTimer = 0;
            bounceCooldown = 0;
            player.root.position.set(0, 0, -8.0);
            player.root.rotation.y = 0;
            catOrbitAngle = 0.4;
            muezza.root.position.set(1.8, 0, -8.0);
            bonusStars.forEach((bs) => {
              bs.collected = false;
              bs.node.setEnabled(true);
            });
            buildRoundTargets(true);
          },
          update: (ctx) => {
            pendingTriggerVictory = ctx.triggerVictory;
            pendingTriggerAlert = ctx.triggerAlert;
            pendingTriggerBurst = ctx.triggerBurst;
            pendingDamageHealth = ctx.damageHealth;

            const { dt, elapsedTime, input } = ctx;
            catCelebrateTimer = Math.max(0, catCelebrateTimer - dt);
            distractionCooldown = Math.max(0, distractionCooldown - dt);
            hazardCooldown = Math.max(0, hazardCooldown - dt);
            bounceTimer = Math.max(0, bounceTimer - dt);
            bounceCooldown = Math.max(0, bounceCooldown - dt);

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
                ctx.damageHealth(35, '🔥 Kıvılcımdan kaçın! (-35 Sağlık)');
              }
            });

            yarnNodes.forEach((y, i) => {
              y.node.rotation.y = elapsedTime * (i % 2 === 0 ? 1.2 : -1.4);
            });

            // Animate treasure chest lids opening
            slotNodes.forEach((s) => {
              if (s.lid && s.opened) {
                s.lid.rotation.x += (Math.PI * 0.48 - s.lid.rotation.x) * Math.min(1, dt * 8);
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
                  ctx.triggerBurst(new Vector3(bs.x, bs.baseY + 0.8, bs.z));
                  sound.playEffect('secim');
                  ctx.triggerAlert(`⭐ Medrese Yıldızı! (${starsFound}/3)`);
                }
              }
            });

            const m1x = Math.sin(elapsedTime * 1.45) * 5.6;
            const m1vx = Math.cos(elapsedTime * 1.45) * 5.6 * 1.45;
            mouse1.position.set(m1x, 0, -2.5);
            mouse1.rotation.y = Math.atan2(m1vx, 0);

            const m2x = Math.cos(elapsedTime * 1.6) * 4.8;
            const m2z = 3.6 + Math.sin(elapsedTime * 1.6) * 0.7;
            const m2vx = -Math.sin(elapsedTime * 1.6) * 4.8 * 1.6;
            const m2vz = Math.cos(elapsedTime * 1.6) * 0.7 * 1.6;
            mouse2.position.set(m2x, 0, m2z);
            mouse2.rotation.y = Math.atan2(m2vx, m2vz);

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
                  obstacles,
                  { minX: -14, maxX: 14, minZ: -14, maxZ: 12 }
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

              // Central Bounce Cushion Jump!
              if (
                bounceCooldown <= 0 &&
                Math.hypot(player.root.position.x, player.root.position.z - 1.4) < 1.35
              ) {
                bounceTimer = 0.75;
                bounceCooldown = 1.4;
                catCelebrateTimer = 0.75;
                ctx.triggerBurst(new Vector3(0, 0.5, 1.4));
                sound.playEffect('gecis');
                ctx.triggerAlert('🦘 Minderden Zıpladın! Teras yolu seni bekliyor!');
              }

              if (distractionCooldown <= 0) {
                const hitYarn = yarnNodes.find(
                  (y) => Math.hypot(player.root.position.x - y.x, player.root.position.z - y.z) < 1.38
                );
                const hitMouse =
                  Math.hypot(player.root.position.x - m1x, player.root.position.z + 2.5) < 1.15 ||
                  Math.hypot(player.root.position.x - m2x, player.root.position.z - m2z) < 1.15;

                if (hitMouse) {
                  distractionCooldown = 3.0;
                  catCelebrateTimer = 0.65;
                  sound.playEffect('secim');
                  ctx.triggerAlert('🐱 Müezzâ: Miyav! Oyuncak fare kaçıyor ama önce harf!');
                } else if (hitYarn) {
                  distractionCooldown = 3.0;
                  catCelebrateTimer = 0.65;
                  sound.playEffect('secim');
                  ctx.triggerAlert('🐱 Müezzâ: Renkli yumak çok yumuşak, sıradaki hedefe koşalım!');
                }
              }

              let nearIdx = -1;
              slotNodes.forEach((n, idx) => {
                const d = Math.hypot(player.root.position.x - n.x, player.root.position.z - n.z);
                if (d < 3.0) nearIdx = idx;
              });
              ctx.setInteractHint(
                nearIdx >= 0
                  ? `${slotNodes[nearIdx].sym.ad} ${round >= 7 ? 'Sandığını Aç' : 'Seç'} [E]`
                  : null
              );

              if (input.consumeInteract() && nearIdx >= 0) {
                handlePickSlot(nearIdx, ctx.triggerVictory, ctx.triggerAlert, ctx.triggerBurst, ctx.damageHealth);
              }
            }

            // Ground height adjusts cleanly when standing on Raised Terrace or Terrace Step
            const onTerrace =
              player.root.position.z >= 5.0 && Math.abs(player.root.position.x) <= 8.8;
            const onStep =
              !onTerrace &&
              player.root.position.z >= 3.8 &&
              Math.abs(player.root.position.x) <= 2.6;
            const floorY = onTerrace ? 0.65 : onStep ? 0.32 : 0;

            player.root.position.y = floorY + computeJumpArcY(bounceTimer, 0.75, 2.7);
            animateLowPolyCharacter(player, moving, walkPhase, false, elapsedTime);

            // Realistic Müezzâ Companion Behavior:
            // - While owner walks -> Müezzâ trots faithfully beside/behind owner
            // - While owner stands still -> Müezzâ smoothly circles/orbits around owner!
            let catAnimState: 'idle' | 'walk' | 'orbit' | 'celebrate' = 'idle';
            if (moving) {
              const catStep = computeFollowerStep(
                { x: player.root.position.x + 1.45, z: player.root.position.z - 0.85 },
                { x: muezza.root.position.x, z: muezza.root.position.z },
                0.35,
                7.2 * dt
              );
              muezza.root.position.x = catStep.x;
              muezza.root.position.z = catStep.z;
              if (catStep.moved) {
                muezza.root.rotation.y = dampAngleYaw(muezza.root.rotation.y, catStep.yaw, 12, dt);
                catWalkPhase += dt * 11;
                catAnimState = 'walk';
              }
              // Sync orbit angle smoothly to current offset from owner
              catOrbitAngle = Math.atan2(
                muezza.root.position.z - player.root.position.z,
                muezza.root.position.x - player.root.position.x
              );
            } else {
              const orbit = computeCatIdleOrbit(
                { x: player.root.position.x, z: player.root.position.z },
                catOrbitAngle,
                1.85,
                1.85,
                dt
              );
              catOrbitAngle = orbit.nextAngle;
              // Smoothly blend toward orbit path so transition from walking is silky smooth
              const blend = Math.min(1, dt * 5.2);
              const targetX = Math.max(-13.5, Math.min(13.5, orbit.x));
              const targetZ = Math.max(-13.5, Math.min(11.2, orbit.z));
              muezza.root.position.x += (targetX - muezza.root.position.x) * blend;
              muezza.root.position.z += (targetZ - muezza.root.position.z) * blend;
              muezza.root.rotation.y = dampAngleYaw(muezza.root.rotation.y, orbit.yaw, 10, dt);
              catWalkPhase += dt * 9.5;
              catAnimState = catCelebrateTimer > 0 ? 'celebrate' : 'orbit';
            }

            if (catCelebrateTimer > 0 && moving) {
              catAnimState = 'celebrate';
            }

            const catOnTerrace =
              muezza.root.position.z >= 5.0 && Math.abs(muezza.root.position.x) <= 8.8;
            const catFloorY = catOnTerrace ? 0.65 : 0;
            muezza.root.position.y =
              catFloorY +
              (bounceTimer > 0
                ? computeJumpArcY(bounceTimer, 0.75, 2.1)
                : catCelebrateTimer > 0
                ? Math.abs(Math.sin(elapsedTime * 12)) * 0.65
                : 0);
            animateLowPolyCat(muezza, catAnimState, catWalkPhase, elapsedTime);

            const stageName =
              round <= 3
                ? '1. Aşama: Kemer Avcısı'
                : round <= 6
                ? '2. Aşama: Teras Zıplaması'
                : '3. Aşama: Hazine Sandığı';
            const targetSlot = slotNodes.find((n) => n.sym.yazi === targetSymbol.yazi);
            ctx.setGuideTarget(
              player.root.position,
              targetSlot ? new Vector3(targetSlot.x, targetSlot.y, targetSlot.z) : null
            );
            ctx.setProgressBadge(`${stageName} (${round}/${maxRounds}) · ⭐${starsFound}`);
            ctx.setObjectiveText(
              `🐱 ${stageName}: "${targetSymbol.ad}" işaretini bulup [E] ile ${
                round >= 7 ? 'sandığı aç!' : 'seç!'
              }`
            );
            ctx.desiredTarget.set(
              player.root.position.x * 0.72,
              floorY + 1.35,
              player.root.position.z * 0.72 + 1.4
            );
          },
        };
      }}
    />
  );
};
