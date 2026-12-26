import { formatTtsNaturalTurkish, getTurkishPhoneticForArabic } from '../data/arabicPronunciationMap';
import { findAudioCatalogEntryByUrl, AUDIO_CATALOG } from '../data/audioCatalog';
import { customAudioStore } from './customAudioStore';
import { storage } from './storageService';
import {
  AUDIO_VOLUME_POLICY,
  AudioChannelKind,
  SoundEffectType,
  classifyEffectChannel,
  decideAudioTransition,
  getVolumeForChannel,
  setAudioVolumePolicy,
} from './audioPolicy';

/**
 * Sound Service: Non-Overlapping Audio Queue, Web Audio API Synthesizers (Ney, Ud/Kanun, Ilahi),
 * Separate Quiet SFX vs Loud Voice/Dua/Harf Volume Hierarchy,
 * Forced Female Voice (Turkish phonetic TTS for all letters/guidance, MP3 first),
 * Event-Driven True Audio-Visual Synchronization, and Speech Recognition.
 */

const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

class SoundService {
  private voiceAudioElement: HTMLAudioElement;
  private sfxAudioElement: HTMLAudioElement;
  private currentVoiceAbort: (() => void) | null = null;
  private currentSfxAbort: (() => void) | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private activeSfxPromise: Promise<void> | null = null;
  private activeSfxKind: AudioChannelKind | null = null;
  private isSpeechActive: boolean = false;
  private isSfxActive: boolean = false;
  private voiceToken: number = 0;
  private sfxToken: number = 0;
  private isMuted: boolean = false;
  private audioContext: AudioContext | null = null;
  private arabicFemaleVoice: SpeechSynthesisVoice | null = null;
  private turkishFemaleVoice: SpeechSynthesisVoice | null = null;
  private stopAllListeners: Set<() => void> = new Set();

  constructor() {
    this.syncVolumesFromStorage();
    this.voiceAudioElement = new Audio();
    this.voiceAudioElement.volume = AUDIO_VOLUME_POLICY.voiceVolume;
    this.sfxAudioElement = new Audio();
    this.sfxAudioElement.volume = AUDIO_VOLUME_POLICY.sfxVolume;

    if (typeof window !== 'undefined') {
      customAudioStore.init().catch(() => {});
      if ('speechSynthesis' in window) {
        this.initVoices();
        window.speechSynthesis.onvoiceschanged = () => this.initVoices();
      }
    }
  }

  public syncVolumesFromStorage() {
    try {
      const s = storage.getSettings().ses_ayarlari;
      if (s) {
        setAudioVolumePolicy(s);
        if (this.voiceAudioElement) this.voiceAudioElement.volume = AUDIO_VOLUME_POLICY.voiceVolume;
        if (this.sfxAudioElement) this.sfxAudioElement.volume = AUDIO_VOLUME_POLICY.sfxVolume;
      }
    } catch {
      // ignore during SSR/unit tests
    }
  }

  public applyVolumeSettings(vols: Partial<{ voiceVolume: number; sfxVolume: number; celebrationVolume: number }>) {
    const updated = setAudioVolumePolicy(vols);
    this.voiceAudioElement.volume = updated.voiceVolume;
    this.sfxAudioElement.volume = updated.sfxVolume;
  }

  private initVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const voices = window.speechSynthesis.getVoices();

