import { sound } from '../../services/soundService';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (sound.getMuted() || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function beep(
  freq: number,
  dur: number,
  type: OscillatorType,
  gainVal = 0.08,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export const alchemyAudio = {
  playDrop() {
    beep(420, 0.09, 'sine', 0.07, 0, 580);
  },
  playDiscovery() {
    beep(523.25, 0.14, 'triangle', 0.09, 0);
    beep(659.25, 0.14, 'triangle', 0.09, 0.09);
    beep(783.99, 0.16, 'triangle', 0.1, 0.18);
    beep(1046.5, 0.28, 'sine', 0.11, 0.27);
  },
  playRepeatCombine() {
    beep(587.33, 0.11, 'sine', 0.06, 0, 740);
  },
  playNoMatch() {
    beep(240, 0.12, 'triangle', 0.05, 0, 170);
  },
  playReset() {
    beep(392, 0.1, 'sine', 0.06, 0, 293);
  },
};
