import React from 'react';
import { MeshBuilder, Mesh, TransformNode, Vector3 } from '@babylonjs/core';
import { GameShell3D } from '../../engine/GameShell3D';
import {
  createMaterialPalette,
  createIznikMarbleGroundMaterial,
  createLowPolyCompanionMesh,
  animateLowPolyCharacter,
  createCypressTreeTemplate,
  createMosqueFaucetStation,
  createGoldenStarPickup,
  createLanternPost,
  attachContactShadow,
} from '../../engine/lowPolyMeshes';
import { resolveObstacleCollisions, dampAngleYaw } from '../../engine/gameLogic';
import { sound } from '../../services/soundService';
import { storage } from '../../services/storageService';

interface AbdestGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  variant?: string;
}

interface InteractiveStation {
  id: number;
  badge: string;
  title: string;
  desc: string;
  requiredTaps: number;
  actionVerb: string;
}

const ABDEST_STATIONS: InteractiveStation[] = [
  { id: 1, badge: '1. Musluk', title: 'Niyet & Eller', desc: 'Besmele çekip elleri bileklere kadar 3 kez yıka!', requiredTaps: 3, actionVerb: 'Yıka' },
  { id: 2, badge: '2. Musluk', title: 'Ağız & Burun', desc: 'Sağ elle ağzı ve burnu 3 kez temizle!', requiredTaps: 3, actionVerb: 'Su Al' },
  { id: 3, badge: '3. Musluk', title: 'Yüz & Kollar', desc: 'Yüzü ve dirseklerle kolları 3 kez yıka!', requiredTaps: 3, actionVerb: 'Yıka' },
  { id: 4, badge: '4. Musluk', title: 'Baş & Kulak', desc: 'Islak elle başı, kulakları ve boynu mesh et.', requiredTaps: 1, actionVerb: 'Mesh Et' },
  { id: 5, badge: '5. Musluk', title: 'Ayaklar', desc: 'Sağ ve sol ayağı topuklarla 3 kez yıka!', requiredTaps: 3, actionVerb: 'Yıka' },
];

const NAMAZ_STATIONS: InteractiveStation[] = [
  { id: 1, badge: '🌅 Sabah', title: 'Sabah (4 Rekat)', desc: '2 Sünnet + 2 Farz. Güneş doğmadan kılınır.', requiredTaps: 2, actionVerb: 'Hazırla' },
  { id: 2, badge: '☀️ Öğle', title: 'Öğle (10 Rekat)', desc: '4 İlk Sünnet + 4 Farz + 2 Son Sünnet.', requiredTaps: 3, actionVerb: 'Hazırla' },
  { id: 3, badge: '🌤️ İkindi', title: 'İkindi (8 Rekat)', desc: '4 Sünnet + 4 Farz. Günün serin vaktidir.', requiredTaps: 2, actionVerb: 'Hazırla' },
  { id: 4, badge: '🌆 Akşam', title: 'Akşam (5 Rekat)', desc: '3 Farz + 2 Sünnet. Gün batımında kılınır.', requiredTaps: 2, actionVerb: 'Hazırla' },
  { id: 5, badge: '🌙 Yatsı', title: 'Yatsı (13 Rekat)', desc: '4 Sünnet + 4 Farz + 2 Sünnet + 3 Vitir.', requiredTaps: 3, actionVerb: 'Hazırla' },
];

const ORUC_STATIONS: InteractiveStation[] = [
  { id: 1, badge: '🥣 Sahur', title: 'Bereketli Sahur', desc: 'İmsaktan önce kalkıp sahur yemeği yenir.', requiredTaps: 2, actionVerb: 'Hazırla' },
  { id: 2, badge: '🤲 Niyet', title: 'Oruç Niyeti', desc: 'Ramazan orucunu tutmaya niyet edilir.', requiredTaps: 1, actionVerb: 'Niyet Et' },
  { id: 3, badge: '🌿 Sabır', title: 'Sabır & İyilik', desc: 'Gün boyu güzel söz söylenir ve paylaşılır.', requiredTaps: 2, actionVerb: 'Paylaş' },
  { id: 4, badge: '🌴 İftar', title: 'İftar Vakti', desc: 'Hurma ve su ile akşam ezanında iftar açılır.', requiredTaps: 2, actionVerb: 'Aç' },
  { id: 5, badge: '🕌 Teravih', title: 'Teravih Sevinci', desc: 'Cami avlusunda neşeyle teravih kılınır.', requiredTaps: 2, actionVerb: 'Katıl' },
];

