export interface KioskSettings {
  enabled: boolean;
  pinSet: boolean;
  pinSalt: string;
  pinHash: string;
  requirePinOnStartup: boolean;
  lockFullscreen: boolean;
  blockOtherApps: boolean;
  autoStartOnBoot: boolean;
  allowPhoneCalls: boolean;
  emergencyPhone: string;
}

export interface NativeKioskStatus {
  platform: 'web' | 'android' | 'windows';
  isLocked: boolean;
  autoStartSupported: boolean;
  autoStartEnabled: boolean;
  overlayGranted: boolean;
  isDefaultHome: boolean;
  screenPinningActive: boolean;
  phoneCallsAvailable: boolean;
}

export interface KioskBridge {
  platform: 'android' | 'windows';
  getPermissionStatus(): Promise<NativeKioskStatus> | NativeKioskStatus;
  requestKioskPermissions(): Promise<NativeKioskStatus> | void;
  setKioskLocked(locked: boolean): void;
  setAutoStart(enabled: boolean): void;
  openPhoneDialer(number?: string): void;
  openHomeChooser?(): void;
  exitApp(): void;
}

export const DEFAULT_KIOSK_SETTINGS: KioskSettings = {
  enabled: false,
  pinSet: false,
  pinSalt: '',
  pinHash: '',
  requirePinOnStartup: true,
  lockFullscreen: true,
  blockOtherApps: true,
  autoStartOnBoot: true,
  allowPhoneCalls: true,
  emergencyPhone: '112',
};

export const KIOSK_MAX_FAILED_ATTEMPTS = 5;
export const KIOSK_LOCKOUT_SECONDS = 30;

// Pure-JS compact SHA-256 fallback so PIN hashing works even in legacy Android 5 WebView
// or non-secure http:// contexts where crypto.subtle is unavailable.
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rrot(v: number, bits: number): number {
  return (v >>> bits) | (v << (32 - bits));
}

function utf8Bytes(input: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < input.length; i++) {
    let code = input.charCodeAt(i);
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(++i);
      code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return out;
}

