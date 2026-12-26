import React from 'react';
import {
  MeshBuilder,
  Vector3,
  Color3,
  TransformNode,
  Mesh,
  StandardMaterial,
  DynamicTexture,
} from '@babylonjs/core';
import { GameShell3D } from '../../engine/GameShell3D';
import {
  createMaterialPalette,
  createNurLightEntity,
  createLowPolyCompanionMesh,
  animateLowPolyCharacter,
  createLowPolyCamel,
  animateCamel,
  createLowPolyDove,
  createLowPolyCat,
  animateLowPolyCat,
  createSpiderAndWeb,
  createInstancedAntTrail,
  createDatePalmTemplate,
  createDesertRock,
  createVisionConeMesh,
  createGoldenStarPickup,
  createLanternPost,
  createBrickArchway,
} from '../../engine/lowPolyMeshes';
import {
  isBehindCover,
  isPlayerInScoutCone,
  computeFollowerStep,
  resolveObstacleCollisions,
  isHicretStageComplete,
  computeGentleKnockbackZ,
  dampAngleYaw,
} from '../../engine/gameLogic';
import { sound } from '../../services/soundService';
import { storage } from '../../services/storageService';

const DEED_CUE_IDS = [
  'oyun:01_hicret:deed_water',
  'oyun:01_hicret:deed_dates',
  'oyun:01_hicret:deed_basket',
  'oyun:01_hicret:deed_mercy',
];