    // Priority for gentle female Arabic voices
    this.arabicFemaleVoice =
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('ar') &&
          (v.name.toLowerCase().includes('laila') ||
            v.name.toLowerCase().includes('salma') ||
            v.name.toLowerCase().includes('maryam') ||
            v.name.toLowerCase().includes('fatima') ||
            v.name.toLowerCase().includes('zeina') ||
            v.name.toLowerCase().includes('female'))
      ) ||
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('ar') &&
          !v.name.toLowerCase().includes('male') &&
          !v.name.toLowerCase().includes('maged') &&
          !v.name.toLowerCase().includes('tarik')
      ) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ||
      null;

    // Priority for gentle female Turkish voices (Yelda, Filiz, Nesrin, Emine, etc.)
    this.turkishFemaleVoice =
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('tr') &&
          (v.name.toLowerCase().includes('yelda') ||
            v.name.toLowerCase().includes('filiz') ||
            v.name.toLowerCase().includes('female') ||
            v.name.toLowerCase().includes('kadın') ||
            v.name.toLowerCase().includes('nesrin') ||
            v.name.toLowerCase().includes('seda') ||
            v.name.toLowerCase().includes('zeynep'))
      ) ||
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('tr') &&
          !v.name.toLowerCase().includes('male') &&
          !v.name.toLowerCase().includes('erkek') &&
          !v.name.toLowerCase().includes('ahmet')
      ) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('tr')) ||
      null;
  }

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  public getAudioState() {
    return {
      isMuted: this.isMuted,
      isSpeechActive: this.isSpeechActive,
      isSfxActive: this.isSfxActive,
      activeSfxKind: this.activeSfxKind,
      sfxVolume: AUDIO_VOLUME_POLICY.sfxVolume,
      celebrationVolume: AUDIO_VOLUME_POLICY.celebrationVolume,
      voiceVolume: AUDIO_VOLUME_POLICY.voiceVolume,
    };
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopAll();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  private stopSfxOnly() {
    this.sfxToken++;
    this.isSfxActive = false;
    this.activeSfxKind = null;
    this.activeSfxPromise = null;

    if (this.currentSfxAbort) {
      const abort = this.currentSfxAbort;
      this.currentSfxAbort = null;
      abort();
    }

    try {
      this.sfxAudioElement.onended = null;
      this.sfxAudioElement.onerror = null;
      this.sfxAudioElement.pause();
      this.sfxAudioElement.removeAttribute('src');
      this.sfxAudioElement.load();
    } catch {
      // ignore
    }

    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    this.activeOscillators = [];
  }

  private stopVoiceOnly() {
    this.isSpeechActive = false;
    if (this.currentVoiceAbort) {
      const abort = this.currentVoiceAbort;
      this.currentVoiceAbort = null;
      abort();
    }

    try {
      this.voiceAudioElement.onended = null;
      this.voiceAudioElement.onerror = null;
      this.voiceAudioElement.onplay = null;
      this.voiceAudioElement.pause();
      this.voiceAudioElement.removeAttribute('src');
      this.voiceAudioElement.load();
    } catch {
      // ignore
    }

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public onStopAll(listener: () => void): () => void {
    this.stopAllListeners.add(listener);
    return () => {
      this.stopAllListeners.delete(listener);
    };
  }

  public stopAll() {
    this.voiceToken++;
    this.stopVoiceOnly();
    this.stopSfxOnly();
    this.stopAllListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore listener errors
      }
    });
  }

  public warmup() {
    try {
      this.voiceAudioElement.volume = AUDIO_VOLUME_POLICY.voiceVolume;
      this.voiceAudioElement.src = SILENT_WAV;
      this.voiceAudioElement.play().catch(() => {});
    } catch {
      // ignore
    }
    try {
      this.sfxAudioElement.volume = AUDIO_VOLUME_POLICY.sfxVolume;
      this.sfxAudioElement.src = SILENT_WAV;
      this.sfxAudioElement.play().catch(() => {});
    } catch {
      // ignore
    }
    try {
      this.getAudioContext();
    } catch {
      // ignore
    }
  }

  /**
   * Coordinates any incoming Dua / Harf / TTS voice with active SFX so they NEVER overlap.
   * Returns false if superseded by a newer voice call or muted.
   */
  private async prepareVoiceTurn(): Promise<number | null> {
    if (this.isMuted) return null;

    const myVoiceToken = ++this.voiceToken;

    // Immediately stop any previous Dua/Harf/TTS so stale speech never lingers
    this.stopVoiceOnly();

    const decision = decideAudioTransition('voice', {
      isSpeechActive: this.isSpeechActive,
      isSfxActive: this.isSfxActive,
      activeSfxKind: this.activeSfxKind,
    });

    if (decision.stopActiveSfx) {
      this.stopSfxOnly();
    }

    if (decision.waitPendingSfxBeforeStart && this.activeSfxPromise) {
      const sfxToAwait = this.activeSfxPromise;
      await Promise.race([
        sfxToAwait,
        new Promise<void>((r) => setTimeout(r, 1500)),
      ]);
      // Ensure no leftover WebAudio oscillator tail overlaps with voice start
      if (this.isSfxActive && this.activeSfxPromise === sfxToAwait) {
        this.stopSfxOnly();
      }
    }

    if (this.isMuted || myVoiceToken !== this.voiceToken) {
      return null;
    }

    return myVoiceToken;
  }

  /**
   * Play a quiet SFX audio file URL via dedicated low-volume channel.
   */
  private playSfxAudioFile(
    url: string,
    sfxSessionToken: number,
    volume: number
  ): Promise<boolean> {
    if (this.isMuted || sfxSessionToken !== this.sfxToken) {
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      let resolved = false;
      const audio = this.sfxAudioElement;

      const finish = (ok: boolean) => {
        if (resolved) return;
        resolved = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.currentSfxAbort === abortFn) {
          this.currentSfxAbort = null;
        }
        clearTimeout(timer);
        resolve(ok);
      };

      const abortFn = () => finish(false);
      this.currentSfxAbort = abortFn;

      // Cap SFX audio length cleanly so voice follow-up is snappy
      const timer = setTimeout(() => {
        try {
          audio.pause();
        } catch {}
        finish(false);
      }, 2200);

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.volume = volume;
      audio.playbackRate = 1.0;
      audio.src = url;

      const playPromise = audio.play();
      if (playPromise && playPromise.catch) {
        playPromise.catch(() => finish(false));
      }
    });
  }

  /**
   * Play a Dua / Harf / Lesson voice audio file URL at full clear volume.
   * Uses sequential turn coordination so it never overlaps with game SFX.
   */
  public async playAudioFile(url: string): Promise<boolean> {
    const myVoiceToken = await this.prepareVoiceTurn();
    if (myVoiceToken === null) return !this.isMuted ? false : true;

    return this.playVoiceFileWithToken(url, myVoiceToken, 1.0);
  }

  private playVoiceFileWithToken(
    url: string,
    myVoiceToken: number,
    speedRate: number,
    onStart?: () => void
  ): Promise<boolean> {
    if (this.isMuted || myVoiceToken !== this.voiceToken) {
      return Promise.resolve(false);
    }

    this.isSpeechActive = true;

    return new Promise((resolve) => {
      let resolved = false;
      const audio = this.voiceAudioElement;

      const finish = (success: boolean) => {
        if (resolved) return;
        resolved = true;
        audio.onended = null;
        audio.onerror = null;
        audio.onplay = null;
        if (this.currentVoiceAbort === abortFn) {
          this.currentVoiceAbort = null;
        }
        if (myVoiceToken === this.voiceToken) {
          this.isSpeechActive = false;
        }
        clearTimeout(timer);
        resolve(success);
      };

      const abortFn = () => finish(false);
      this.currentVoiceAbort = abortFn;

      const timer = setTimeout(() => {
        try {
          audio.pause();
        } catch {}
        finish(false);
      }, 15000);

      audio.onplay = () => {
        if (myVoiceToken === this.voiceToken) {
          onStart?.();
        }
      };
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);

      audio.volume = AUDIO_VOLUME_POLICY.voiceVolume;
      audio.playbackRate = speedRate;
      audio.src = url;

      const playPromise = audio.play();
      if (playPromise && playPromise.catch) {
        playPromise.catch(() => finish(false));
      }
    });
  }

  /**
   * Gentle Female Arabic Speech Synthesis for letters, words, and Quran verses (Full Voice Volume)
   */
  public async speakArabic(text: string, rate: number = 0.85): Promise<boolean> {
    if (this.isMuted || !text || typeof window === 'undefined' || !window.speechSynthesis) {
      return true;
    }

    const myVoiceToken = await this.prepareVoiceTurn();
    if (myVoiceToken === null) return false;

    this.isSpeechActive = true;

    return new Promise((resolve) => {
      let resolved = false;
      const finish = (ok: boolean = true) => {
        if (resolved) return;
        resolved = true;
        if (this.currentVoiceAbort === abortFn) {
          this.currentVoiceAbort = null;
        }
        if (myVoiceToken === this.voiceToken) {
          this.isSpeechActive = false;
        }
        clearTimeout(timeout);
        resolve(ok);
      };

      const abortFn = () => finish(false);
      this.currentVoiceAbort = abortFn;

      const timeout = setTimeout(() => finish(true), Math.max(2500, text.length * 200 + 1500));

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        utterance.rate = rate;
        utterance.pitch = 1.15;
        utterance.volume = AUDIO_VOLUME_POLICY.voiceVolume;
        if (this.arabicFemaleVoice) {
          utterance.voice = this.arabicFemaleVoice;
        }
        utterance.onend = () => finish(true);
        utterance.onerror = () => finish(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        finish(false);
      }
    });
  }

  /**
   * Gentle Female Turkish Speech Synthesis for directions, descriptions, and encouragement (Full Voice Volume)
   */
  public async speakTurkish(text: string, rate: number = 0.9): Promise<boolean> {
    if (this.isMuted || !text || typeof window === 'undefined' || !window.speechSynthesis) {
      return true;
    }

    const myVoiceToken = await this.prepareVoiceTurn();
    if (myVoiceToken === null) return false;

    this.isSpeechActive = true;

    return new Promise((resolve) => {
      let resolved = false;
      const finish = (ok: boolean = true) => {
        if (resolved) return;
        resolved = true;
        if (this.currentVoiceAbort === abortFn) {
          this.currentVoiceAbort = null;
        }
        if (myVoiceToken === this.voiceToken) {
          this.isSpeechActive = false;
        }
        clearTimeout(timeout);
        resolve(ok);
      };

      const abortFn = () => finish(false);
      this.currentVoiceAbort = abortFn;

      const timeout = setTimeout(() => finish(true), Math.max(2500, text.length * 150 + 1500));

      try {
        window.speechSynthesis.cancel();
        const spokenText = formatTtsNaturalTurkish(text) || text;
        const utterance = new SpeechSynthesisUtterance(spokenText);
        utterance.lang = 'tr-TR';
        utterance.rate = rate;
        utterance.pitch = 1.15;
        utterance.volume = AUDIO_VOLUME_POLICY.voiceVolume;
        if (this.turkishFemaleVoice) {
          utterance.voice = this.turkishFemaleVoice;
        }
        utterance.onend = () => finish(true);
        utterance.onerror = () => finish(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        finish(false);
      }
    });
  }

  /**
   * Event-Driven True Audio-Visual Synchronization (Full Voice Volume, Non-Overlapping)
   */
  public async playSynchronizedItem(options: {
    audioUrls?: (string | undefined)[];
    turkceOkunus?: string;
    arapcaYazi?: string;
    speed?: number; // 0.75, 1.0, 1.25
    onStart?: () => void;
    onEnd?: () => void;
  }): Promise<boolean> {
    if (this.isMuted) {
      options.onStart?.();
      return new Promise((r) => {
        setTimeout(() => {
          options.onEnd?.();
          r(true);
        }, 1000);
      });
    }

    const myVoiceToken = await this.prepareVoiceTurn();
    if (myVoiceToken === null) {
      options.onEnd?.();
      return false;
    }

    const speedRate = options.speed || 0.85;

    // 1. Check custom admin-uploaded recording by URL/Catalog match or bundled MP3s
    const candidateUrls = (options.audioUrls || []).filter((u): u is string => Boolean(u));
    await customAudioStore.init();

    const expandedUrls: string[] = [];
    for (const url of candidateUrls) {
      const matchedEntry = findAudioCatalogEntryByUrl(url);
      if (matchedEntry) {
        const customById = customAudioStore.getCustomObjectUrl(matchedEntry.id);
        if (customById) expandedUrls.push(customById);
      }
      const customByPath = customAudioStore.getCustomObjectUrlByPath(url);
      if (customByPath) expandedUrls.push(customByPath);
      expandedUrls.push(url);
    }

    for (const url of expandedUrls) {
      if (myVoiceToken !== this.voiceToken || this.isMuted) {
        options.onEnd?.();
        return false;
      }

      const played = await this.playVoiceFileWithToken(
        url,
        myVoiceToken,
        speedRate,
        options.onStart
      );

      if (played && myVoiceToken === this.voiceToken) {
        options.onEnd?.();
        return true;
      }
    }

    // 2. Fallback to gentle female Turkish TTS with phonetic translation
    if (myVoiceToken !== this.voiceToken || this.isMuted) {
      options.onEnd?.();
      return false;
    }

    const rawPhonetic =
      options.turkceOkunus ||
      (options.arapcaYazi ? getTurkishPhoneticForArabic(options.arapcaYazi) : 'Harf');
    const turkishPhonetic = formatTtsNaturalTurkish(rawPhonetic) || rawPhonetic;

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      options.onStart?.();
      await new Promise<void>((r) => setTimeout(r, 1200));
      options.onEnd?.();
      return true;
    }

    this.isSpeechActive = true;

    return new Promise((resolve) => {
      let isDone = false;
      const finish = (success: boolean) => {
        if (isDone) return;
        isDone = true;
        if (this.currentVoiceAbort === abortFn) {
          this.currentVoiceAbort = null;
        }
        if (myVoiceToken === this.voiceToken) {
          this.isSpeechActive = false;
        }
        clearTimeout(speechTimer);
        options.onEnd?.();
        resolve(success);
      };

      const abortFn = () => finish(false);
      this.currentVoiceAbort = abortFn;

      const speechTimer = setTimeout(
        () => finish(true),
        Math.max(2000, turkishPhonetic.length * 200 + 1000)
      );

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(turkishPhonetic);
        utterance.lang = 'tr-TR';
        utterance.rate = Math.max(0.75, speedRate * 0.94);
        utterance.pitch = 1.12;
        utterance.volume = AUDIO_VOLUME_POLICY.voiceVolume;
        if (this.turkishFemaleVoice) {
          utterance.voice = this.turkishFemaleVoice;
        }

        utterance.onstart = () => {
          if (myVoiceToken === this.voiceToken) {
            options.onStart?.();
          }
        };

        utterance.onend = () => finish(true);
        utterance.onerror = () => finish(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        finish(false);
      }
    });
  }

  /**
   * Main Voice Gateway: Tries custom/audio file first. If not found, uses gentle female Turkish TTS with phonetics.
   */
  public async playVoiceOrTTS(
    audioUrl?: string,
    fallbackText?: string,
    _lang: 'ar' | 'tr' = 'tr'
  ): Promise<boolean> {
    if (this.isMuted) return true;

    if (audioUrl) {
      await customAudioStore.init();
      const matched = findAudioCatalogEntryByUrl(audioUrl);
      const customUrl =
        (matched && customAudioStore.getCustomObjectUrl(matched.id)) ||
        customAudioStore.getCustomObjectUrlByPath(audioUrl);
      if (customUrl) {
        const okCustom = await this.playAudioFile(customUrl);
        if (okCustom) return true;
      }
      const ok = await this.playAudioFile(audioUrl);
      if (ok) return true;
    }

    if (fallbackText) {
      const turkishPhonetic = getTurkishPhoneticForArabic(fallbackText, fallbackText);
      return await this.speakTurkish(turkishPhonetic);
    }

    return true;
  }

  /**
   * Plays a registered cue from AudioCatalog:
   * Priority: 1) Admin-uploaded Custom Audio (IndexedDB/Server) -> 2) Bundled MP3 -> 3) Female Turkish TTS
   */
  public async playVoiceCue(
    cueId: string,
    fallbackTextOverride?: string,
    extraCandidateUrls?: string[]
  ): Promise<boolean> {
    if (this.isMuted) return true;
    await customAudioStore.init();

    const entry = AUDIO_CATALOG.find((e) => e.id === cueId);
    const customUrl = customAudioStore.getCustomObjectUrl(cueId);
    if (customUrl) {
      const ok = await this.playAudioFile(customUrl);
      if (ok) return true;
    }

    const urls = [
      ...(extraCandidateUrls || []),
      ...(entry ? entry.defaultPaths : []),
    ];
    for (const u of urls) {
      const byPath = customAudioStore.getCustomObjectUrlByPath(u);
      if (byPath && (await this.playAudioFile(byPath))) return true;
      if (await this.playAudioFile(u)) return true;
    }

    const text = fallbackTextOverride ?? entry?.ttsFallbackText;
    if (text) {
      const turkishPhonetic = getTurkishPhoneticForArabic(text, text);
      return await this.speakTurkish(turkishPhonetic);
    }
    return true;
  }

  /**
   * Prepares an SFX slot according to the strict non-overlap policy.
   * Returns null if suppressed (e.g. minor click/transition while Dua/Harf is playing).
   */
  private beginSfxSession(channel: AudioChannelKind): {
    sfxToken: number;
    volume: number;
    complete: () => void;
    registerPromise: (p: Promise<void>) => void;
  } | null {
    if (this.isMuted) return null;

    const decision = decideAudioTransition(channel, {
      isSpeechActive: this.isSpeechActive,
      isSfxActive: this.isSfxActive,
      activeSfxKind: this.activeSfxKind,
    });

    if (decision.suppress) {
      return null;
    }

    if (decision.cancelActiveSpeech) {
      this.voiceToken++;
      this.stopVoiceOnly();
    }

    if (decision.stopActiveSfx) {
      this.stopSfxOnly();
    }

    const mySfxToken = ++this.sfxToken;
    this.isSfxActive = true;
    this.activeSfxKind = channel;

    const complete = () => {
      if (mySfxToken === this.sfxToken) {
        this.isSfxActive = false;
        this.activeSfxKind = null;
        this.activeSfxPromise = null;
      }
    };

    const registerPromise = (p: Promise<void>) => {
      if (mySfxToken === this.sfxToken) {
        this.activeSfxPromise = p.finally(complete);
      }
    };

    return {
      sfxToken: mySfxToken,
      volume: getVolumeForChannel(channel),
      complete,
      registerPromise,
    };
  }

  /**
   * Creates a short-lived GainNode capped to the SFX policy volume and tracks oscillators for instant stop.
   */
  private playSynthesizedNotes(
    sfxToken: number,
    volume: number,
    build: (ctx: AudioContext, masterGain: GainNode, now: number, trackOsc: (osc: OscillatorNode) => void) => number
  ): Promise<void> {
    return new Promise((resolve) => {
      if (this.isMuted || sfxToken !== this.sfxToken) {
        resolve();
        return;
      }

      try {
        const ctx = this.getAudioContext();
        const now = ctx.currentTime;
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(volume, now);
        masterGain.connect(ctx.destination);

        const trackOsc = (osc: OscillatorNode) => {
          this.activeOscillators.push(osc);
        };

        const durationSec = Math.max(0.15, build(ctx, masterGain, now, trackOsc));
        const durationMs = Math.ceil(durationSec * 1000) + 40;

        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          if (this.currentSfxAbort === done) {
            this.currentSfxAbort = null;
          }
          resolve();
        };

        this.currentSfxAbort = done;
        const timer = setTimeout(done, durationMs);
      } catch {
        resolve();
      }
    });
  }

  /**
   * Varied, gentle, non-sharp Islamic harmonic transitions between questions (quiet SFX level).
   * Suppressed automatically if Dua/Harf speech is active.
   */
  public async playRandomGentleTransition(): Promise<void> {
    const session = this.beginSfxSession('sfx_ui');
    if (!session) return;

    const p = this.playSynthesizedNotes(
      session.sfxToken,
      session.volume,
      (ctx, masterGain, now, trackOsc) => {
        const types = ['ney_breath', 'kanun_gentle', 'water_crystal', 'nihavend_triad', 'kaaba_breeze'];
        const chosen = types[Math.floor(Math.random() * types.length)];

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.connect(masterGain);

        if (chosen === 'ney_breath') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(493.88, now + 0.35);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.45, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

          osc.connect(gain);
          gain.connect(filter);
          trackOsc(osc);
          osc.start(now);
          osc.stop(now + 0.55);
          return 0.55;
        } else if (chosen === 'kanun_gentle') {
          [523.25, 659.25].forEach((f, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, now + i * 0.14);

            gain.gain.setValueAtTime(0.001, now + i * 0.14);
            gain.gain.linearRampToValueAtTime(0.38, now + i * 0.14 + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.38);

            osc.connect(gain);
            gain.connect(filter);
            trackOsc(osc);
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.42);
          });
          return 0.58;
        } else if (chosen === 'water_crystal') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.12);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.5, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

          osc.connect(gain);
          gain.connect(filter);
          trackOsc(osc);
          osc.start(now);
          osc.stop(now + 0.45);
          return 0.45;
        } else if (chosen === 'nihavend_triad') {
          [293.66, 349.23, 440].forEach((freq) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.22, now + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

            osc.connect(gain);
            gain.connect(filter);
            trackOsc(osc);
            osc.start(now);
            osc.stop(now + 0.65);
          });
          return 0.65;
        } else {
          [587.33, 783.99].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.1);

            gain.gain.setValueAtTime(0.001, now + idx * 0.1);
            gain.gain.linearRampToValueAtTime(0.32, now + idx * 0.1 + 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.45);

            osc.connect(gain);
            gain.connect(filter);
            trackOsc(osc);
            osc.start(now + idx * 0.1);
            osc.stop(now + idx * 0.1 + 0.5);
          });
          return 0.6;
        }
      }
    );

    session.registerPromise(p);
    await p;
  }

  public async playTalaalBedruMelody(): Promise<void> {
    await this.playEffect('talaal');
  }

  /**
   * Game Action, Warning, UI & Celebration Sound Effects.
   * Action/warning SFX play at soft volume (0.22) and serialize strictly ahead of Dua/Harf voices.
   */
  public async playEffect(type: SoundEffectType): Promise<void> {
    if (this.isMuted) return;

    if (type === 'gecis') {
      await this.playRandomGentleTransition();
      return;
    }

    const channel = classifyEffectChannel(type);
    const session = this.beginSfxSession(channel);
    if (!session) return;

    const run = async (): Promise<void> => {
      await customAudioStore.init();
      const customSfxUrl = customAudioStore.getCustomObjectUrl(`efekt:${type}`);
      if (customSfxUrl) {
        const ok = await this.playSfxAudioFile(customSfxUrl, session.sfxToken, session.volume);
        if (ok || session.sfxToken !== this.sfxToken) return;
      }

      const mp3Map: Partial<Record<SoundEffectType, string>> = {
        dogru: 'dersler/ders1_harfler/efekt/dogru_kanun.mp3',
        yanlis: 'dersler/ders1_harfler/efekt/yanlis_ney.mp3',
        asama: 'dersler/ders1_harfler/efekt/asama_ilahi.mp3',
        ders: 'dersler/ders1_harfler/efekt/ders_bitti.mp3',
      };

      const mp3Url = mp3Map[type];
      if (mp3Url) {
        const ok = await this.playSfxAudioFile(mp3Url, session.sfxToken, session.volume);
        if (ok || session.sfxToken !== this.sfxToken) return;
      }

      if (type === 'talaal') {
        const talaalCustom = customAudioStore.getCustomObjectUrl('efekt:talaal');
        if (talaalCustom) {
          const ok = await this.playSfxAudioFile(talaalCustom, session.sfxToken, session.volume);
          if (ok || session.sfxToken !== this.sfxToken) return;
        }
      }

      if (type === 'talaal') {
        await this.playSynthesizedNotes(
          session.sfxToken,
          session.volume,
          (ctx, masterGain, now, trackOsc) => {
            const talaNotes = [
              { f: 293.66, d: 0.4 },
              { f: 392.0, d: 0.4 },
              { f: 392.0, d: 0.4 },
              { f: 440.0, d: 0.4 },
              { f: 493.88, d: 0.6 },
              { f: 440.0, d: 0.4 },
              { f: 392.0, d: 0.4 },
              { f: 392.0, d: 0.8 },
              { f: 392.0, d: 0.4 },
              { f: 440.0, d: 0.4 },
              { f: 493.88, d: 0.4 },
              { f: 587.33, d: 0.6 },
              { f: 523.25, d: 0.4 },
              { f: 493.88, d: 0.4 },
              { f: 440.0, d: 0.8 },
            ];

            let offset = now;
            for (const n of talaNotes) {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              const filter = ctx.createBiquadFilter();

              filter.type = 'lowpass';
              filter.frequency.setValueAtTime(1400, offset);

              osc.type = 'sine';
              osc.frequency.setValueAtTime(n.f, offset);

              gain.gain.setValueAtTime(0.001, offset);
              gain.gain.exponentialRampToValueAtTime(0.55, offset + 0.05);
              gain.gain.exponentialRampToValueAtTime(0.001, offset + n.d);

              osc.connect(filter);
              filter.connect(gain);
              gain.connect(masterGain);

              trackOsc(osc);
              osc.start(offset);
              osc.stop(offset + n.d);
              offset += n.d * 0.95;
            }
            return offset - now + 0.2;
          }
        );
        return;
      }

      const notesMap: Record<string, number[]> = {
        dogru: [523.25, 659.25, 783.99, 1046.5],
        yanlis: [261.63, 220.0],
        secim: [659.25],
        asama: [523.25, 659.25, 783.99, 1046.5],
        ders: [523.25, 659.25, 783.99, 1046.5, 1318.51],
        ney: [440, 466.16, 523.25],
        ud: [220, 293.66, 329.63],
      };

      const notes = notesMap[type] || [440];
      await this.playSynthesizedNotes(
        session.sfxToken,
        session.volume,
        (ctx, masterGain, now, trackOsc) => {
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(masterGain);

            const startAt = now + idx * 0.09;
            osc.frequency.setValueAtTime(freq, startAt);
            osc.type = type === 'yanlis' ? 'triangle' : 'sine';

            gain.gain.setValueAtTime(0.55, startAt);
            gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.24);

            trackOsc(osc);
            osc.start(startAt);
            osc.stop(startAt + 0.27);
          });
          return notes.length * 0.09 + 0.26;
        }
      );
    };

    const p = run();
    session.registerPromise(p);
    await p;
  }

  /**
   * Student Voice Analysis (Web Speech Recognition)
   */
  public analyzeVoice(
    expectedText: string,
    lang: 'ar-SA' | 'tr-TR' = 'ar-SA',
    onStateChange?: (
      state: 'listening' | 'analyzing' | 'matched' | 'unmatched' | 'error',
      transcript?: string,
      score?: number
    ) => void
  ): { stop: () => void } {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (onStateChange) {
        onStateChange('error', 'Tarayıcınız ses tanıma özelliğini desteklemiyor.');
      }
      return { stop: () => {} };
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = lang;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;

      let stopped = false;
      if (onStateChange) onStateChange('listening');

      recognition.onresult = (event: any) => {
        if (stopped) return;
        if (onStateChange) onStateChange('analyzing');

        const results = event.results[0];
        let bestTranscript = '';
        let matched = false;

        const clean = (s: string) =>
          s
            .trim()
            .toLowerCase()
            .replace(/[\u064B-\u065F\u0670]/g, '')
            .replace(/[^\p{L}\p{N}]/gu, '');

        const target = clean(expectedText);

        for (let i = 0; i < results.length; i++) {
          const trans = results[i].transcript;
          if (i === 0) bestTranscript = trans;
          const cleanedTrans = clean(trans);
          if (
            cleanedTrans.includes(target) ||
            target.includes(cleanedTrans) ||
            cleanedTrans === target
          ) {
            matched = true;
            bestTranscript = trans;
            break;
          }
        }

        const score = matched ? 95 : 60;
        if (onStateChange) {
          onStateChange(matched ? 'matched' : 'unmatched', bestTranscript, score);
        }
      };

      recognition.onerror = (e: any) => {
        if (stopped) return;
        if (onStateChange)
          onStateChange(
            'error',
            e.error === 'no-speech'
              ? 'Ses algılanamadı, lütfen tekrar dene.'
              : 'Mikrofon izni gerekli.'
          );
      };

      recognition.onend = () => {};

      recognition.start();

      return {
        stop: () => {
          stopped = true;
          try {
            recognition.stop();
          } catch {}
        },
      };
    } catch {
      if (onStateChange) onStateChange('error', 'Mikrofon başlatılamadı.');
      return { stop: () => {} };
    }
  }
}

export const sound = new SoundService();

