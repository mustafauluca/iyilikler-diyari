/**
 * Pure Audio Volume & Non-Overlap Policy
 *
 * Guarantees:
 * 1. Action & warning game SFX play significantly quieter than Dua/Harf/Guidance voices.
 * 2. Game SFX and Voice/Dua/Harf audio never play at the exact same moment.
 */

export type SoundEffectType =
  | 'dogru'
  | 'yanlis'
  | 'secim'
  | 'gecis'
  | 'asama'
  | 'ders'
  | 'ney'
  | 'ud'
  | 'talaal';

export type AudioChannelKind = 'sfx_ui' | 'sfx_feedback' | 'sfx_celebration' | 'voice';

export interface VolumePolicyConfig {
  /** Action, UI, warning & transition SFX volume (quiet, non-intrusive) */
  sfxVolume: number;
  /** Closing celebration melody (Talâl Bedrü Aleyna) balanced musical level */
  celebrationVolume: number;
  /** Dua, Arabic letters, lesson recordings & TTS guidance (loud & clear) */
  voiceVolume: number;
}

export const DEFAULT_AUDIO_VOLUME_POLICY: VolumePolicyConfig = {
  sfxVolume: 0.22,
  celebrationVolume: 0.48,
  voiceVolume: 1.0,
};

export const AUDIO_VOLUME_POLICY: VolumePolicyConfig = {
  ...DEFAULT_AUDIO_VOLUME_POLICY,
};

function clampUnit(n: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

export function setAudioVolumePolicy(next: Partial<VolumePolicyConfig>): VolumePolicyConfig {
  if (typeof next.sfxVolume === 'number') {
    AUDIO_VOLUME_POLICY.sfxVolume = clampUnit(next.sfxVolume, DEFAULT_AUDIO_VOLUME_POLICY.sfxVolume);
  }
  if (typeof next.celebrationVolume === 'number') {
    AUDIO_VOLUME_POLICY.celebrationVolume = clampUnit(
      next.celebrationVolume,
      DEFAULT_AUDIO_VOLUME_POLICY.celebrationVolume
    );
  }
  if (typeof next.voiceVolume === 'number') {
    AUDIO_VOLUME_POLICY.voiceVolume = clampUnit(
      next.voiceVolume,
      DEFAULT_AUDIO_VOLUME_POLICY.voiceVolume
    );
  }
  return { ...AUDIO_VOLUME_POLICY };
}

export function getAudioVolumePolicy(): VolumePolicyConfig {
  return { ...AUDIO_VOLUME_POLICY };
}

export function classifyEffectChannel(type: SoundEffectType): AudioChannelKind {
  if (type === 'secim' || type === 'gecis') return 'sfx_ui';
  if (type === 'talaal') return 'sfx_celebration';
  return 'sfx_feedback';
}

export function getVolumeForChannel(channel: AudioChannelKind): number {
  switch (channel) {
    case 'sfx_ui':
    case 'sfx_feedback':
      return AUDIO_VOLUME_POLICY.sfxVolume;
    case 'sfx_celebration':
      return AUDIO_VOLUME_POLICY.celebrationVolume;
    case 'voice':
      return AUDIO_VOLUME_POLICY.voiceVolume;
  }
}

export interface AudioTransitionState {
  isSpeechActive: boolean;
  isSfxActive: boolean;
  activeSfxKind: AudioChannelKind | null;
}

export interface AudioTransitionDecision {
  suppress: boolean;
  cancelActiveSpeech: boolean;
  stopActiveSfx: boolean;
  waitPendingSfxBeforeStart: boolean;
}

/**
 * Decides how an incoming audio request interacts with currently active channels
 * so game SFX and Dua/Harf voices never play simultaneously.
 */
export function decideAudioTransition(
  incoming: AudioChannelKind,
  state: AudioTransitionState
): AudioTransitionDecision {
  // Never interrupt or talk over an active Dua / Harf / Voice reading with minor UI SFX
  if (incoming === 'sfx_ui' && state.isSpeechActive) {
    return {
      suppress: true,
      cancelActiveSpeech: false,
      stopActiveSfx: false,
      waitPendingSfxBeforeStart: false,
    };
  }

  // Incoming feedback / celebration / unblocked UI SFX: clear previous voice & SFX cleanly
  if (incoming !== 'voice') {
    return {
      suppress: false,
      cancelActiveSpeech: state.isSpeechActive,
      stopActiveSfx: state.isSfxActive,
      waitPendingSfxBeforeStart: false,
    };
  }

  // Incoming Dua / Harf / Guidance voice:
  // If a short feedback/UI SFX just started (e.g. playEffect('dogru') followed by speakTurkish(...)),
  // wait for that short SFX to finish before starting the voice so they play sequentially without overlap.
  const hasShortSfx =
    state.isSfxActive &&
    (state.activeSfxKind === 'sfx_feedback' || state.activeSfxKind === 'sfx_ui');

  // If a long celebration melody ('talaal') is running, stop it immediately so voice is clear.
  const hasLongCelebration = state.isSfxActive && state.activeSfxKind === 'sfx_celebration';

  return {
    suppress: false,
    cancelActiveSpeech: state.isSpeechActive,
    stopActiveSfx: hasLongCelebration,
    waitPendingSfxBeforeStart: hasShortSfx,
  };
}