export const AbdestGame: React.FC<AbdestGameProps> = ({
  onBackToMenu,
  onAddStars,
  variant = '04_abdest',
}) => {
  const steps =
    variant === 'namaz' ? NAMAZ_STATIONS : variant === 'oruc' ? ORUC_STATIONS : ABDEST_STATIONS;

  const gameTitle =
    variant === 'namaz'
      ? 'Osmanlı Avlusu: 5 Vakit Namaz'
      : variant === 'oruc'
      ? 'Osmanlı Avlusu: Ramazan Sevinci'
      : 'Osmanlı Çini Şadırvan: Sünnetle Abdest';

  const badgeEmoji = variant === 'namaz' ? '🕌' : variant === 'oruc' ? '🌙' : '💧';

  return (
    <GameShell3D
      gameId="04_abdest"
      title={gameTitle}
      subtitle="Turkuaz çinili cami avlusunda her musluk istasyonunda 3 kez sünnet dokunuşunu tamamla!"
      badgeEmoji={badgeEmoji}
      atmosphereTheme="mosque"
      defaultCameraMode="isometric"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      onSetupScene={({ scene, shadowGenerator, quality, onPointerAction }) => {
        const pal = createMaterialPalette(scene);
        const iznikFloor = createIznikMarbleGroundMaterial(scene);

        // Dodecagonal Ottoman Iznik Marble Courtyard surrounded by 3-sided arched Mosque Cloister Porticos
        const ground = MeshBuilder.CreateCylinder(
          'sadirvan_ground_poly',
          { diameter: 36, height: 0.4, tessellation: 12 },
          scene
        );
        ground.position.y = -0.2;
        ground.material = iznikFloor;
        ground.receiveShadows = quality.shadowsEnabled;

        // Carved marble perimeter curb framing the Şadırvan sanctuary
        const borderRing = MeshBuilder.CreateTorus(
          'sadirvan_curb',
          { diameter: 33.8, thickness: 0.65, tessellation: 12 },
          scene
        );
        borderRing.position.y = 0.12;
        borderRing.material = pal.ivory;
        borderRing.isPickable = false;

        // 3-Sided Arched Mosque Cloister Colonnade (North, West, East)
        [-10, -5, 0, 5, 10].forEach((px, i) => {
          const col = MeshBuilder.CreateCylinder(
            `cloister_col_n_${i}`,
            { diameter: 0.78, height: 4.5, tessellation: 8 },
            scene
          );
          col.position.set(px, 2.25, 13.5);
          col.material = pal.ivory;
          col.isPickable = false;
        });
        const roofBeam = MeshBuilder.CreateBox('cloister_beam_n', { width: 25, height: 0.9, depth: 2.2 }, scene);
        roofBeam.position.set(0, 4.9, 13.5);
        roofBeam.material = pal.emerald;
        roofBeam.isPickable = false;

        // Twin East & West Cloister Portico Wings with small Ottoman Lead Domes
        [-13.5, 13.5].forEach((wx, wIdx) => {
          [-8, -2.5, 3, 8.5].forEach((wz, ci) => {
            const col = MeshBuilder.CreateCylinder(
              `cloister_col_w_${wIdx}_${ci}`,
              { diameter: 0.7, height: 4.3, tessellation: 8 },
              scene
            );
            col.position.set(wx, 2.15, wz);
            col.material = pal.ivory;
            col.isPickable = false;

            if (ci % 2 === 0) {
              const bayDome = MeshBuilder.CreateSphere(
                `cloister_dome_${wIdx}_${ci}`,
                { diameter: 2.3, segments: 8 },
                scene
              );
              bayDome.position.set(wx, 5.4, wz + 2.5);
              bayDome.scaling.y = 0.65;
              bayDome.material = pal.emerald;
              bayDome.isPickable = false;
            }
          });
          const sideBeam = MeshBuilder.CreateBox(`cloister_beam_side_${wIdx}`, { width: 2.1, height: 0.85, depth: 21 }, scene);
          sideBeam.position.set(wx, 4.7, 0.5);
          sideBeam.material = pal.gold;
          sideBeam.isPickable = false;
        });

        // Octagonal Şadırvan Fountain Centerpiece
        const fountain = new TransformNode('sadirvan_fountain', scene);
        attachContactShadow(fountain, 3.6, pal, scene);

        const basin = MeshBuilder.CreateCylinder(
          'fountain_basin',
          { diameter: 5.4, height: 0.55, tessellation: 8 },
          scene
        );
        basin.position.y = 0.275;
        basin.material = pal.ivory;
        basin.parent = fountain;

        const waterPool = MeshBuilder.CreateCylinder(
          'fountain_water',
          { diameter: 4.6, height: 0.25, tessellation: 8 },
          scene
        );
        waterPool.position.y = 0.56;
        waterPool.material = pal.water;
        waterPool.parent = fountain;

        const spoutPillar = MeshBuilder.CreateCylinder(
          'fountain_spout',
          { diameterTop: 0.55, diameterBottom: 0.95, height: 2.3, tessellation: 8 },
          scene
        );
        spoutPillar.position.y = 1.4;
        spoutPillar.material = pal.gold;
        spoutPillar.parent = fountain;

        const domeCap = MeshBuilder.CreateCylinder(
          'fountain_dome',
          { diameterTop: 0.2, diameterBottom: 2.4, height: 1.1, tessellation: 8 },
          scene
        );
        domeCap.position.y = 3.0;
        domeCap.material = pal.emerald;
        domeCap.parent = fountain;

        // Animated water droplets arcing from fountain
        const droplets: Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const d = MeshBuilder.CreateBox(`fountain_drop_${i}`, { size: 0.2 }, scene);
          d.material = pal.water;
          d.isPickable = false;
          d.parent = fountain;
          droplets.push(d);
        }

        const cypressTpl = createCypressTreeTemplate(scene, pal);
        cypressTpl.position.set(-13.5, 0, -13.5);
        [
          [13.5, -13.5],
          [-13.5, 11.5],
          [13.5, 11.5],
        ].forEach(([cx, cz], i) => {
          const p = cypressTpl.createInstance(`ab_cyp_${i}`);
          p.position.set(cx, 0, cz);
        });

        // 4 Collectible Water-Drop Golden Stars around the Şadırvan
        const bonusStars = [
          { x: -4.4, z: -4.4 },
          { x: 4.4, z: -4.4 },
          { x: -4.4, z: 4.4 },
          { x: 4.4, z: 4.4 },
        ].map(({ x, z }, i) => {
          const node = createGoldenStarPickup(`abdest_star_${i}`, scene, pal, pal.water);
          node.position.set(x, 0, z);
          return { node, x, z, collected: false };
        });

        // Player Character
        const player = createLowPolyCompanionMesh('abdest_player', scene, pal, {
          variant: 'child',
          robeMat: pal.robeGreen,
          shadowGen: shadowGenerator,
        });
        player.root.position.set(0, 0, -10.5);

        const obstacles: Array<{ x: number; z: number; radius: number }> = [
          { x: 0, z: 0, radius: 3.0 },
        ];

        // 5 Bronze Faucet Washing Benches arranged symmetrically in a spacious mosque semicircle!
        const benchSpots: [number, number][] = [
          [-8.8, -4.5],
          [-7.8, 5.2],
          [0, 9.2],
          [7.8, 5.2],
          [8.8, -4.5],
        ];
        const stepStations = steps.map((st, idx) => {
          const [sx, sz] = benchSpots[idx];
          const bench = createMosqueFaucetStation(
            `faucet_bench_${idx}`,
            st.title,
            st.badge,
            scene,
            pal
          );
          bench.root.position.set(sx, 0, sz);
          bench.root.rotation.y = Math.atan2(-sx, -sz);
          bench.root.getChildMeshes().forEach((m) => {
            if (!m.name.endsWith('_orb')) m.name = `faucet_bench_${idx}`;
          });

          const lantern = createLanternPost(`ab_lantern_${idx}`, scene, pal);
          lantern.root.position.set(sx * 1.18, 0, sz * 1.18);
          lantern.glassMesh.material = pal.darkRock;

          obstacles.push({ x: sx, z: sz, radius: 1.2 });
          return { st, idx, x: sx, z: sz, bench, lantern, tapsDone: 0, completed: false };
        });

        const emberOrbs = [
          { angle: 0.4, radius: 5.8, speed: 0.55 },
          { angle: 3.5, radius: 7.4, speed: -0.45 },
        ].map((cfg, idx) => {
          const mesh = MeshBuilder.CreateSphere(`abdest_ember_${idx}`, { diameter: 0.85, segments: 10 }, scene);
          mesh.material = pal.saddleRed;
          mesh.isPickable = false;
          const ring = MeshBuilder.CreateTorus(`abdest_ember_ring_${idx}`, { diameter: 1.1, thickness: 0.08, tessellation: 14 }, scene);
          ring.material = pal.gold;
          ring.parent = mesh;
          return { ...cfg, mesh, x: 0, z: 0 };
        });

        let currentIdx = 0;
        let walkPhase = 0;
        let splashTimer = 0;
        let hazardCooldown = 0;
        let starsFound = 0;
        let finished = false;
        let pendingVictory: any = null;
        let pendingAlert: any = null;
        let pendingBurst: ((p: Vector3) => void) | undefined;
        let pendingDamageHealth: any = null;

        const updateOrbs = () => {
          stepStations.forEach((s, i) => {
            if (s.completed) {
              s.bench.orb.material = pal.emerald;
              s.bench.orb.scaling.setAll(1.1);
            } else if (i === currentIdx) {
              s.bench.orb.material = pal.gold;
              s.bench.orb.scaling.setAll(1.4);
            } else {
              s.bench.orb.material = pal.darkRock;
              s.bench.orb.scaling.setAll(0.75);
            }
          });
        };
        updateOrbs();

        const triggerStation = (idx: number) => {
          if (finished) return;
          const station = stepStations[idx];
          if (!station) return;

          if (idx === currentIdx) {
            station.tapsDone++;
            splashTimer = 1.1;
            pendingBurst?.(new Vector3(station.x, 1.3, station.z));
            sound.playEffect(station.tapsDone >= station.st.requiredTaps ? 'dogru' : 'secim');

            if (station.tapsDone < station.st.requiredTaps) {
              pendingAlert?.(
                `💧 ${station.st.title}: ${station.tapsDone}/${station.st.requiredTaps} (${station.st.requiredTaps - station.tapsDone} kez daha [E] bas!)`
              );
              return;
            }

            station.completed = true;
            station.lantern.glassMesh.material = pal.gold;
            station.lantern.glassMesh.scaling.setAll(1.3);
            sound.playVoiceCue(
              `oyun:04_abdest:step_${station.st.id}`,
              `${station.st.id}. Adım: ${station.st.title}. ${station.st.desc}`
            );

            if (currentIdx >= stepStations.length - 1) {
              finished = true;
              updateOrbs();
              storage.addStars(15);
              pendingVictory?.({
                title:
                  variant === 'namaz'
                    ? '5 Vakit Namaz Avlusu Tamamlandı!'
                    : variant === 'oruc'
                    ? 'Ramazan Sevinci Tamamlandı!'
                    : 'Tertemiz Oldun! Sünnetle Abdest Tamam!',
                subtitle: 'Çinili şadırvan avlusundaki tüm aşamaları doğru sünnet sayısıyla tamamladın.',
                stars: 15,
              });
            } else {
              currentIdx++;
              updateOrbs();
            }
          } else if (station.completed) {
            pendingAlert?.(`✅ ${station.st.title} istasyonunu zaten tamamladın!`);
          } else {
            sound.playEffect('yanlis');
            const nextStep = stepStations[currentIdx].st;
            pendingDamageHealth?.(20, `💧 Sıradaki istasyon: ${nextStep.badge} (${nextStep.title})`);
          }
        };

        onPointerAction((meshName) => {
          if (meshName.startsWith('faucet_bench_')) {
            const idx = parseInt(meshName.replace('faucet_bench_', ''), 10);
            if (!isNaN(idx)) triggerStation(idx);
          }
        });

        return {
          reset: () => {
            currentIdx = 0;
            starsFound = 0;
            finished = false;
            splashTimer = 0;
            hazardCooldown = 0;
            player.root.position.set(0, 0, -10.5);
            bonusStars.forEach((bs) => {
              bs.collected = false;
              bs.node.setEnabled(true);
            });
            stepStations.forEach((s) => {
              s.tapsDone = 0;
              s.completed = false;
              s.lantern.glassMesh.material = pal.darkRock;
              s.lantern.glassMesh.scaling.setAll(1);
            });
            updateOrbs();
          },
          update: (ctx) => {
            pendingVictory = ctx.triggerVictory;
            pendingAlert = ctx.triggerAlert;
            pendingBurst = ctx.triggerBurst;
            pendingDamageHealth = ctx.damageHealth;
            const { dt, elapsedTime, input } = ctx;
            splashTimer = Math.max(0, splashTimer - dt);
            hazardCooldown = Math.max(0, hazardCooldown - dt);

            emberOrbs.forEach((eo, idx) => {
              const a = eo.angle + elapsedTime * eo.speed;
              eo.x = Math.cos(a) * eo.radius;
              eo.z = Math.sin(a) * eo.radius;
              eo.mesh.position.set(eo.x, 0.65 + Math.sin(elapsedTime * 5 + idx) * 0.1, eo.z);
              eo.mesh.rotation.y += dt * 3;
              if (
                ctx.runState === 'playing' &&
                !finished &&
                hazardCooldown <= 0 &&
                Math.hypot(player.root.position.x - eo.x, player.root.position.z - eo.z) < 1.05
              ) {
                hazardCooldown = 1.4;
                sound.playEffect('yanlis');
                ctx.triggerBurst(new Vector3(eo.x, 0.8, eo.z));
                ctx.damageHealth(35, '🔥 Avludaki kıvılcımdan kaçın! (-35 Sağlık)');
              }
            });

            droplets.forEach((d, i) => {
              const phase = (elapsedTime * (splashTimer > 0 ? 3.4 : 1.6) + i / 6) % 1;
              const ang = (i * Math.PI * 2) / 6 + elapsedTime * 0.4;
              const r = 0.5 + phase * 1.45;
              d.position.set(
                Math.cos(ang) * r,
                2.2 - phase * phase * 1.6 + Math.sin(phase * Math.PI) * 0.6,
                Math.sin(ang) * r
              );
              d.scaling.setAll(splashTimer > 0 ? 1.45 : 0.9);
            });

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
                  ctx.triggerAlert(`💧 Bereket Damlası Yıldızı! (${starsFound}/4)`);
                }
              }
            });

            stepStations.forEach((s, i) => {
              s.bench.orb.rotation.y += dt * (i === currentIdx ? 2.6 : 0.7);
              s.bench.orb.position.y = 3.05 + (i === currentIdx ? Math.sin(elapsedTime * 4) * 0.16 : 0);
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
                  { minX: -15, maxX: 15, minZ: -15, maxZ: 11.5 }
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

              let nearIdx = -1;
              stepStations.forEach((s, idx) => {
                if (Math.hypot(player.root.position.x - s.x, player.root.position.z - s.z) < 3.2) {
                  nearIdx = idx;
                }
              });
              const nearSt = nearIdx >= 0 ? stepStations[nearIdx] : null;
              ctx.setInteractHint(
                nearSt
                  ? `${nearSt.st.title}: ${nearSt.st.actionVerb} (${nearSt.tapsDone}/${nearSt.st.requiredTaps}) [E]`
                  : null
              );

              if (input.consumeInteract() && nearIdx >= 0) {
                triggerStation(nearIdx);
              }
            }

            animateLowPolyCharacter(player, moving, walkPhase, false, elapsedTime);
            const curStation = stepStations[currentIdx];
            const cur = curStation?.st;
            ctx.setGuideTarget(
              player.root.position,
              curStation && !finished ? new Vector3(curStation.x, 0, curStation.z) : null
            );
            ctx.setProgressBadge(
              `İstasyon ${Math.min(currentIdx + 1, steps.length)}/${steps.length} · ${
                curStation ? `${curStation.tapsDone}/${curStation.st.requiredTaps}x` : 'Bitti'
              } · ⭐${starsFound}`
            );
            ctx.setObjectiveText(
              cur
                ? `${badgeEmoji} ${cur.badge}: ${cur.desc}`
                : 'Tamamlandı!'
            );
            ctx.desiredTarget.set(player.root.position.x * 0.45, 1.5, player.root.position.z * 0.45);
          },
        };
      }}
    />
  );
};
