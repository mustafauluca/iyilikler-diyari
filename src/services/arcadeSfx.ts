import { sound } from './soundService';
import { AUDIO_VOLUME_POLICY } from './audioPolicy';
import { storage } from './storageService';
import {
  GameAudioStyle,
  normalizeGameAudioSettings,
  normalizeGameAudioStyle,
  resolveGameAudioKey,
} from '../engine/portalPreferencesLogic';

interface MusicStyleSpec {
  scale: number[];
  intervalMs: number;
  noteDur: number;
  oscType: OscillatorType;
  filterHz: number;
  subBassScale?: number[];
  pulseEvery?: number;
}

const STYLE_SPECS: Record<GameAudioStyle, MusicStyleSpec> = {
  calm: {
    // Hicaz / Rast calm warm ney intervals
    scale: [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63],
    intervalMs: 880,
    noteDur: 0.72,
    oscType: 'sine',
    filterHz: 1100,
    subBassScale: [146.83, 146.83, 196.0, 146.83],
  },
  cheerful: {
    // Bright positive major plucked motif
    scale: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99],
    intervalMs: 480,
    noteDur: 0.34,
    oscType: 'triangle',
    filterHz: 1850,
    subBassScale: [261.63, 293.66, 329.63, 261.63],
  },
  epic: {
    // Heroic fourths + subtle frame-drum rhythmic pulse
    scale: [220.0, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
    intervalMs: 620,
    noteDur: 0.5,
    oscType: 'triangle',
    filterHz: 1450,
    subBassScale: [110.0, 110.0, 146.83, 110.0],
    pulseEvery: 2,
  },
  mystic: {
    // Soft meditative Sufi drone + harmonic intervals
    scale: [261.63, 293.66, 349.23, 392.0, 440.0, 392.0, 349.23, 293.66],
    intervalMs: 960,
    noteDur: 0.84,
    oscType: 'sine',
    filterHz: 980,
    subBassScale: [130.81, 130.81, 174.61, 130.81],
  },
  focus: {
    // Clear crystal kalimba arpeggio
    scale: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 587.33],
    intervalMs: 680,
    noteDur: 0.42,
    oscType: 'sine',
    filterHz: 1650,
    subBassScale: [196.0, 220.0, 246.94, 196.0],
  },
};

/**
 * Pure Web Audio API arcade SFX & per-game procedural ambient music synthesizer.
 * Respects global mute, Admin Audio Mixer SFX/Celebration volumes, per-game music settings,
 * and automatic speech ducking when voice/Dua playback is active.
 */
