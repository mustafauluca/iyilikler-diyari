import * as THREE from 'three';
import { createSignTexture } from '../../threeCore/threeRuntime';
import {
  ArticulatedHumanoid3D,
  animateArticulatedHumanoid3D,
  buildArticulatedHumanoid3D,
} from '../../threeCore/worldProps3D';
import { getActiveQualityProfile } from '../../../engine/qualitySettingsLogic';
import { getCategoryMeta } from '../data/questionBank';
import { polarToMatafXZ } from '../progression/tavafLogic';
import { ActivePilgrimAgent, WaitingGroupSpec } from '../types';

export interface WaitingStationMesh {
  groupId: string;
  root: THREE.Group;
  hitMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  pilgrims: ArticulatedHumanoid3D[];
}

const MAX_PILGRIMS = 240;

export class PilgrimCrowdManager {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;

  private bodyInst: THREE.InstancedMesh;
  private headInst: THREE.InstancedMesh;
  private capInst: THREE.InstancedMesh;
  private shadowInst: THREE.InstancedMesh;

  private stationsGroup: THREE.Group;
  private stations: WaitingStationMesh[] = [];
  private stationSignature = '';

  private dummy = new THREE.Object3D();
  private colorTmp = new THREE.Color();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.renderer = renderer;

    // Sculpted anatomical pilgrim ihram/robe silhouette (LatheGeometry replaces bare cylinder)
    const bodyProfile = [
      new THREE.Vector2(0.01, -0.58),
      new THREE.Vector2(0.31, -0.58),
      new THREE.Vector2(0.28, -0.3),
      new THREE.Vector2(0.24, 0.06),
      new THREE.Vector2(0.27, 0.36),
      new THREE.Vector2(0.29, 0.52),
      new THREE.Vector2(0.18, 0.6),
      new THREE.Vector2(0.09, 0.63),
      new THREE.Vector2(0.0, 0.63),
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyProfile, 14);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.22,
    });
    this.bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_PILGRIMS);
    this.bodyInst.count = 0;
    this.bodyInst.frustumCulled = false;

    const headGeo = new THREE.SphereGeometry(0.185, 12, 10);
    headGeo.scale(0.94, 1.08, 1.0);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      envMapIntensity: 0.2,
    });
    this.headInst = new THREE.InstancedMesh(headGeo, headMat, MAX_PILGRIMS);
    this.headInst.count = 0;
    this.headInst.frustumCulled = false;

    const capProfile = [
      new THREE.Vector2(0.0, -0.04),
      new THREE.Vector2(0.195, -0.04),
      new THREE.Vector2(0.19, 0.06),
      new THREE.Vector2(0.13, 0.13),
      new THREE.Vector2(0.0, 0.15),
    ];
    const capGeo = new THREE.LatheGeometry(capProfile, 12);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.78,
      envMapIntensity: 0.2,
    });
    this.capInst = new THREE.InstancedMesh(capGeo, capMat, MAX_PILGRIMS);
    this.capInst.count = 0;
    this.capInst.frustumCulled = false;

    const shadowGeo = new THREE.CircleGeometry(0.42, 14);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x1e2024,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.shadowInst = new THREE.InstancedMesh(shadowGeo, shadowMat, MAX_PILGRIMS);
    this.shadowInst.count = 0;
    this.shadowInst.frustumCulled = false;

    this.scene.add(this.shadowInst, this.bodyInst, this.headInst, this.capInst);

    this.stationsGroup = new THREE.Group();
    this.scene.add(this.stationsGroup);
  }

  public syncWaitingGroups(waitingGroups: WaitingGroupSpec[]): void {
    const sig = waitingGroups.map((g) => `${g.id}:${g.admitted ? '1' : '0'}`).join('|');
    if (sig === this.stationSignature) return;
    this.stationSignature = sig;

    // Clear old station groups cleanly
    while (this.stationsGroup.children.length > 0) {
      const child = this.stationsGroup.children[0];
      this.stationsGroup.remove(child);
    }
    this.stations = [];

    const skinTones = [0xdfb995, 0xcf9f76, 0xe7c7a8];
    for (const wg of waitingGroups) {
      if (wg.admitted) continue;
      const cat = getCategoryMeta(wg.categoryId);
      const pos = polarToMatafXZ(wg.radius, wg.angleRad);
      const root = new THREE.Group();
      root.position.set(pos.x, 0, pos.z);
      // Face toward Kaaba center (0,0)
      root.lookAt(0, 0, 0);

      // Emerald floor circle indicating clickable waiting group
      const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(1.35, 1.62, 28),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(cat.colorHex),
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
        })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.03;
      root.add(ringMesh);

      // 3 Articulated multi-jointed waiting pilgrims inside each cluster
      const offsets: Array<[number, number]> = [
        [-0.58, 0.25],
        [0, -0.35],
        [0.58, 0.22],
      ];
      const pilgrims: ArticulatedHumanoid3D[] = [];
      offsets.forEach(([ox, oz], idx) => {
        const rig = buildArticulatedHumanoid3D({
          variant: 'pilgrim',
          robeHex: idx === 1 ? 0x4b7862 : idx === 2 ? 0xe7dfd0 : 0xf4eee2,
          accentHex: idx === 1 ? 0xcfb064 : 0x678f7b,
          headwearHex: idx === 0 ? 0xf3eee4 : 0xe9e1d2,
          skinHex: skinTones[idx % skinTones.length],
          withCloak: false,
          scale: 0.76 + (idx % 2) * 0.04,
        });
        rig.root.position.set(ox, 0, oz);
        rig.root.rotation.y = (idx - 1) * 0.18;
        root.add(rig.root);
        pilgrims.push(rig);
      });

      // Elevated Category Banner Signpost
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 2.75, 8),
        new THREE.MeshStandardMaterial({ color: 0xc2a256, roughness: 0.42, metalness: 0.55 })
      );
      pole.position.set(0, 1.38, -0.8);

      const signTex = createSignTexture(
        this.renderer,
        `${cat.shortTitle} (+${wg.groupSize})`,
        '#171a1f',
        cat.colorHex,
        '#F3E5AB'
      );
      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 1.4),
        new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
      );
      signBoard.position.set(0, 2.75, -0.8);
      root.add(pole, signBoard);

      // Generous invisible raycast hitbox
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.75, 3.6, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 1.8;
      hitMesh.userData = { waitingGroupId: wg.id };
      root.add(hitMesh);

      this.stationsGroup.add(root);
      this.stations.push({ groupId: wg.id, root, hitMesh, ringMesh, pilgrims });
    }
  }

  public getRaycastTargets(): THREE.Object3D[] {
    return this.stations.map((s) => s.hitMesh);
  }

  public updateCrowdVisuals(
    agents: ActivePilgrimAgent[],
    elapsed: number,
    hoveredGroupId: string | null
  ): void {
    const qp = getActiveQualityProfile();
    const count = Math.min(MAX_PILGRIMS, agents.length);
    this.bodyInst.count = count;
    this.headInst.count = count;
    this.capInst.count = count;
    this.shadowInst.count = count;

    for (let i = 0; i < count; i++) {
      const a = agents[i];
      // Organic radial breathing wave so walkers never glide on rigid concentric rails
      const radialDrift = Math.sin(elapsed * 0.72 + a.phaseOffset * 1.9 + i * 0.53) * 0.14;
      const pos = polarToMatafXZ(a.radius + radialDrift, a.angleRad);
      const cadence = 4.65 + (i % 7) * 0.29;
      const stridePhase = elapsed * cadence + a.phaseOffset * 1.4;
      const walkBob = Math.abs(Math.sin(stridePhase)) * 0.055;
      const strideRoll = qp.enableSpineNeckTwist
        ? Math.sin(stridePhase) * 0.052 * qp.turnBankGain
        : 0;
      const forwardTilt = qp.enableSpineNeckTwist
        ? 0.045 + Math.cos(stridePhase * 2) * 0.015
        : 0;
      const heightScale = 0.92 + (i % 5) * 0.04;

      // Ground contact shadow
      this.dummy.position.set(pos.x, 0.025, pos.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(heightScale, 1, heightScale);
      this.dummy.updateMatrix();
      this.shadowInst.setMatrixAt(i, this.dummy.matrix);

      // Sculpted contoured pilgrim robe
      this.dummy.position.set(pos.x, 0.62 * heightScale + walkBob, pos.z);
      this.dummy.rotation.set(forwardTilt, pos.yaw, strideRoll);
      this.dummy.scale.set(heightScale, heightScale, heightScale);
      this.dummy.updateMatrix();
      this.bodyInst.setMatrixAt(i, this.dummy.matrix);
      this.colorTmp.setHex(a.robeTint);
      this.bodyInst.setColorAt(i, this.colorTmp);

      // Head naturally counter-stabilized
      this.dummy.position.set(pos.x, 1.38 * heightScale + walkBob * 0.92, pos.z);
      this.dummy.rotation.set(
        forwardTilt * 0.3,
        pos.yaw + Math.sin(elapsed * 0.5 + i) * 0.07,
        strideRoll * 0.35
      );
      this.dummy.scale.setScalar(heightScale);
      this.dummy.updateMatrix();
      this.headInst.setMatrixAt(i, this.dummy.matrix);
      this.colorTmp.setHex(a.headTint);
      this.headInst.setColorAt(i, this.colorTmp);

      // Kufi/Cap sitting cleanly atop head
      this.dummy.position.set(pos.x, 1.53 * heightScale + walkBob * 0.92, pos.z);
      this.dummy.updateMatrix();
      this.capInst.setMatrixAt(i, this.dummy.matrix);
    }

    if (count > 0) {
      this.shadowInst.instanceMatrix.needsUpdate = true;
      this.bodyInst.instanceMatrix.needsUpdate = true;
      if (this.bodyInst.instanceColor) this.bodyInst.instanceColor.needsUpdate = true;
      this.headInst.instanceMatrix.needsUpdate = true;
      if (this.headInst.instanceColor) this.headInst.instanceColor.needsUpdate = true;
      this.capInst.instanceMatrix.needsUpdate = true;
    }

    // Pulse waiting station rings & gently animate multi-jointed waiting pilgrims out of sync
    for (let si = 0; si < this.stations.length; si++) {
      const s = this.stations[si];
      const hovered = s.groupId === hoveredGroupId;
      const pulse = hovered ? 1.16 : 1 + Math.sin(elapsed * 2.6 + si * 0.8) * 0.05;
      s.ringMesh.scale.set(pulse, pulse, 1);
      for (let pi = 0; pi < s.pilgrims.length; pi++) {
        animateArticulatedHumanoid3D(s.pilgrims[pi], {
          phase: elapsed * (2.1 + pi * 0.27) + si * 1.43 + pi * 0.95,
          speedNorm: hovered ? 0.24 : 0.05,
          quality: qp,
        });
      }
    }
  }
}
