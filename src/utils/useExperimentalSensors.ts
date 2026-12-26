import { useCallback, useEffect, useRef, useState } from 'react';
import { computeGyroTiltVector, detectShakeImpulse } from '../engine/hybridInputLogic';
import { storage } from '../services/storageService';
import { ExperimentalSensorSettings } from '../types';

interface UseExperimentalSensorsOptions {
  enabled: boolean; // e.g., runState === 'playing'
  onShakeTrigger?: () => void;
}

export function useExperimentalSensors({
  enabled,
  onShakeTrigger,
}: UseExperimentalSensorsOptions) {
  const [sensorConfig, setSensorConfig] = useState<ExperimentalSensorSettings>(() => {
    const s = storage.getSettings();
    return s.deneysel_sensorler ?? { gyroscopeEnabled: false, shakeEnabled: false };
  });
  const [needsPermission, setNeedsPermission] = useState<boolean>(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean>(false);

  const gyroVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const refAnglesRef = useRef<{ beta: number | null; gamma: number | null }>({
    beta: null,
    gamma: null,
  });
  const lastAnglesRef = useRef<{ beta: number | null; gamma: number | null }>({
    beta: null,
    gamma: null,
  });
  const lastShakeMsRef = useRef<number>(0);
  const onShakeRef = useRef(onShakeTrigger);
  onShakeRef.current = onShakeTrigger;

  // Sync live changes from AdminPanel
  useEffect(() => {
    const sync = () => {
      const s = storage.getSettings();
      setSensorConfig(s.deneysel_sensorler ?? { gyroscopeEnabled: false, shakeEnabled: false });
    };
    window.addEventListener('iyilikler:settings-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('iyilikler:settings-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Detect iOS 13+ permission API
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const devOri = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (
      (sensorConfig.gyroscopeEnabled || sensorConfig.shakeEnabled) &&
      typeof devOri?.requestPermission === 'function' &&
      !permissionGranted
    ) {
      setNeedsPermission(true);
    } else {
      setNeedsPermission(false);
    }
  }, [sensorConfig.gyroscopeEnabled, sensorConfig.shakeEnabled, permissionGranted]);

  const requestSensorPermission = useCallback(async () => {
    try {
      const devOri = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      const devMot = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      let ok = true;
      if (typeof devOri?.requestPermission === 'function') {
        const res = await devOri.requestPermission();
        if (res !== 'granted') ok = false;
      }
      if (typeof devMot?.requestPermission === 'function') {
        const res = await devMot.requestPermission();
        if (res !== 'granted') ok = false;
      }
      setPermissionGranted(ok);
      setNeedsPermission(!ok);
      return ok;
    } catch {
      return false;
    }
  }, []);

  const calibrateGyro = useCallback(() => {
    if (lastAnglesRef.current.beta !== null && lastAnglesRef.current.gamma !== null) {
      refAnglesRef.current = {
        beta: lastAnglesRef.current.beta,
        gamma: lastAnglesRef.current.gamma,
      };
    } else {
      refAnglesRef.current = { beta: null, gamma: null };
    }
    gyroVecRef.current = { x: 0, y: 0 };
  }, []);

  useEffect(() => {
    if (!enabled || (!sensorConfig.gyroscopeEnabled && !sensorConfig.shakeEnabled)) {
      gyroVecRef.current = { x: 0, y: 0 };
      return;
    }

    const onOrientation = (ev: DeviceOrientationEvent) => {
      if (!sensorConfig.gyroscopeEnabled) return;
      if (ev.beta === null && ev.gamma === null) return;
      lastAnglesRef.current = { beta: ev.beta, gamma: ev.gamma };
      if (refAnglesRef.current.beta === null || refAnglesRef.current.gamma === null) {
        refAnglesRef.current = { beta: ev.beta ?? 0, gamma: ev.gamma ?? 0 };
      }
      gyroVecRef.current = computeGyroTiltVector({
        betaDeg: ev.beta,
        gammaDeg: ev.gamma,
        refBetaDeg: refAnglesRef.current.beta ?? 0,
        refGammaDeg: refAnglesRef.current.gamma ?? 0,
      });
    };

    const onMotion = (ev: DeviceMotionEvent) => {
      if (!sensorConfig.shakeEnabled) return;
      const lin = ev.acceleration;
      const grav = ev.accelerationIncludingGravity;
      const hasLin =
        lin && lin.x !== null && lin.y !== null && lin.z !== null;
      const ax = hasLin ? lin!.x ?? 0 : grav?.x ?? 0;
      const ay = hasLin ? lin!.y ?? 0 : grav?.y ?? 0;
      const az = hasLin ? lin!.z ?? 0 : grav?.z ?? 0;
      if (!hasLin && !grav) return;

      const now = performance.now();
      const res = detectShakeImpulse({
        ax,
        ay,
        az,
        includesGravity: !hasLin,
        nowMs: now,
        lastTriggerMs: lastShakeMsRef.current,
      });
      if (res.triggered) {
        lastShakeMsRef.current = now;
        onShakeRef.current?.();
      }
    };

    if (sensorConfig.gyroscopeEnabled) {
      window.addEventListener('deviceorientation', onOrientation);
    }
    if (sensorConfig.shakeEnabled) {
      window.addEventListener('devicemotion', onMotion);
    }

    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('devicemotion', onMotion);
      gyroVecRef.current = { x: 0, y: 0 };
    };
  }, [enabled, sensorConfig.gyroscopeEnabled, sensorConfig.shakeEnabled]);

  return {
    gyroscopeEnabled: sensorConfig.gyroscopeEnabled,
    shakeEnabled: sensorConfig.shakeEnabled,
    gyroVecRef,
    needsPermission,
    requestSensorPermission,
    calibrateGyro,
  };
}
