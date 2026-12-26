import React from 'react';
import { MeshBuilder, TransformNode, Vector3 } from '@babylonjs/core';
import { GameShell3D } from '../../engine/GameShell3D';
import {
  createMaterialPalette,
  createGardenTurfMaterial,
  createLowPolyCompanionMesh,
  animateLowPolyCharacter,
  createCypressTreeTemplate,
  createArabicSymbolMonolith,
  createGoldenStarPickup,
  createLanternPost,
  attachContactShadow,
} from '../../engine/lowPolyMeshes';
import { resolveObstacleCollisions, dampAngleYaw } from '../../engine/gameLogic';
import { sound } from '../../services/soundService';
import { storage } from '../../services/storageService';

interface SartlarGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  variant?: string;
}

interface PillarInfo {
  num: number;
  symbol: string;
  title: string;
  desc: string;
  x: number;
  z: number;
  terrace: 1 | 2 | 3;
}

const ISLAM_SARTLARI: PillarInfo[] = [
  { num: 1, symbol: '☝️', title: 'Kelime-i Şehadet', desc: "Allah'ın birliğine ve Hz. Muhammed'in elçisi olduğuna inanmak.", x: -5.5, z: -7.5, terrace: 1 },
  { num: 2, symbol: '🕌', title: 'Namaz Kılmak', desc: 'Günde beş vakit namaz kılarak Allah ile bağ kurmak.', x: 5.5, z: -7.5, terrace: 1 },
  { num: 3, symbol: '🤝', title: 'Zekât Vermek', desc: 'Malımızın bir kısmını ihtiyaç sahipleriyle paylaşmak.', x: -9.5, z: 0.5, terrace: 2 },
  { num: 4, symbol: '🌙', title: 'Oruç Tutmak', desc: 'Ramazan ayında oruç tutarak sabır ve şükrü yaşamak.', x: 9.5, z: 0.5, terrace: 2 },
  { num: 5, symbol: '🕋', title: 'Hacca Gitmek', desc: 'Gücü yetenlerin ömründe bir defa Kâbe’yi ziyaret etmesi.', x: 0, z: 9.5, terrace: 3 },
];

const IMAN_SARTLARI: PillarInfo[] = [
  { num: 1, symbol: '✨', title: "Allah'a İman", desc: 'Evreni yaratan Yüce Allah’ın varlığına ve birliğine inanmak.', x: -5.5, z: -7.5, terrace: 1 },
  { num: 2, symbol: '🪽', title: 'Meleklere İman', desc: 'Nurdan yaratılmış ve Allah’a itaat eden meleklere inanmak.', x: 5.5, z: -7.5, terrace: 1 },
  { num: 3, symbol: '📖', title: 'Kitaplara İman', desc: "İlahi kitaplara ve son rehber Kur'an-ı Kerim'e inanmak.", x: -9.5, z: 0.5, terrace: 2 },
  { num: 4, symbol: '📜', title: 'Peygamberlere İman', desc: 'İnsanlara doğru yolu gösteren bütün peygamberlere inanmak.', x: 9.5, z: 0.5, terrace: 2 },
  { num: 5, symbol: '🌱', title: 'Ahirete İman', desc: 'Ölümden sonra yeniden dirilişe ve sonsuz yurda inanmak.', x: -4.2, z: 9.5, terrace: 3 },
  { num: 6, symbol: '⚖️', title: 'Kadere İman', desc: 'Her şeyin Allah’ın ilmi ve takdiri ile olduğuna inanmak.', x: 4.2, z: 9.5, terrace: 3 },
];