export function sha256HexSync(input: string): string {
  const bytes = utf8Bytes(input);
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  bytes.push(
    (highBits >>> 24) & 0xff,
    (highBits >>> 16) & 0xff,
    (highBits >>> 8) & 0xff,
    highBits & 0xff,
    (lowBits >>> 24) & 0xff,
    (lowBits >>> 16) & 0xff,
    (lowBits >>> 8) & 0xff,
    lowBits & 0xff
  );

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      const o = i + t * 4;
      w[t] = ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rrot(w[t - 15], 7) ^ rrot(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rrot(w[t - 2], 17) ^ rrot(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let t = 0; t < 64; t++) {
      const S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
      const S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function validateParentPinFormat(pin: string): { valid: boolean; error?: string } {
  const clean = (pin || '').trim();
  if (!/^\d{4,8}$/.test(clean)) {
    return {
      valid: false,
      error: 'Ebeveyn parolası yalnızca rakamlardan oluşmalı ve 4 ila 8 haneli olmalıdır.',
    };
  }
  return { valid: true };
}

export function generatePinSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 12)}`;
}

export function hashParentPin(pin: string, salt: string): string {
  // Multi-round salted SHA-256 stretching (fast enough on Android 5, avoids plaintext storage)
  let digest = sha256HexSync(`iyilikler-kiosk:${salt}:${pin.trim()}`);
  for (let i = 0; i < 12; i++) {
    digest = sha256HexSync(`${digest}:${salt}:${i}`);
  }
  return digest;
}

export function verifyParentPin(pin: string, settings: Pick<KioskSettings, 'pinSet' | 'pinSalt' | 'pinHash'>): boolean {
  if (!settings.pinSet || !settings.pinSalt || !settings.pinHash) return false;
  if (!validateParentPinFormat(pin).valid) return false;
  const candidate = hashParentPin(pin, settings.pinSalt);
  if (candidate.length !== settings.pinHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ settings.pinHash.charCodeAt(i);
  }
  return diff === 0;
}

export function createKioskSettingsWithPin(
  base: KioskSettings,
  newPin: string
): { ok: boolean; settings?: KioskSettings; error?: string } {
  const check = validateParentPinFormat(newPin);
  if (!check.valid) return { ok: false, error: check.error };
  const salt = generatePinSalt();
  const hash = hashParentPin(newPin, salt);
  return {
    ok: true,
    settings: {
      ...base,
      pinSet: true,
      pinSalt: salt,
      pinHash: hash,
    },
  };
}

export function sanitizePhoneNumber(raw: string): string {
  return String(raw || '')
    .replace(/[^\d+*#]/g, '')
    .slice(0, 20);
}

export function isAllowedPhoneUri(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed.toLowerCase().startsWith('tel:')) return false;
  const num = trimmed.slice(4);
  return /^[0-9+*#\-()\s]{2,24}$/.test(num);
}

export function normalizeKioskSettings(raw: unknown): KioskSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_KIOSK_SETTINGS };
  }
  const src = raw as Partial<KioskSettings>;
  const pinSalt = typeof src.pinSalt === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(src.pinSalt) ? src.pinSalt : '';
  const pinHash = typeof src.pinHash === 'string' && /^[a-f0-9]{64}$/i.test(src.pinHash) ? src.pinHash.toLowerCase() : '';
  const pinSet = Boolean(src.pinSet && pinSalt && pinHash);
  const cleanEmergency = sanitizePhoneNumber(src.emergencyPhone || '112') || '112';

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : false,
    pinSet,
    pinSalt: pinSet ? pinSalt : '',
    pinHash: pinSet ? pinHash : '',
    requirePinOnStartup: typeof src.requirePinOnStartup === 'boolean' ? src.requirePinOnStartup : true,
    lockFullscreen: typeof src.lockFullscreen === 'boolean' ? src.lockFullscreen : true,
    blockOtherApps: typeof src.blockOtherApps === 'boolean' ? src.blockOtherApps : true,
    autoStartOnBoot: typeof src.autoStartOnBoot === 'boolean' ? src.autoStartOnBoot : true,
    allowPhoneCalls: typeof src.allowPhoneCalls === 'boolean' ? src.allowPhoneCalls : true,
    emergencyPhone: cleanEmergency,
  };
}

export function evaluatePinLockout(failedAttempts: number, nowMs: number, lockedUntilMs: number): {
  isLockedOut: boolean;
  remainingSeconds: number;
} {
  if (lockedUntilMs > nowMs) {
    return {
      isLockedOut: true,
      remainingSeconds: Math.ceil((lockedUntilMs - nowMs) / 1000),
    };
  }
  if (failedAttempts >= KIOSK_MAX_FAILED_ATTEMPTS && lockedUntilMs === 0) {
    return {
      isLockedOut: true,
      remainingSeconds: KIOSK_LOCKOUT_SECONDS,
    };
  }
  return { isLockedOut: false, remainingSeconds: 0 };
}

export function detectRuntimePlatform(): 'android' | 'windows' | 'web' {
  if (typeof window === 'undefined') return 'web';
  const w = window as any;
  if (w.IyiliklerNativeKiosk && typeof w.IyiliklerNativeKiosk.setKioskLocked === 'function') {
    return 'android';
  }
  if (w.iyiliklerDesktop && typeof w.iyiliklerDesktop.setKioskLocked === 'function') {
    return 'windows';
  }
  return 'web';
}

export function getNativeKioskBridge(): KioskBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  if (w.IyiliklerNativeKiosk && typeof w.IyiliklerNativeKiosk.setKioskLocked === 'function') {
    const n = w.IyiliklerNativeKiosk;
    return {
      platform: 'android',
      getPermissionStatus: () => {
        try {
          const raw = n.getPermissionStatusJson?.();
          if (typeof raw === 'string') return JSON.parse(raw) as NativeKioskStatus;
        } catch {}
        return {
          platform: 'android',
          isLocked: Boolean(n.isKioskLocked?.()),
          autoStartSupported: true,
          autoStartEnabled: true,
          overlayGranted: false,
          isDefaultHome: false,
          screenPinningActive: false,
          phoneCallsAvailable: true,
        };
      },
      requestKioskPermissions: () => {
        n.requestKioskPermissions?.();
      },
      setKioskLocked: (locked: boolean) => {
        n.setKioskLocked?.(Boolean(locked));
      },
      setAutoStart: (enabled: boolean) => {
        n.setAutoStartEnabled?.(Boolean(enabled));
      },
      openPhoneDialer: (number?: string) => {
        n.openPhoneDialer?.(sanitizePhoneNumber(number || ''));
      },
      openHomeChooser: () => {
        n.openHomeChooser?.();
      },
      exitApp: () => {
        n.exitApp?.();
      },
    };
  }
  if (w.iyiliklerDesktop && typeof w.iyiliklerDesktop.setKioskLocked === 'function') {
    const d = w.iyiliklerDesktop;
    return {
      platform: 'windows',
      getPermissionStatus: () => d.getPermissionStatus(),
      requestKioskPermissions: () => d.requestKioskPermissions(),
      setKioskLocked: (locked: boolean) => d.setKioskLocked(Boolean(locked)),
      setAutoStart: (enabled: boolean) => d.setAutoStart(Boolean(enabled)),
      openPhoneDialer: (number?: string) => d.openPhoneDialer?.(sanitizePhoneNumber(number || '')),
      exitApp: () => d.exitApp?.(),
    };
  }
  return null;
}

export function shouldPromptKioskOnStartup(
  settings: KioskSettings,
  platform: 'android' | 'windows' | 'web'
): boolean {
  if (settings.enabled && settings.requirePinOnStartup) {
    return true;
  }
  // On installed native Android/Windows kiosk builds, prompt parent to configure PIN on first run
  if ((platform === 'android' || platform === 'windows') && !settings.pinSet && settings.requirePinOnStartup) {
    return true;
  }
  return false;
}
