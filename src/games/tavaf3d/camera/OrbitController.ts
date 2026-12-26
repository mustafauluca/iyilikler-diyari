import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type TavafCameraPreset = 'courtyard' | 'kaaba' | 'groups';

export class TavafOrbitController {
  public controls: OrbitControls;
  private camera: THREE.PerspectiveCamera;
  private targetPos: THREE.Vector3 | null = null;
  private targetLook = new THREE.Vector3(0, 2.2, 0);

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    isSoftwareGl: boolean
  ) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.target.set(0, 2.2, 0);
    this.controls.enablePan = false;
    this.controls.enableDamping = !isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 15;
    this.controls.maxDistance = 52;
    this.controls.minPolarAngle = 0.34;
    this.controls.maxPolarAngle = 1.24;

    this.applyPreset('courtyard', true);
  }

  public applyPreset(preset: TavafCameraPreset, immediate: boolean = false): void {
    const desired =
      preset === 'kaaba'
        ? new THREE.Vector3(12.5, 8.8, 15.5)
        : preset === 'groups'
        ? new THREE.Vector3(0, 26, 38)
        : new THREE.Vector3(19, 20, 31);

    if (immediate) {
      this.camera.position.copy(desired);
      this.controls.target.copy(this.targetLook);
      this.controls.update();
      this.targetPos = null;
    } else {
      this.targetPos = desired;
    }
  }

  public setEnabled(enabled: boolean): void {
    this.controls.enabled = enabled;
  }

  public update(dt: number): void {
    if (this.targetPos) {
      const alpha = Math.min(1, dt * 4.5);
      this.camera.position.lerp(this.targetPos, alpha);
      if (this.camera.position.distanceTo(this.targetPos) < 0.25) {
        this.targetPos = null;
      }
    }
    this.controls.update();
  }

  public dispose(): void {
    this.controls.dispose();
  }
}