export const SartlarGame: React.FC<SartlarGameProps> = ({
  onBackToMenu,
  onAddStars,
  variant = '06_sartlar',
}) => {
  const isImanOnly = variant === 'imanin-sartlari';
  const items = isImanOnly ? IMAN_SARTLARI : ISLAM_SARTLARI;
  const gameTitle = isImanOnly
    ? "Gün Batımı Terasları: İman'ın 6 Esası"
    : "Gün Batımı Terasları: İslam'ın 5 Şartı";

  return (
    <GameShell3D
      gameId="06_sartlar"
      title={gameTitle}
      subtitle="Güney terastan başla, sütunları yaktıkça göl üzerindeki ışık köprülerini aç ve Altın Kubbeye ulaş!"
      badgeEmoji={isImanOnly ? '✨' : '🕌'}
      atmosphereTheme="sunset"
      defaultCameraMode="isometric"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      onSetupScene={({ scene, shadowGenerator, quality, onPointerAction }) => {
        const pal = createMaterialPalette(scene);
        const gardenTurf = createGardenTurfMaterial(scene);

        // Tranquil Turquoise Reflection Lake surrounding 5 Elevated Sanctuary Stone Islands!
        const lake = MeshBuilder.CreateGround(
          'sartlar_lake',
          { width: 58, height: 58, subdivisions: 2 },
          scene
        );
        lake.position.y = -0.15;
        lake.material = pal.water;
        lake.receiveShadows = quality.shadowsEnabled;
        lake.isPickable = false;

        // Elevated Sculpted Stone Islands for South (1), West/East (2), North (3) & Central Shrine
        const stoneIslands: Array<[number, number, number, number]> = [
          [0, -8.5, 16.5, 6.8],  // South Island
          [-9.5, 0.5, 6.8, 7.6], // West Island
          [9.5, 0.5, 6.8, 7.6],  // East Island
          [0, 9.5, 14.5, 6.8],   // North Island
          [0, 0, 6.4, 6.4],      // Central Sanctuary Island
        ];
        stoneIslands.forEach(([ix, iz, w, d], idx) => {
          const baseRock = MeshBuilder.CreateBox(`island_cliff_${idx}`, { width: w + 0.5, height: 0.45, depth: d + 0.5 }, scene);
          baseRock.position.set(ix, -0.05, iz);
          baseRock.material = pal.gold;
          baseRock.isPickable = false;

          const pad = MeshBuilder.CreateBox(`terrace_pad_${idx}`, { width: w, height: 0.24, depth: d }, scene);
          pad.position.set(ix, 0.14, iz);
          pad.material = idx === 4 ? pal.ivory : gardenTurf;
          pad.receiveShadows = quality.shadowsEnabled;
          pad.isPickable = false;
        });

        // Decorative Corner Cypress Garden Islets in Lake
        [
          [-14, -13],
          [14, -13],
          [-14, 13],
          [14, 13],
        ].forEach(([ix, iz], idx) => {
          const islet = MeshBuilder.CreateCylinder(`corner_islet_${idx}`, { diameter: 4.5, height: 0.35, tessellation: 8 }, scene);
          islet.position.set(ix, 0.02, iz);
          islet.material = gardenTurf;
          islet.isPickable = false;
        });

        // Permanent South-to-Center Promenade + Unlockable Light Bridges for Terraces 2, 3 & Shrine!
        const southBridge = MeshBuilder.CreateBox('bridge_south', { width: 2.8, height: 0.16, depth: 3.4 }, scene);
        southBridge.position.set(0, 0.10, -4.0);
        southBridge.material = pal.palmTrunk;
        southBridge.isPickable = false;

        const bridgeWest = MeshBuilder.CreateBox('bridge_west', { width: 4.5, height: 0.16, depth: 2.6 }, scene);
        bridgeWest.position.set(-4.8, -0.35, 0.5);
        bridgeWest.material = pal.gold;
        bridgeWest.scaling.x = 0.01;
        bridgeWest.isPickable = false;

        const bridgeEast = MeshBuilder.CreateBox('bridge_east', { width: 4.5, height: 0.16, depth: 2.6 }, scene);
        bridgeEast.position.set(4.8, -0.35, 0.5);
        bridgeEast.material = pal.gold;
        bridgeEast.scaling.x = 0.01;
        bridgeEast.isPickable = false;

        const bridgeNorth = MeshBuilder.CreateBox('bridge_north', { width: 2.8, height: 0.16, depth: 4.4 }, scene);
        bridgeNorth.position.set(0, -0.35, 4.6);
        bridgeNorth.material = pal.gold;
        bridgeNorth.scaling.z = 0.01;
        bridgeNorth.isPickable = false;

        // Central Golden Dome Shrine Monument (interactive climax once all pillars are lit!)
        const shrine = new TransformNode('central_shrine', scene);
        attachContactShadow(shrine, 3.0, pal, scene);
        const plinth = MeshBuilder.CreateCylinder(
          'shrine_dome_target',
          { diameter: 4.2, height: 0.7, tessellation: 8 },
          scene
        );
        plinth.position.y = 0.42;
        plinth.material = pal.ivory;
        plinth.parent = shrine;

        const dome = MeshBuilder.CreateSphere(
          'shrine_dome_target',
          { diameter: 2.9, segments: 10 },
          scene
        );
        dome.position.y = 2.4;
        dome.material = pal.ivory;
        dome.parent = shrine;

        const centralCrystal = MeshBuilder.CreatePolyhedron(
          'shrine_dome_target',
          { type: 1, size: 0.68 },
          scene
        );
        centralCrystal.position.y = 4.6;
        centralCrystal.material = pal.emerald;
        centralCrystal.parent = shrine;

        // Cypress Trees & Sunset Garden Lanterns
        const cypressTpl = createCypressTreeTemplate(scene, pal);
        cypressTpl.position.set(-14, 0, -13);
        [
          [14, -13],
          [-14, 13],
          [14, 13],
        ].forEach(([cx, cz], i) => {
          const p = cypressTpl.createInstance(`s_cyp_${i}`);
          p.position.set(cx, 0, cz);
        });

        [
          [-6.5, -10.5],
          [6.5, -10.5],
          [-11.8, 3.5],
          [11.8, 3.5],
        ].forEach(([lx, lz], i) => {
          const lp = createLanternPost(`s_lantern_${i}`, scene, pal);
          lp.root.position.set(lx, 0, lz);
        });

        // 4 Collectible Wisdom Stars on the terraces
        const bonusStars = [
          { x: 0, z: -9.5 },
          { x: -9.5, z: -2.2 },
          { x: 9.5, z: -2.2 },
          { x: 0, z: 11.4 },
        ].map(({ x, z }, i) => {
          const node = createGoldenStarPickup(`sart_star_${i}`, scene, pal);
          node.position.set(x, 0.14, z);
          return { node, x, z, collected: false };
        });

        const player = createLowPolyCompanionMesh('sartlar_player', scene, pal, {
          variant: 'youth',
          robeMat: pal.robeWhite,
          shadowGen: shadowGenerator,
        });
        player.root.position.set(0, 0.14, -10.5);

        const obstacles: Array<{ x: number; z: number; radius: number }> = [
          { x: 0, z: 0, radius: 2.3 },
        ];

        const pillars = items.map((item, idx) => {
          const mono = createArabicSymbolMonolith(
            `pillar_item_${idx}`,
            item.symbol,
            item.title.split(' ')[0],
            scene,
            pal,
            '#1B4D3E'
          );
          mono.root.position.set(item.x, 0.14, item.z);
          mono.root.rotation.y = Math.atan2(-item.x, -item.z);
          mono.root.getChildMeshes().forEach((m) => {
            m.name = `pillar_item_${idx}`;
          });

          const crystal = MeshBuilder.CreatePolyhedron(
            `pillar_crystal_${idx}`,
            { type: 1, size: 0.45 },
            scene
          );
          crystal.position.set(item.x, 3.55, item.z);
          crystal.material = pal.darkRock;
          crystal.isPickable = false;

          obstacles.push({ x: item.x, z: item.z, radius: 1.05 });
          return { item, idx, x: item.x, z: item.z, mono, crystal, lit: false };
        });

        // 3 Patrolling Golden Ember Hazard Orbs along terrace corridors
        const emberMat = pal.saddleRed;
        const emberOrbs = [
          { x: -3.0, z: -7.5, baseX: -3.0, baseZ: -7.5, axis: 'z' as const, amp: 1.6, speed: 1.7, phase: 0 },
          { x: -9.5, z: 0.5, baseX: -9.5, baseZ: 0.5, axis: 'z' as const, amp: 2.3, speed: 1.9, phase: 1.4 },
          { x: 9.5, z: 0.5, baseX: 9.5, baseZ: 0.5, axis: 'z' as const, amp: 2.3, speed: 1.9, phase: 2.8 },
        ].map((cfg, idx) => {
          const orb = MeshBuilder.CreateSphere(`sartlar_ember_${idx}`, { diameter: 0.9, segments: 10 }, scene);
          orb.position.set(cfg.x, 0.72, cfg.z);
          orb.material = emberMat;
          orb.isPickable = false;
          const ring = MeshBuilder.CreateTorus(`sartlar_ember_ring_${idx}`, { diameter: 1.15, thickness: 0.08, tessellation: 14 }, scene);
          ring.material = pal.gold;
          ring.parent = orb;
          return { ...cfg, mesh: orb };
        });

        let litCount = 0;
        let bridgesTier2Open = false;
        let bridgeTier3Open = false;
        let shrineUnlocked = false;
        let starsFound = 0;
        let walkPhase = 0;
        let hazardCooldown = 0;
        let waterCooldown = 0;
        let finished = false;
        let pendingVictory: any = null;
        let pendingAlert: any = null;
        let pendingBurst: ((p: Vector3) => void) | undefined;

        const isPointOnSolidPlatform = (px: number, pz: number): boolean => {
          // South Island: [0, -8.5, 16.5, 6.8]
          if (Math.abs(px) <= 8.55 && pz >= -12.1 && pz <= -4.9) return true;
          // West Island: [-9.5, 0.5, 6.8, 7.6]
          if (px >= -13.1 && px <= -5.9 && pz >= -3.5 && pz <= 4.5) return true;
          // East Island: [9.5, 0.5, 6.8, 7.6]
          if (px >= 5.9 && px <= 13.1 && pz >= -3.5 && pz <= 4.5) return true;
          // North Island: [0, 9.5, 14.5, 6.8]
          if (Math.abs(px) <= 7.55 && pz >= 5.9 && pz <= 13.1) return true;
          // Central Sanctuary Island: [0, 0, 6.4, 6.4]
          if (Math.abs(px) <= 3.45 && Math.abs(pz) <= 3.45) return true;
          // Permanent South Bridge: [0, -4.0, width 2.8, depth 3.4]
          if (Math.abs(px) <= 1.65 && pz >= -6.0 && pz <= -2.0) return true;
          // Unlockable West Bridge
          if (bridgesTier2Open && px >= -7.4 && px <= -2.2 && pz >= -1.0 && pz <= 2.0) return true;
          // Unlockable East Bridge
          if (bridgesTier2Open && px >= 2.2 && px <= 7.4 && pz >= -1.0 && pz <= 2.0) return true;
          // Unlockable North Bridge
          if (bridgeTier3Open && Math.abs(px) <= 1.65 && pz >= 2.2 && pz <= 7.0) return true;
          return false;
        };

        const checkTerraceUnlocks = () => {
          const tier1Done = pillars.filter((p) => p.item.terrace === 1).every((p) => p.lit);
          const tier2Done = pillars.filter((p) => p.item.terrace === 2).every((p) => p.lit);
          const allDone = pillars.every((p) => p.lit);

          if (tier1Done && !bridgesTier2Open) {
            bridgesTier2Open = true;
            pendingBurst?.(new Vector3(-4.8, 0.6, 0.5));
            pendingBurst?.(new Vector3(4.8, 0.6, 0.5));
            sound.playEffect('gecis');
            pendingAlert?.('🌉 Doğu ve Batı Işık Köprüleri açıldı! Yan teraslara geçebilirsin!');
          }
          if (tier2Done && !bridgeTier3Open) {
            bridgeTier3Open = true;
            pendingBurst?.(new Vector3(0, 0.6, 4.6));
            sound.playEffect('gecis');
            pendingAlert?.('🌉 Kuzey Işık Köprüsü açıldı! Son sütunu aydınlat!');
          }
          if (allDone && !shrineUnlocked) {
            shrineUnlocked = true;
            dome.material = pal.gold;
            centralCrystal.material = pal.gold;
            pendingBurst?.(new Vector3(0, 3.0, 0));
            sound.playEffect('asama');
            pendingAlert?.('🕌 Altın Kubbe uyandı! Ortadaki Kubbeye yürüyüp dokunarak zaferi mühürle!');
          }
        };

        const activatePillar = (idx: number) => {
          if (finished) return;
          const p = pillars[idx];
          if (!p) return;

          sound.playEffect(p.lit ? 'secim' : 'dogru');
          if (!isImanOnly) {
            sound.playVoiceCue(
              `oyun:06_sartlar:islam_${p.item.num}`,
              `${p.item.num}. ${p.item.title}: ${p.item.desc}`
            );
          } else {
            sound.speakTurkish(`${p.item.num}. ${p.item.title}: ${p.item.desc}`);
          }

          if (!p.lit) {
            p.lit = true;
            p.crystal.material = pal.gold;
            p.crystal.scaling.setAll(1.35);
            litCount++;
            pendingBurst?.(new Vector3(p.x, 2.2, p.z));
            checkTerraceUnlocks();
          }
        };

        const completeShrineClimax = () => {
          if (!shrineUnlocked || finished) return;
          finished = true;
          pendingBurst?.(new Vector3(0, 2.6, 0));
          storage.addStars(15);
          sound.playTalaalBedruMelody();
          pendingVictory?.({
            title: isImanOnly
              ? "İman'ın 6 Esası Kubbede Aydınlandı!"
              : "İslam'ın 5 Şartı Kubbede Aydınlandı!",
            subtitle: 'Işık köprülerini açıp tüm terasları ziyaret ederek Altın Kubbeyi nurlandırdın.',
            stars: 15,
          });
        };

        onPointerAction((meshName) => {
          if (meshName.startsWith('pillar_item_')) {
            const idx = parseInt(meshName.replace('pillar_item_', ''), 10);
            if (!isNaN(idx)) activatePillar(idx);
          } else if (meshName === 'shrine_dome_target') {
            completeShrineClimax();
          }
        });

        const resetGame = () => {
          litCount = 0;
          starsFound = 0;
          bridgesTier2Open = false;
          bridgeTier3Open = false;
          shrineUnlocked = false;
          finished = false;
          hazardCooldown = 0;
          waterCooldown = 0;
          bridgeWest.scaling.x = 0.01;
          bridgeEast.scaling.x = 0.01;
          bridgeNorth.scaling.z = 0.01;
          bridgeWest.position.y = -0.35;
          bridgeEast.position.y = -0.35;
          bridgeNorth.position.y = -0.35;
          dome.material = pal.ivory;
          centralCrystal.material = pal.emerald;
          player.root.position.set(0, 0.14, -10.5);
          bonusStars.forEach((bs) => {
            bs.collected = false;
            bs.node.setEnabled(true);
          });
          pillars.forEach((p) => {
            p.lit = false;
            p.crystal.material = pal.darkRock;
            p.crystal.scaling.setAll(1.0);
          });
        };

        return {
          reset: resetGame,
          update: (ctx) => {
            pendingVictory = ctx.triggerVictory;
            pendingAlert = ctx.triggerAlert;
            pendingBurst = ctx.triggerBurst;
            const { dt, elapsedTime, input } = ctx;
            hazardCooldown = Math.max(0, hazardCooldown - dt);
            waterCooldown = Math.max(0, waterCooldown - dt);

            // Smoothly extend unlocked light bridges across the reflection pond
            bridgeWest.scaling.x += ((bridgesTier2Open ? 1 : 0.01) - bridgeWest.scaling.x) * Math.min(1, dt * 6);
            bridgeEast.scaling.x += ((bridgesTier2Open ? 1 : 0.01) - bridgeEast.scaling.x) * Math.min(1, dt * 6);
            bridgeNorth.scaling.z += ((bridgeTier3Open ? 1 : 0.01) - bridgeNorth.scaling.z) * Math.min(1, dt * 6);
            bridgeWest.position.y = bridgesTier2Open ? 0.10 : -0.35;
            bridgeEast.position.y = bridgesTier2Open ? 0.10 : -0.35;
            bridgeNorth.position.y = bridgeTier3Open ? 0.10 : -0.35;

            centralCrystal.rotation.y += dt * (shrineUnlocked ? 2.6 : 1.0);
            centralCrystal.position.y = 4.6 + Math.sin(elapsedTime * 2.5) * 0.2;

            pillars.forEach((p, idx) => {
              p.crystal.rotation.y += dt * (p.lit ? 2.5 : 0.6);
              p.crystal.position.y =
                (p.lit ? 3.75 : 3.45) + Math.sin(elapsedTime * 3 + idx) * 0.12;
            });

            emberOrbs.forEach((eo, idx) => {
              const offset = Math.sin(elapsedTime * eo.speed + eo.phase) * eo.amp;
              eo.x = eo.baseX;
              eo.z = eo.baseZ + offset;
              eo.mesh.position.set(eo.x, 0.72 + Math.sin(elapsedTime * 5 + idx) * 0.1, eo.z);
              eo.mesh.rotation.y += dt * 3.0;
              if (
                ctx.runState === 'playing' &&
                !finished &&
                hazardCooldown <= 0 &&
                Math.hypot(player.root.position.x - eo.x, player.root.position.z - eo.z) < 1.1
              ) {
                hazardCooldown = 1.4;
                sound.playEffect('yanlis');
                ctx.triggerBurst(new Vector3(eo.x, 0.8, eo.z));
                ctx.damageHealth(40, '🔥 Dikkat! Kıvılcımdan uzak dur! (-40 Sağlık)', {
                  title: 'Teras Molası',
                  subtitle: 'Kıvılcımlardan kaçınarak şart sütunlarını sırayla aydınlatabilirsin!',
                  stars: 2,
                });
              }
            });

            bonusStars.forEach((bs, i) => {
              if (!bs.collected) {
                bs.node.rotation.y += dt * 2.2;
                bs.node.position.y = 0.14 + Math.sin(elapsedTime * 3 + i) * 0.14;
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
                  ctx.triggerAlert(`⭐ Hikmet Yıldızı! (${starsFound}/4)`);
                }
              }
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
                  obstacles,
                  { minX: -14.5, maxX: 14.5, minZ: -13.5, maxZ: 13.5 }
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

              // Walking over water before bridges unlock -> splash alert, damage, respawn AND full restart!
              if (
                !finished &&
                waterCooldown <= 0 &&
                !isPointOnSolidPlatform(player.root.position.x, player.root.position.z)
              ) {
                waterCooldown = 1.2;
                sound.playEffect('yanlis');
                ctx.triggerBurst(new Vector3(player.root.position.x, 0.25, player.root.position.z));
                const defeated = ctx.damageHealth(
                  35,
                  '💦 Suya düştün! Şart sütunlarını tamamlayınca ışık köprüleri açılır — baştan başlıyor!',
                  {
                    title: 'Gölde Mola',
                    subtitle: 'Önce bulunduğun terastaki sütunları yakarak ışık köprülerini açmalısın!',
                    stars: 2,
                  }
                );
                if (!defeated) {
                  resetGame();
                  ctx.triggerAlert('💦 Suya düştün! Işık köprüsü açılmadan geçilmez — teras baştan başladı!');
                }
                return;
              }

              const nearPillar = pillars.find(
                (p) => Math.hypot(player.root.position.x - p.x, player.root.position.z - p.z) < 3.2
              );
              const nearShrine =
                shrineUnlocked && Math.hypot(player.root.position.x, player.root.position.z) < 3.8;

              ctx.setInteractHint(
                nearShrine
                  ? '🕌 Altın Kubbeyi Mühürle! [E]'
                  : nearPillar
                  ? `${nearPillar.item.title} (${nearPillar.lit ? 'Tekrar Dinle' : 'Aydınlat'}) [E]`
                  : null
              );

              if (input.consumeInteract()) {
                if (nearShrine) completeShrineClimax();
                else if (nearPillar) activatePillar(nearPillar.idx);
              }
            }

            animateLowPolyCharacter(player, moving, walkPhase, false, elapsedTime);
            const nextUnlit = pillars.find((p) => !p.lit);
            ctx.setGuideTarget(
              player.root.position,
              shrineUnlocked && !finished
                ? new Vector3(0, 0, 0)
                : nextUnlit
                ? new Vector3(nextUnlit.x, 0, nextUnlit.z)
                : null
            );
            ctx.setProgressBadge(
              shrineUnlocked
                ? `Altın Kubbe Hazır! · ⭐${starsFound}`
                : `Sütunlar: ${litCount}/${pillars.length} · ⭐${starsFound}`
            );
            ctx.setObjectiveText(
              shrineUnlocked
                ? '🕌 Tüm teraslar aydınlandı! Ortadaki Altın Kubbeye yürüyüp [E] bas!'
                : `🌿 Teraslardaki sütunları aydınlat — ışık köprüleri açılsın!`
            );
            ctx.desiredTarget.set(player.root.position.x * 0.45, 1.5, player.root.position.z * 0.45);
          },
        };
      }}
    />
  );
};