class ArcadeSfxService {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicUnsubscribed = false;
  private activeGameKey: string | null = null;
  private activeFallbackStyle: GameAudioStyle = 'calm';
  private previewOverride: { style: GameAudioStyle; volume: number } | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || sound.getMuted()) return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public warmup() {
    this.ensureContext();
  }

  private getSfxGain(scale = 1): number {
    return Math.max(0.02, Math.min(0.6, AUDIO_VOLUME_POLICY.sfxVolume * scale));
  }

  private getCelebrationGain(): number {
    return Math.max(0.05, Math.min(0.7, AUDIO_VOLUME_POLICY.celebrationVolume));
  }

  public playTone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainScale = 0.75
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }
    const peak = this.getSfxGain(gainScale);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playDropStone() {
    this.playTone(540, 220, 0.14, 'triangle', 0.65);
  }

  public playCannonBlast() {
    this.playTone(170, 52, 0.28, 'sawtooth', 0.85);
    setTimeout(() => this.playTone(120, 45, 0.18, 'triangle', 0.6), 45);
  }

  public playBubble() {
    this.playTone(420, 880, 0.14, 'sine', 0.6);
  }

  public playJump() {
    this.playTone(280, 620, 0.15, 'triangle', 0.65);
  }

  public playShieldReflect() {
    this.playTone(660, 990, 0.12, 'triangle', 0.7);
  }

  public playCollect() {
    this.playTone(587, 880, 0.11, 'sine', 0.75);
    setTimeout(() => this.playTone(880, 1175, 0.12, 'sine', 0.65), 75);
  }

  public playGentleHit() {
    this.playTone(195, 130, 0.22, 'sine', 0.45);
  }

  public playSoftRest() {
    this.playTone(392, 330, 0.32, 'sine', 0.35);
    setTimeout(() => this.playTone(330, 261.63, 0.38, 'sine', 0.3), 180);
  }

  public playSpecialPower() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone(n, n * 1.03, 0.18, 'triangle', 0.9);
      }, idx * 70);
    });
  }

  private ensureMusicHook() {
    if (this.musicUnsubscribed) return;
    this.musicUnsubscribed = true;
    sound.onStopAll(() => {
      this.stopAmbientMusic();
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('iyilikler:settings-updated', () => {
        if (this.activeGameKey && this.musicTimer !== null) {
          this.startGameMusic(this.activeGameKey, this.activeFallbackStyle);
        }
      });
    }
  }

  public playHazardAlert() {
    this.playTone(230, 115, 0.24, 'sawtooth', 0.5);
  }

  private resolvePlaybackConfig(): {
    enabled: boolean;
    style: GameAudioStyle;
    volume: number;
  } {
    if (this.previewOverride) {
      return {
        enabled: true,
        style: normalizeGameAudioStyle(this.previewOverride.style, 'calm'),
        volume: Math.max(0, Math.min(1, this.previewOverride.volume)),
      };
    }

    const fallbackStyle = normalizeGameAudioStyle(this.activeFallbackStyle, 'calm');
    if (!this.activeGameKey) {
      return { enabled: true, style: fallbackStyle, volume: 0.48 };
    }

    try {
      const settings = storage.getSettings();
      const map = normalizeGameAudioSettings(settings.oyun_sesleri);
      const track = map[resolveGameAudioKey(this.activeGameKey)];
      if (track) {
        return {
          enabled: track.enabled,
          style: normalizeGameAudioStyle(track.style, fallbackStyle),
          volume: Math.max(0, Math.min(1, track.volume)),
        };
      }
    } catch {
      // Fallback safely outside browser context
    }

    return { enabled: true, style: fallbackStyle, volume: 0.48 };
  }

  private scheduleMusicLoop(style: GameAudioStyle) {
    const spec = STYLE_SPECS[style] || STYLE_SPECS.calm;

    const scheduleStep = () => {
      if (sound.getMuted()) {
        this.stopAmbientMusic();
        return;
      }
      const playback = this.resolvePlaybackConfig();
      if (!playback.enabled || playback.volume <= 0.01) {
        return;
      }

      const ctx = this.ensureContext();
      if (!ctx) return;

      const activeSpec = STYLE_SPECS[playback.style] || spec;
      const now = ctx.currentTime;
      const stepIdx = this.musicStep;
      const freq = activeSpec.scale[stepIdx % activeSpec.scale.length];
      this.musicStep += 1;

      // Duck music smoothly when Dua / Turkish TTS narration is speaking
      const isSpeechActive = sound.getAudioState().isSpeechActive;
      const duckFactor = isSpeechActive ? 0.25 : 1.0;
      const baseMaster = Math.max(0.05, Math.min(1, AUDIO_VOLUME_POLICY.sfxVolume * 2.2));
      const peak = Math.max(
        0.008,
        Math.min(0.16, 0.14 * playback.volume * baseMaster * duckFactor)
      );

      // Lead melodic voice
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(activeSpec.filterHz, now);

      osc.type = activeSpec.oscType;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + activeSpec.noteDur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + activeSpec.noteDur + 0.04);

      // Gentle warm bass/drone on every 2nd step
      if (activeSpec.subBassScale && stepIdx % 2 === 0) {
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        const subFreq = activeSpec.subBassScale[Math.floor(stepIdx / 2) % activeSpec.subBassScale.length];
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(subFreq, now);
        subGain.gain.setValueAtTime(0.001, now);
        subGain.gain.exponentialRampToValueAtTime(peak * 0.45, now + 0.1);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + activeSpec.noteDur * 1.15);
        subOsc.connect(subGain);
        subGain.connect(ctx.destination);
        subOsc.start(now);
        subOsc.stop(now + activeSpec.noteDur * 1.2);
      }

      // Soft frame drum pulse for epic marches
      if (activeSpec.pulseEvery && stepIdx % activeSpec.pulseEvery === 0) {
        const drumOsc = ctx.createOscillator();
        const drumGain = ctx.createGain();
        drumOsc.type = 'sine';
        drumOsc.frequency.setValueAtTime(118, now);
        drumOsc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
        drumGain.gain.setValueAtTime(Math.min(0.11, peak * 0.72), now);
        drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        drumOsc.connect(drumGain);
        drumGain.connect(ctx.destination);
        drumOsc.start(now);
        drumOsc.stop(now + 0.2);
      }
    };

    scheduleStep();
    this.musicTimer = window.setInterval(scheduleStep, spec.intervalMs);
  }

  public startGameMusic(gameId: string, fallbackStyle: GameAudioStyle = 'calm') {
    if (typeof window === 'undefined' || sound.getMuted()) return;
    this.ensureMusicHook();
    this.stopAmbientMusic();
    this.previewOverride = null;
    this.activeGameKey = resolveGameAudioKey(gameId);
    this.activeFallbackStyle = normalizeGameAudioStyle(fallbackStyle, 'calm');
    const playback = this.resolvePlaybackConfig();
    if (!playback.enabled || playback.volume <= 0.01) return;
    this.musicStep = 0;
    this.scheduleMusicLoop(playback.style);
  }

  public previewGameMusic(style: GameAudioStyle, volume = 0.55) {
    if (typeof window === 'undefined') return;
    if (sound.getMuted()) {
      sound.setMuted(false);
    }
    this.ensureMusicHook();
    this.stopAmbientMusic();
    this.activeGameKey = null;
    const safeStyle = normalizeGameAudioStyle(style, 'calm');
    this.previewOverride = {
      style: safeStyle,
      volume: Math.max(0.05, Math.min(1, volume)),
    };
    this.musicStep = 0;
    this.scheduleMusicLoop(safeStyle);
  }

  public startAmbientMusic(style: GameAudioStyle = 'calm') {
    if (typeof window === 'undefined' || sound.getMuted()) return;
    this.ensureMusicHook();
    this.stopAmbientMusic();
    this.activeGameKey = null;
    this.previewOverride = null;
    this.activeFallbackStyle = normalizeGameAudioStyle(style, 'calm');
    this.musicStep = 0;
    this.scheduleMusicLoop(this.activeFallbackStyle);
  }

  public stopAmbientMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.previewOverride = null;
  }

  public playVictoryFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const peak = this.getCelebrationGain() * 0.55;
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    melody.forEach((freq, i) => {
      setTimeout(() => {
        const c = this.ensureContext();
        if (!c) return;
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      }, i * 95);
    });
  }
}

export const arcadeSfx = new ArcadeSfxService();