interface HicretGameProps {
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

const SUPPLY_FACTS: Record<string, string> = {
  interact_sup_water: '💧 Su Tulumu yüklendi! Çölde su hayattır, paylaşmak bereket getirir.',
  interact_sup_dates: '🌴 Medine Hurması yüklendi! Hurma yolculukta güç ve enerji verir.',
  interact_sup_bread: '🥖 Yol Ekmeği yüklendi! Tedbirli hazırlanmak peygamber sünnetidir.',
  interact_sup_compass: '🧭 Yıldız Pusulası yüklendi! Gece yıldızlara bakarak yönümüzü buluruz.',
};

export const HicretGame: React.FC<HicretGameProps> = ({ onBackToMenu, onAddStars }) => {
  return (
    <GameShell3D
      gameId="01_hicret"
      title="Hicret: İyilik Kervanı 3D"
      subtitle="Low-Poly Çöl Macerası · Hazırlık, Sevr Mağarası, İyilik ve Medine'ye Varış"
      badgeEmoji="🐪"
      defaultCameraMode="isometric"
      controlsHint="WASD / Oklar: İlerle · E / Dokun: Etkileşim · Yeşil Halkalara Saklan · Esc: Duraklat"
      onBackToMenu={onBackToMenu}
      onAddStars={onAddStars}
      onSetupScene={({ scene, shadowGenerator, quality, onPointerAction }) => {
        const pal = createMaterialPalette(scene);

        // 1. Desert Ground & Caravan Trail
        const ground = MeshBuilder.CreateGround(
          'desert_ground',
          { width: 80, height: 130, subdivisions: 2 },
          scene
        );
        ground.position.z = 5;
        ground.material = pal.sand;
        ground.receiveShadows = quality.shadowsEnabled;

        // Winding caravan path strip
        const pathMesh = MeshBuilder.CreateBox(
          'caravan_path',
          { width: 5.5, height: 0.04, depth: 98 },
          scene
        );
        pathMesh.position.set(0, 0.015, 5);
        pathMesh.material = pal.sandPath;
        pathMesh.isPickable = false;

        // Distinct Elongated Canyon Pass Walls & Stage Milestone Sandstone Archways
        [-19.5, 19.5].forEach((sideX, sideIdx) => {
          for (let z = -40; z <= 48; z += 11) {
            const h = 4.2 + (Math.abs(z) % 3) * 1.1;
            const ridge = createDesertRock(`hicret_canyon_${sideIdx}_${z}`, 3.8, h, 5.2, scene, pal);
            ridge.position.set(sideX + (sideIdx === 0 ? -1.2 : 1.2), h * 0.42, z);
            ridge.isPickable = false;
          }
        });
        [-18, 11].forEach((mz, mi) => {
          const gate = createBrickArchway(`hicret_milestone_arch_${mi}`, scene, pal, pal.gold);
          gate.position.set(0, 0, mz);
          gate.scaling.set(2.2, 1.5, 1.4);
          gate.getChildMeshes().forEach((m) => {
            m.isPickable = false;
          });
        });

        // 2. Palm Trees (Instanced for low draw calls) & Canyon Rocks (with LOD)
        const palmTemplate = createDatePalmTemplate(scene, pal);
        palmTemplate.position.set(-14, 0, -34);
        const palmCoords: [number, number][] = [
          [14, -32], [-15, -20], [16, -12], [-14, 16], [14, 20],
          [-12, 30], [12, 32], [-7, 38], [7, 38], [-7, 45], [7, 45],
        ];
        palmCoords.forEach(([px, pz], idx) => {
          const inst = palmTemplate.createInstance(`palm_${idx}`);
          inst.position.set(px, 0, pz);
          inst.rotation.y = idx * 0.9;
        });

        const obstacles: Array<{ x: number; z: number; radius: number }> = [];
        const coverZones: Array<{ x: number; z: number; radius: number }> = [];

        const rockSpots: Array<[number, number, number, number, number, boolean]> = [
          // [x, z, sx, sy, sz, isCoverRock]
          [-16.5, -29, 2.2, 2.5, 2.0, false],
          [11, -24, 2.5, 2.2, 2.4, false],
          [-4.8, -12.5, 2.0, 2.2, 1.8, true], // Easy Stealth cover 1
          [4.8, -8.5, 2.0, 2.2, 1.8, true],   // Easy Stealth cover 2
          [5.5, -5, 2.4, 2.6, 2.2, true],     // Stealth cover 3
          [-5.5, 0, 2.2, 2.4, 2.0, true],     // Stealth cover 4
          [12, -8, 3.0, 4.2, 3.0, false],
          [-12, -2, 3.2, 4.5, 3.2, false],
          [12, 8, 2.6, 3.4, 2.6, false],
          [-11, 12, 2.5, 2.8, 2.5, false],
        ];
        rockSpots.forEach(([rx, rz, sx, sy, sz, isCover], i) => {
          const rock = createDesertRock(`rock_${i}`, sx, sy, sz, scene, pal);
          rock.position.x = rx;
          rock.position.z = rz;
          if (shadowGenerator) shadowGenerator.addShadowCaster(rock);
          obstacles.push({ x: rx, z: rz, radius: Math.max(sx, sz) * 0.8 });
          if (isCover) {
            coverZones.push({ x: rx, z: rz, radius: Math.max(sx, sz) * 1.75 });
            // Clear emerald safe cover ring indicator on sand
            const ring = MeshBuilder.CreateTorus(
              `cover_ring_${i}`,
              { diameter: Math.max(sx, sz) * 2.9, thickness: 0.1, tessellation: 18 },
              scene
            );
            ring.position.set(rx, 0.05, rz);
            ring.material = pal.emerald;
            ring.isPickable = false;
          }
        });

        // 3. Sevr Cave (z = +2.5, x = 5.5)
        const caveBack = createDesertRock('sevr_back', 4.2, 3.8, 3.6, scene, pal);
        caveBack.position.set(7.8, 1.5, 2.5);
        const caveRoof = createDesertRock('sevr_roof', 3.6, 1.8, 3.8, scene, pal);
        caveRoof.position.set(6.0, 3.2, 2.5);
        obstacles.push({ x: 8.2, z: 2.5, radius: 2.2 });
        coverZones.push({ x: 5.8, z: 2.5, radius: 3.9 }); // Inside/front of cave is safe cover

        // Spider & Web at Cave Entrance
        const { spider, webGroup } = createSpiderAndWeb(scene, pal);
        spider.position.set(4.5, 2.0, 1.5);
        webGroup.position.set(4.5, 1.55, 2.5);
        webGroup.rotation.y = Math.PI / 2;
        webGroup.scaling.setAll(0.01); // hidden until woven

        const webTrigger = MeshBuilder.CreateBox('interact_web', { size: 1.5 }, scene);
        webTrigger.position.set(4.4, 1.1, 2.5);
        webTrigger.isVisible = false;

        // Doves at Cave (z = +4.2, x = 3.8)
        const dove1 = createLowPolyDove('dove_1', scene, pal);
        dove1.root.position.set(3.8, 0.35, 4.3);
        const dove2 = createLowPolyDove('dove_2', scene, pal);
        dove2.root.position.set(4.4, 0.35, 4.7);
        dove2.root.rotation.y = -0.5;
        const doveTrigger = MeshBuilder.CreateBox('interact_dove', { size: 1.7 }, scene);
        doveTrigger.position.set(4.0, 0.6, 4.5);
        doveTrigger.isVisible = false;

        // Desert Cat near Cave (z = +1.0, x = -3.8)
        const desertCat = createLowPolyCat('desert_cat', scene, pal);
        desertCat.root.position.set(-3.8, 0, 1.0);
        desertCat.root.rotation.y = 0.8;
        const catTrigger = MeshBuilder.CreateBox('interact_cat', { size: 1.7 }, scene);
        catTrigger.position.set(-3.8, 0.6, 1.0);
        catTrigger.isVisible = false;

        // Instanced Marching Ant Colony around rock (1 draw call) + Interactive Ant Bridge
        createInstancedAntTrail(-5.5, 5.5, 22, scene, pal);
        const antBridgePlank = MeshBuilder.CreateBox('interact_ants', { width: 1.8, height: 0.14, depth: 0.7 }, scene);
        antBridgePlank.position.set(-5.5, 0.22, 5.5);
        antBridgePlank.material = pal.palmTrunk;
        antBridgePlank.scaling.setAll(0.01);

        // 5 Collectible Golden Blessing Stars along the desert journey
        const starSpots: [number, number][] = [
          [-2.5, -28],
          [3.2, -14],
          [0, 6.5],
          [-2.5, 20],
          [2.5, 38],
        ];
        const bonusStars = starSpots.map(([sx, sz], i) => {
          const node = createGoldenStarPickup(`hicret_star_${i}`, scene, pal);
          node.position.set(sx, 0, sz);
          return { node, x: sx, z: sz, collected: false };
        });

        // 4. Symbolic Nur Light Entity (Hz. Muhammed s.a.w. — No Human Mesh!)
        const nur = createNurLightEntity(scene, quality);
        nur.root.position.set(1.6, 0, -37.5);

        // 5. Player Companion (Sahabe Guide)
        const player = createLowPolyCompanionMesh('player_sahabe', scene, pal, {
          robeMat: pal.robeGreen,
          variant: 'adult',
          hasBeard: true,
          shadowGen: shadowGenerator,
        });
        player.root.position.set(0, 0, -36);

        // 6. Stage 1 Interactive Supplies & Camels
        const supplyDefs = [
          { id: 'interact_sup_water', label: 'Su Tulumu', x: -5.2, z: -34, color: pal.water },
          { id: 'interact_sup_dates', label: 'Medine Hurması', x: 5.2, z: -34, color: pal.gold },
          { id: 'interact_sup_bread', label: 'Yol Ekmeği', x: -5.5, z: -26, color: pal.robeCream },
          { id: 'interact_sup_compass', label: 'Yıldız Pusulası', x: 5.5, z: -26, color: pal.emerald },
        ];
        const supplyMeshes = supplyDefs.map((s) => {
          const chest = new TransformNode(s.id, scene);
          chest.position.set(s.x, 0.55, s.z);
          const body = MeshBuilder.CreateBox(s.id, { width: 1.05, height: 0.72, depth: 0.8 }, scene);
          body.material = s.color;
          body.parent = chest;
          const lid = MeshBuilder.CreateBox(s.id, { width: 1.12, height: 0.22, depth: 0.86 }, scene);
          lid.position.y = 0.44;
          lid.material = pal.gold;
          lid.parent = chest;
          if (shadowGenerator) shadowGenerator.addShadowCaster(body);
          return { ...s, mesh: chest, collected: false };
        });

        const camelSpots = [
          { id: 'interact_camel_0', x: -3.5, z: -31 },
          { id: 'interact_camel_1', x: 0, z: -29 },
          { id: 'interact_camel_2', x: 3.5, z: -31 },
        ];
        const camels = camelSpots.map((c, idx) => {
          const rig = createLowPolyCamel(`camel_${idx}`, scene, pal, shadowGenerator);
          rig.root.position.set(c.x, 0, c.z);
          const hitbox = MeshBuilder.CreateBox(c.id, { width: 1.6, height: 2.2, depth: 2.0 }, scene);
          hitbox.position.y = 1.1;
          hitbox.isVisible = false;
          hitbox.parent = rig.root;
          return { id: c.id, rig, connected: false, initX: c.x, initZ: c.z, phase: 0 };
        });

        // 7. Stage 2 Kid-Friendly Patrol Scouts (Slow, Short Cone, Rest Pause at Ends!)
        const SCOUT_VISION_RANGE = 4.6;
        const scouts = [
          {
            rig: createLowPolyCompanionMesh('scout_1', scene, pal, { variant: 'scout', shadowGen: shadowGenerator }),
            cone: createVisionConeMesh('scout_cone_1', SCOUT_VISION_RANGE, scene, pal),
            baseZ: -11.5,
            minX: -6.2,
            maxX: 6.2,
            dir: 1,
            speed: 1.45,
            pauseTimer: 0.6,
          },
          {
            rig: createLowPolyCompanionMesh('scout_2', scene, pal, { variant: 'scout', shadowGen: shadowGenerator }),
            cone: createVisionConeMesh('scout_cone_2', SCOUT_VISION_RANGE, scene, pal),
            baseZ: -3.8,
            minX: -5.8,
            maxX: 5.8,
            dir: -1,
            speed: 1.65,
            pauseTimer: 0.2,
          },
        ];
        scouts[0].rig.root.position.set(-4, 0, scouts[0].baseZ);
        scouts[1].rig.root.position.set(4, 0, scouts[1].baseZ);

        // 8. Stage 3 Kindness Travelers + Lantern Posts
        const deedDefs = [
          { id: 'interact_deed_0', label: 'Susayana Su Ver', x: -4.0, z: 14, variant: 'adult' as const },
          { id: 'interact_deed_1', label: 'Aç Yolcuya Hurma Paylaş', x: 4.2, z: 18, variant: 'child' as const },
          { id: 'interact_deed_2', label: 'Yaşlının Sepetini Taşı', x: -4.2, z: 23, variant: 'elder' as const },
          { id: 'interact_deed_3', label: 'Merhamet & Güven Ver', x: 4.0, z: 28, variant: 'youth' as const },
        ];
        const travelers = deedDefs.map((d, i) => {
          const rig = createLowPolyCompanionMesh(`traveler_${i}`, scene, pal, {
            variant: d.variant,
            robeMat: d.variant === 'elder' ? pal.robeCream : pal.robeWhite,
            shadowGen: shadowGenerator,
          });
          rig.root.position.set(d.x, 0, d.z);
          rig.root.rotation.y = d.x < 0 ? Math.PI / 2 : -Math.PI / 2;

          const marker = MeshBuilder.CreateBox(d.id, { size: 0.7 }, scene);
          marker.position.set(d.x, 2.7, d.z);
          marker.material = pal.gold;

          const lantern = createLanternPost(`deed_lantern_${i}`, scene, pal);
          lantern.root.position.set(d.x + (d.x < 0 ? 1.5 : -1.5), 0, d.z - 1.1);
          lantern.glassMesh.material = pal.darkRock;

          return { ...d, rig, marker, lantern, done: false };
        });

        // 9. Stage 4 Illuminated Medina Lantern Avenue & Gate Arch (z = 47)
        [36, 40, 44].forEach((lz, i) => {
          [-3.8, 3.8].forEach((lx, side) => {
            const lp = createLanternPost(`medina_lantern_${i}_${side}`, scene, pal);
            lp.root.position.set(lx, 0, lz);
          });
        });

        const gateGroup = new TransformNode('medina_gate', scene);
        gateGroup.position.set(0, 0, 47);

        const colL = MeshBuilder.CreateBox('gate_colL', { width: 2.0, height: 6.5, depth: 2.0 }, scene);
        colL.position.set(-4.2, 3.25, 0);
        colL.material = pal.ivory;
        colL.parent = gateGroup;

        const colR = MeshBuilder.CreateBox('gate_colR', { width: 2.0, height: 6.5, depth: 2.0 }, scene);
        colR.position.set(4.2, 3.25, 0);
        colR.material = pal.ivory;
        colR.parent = gateGroup;

        const archTop = MeshBuilder.CreateBox('gate_top', { width: 10.6, height: 1.6, depth: 2.2 }, scene);
        archTop.position.set(0, 7.0, 0);
        archTop.material = pal.emerald;
        archTop.parent = gateGroup;

        // Medina Banner Plaque
        const medinaTex = new DynamicTexture('medina_sign_tex', { width: 512, height: 128 }, scene, true);
        const mCtx = medinaTex.getContext() as unknown as CanvasRenderingContext2D;
        mCtx.fillStyle = '#1B4D3E';
        mCtx.fillRect(0, 0, 512, 128);
        mCtx.strokeStyle = '#D4AF37';
        mCtx.lineWidth = 8;
        mCtx.strokeRect(4, 4, 504, 120);
        mCtx.fillStyle = '#F3E5AB';
        mCtx.font = 'bold 42px "Nunito", sans-serif';
        mCtx.textAlign = 'center';
        mCtx.fillText('MEDİNE-İ MÜNEVVERE', 256, 78);
        medinaTex.update();

        const medinaSignMat = new StandardMaterial('medina_sign_mat', scene);
        medinaSignMat.diffuseTexture = medinaTex;
        medinaSignMat.emissiveColor = new Color3(0.25, 0.22, 0.14);
        const signPlane = MeshBuilder.CreatePlane('medina_sign', { width: 7.4, height: 1.3 }, scene);
        signPlane.position.set(0, 7.0, -1.15);
        signPlane.material = medinaSignMat;
        signPlane.parent = gateGroup;

        // Welcoming Medina Villagers
        [-2.8, 2.8, -5.8, 5.8].forEach((vx, idx) => {
          const v = createLowPolyCompanionMesh(`medina_npc_${idx}`, scene, pal, {
            variant: idx % 2 === 0 ? 'child' : 'adult',
            robeMat: pal.robeGreen,
          });
          v.root.position.set(vx, 0, 49.5);
          v.root.rotation.y = Math.PI;
        });

        // Desert Heat Ember Orbs along path in Stages 1 & 3
        const emberOrbs = [
          { baseX: -2.8, baseZ: -21, amp: 3.4, speed: 1.6, phase: 0.2 },
          { baseX: 2.5, baseZ: 20, amp: 3.6, speed: 1.8, phase: 1.9 },
          { baseX: 0, baseZ: 34, amp: 4.0, speed: 1.9, phase: 3.1 },
        ].map((cfg, idx) => {
          const mesh = MeshBuilder.CreateSphere(`hicret_ember_${idx}`, { diameter: 0.9, segments: 10 }, scene);
          mesh.position.set(cfg.baseX, 0.72, cfg.baseZ);
          mesh.material = pal.saddleRed;
          mesh.isPickable = false;
          const halo = MeshBuilder.CreateTorus(`hicret_ember_halo_${idx}`, { diameter: 1.15, thickness: 0.08, tessellation: 14 }, scene);
          halo.material = pal.gold;
          halo.parent = mesh;
          return { ...cfg, mesh, x: cfg.baseX, z: cfg.baseZ };
        });
        let emberCooldown = 0;

        // Game State
        let currentStage: 1 | 2 | 3 | 4 = 1;
        let walkPhase = 0;
        let webScale = 0.01;
        let webWoven = false;
        let dovesFed = false;
        let catWatered = false;
        let antsHelped = false;
        let reachedMedina = false;
        let detectionCooldown = 0;
        let starsCollectedCount = 0;

        const resetGame = () => {
          currentStage = 1;
          emberCooldown = 0;
          player.root.position.set(0, 0, -36);
          nur.root.position.set(1.6, 0, -37.5);
          supplyMeshes.forEach((s) => {
            s.collected = false;
            s.mesh.setEnabled(true);
          });
          camels.forEach((c) => {
            c.connected = false;
            c.rig.root.position.set(c.initX, 0, c.initZ);
          });
          bonusStars.forEach((bs) => {
            bs.collected = false;
            bs.node.setEnabled(true);
          });
          starsCollectedCount = 0;
          webScale = 0.01;
          webGroup.scaling.setAll(0.01);
          antBridgePlank.scaling.setAll(0.01);
          webWoven = false;
          dovesFed = false;
          catWatered = false;
          antsHelped = false;
          travelers.forEach((t) => {
            t.done = false;
            t.marker.isVisible = true;
            t.lantern.glassMesh.material = pal.darkRock;
            t.lantern.glassMesh.scaling.setAll(1);
          });
          reachedMedina = false;
        };

        // Interact helper (shared between [E] key, mobile Action button, and 3D Pointer Tap)
        const tryInteractWithTarget = (
          targetId?: string,
          triggerAlert?: (m: string) => void,
          triggerBurst?: (p: Vector3) => void
        ) => {
          const pPos = { x: player.root.position.x, z: player.root.position.z };

          if (currentStage === 1) {
            for (const s of supplyMeshes) {
              const dist = Math.hypot(pPos.x - s.x, pPos.z - s.z);
              if (!s.collected && (targetId === s.id || (!targetId && dist < 3.1))) {
                s.collected = true;
                s.mesh.setEnabled(false);
                triggerBurst?.(new Vector3(s.x, 0.4, s.z));
                sound.playEffect('secim');
                triggerAlert?.(SUPPLY_FACTS[s.id] || `📦 ${s.label} kervana yüklendi!`);
                return true;
              }
            }
            for (const c of camels) {
              const dist = Math.hypot(pPos.x - c.rig.root.position.x, pPos.z - c.rig.root.position.z);
              if (!c.connected && (targetId === c.id || (!targetId && dist < 3.4))) {
                c.connected = true;
                triggerBurst?.(c.rig.root.position.clone());
                sound.playEffect('dogru');
                triggerAlert?.('🐪 Deve kervana bağlandı!');
                return true;
              }
            }
          }

          if (currentStage === 2) {
            const distWeb = Math.hypot(pPos.x - 4.4, pPos.z - 2.5);
            if (!webWoven && (targetId === 'interact_web' || (!targetId && distWeb < 4.0))) {
              webWoven = true;
              triggerBurst?.(new Vector3(4.4, 1.0, 2.5));
              sound.playEffect('dogru');
              sound.playVoiceCue('oyun:01_hicret:sevr_web', 'Sevr mağarasının girişini örümcek ağı ördü!');
              return true;
            }
            const distDove = Math.hypot(pPos.x - 4.0, pPos.z - 4.5);
            if (!dovesFed && (targetId === 'interact_dove' || (!targetId && distDove < 3.8))) {
              dovesFed = true;
              triggerBurst?.(new Vector3(4.0, 0.8, 4.5));
              sound.playEffect('dogru');
              sound.playVoiceCue('oyun:01_hicret:sevr_doves', 'Güvercinleri sevgiyle besledin!');
              return true;
            }
            const distCat = Math.hypot(pPos.x - -3.8, pPos.z - 1.0);
            if (!catWatered && (targetId === 'interact_cat' || (!targetId && distCat < 3.8))) {
              catWatered = true;
              triggerBurst?.(new Vector3(-3.8, 0.5, 1.0));
              sound.playEffect('dogru');
              sound.playVoiceCue('oyun:01_hicret:sevr_cat', 'Susamış kediye su verdin!');
              return true;
            }
            const distAnts = Math.hypot(pPos.x - -5.5, pPos.z - 5.5);
            if (!antsHelped && (targetId === 'interact_ants' || (!targetId && distAnts < 3.5))) {
              antsHelped = true;
              antBridgePlank.scaling.setAll(1);
              storage.addStars(1);
              triggerBurst?.(new Vector3(-5.5, 0.4, 5.5));
              sound.playEffect('dogru');
              triggerAlert?.('🐜 Karıncaların yoluna köprü kurdun! +1 Merhamet Yıldızı');
              return true;
            }
          }

          if (currentStage === 3) {
            for (let tIdx = 0; tIdx < travelers.length; tIdx++) {
              const t = travelers[tIdx];
              const dist = Math.hypot(pPos.x - t.x, pPos.z - t.z);
              if (!t.done && (targetId === t.id || (!targetId && dist < 3.6))) {
                t.done = true;
                t.marker.isVisible = false;
                t.lantern.glassMesh.material = pal.gold;
                t.lantern.glassMesh.scaling.setAll(1.3);
                triggerBurst?.(new Vector3(t.x, 1.2, t.z));
                sound.playEffect('dogru');
                sound.playVoiceCue(DEED_CUE_IDS[tIdx] || 'oyun:01_hicret:deed_water', `${t.label} görevi tamamlandı!`);
                return true;
              }
            }
          }
          return false;
        };

        let pendingBurst: ((p: Vector3) => void) | undefined;
        let pendingAlert: ((m: string) => void) | undefined;

        onPointerAction((meshName) => {
          tryInteractWithTarget(meshName, pendingAlert, pendingBurst);
        });

        return {
          reset: resetGame,
          update: (ctx) => {
            pendingBurst = ctx.triggerBurst;
            pendingAlert = ctx.triggerAlert;
            const { dt, elapsedTime, input } = ctx;
            detectionCooldown = Math.max(0, detectionCooldown - dt);
            emberCooldown = Math.max(0, emberCooldown - dt);

            emberOrbs.forEach((eo, idx) => {
              eo.x = eo.baseX + Math.sin(elapsedTime * eo.speed + eo.phase) * eo.amp;
              eo.mesh.position.set(eo.x, 0.72 + Math.sin(elapsedTime * 5 + idx) * 0.1, eo.z);
              eo.mesh.rotation.y += dt * 2.8;
              if (
                ctx.runState === 'playing' &&
                !reachedMedina &&
                emberCooldown <= 0 &&
                Math.hypot(player.root.position.x - eo.x, player.root.position.z - eo.z) < 1.15
              ) {
                emberCooldown = 1.4;
                sound.playEffect('yanlis');
                ctx.triggerBurst(new Vector3(eo.x, 0.8, eo.z));
                ctx.damageHealth(35, '🔥 Sıcak çöl kıvılcımına dokundun! (-35 Sağlık)', {
                  title: 'Kervan Molası',
                  subtitle: 'Çöl kıvılcımlarından ve gözcülerden kaçınarak Medine kapısına ulaşabilirsin!',
                  stars: 2,
                });
              }
            });

            // Animate Nur Entity (always calm & radiant, synchronized with story)
            const nurIntensity = currentStage === 4 ? 1.6 : currentStage === 2 ? 0.85 : 1.1;
            nur.update(elapsedTime, nurIntensity);

            // Animate Golden Blessing Stars & collect on proximity
            bonusStars.forEach((bs, idx) => {
              if (!bs.collected) {
                bs.node.rotation.y += dt * 2.2;
                bs.node.position.y = Math.sin(elapsedTime * 3 + idx) * 0.16;
                if (
                  ctx.runState === 'playing' &&
                  Math.hypot(player.root.position.x - bs.x, player.root.position.z - bs.z) < 1.9
                ) {
                  bs.collected = true;
                  bs.node.setEnabled(false);
                  starsCollectedCount++;
                  storage.addStars(1);
                  ctx.triggerBurst(new Vector3(bs.x, 0.8, bs.z));
                  sound.playEffect('secim');
                  ctx.triggerAlert(`⭐ Bereket Yıldızı Toplandı! (${starsCollectedCount}/5)`);
                }
              }
            });

            // Animate supplies & traveler markers
            supplyMeshes.forEach((s, i) => {
              if (!s.collected) {
                s.mesh.rotation.y += dt * 1.4;
                s.mesh.position.y = 0.65 + Math.sin(elapsedTime * 2.5 + i) * 0.12;
              }
            });
            travelers.forEach((t, i) => {
              if (!t.done) {
                t.marker.rotation.y += dt * 1.8;
                t.marker.position.y = 2.6 + Math.sin(elapsedTime * 3 + i) * 0.14;
              }
            });

            // Animate Cave Spider, Web, Doves, Cat
            if (webWoven && webScale < 1) {
              webScale = Math.min(1, webScale + dt * 1.5);
              webGroup.scaling.setAll(webScale);
              spider.position.y = 2.0 + Math.sin(elapsedTime * 6) * 0.15;
            }
            const flap = dovesFed ? Math.sin(elapsedTime * 14) * 0.55 : Math.sin(elapsedTime * 2.5) * 0.12;
            dove1.leftWing.rotation.z = flap;
            dove1.rightWing.rotation.z = -flap;
            dove2.leftWing.rotation.z = -flap;
            dove2.rightWing.rotation.z = flap;
            animateLowPolyCat(desertCat, catWatered ? 'celebrate' : 'idle', elapsedTime * 4, elapsedTime);

            // Player Movement (when playing)
            let isMoving = false;
            if (ctx.runState === 'playing') {
              const speed = 7.4;
              if (Math.abs(input.moveX) > 0.05 || Math.abs(input.moveZ) > 0.05) {
                isMoving = true;
                const nextX = player.root.position.x + input.moveX * speed * dt;
                const nextZ = player.root.position.z + input.moveZ * speed * dt;

                // Zone boundaries per stage progression
                const maxAllowedZ =
                  currentStage === 1 ? -19 : currentStage === 2 ? 9.5 : currentStage === 3 ? 33 : 50;

                const resolved = resolveObstacleCollisions(
                  { x: nextX, z: nextZ },
                  0.6,
                  obstacles,
                  { minX: -14, maxX: 14, minZ: -39, maxZ: maxAllowedZ }
                );
                player.root.position.x = resolved.x;
                player.root.position.z = resolved.z;

                const targetYaw = Math.atan2(input.moveX, input.moveZ);
                player.root.rotation.y = dampAngleYaw(player.root.rotation.y, targetYaw, 14, dt);
                walkPhase += dt * speed * 1.3;
              }

              if (input.consumeInteract()) {
                tryInteractWithTarget(undefined, ctx.triggerAlert, ctx.triggerBurst);
              }
            }
            animateLowPolyCharacter(player, isMoving, walkPhase, false, elapsedTime);

            // Nur Entity smoothly follows beside the companion (+1.7m offset)
            const nurGoal = {
              x: player.root.position.x + 1.6,
              z: player.root.position.z - 1.2,
            };
            const nurStep = computeFollowerStep(
              nurGoal,
              { x: nur.root.position.x, z: nur.root.position.z },
              0.2,
              7.0 * dt
            );
            nur.root.position.x = nurStep.x;
            nur.root.position.z = nurStep.z;

            // Connected Camels follow in caravan chain
            let leaderPos = { x: player.root.position.x, z: player.root.position.z };
            camels.forEach((c) => {
              if (c.connected) {
                const step = computeFollowerStep(
                  leaderPos,
                  { x: c.rig.root.position.x, z: c.rig.root.position.z },
                  2.6,
                  6.8 * dt
                );
                c.rig.root.position.x = step.x;
                c.rig.root.position.z = step.z;
                if (step.moved) {
                  c.rig.root.rotation.y = dampAngleYaw(c.rig.root.rotation.y, step.yaw, 9, dt);
                  c.phase += dt * 7.5;
                }
                animateCamel(c.rig, step.moved, c.phase);
                leaderPos = { x: c.rig.root.position.x, z: c.rig.root.position.z };
              }
            });

            // Patrol Scouts Update & Kid-Friendly Stealth Check (Stage 2)
            const playerInCover = isBehindCover(
              { x: player.root.position.x, z: player.root.position.z },
              coverZones
            );

            scouts.forEach((sc, idx) => {
              let isWalking = false;
              if (sc.pauseTimer > 0) {
                sc.pauseTimer = Math.max(0, sc.pauseTimer - dt);
              } else {
                isWalking = true;
                let sx = sc.rig.root.position.x + sc.dir * sc.speed * dt;
                if (sx >= sc.maxX) {
                  sx = sc.maxX;
                  sc.dir = -1;
                  sc.pauseTimer = 1.4;
                } else if (sx <= sc.minX) {
                  sx = sc.minX;
                  sc.dir = 1;
                  sc.pauseTimer = 1.4;
                }
                sc.rig.root.position.x = sx;
              }
              const sx = sc.rig.root.position.x;
              const yaw = sc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
              sc.rig.root.rotation.y = dampAngleYaw(sc.rig.root.rotation.y, yaw, 10, dt);
              animateLowPolyCharacter(sc.rig, isWalking, elapsedTime * 4 + idx, false, elapsedTime);

              sc.cone.position.x = sx;
              sc.cone.position.z = sc.baseZ;
              sc.cone.rotation.y = yaw - Math.PI / 2 - 0.26 * Math.PI;

              if (currentStage === 2 && ctx.runState === 'playing' && detectionCooldown <= 0) {
                const spotted = isPlayerInScoutCone({
                  scoutPos: { x: sx, z: sc.baseZ },
                  scoutForwardAngleRad: yaw,
                  playerPos: { x: player.root.position.x, z: player.root.position.z },
                  visionRange: SCOUT_VISION_RANGE,
                  visionHalfAngleRad: Math.PI / 5.8,
                  isPlayerHiddenInCover: playerInCover,
                });
                if (spotted) {
                  detectionCooldown = 3.2;
                  player.root.position.z = computeGentleKnockbackZ(
                    player.root.position.z,
                    -18.0,
                    3.2
                  );
                  sound.playEffect('yanlis');
                  ctx.damageHealth(
                    35,
                    '👁️ Gözcü yaklaştı! Yeşil halkalı kayalara saklan. (-35 Sağlık)',
                    {
                      title: 'Kervan Molası',
                      subtitle: 'Yeşil gizlilik halkalarının arkasına saklanarak güvenle ilerleyebilirsin!',
                      stars: 2,
                    }
                  );
                }
              }
            });

            // Stage Progress & Hints
            const supCount = supplyMeshes.filter((s) => s.collected).length;
            const camCount = camels.filter((c) => c.connected).length;
            const deedsDone = travelers.filter((t) => t.done).length;

            // Contextual interact hint
            let hint: string | null = null;
            const px = player.root.position.x;
            const pz = player.root.position.z;
            if (currentStage === 1) {
              if (supplyMeshes.some((s) => !s.collected && Math.hypot(px - s.x, pz - s.z) < 3.1)) {
                hint = 'Erzağı Yüklemek İçin [E] veya Dokun';
              } else if (camels.some((c) => !c.connected && Math.hypot(px - c.rig.root.position.x, pz - c.rig.root.position.z) < 3.4)) {
                hint = 'Deveyi Kervana Bağlamak İçin [E] veya Dokun';
              }
            } else if (currentStage === 2) {
              if (!webWoven && Math.hypot(px - 4.4, pz - 2.5) < 4.0) hint = 'Sevr Mağarası: Örümcek Ağı [E]';
              else if (!dovesFed && Math.hypot(px - 4.0, pz - 4.5) < 3.8) hint = 'Güvercinleri Besle [E]';
              else if (!catWatered && Math.hypot(px - -3.8, pz - 1.0) < 3.8) hint = 'Kediye Su Ver [E]';
              else if (!antsHelped && Math.hypot(px - -5.5, pz - 5.5) < 3.5) hint = 'Karıncalara Köprü Kur [E]';
              else if (playerInCover) hint = '🛡️ Güvendesin (Kayalık / Mağara Gizliliği)';
            } else if (currentStage === 3) {
              const nearTraveler = travelers.find((t) => !t.done && Math.hypot(px - t.x, pz - t.z) < 3.6);
              if (nearTraveler) hint = `${nearTraveler.label} [E]`;
            }
            ctx.setInteractHint(hint);

            // Stage Transitions
            const progressState = {
              stage: currentStage,
              suppliesCollected: supCount,
              suppliesTotal: 4,
              camelsConnected: camCount,
              camelsRequired: 3,
              webWoven,
              dovesFed,
              catWatered,
              goodDeedsDone: deedsDone,
              goodDeedsTotal: 4,
              reachedMedinaGate: reachedMedina,
            };

            if (currentStage === 1) {
              const nextSupply = supplyMeshes.find((s) => !s.collected);
              const nextCamel = camels.find((c) => !c.connected);
              const guideTarget = nextSupply
                ? new Vector3(nextSupply.x, 0, nextSupply.z)
                : nextCamel
                ? nextCamel.rig.root.position
                : null;
              ctx.setGuideTarget(player.root.position, guideTarget);

              ctx.setProgressBadge(`Bölüm 1/4 · Erzak ${supCount}/4 · Deve ${camCount}/3 · ⭐${starsCollectedCount}`);
              ctx.setObjectiveText('1. Bölüm (Hazırlık): 4 erzağı topla, 3 deveyi bağla ve ⭐ yıldızları kap!');
              if (isHicretStageComplete(progressState)) {
                currentStage = 2;
                ctx.setCameraMode('follow');
                ctx.triggerAlert('✨ 2. Bölüm Başladı: Yeşil halkalara saklanarak Sevr Mağarasına geç!');
                sound.playEffect('gecis');
              }
            } else if (currentStage === 2) {
              const guideTarget = !webWoven
                ? new Vector3(4.4, 0, 2.5)
                : !dovesFed
                ? new Vector3(4.0, 0, 4.5)
                : !catWatered
                ? new Vector3(-3.8, 0, 1.0)
                : null;
              ctx.setGuideTarget(player.root.position, guideTarget);

              const c2 = (webWoven ? 1 : 0) + (dovesFed ? 1 : 0) + (catWatered ? 1 : 0);
              ctx.setProgressBadge(`Bölüm 2/4 · Sevr ${c2}/3 · ⭐${starsCollectedCount}`);
              ctx.setObjectiveText('2. Bölüm (Sevr Mağarası): Örümcek, Güvercin, Kedi ve istersen Karıncalara yardım et!');
              if (isHicretStageComplete(progressState)) {
                currentStage = 3;
                ctx.setCameraMode('follow');
                ctx.triggerAlert('🌿 3. Bölüm Başladı: Çöl yolcularına iyilik edip fenerleri yak!');
                sound.playEffect('gecis');
              }
            } else if (currentStage === 3) {
              const nextTraveler = travelers.find((t) => !t.done);
              ctx.setGuideTarget(
                player.root.position,
                nextTraveler ? new Vector3(nextTraveler.x, 0, nextTraveler.z) : null
              );

              ctx.setProgressBadge(`Bölüm 3/4 · İyilikler ${deedsDone}/4 · ⭐${starsCollectedCount}`);
              ctx.setObjectiveText('3. Bölüm (İyilik & Güven): Vaha yolundaki 4 yolcuya iyilik et!');
              if (isHicretStageComplete(progressState)) {
                currentStage = 4;
                ctx.setCameraMode('cinematic');
                ctx.triggerAlert('🕌 4. Bölüm: Medine Fener Yolu ve büyük kapı göründü!');
                sound.playEffect('asama');
              }
            } else if (currentStage === 4) {
              ctx.setGuideTarget(player.root.position, new Vector3(0, 0, 47));
              ctx.setProgressBadge(`Bölüm 4/4 · Medine'ye Varış · ⭐${starsCollectedCount}`);
              ctx.setObjectiveText('4. Bölüm (Son Yürüyüş): Fenerli yoldan kutlu nurla Medine Kapısına yürü!');
              if (!reachedMedina && player.root.position.z >= 44.5) {
                reachedMedina = true;
                ctx.triggerBurst(new Vector3(0, 1.5, 46));
                storage.addStars(20);
                sound.playTalaalBedruMelody();
                ctx.triggerVictory({
                  title: "Medine'ye Varış — Talâ'al Bedru Aleynâ!",
                  subtitle:
                    'Kervanı güvenle Medineye ulaştırdın! Tüm erzaklar taşındı, canlılara şefkat gösterildi ve iyiliklerle gönüller kazanıldı.',
                  stars: 20,
                });
              }
            }

            // Camera Target Tracking
            ctx.desiredTarget.set(player.root.position.x, 1.4, player.root.position.z + 1.5);
          },
        };
      }}
    />
  );
};
