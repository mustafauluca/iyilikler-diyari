import React, { useState, useEffect } from 'react';
import {
  KioskSettings,
  NativeKioskStatus,
  createKioskSettingsWithPin,
  detectRuntimePlatform,
  evaluatePinLockout,
  getNativeKioskBridge,
  sanitizePhoneNumber,
  verifyParentPin,
} from '../engine/kioskLogic';
import { Lock, Phone, ShieldCheck, Maximize2, Home, Power, KeyRound, AlertTriangle } from 'lucide-react';

interface KioskGateModalProps {
  mode: 'startup' | 'parent_unlock';
  settings: KioskSettings;
  onUnlockSuccess: (action: 'enter_child' | 'open_admin' | 'exit_kiosk' | 'close_app') => void;
  onSetupPin: (next: KioskSettings) => void;
  onCancel?: () => void;
}

export const KioskGateModal: React.FC<KioskGateModalProps> = ({
  mode,
  settings,
  onUnlockSuccess,
  onSetupPin,
  onCancel,
}) => {
  const platform = detectRuntimePlatform();
  const bridge = getNativeKioskBridge();
  const isFirstSetup = !settings.pinSet;

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [customPhone, setCustomPhone] = useState('');
  const [showDialerInput, setShowDialerInput] = useState(false);
  const [nativeStatus, setNativeStatus] = useState<NativeKioskStatus | null>(null);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      if (!bridge) return;
      try {
        const s = await bridge.getPermissionStatus();
        if (active && s) setNativeStatus(s);
      } catch {}
    };
    void loadStatus();
    const t = window.setInterval(() => {
      setNowMs(Date.now());
      void loadStatus();
    }, 1000);
    return () => {
      active = false;
      window.clearInterval(t);
    };
  }, [bridge]);

  const lockout = evaluatePinLockout(failedAttempts, nowMs, lockedUntilMs);

  const handleDigit = (d: string) => {
    if (lockout.isLockedOut) return;
    setError('');
    if (isFirstSetup) {
      if (pin.length < 6) setPin((p) => p + d);
      else if (confirmPin.length < 6) setConfirmPin((p) => p + d);
    } else if (pin.length < 8) {
      setPin((p) => p + d);
    }
  };

  const handleCreatePin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pin !== confirmPin) {
      setError('İki parola alanı birbiriyle eşleşmiyor.');
      return;
    }
    const created = createKioskSettingsWithPin(
      {
        ...settings,
        enabled: true,
        requirePinOnStartup: true,
        lockFullscreen: true,
        blockOtherApps: true,
        autoStartOnBoot: true,
        allowPhoneCalls: true,
      },
      pin
    );
    if (!created.ok || !created.settings) {
      setError(created.error || 'Parola oluşturulamadı.');
      return;
    }
    onSetupPin(created.settings);
    if (bridge) {
      bridge.setAutoStart(created.settings.autoStartOnBoot);
      bridge.setKioskLocked(true);
    }
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    onUnlockSuccess('enter_child');
  };

  const verifyAndRun = (target: 'enter_child' | 'open_admin' | 'exit_kiosk' | 'close_app') => {
    if (lockout.isLockedOut) {
      setError(`Çok fazla hatalı deneme. ${lockout.remainingSeconds} saniye bekleyin.`);
      return;
    }
    if (!verifyParentPin(pin, settings)) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      setPin('');
      if (nextFails >= 5) {
        setLockedUntilMs(Date.now() + 30000);
        setError('5 hatalı deneme yapıldı. Lütfen 30 saniye bekleyin.');
      } else {
        setError(`Ebeveyn parolası hatalı. (${nextFails}/5)`);
      }
      return;
    }
    setFailedAttempts(0);
    setLockedUntilMs(0);
    setError('');
    if (target === 'enter_child') {
      if (settings.lockFullscreen && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      if (bridge) {
        bridge.setKioskLocked(settings.enabled && settings.blockOtherApps);
      }
    } else if (target === 'exit_kiosk') {
      if (bridge) {
        bridge.setKioskLocked(false);
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } else if (target === 'close_app') {
      if (bridge) {
        bridge.setKioskLocked(false);
        bridge.exitApp();
      }
    }
    onUnlockSuccess(target);
  };

  const handleDial = (rawNumber: string) => {
    const clean = sanitizePhoneNumber(rawNumber);
    if (bridge) {
      bridge.openPhoneDialer(clean);
      return;
    }
    window.location.href = `tel:${clean}`;
  };

  const handleRequestPermissions = () => {
    if (bridge) {
      void bridge.requestKioskPermissions();
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#0E1013] text-[#F3E5AB] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Ebeveyn Kiosk Kilidi"
    >
      <div className="w-full max-w-md bg-[#16191F] border-2 border-[#D4AF37]/60 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="text-center space-y-1.5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1B4D3E] border border-[#D4AF37]/60 flex items-center justify-center shadow-lg">
            {isFirstSetup ? (
              <KeyRound className="w-7 h-7 text-[#D4AF37]" />
            ) : (
              <Lock className="w-7 h-7 text-[#D4AF37]" />
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-black text-[#F3E5AB]">
            {isFirstSetup
              ? 'Ebeveyn Kiosk Parolası Oluştur'
              : mode === 'startup'
                ? 'İyilikler Diyarı • Kiosk Kilidi'
                : 'Ebeveyn Doğrulaması'}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isFirstSetup
              ? 'Uygulama tam ekran kiosk olarak açılır, diğer uygulamaları engeller ve telefon aramalarına izin verir. Çıkış ve ayarlar için 4–8 haneli parolanızı belirleyin.'
              : 'Devam etmek, ayarları açmak veya kiosk kilidinden çıkmak için ebeveyn parolasını girin.'}
          </p>
        </div>

        {/* Native Permission Status Strip */}
        {(platform === 'android' || platform === 'windows') && (
          <div className="bg-[#111318] border border-[#D4AF37]/30 rounded-2xl p-3 space-y-2 text-[11px]">
            <div className="flex items-center justify-between font-black text-[#D4AF37]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                {platform === 'android' ? 'Android Kiosk İzinleri' : 'Windows Kiosk Durumu'}
              </span>
              <button
                type="button"
                onClick={handleRequestPermissions}
                className="px-2.5 py-1 rounded-lg bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/40 cursor-pointer"
              >
                İzinleri İste
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-slate-300">
              <span>Tam Ekran: ✅</span>
              <span>Telefon Araması: ✅</span>
              <span>Başlangıçta Aç: {nativeStatus?.autoStartEnabled ? '✅' : '⏳'}</span>
              {platform === 'android' ? (
                <span>Ana Ekran Kilidi: {nativeStatus?.isDefaultHome ? '✅' : 'İzin Gerekli'}</span>
              ) : (
                <span>Uygulama Kilidi: {nativeStatus?.isLocked ? '✅' : 'Hazır'}</span>
              )}
            </div>
            {platform === 'android' && bridge?.openHomeChooser && !nativeStatus?.isDefaultHome && (
              <button
                type="button"
                onClick={() => bridge.openHomeChooser?.()}
                className="w-full py-1.5 rounded-lg bg-[#252830] hover:bg-[#303440] text-[#F3E5AB] font-black border border-[#D4AF37]/35 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Başka Uygulamayı Engelle (Varsayılan Ana Ekran Yap)</span>
              </button>
            )}
          </div>
        )}

        {/* PIN Setup or Entry Form */}
        {isFirstSetup ? (
          <form onSubmit={handleCreatePin} className="space-y-3">
            <div>
              <label className="text-[11px] font-black text-[#D4AF37] block mb-1">
                Yeni Ebeveyn Parolası (4–8 rakam)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Örn: 4829"
                className="w-full text-center tracking-[0.5em] placeholder:tracking-normal placeholder:text-sm text-lg font-black px-3 py-2.5 rounded-xl bg-[#0E1013] border border-[#D4AF37]/50 text-[#F3E5AB] outline-none focus:border-[#D4AF37]"
                autoFocus
              />
            </div>
            <div>
              <label className="text-[11px] font-black text-[#D4AF37] block mb-1">
                Parolayı Tekrar Girin
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Parola tekrar"
                className="w-full text-center tracking-[0.5em] placeholder:tracking-normal placeholder:text-sm text-lg font-black px-3 py-2.5 rounded-xl bg-[#0E1013] border border-[#D4AF37]/50 text-[#F3E5AB] outline-none focus:border-[#D4AF37]"
              />
            </div>
            {error && (
              <p className="text-xs text-rose-400 font-bold flex items-center gap-1 justify-center">
                <AlertTriangle className="w-3.5 h-3.5" /> {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] text-sm font-black cursor-pointer"
            >
              Parolayı Kaydet ve Tam Ekran Başlat
            </button>
            {platform === 'web' && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full py-2 rounded-xl bg-[#1A1C20] text-slate-300 text-xs font-bold cursor-pointer"
              >
                Şimdi Değil
              </button>
            )}
          </form>
        ) : (
          <div className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  verifyAndRun(mode === 'startup' ? 'enter_child' : 'exit_kiosk');
                }
              }}
              placeholder="••••"
              disabled={lockout.isLockedOut}
              className="w-full text-center tracking-[0.6em] text-2xl font-black px-3 py-2.5 rounded-xl bg-[#0E1013] border border-[#D4AF37]/55 text-[#F3E5AB] outline-none focus:border-[#D4AF37]"
              autoFocus
            />

            {/* Compact Touch Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="py-2.5 rounded-xl bg-[#20242C] hover:bg-[#2B303A] text-[#F3E5AB] text-base font-black border border-slate-700 cursor-pointer active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPin('')}
                className="py-2.5 rounded-xl bg-[#20242C] text-slate-300 text-xs font-black border border-slate-700 cursor-pointer"
              >
                Temizle
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="py-2.5 rounded-xl bg-[#20242C] hover:bg-[#2B303A] text-[#F3E5AB] text-base font-black border border-slate-700 cursor-pointer active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPin((p) => p.slice(0, -1))}
                className="py-2.5 rounded-xl bg-[#20242C] text-slate-300 text-xs font-black border border-slate-700 cursor-pointer"
              >
                Sil
              </button>
            </div>

            {error && (
              <p className="text-xs text-rose-400 font-bold text-center">{error}</p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="kiosk-enter-child-btn"
                onClick={() => verifyAndRun('enter_child')}
                className="py-2.5 px-3 rounded-xl bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{mode === 'startup' ? 'Uygulamayı Başlat' : 'Kilitte Kal'}</span>
              </button>
              <button
                type="button"
                data-testid="kiosk-exit-btn"
                onClick={() => verifyAndRun('exit_kiosk')}
                className="py-2.5 px-3 rounded-xl bg-[#2A2218] hover:bg-[#3A2E20] text-[#F3E5AB] border border-[#D4AF37]/50 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Kilitten Çık</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => verifyAndRun('open_admin')}
                className="flex-1 py-2 px-3 rounded-xl bg-[#1A1C20] hover:bg-[#252830] text-[#D4AF37] border border-[#D4AF37]/35 text-[11px] font-black cursor-pointer"
              >
                Yönetici Ayarlarını Aç
              </button>
              {bridge && (
                <button
                  type="button"
                  onClick={() => verifyAndRun('close_app')}
                  className="py-2 px-3 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-500/40 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>Kapat</span>
                </button>
              )}
              {onCancel && mode !== 'startup' && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="py-2 px-3 rounded-xl bg-[#1A1C20] text-slate-300 text-[11px] font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
              )}
            </div>
          </div>
        )}

        {/* Phone Calls Always Allowed */}
        {settings.allowPhoneCalls !== false && (
          <div className="pt-3 border-t border-[#D4AF37]/25 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="kiosk-call-emergency-btn"
                onClick={() => handleDial(settings.emergencyPhone || '112')}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>Acil Ara ({settings.emergencyPhone || '112'})</span>
              </button>
              <button
                type="button"
                data-testid="kiosk-open-dialer-btn"
                onClick={() => {
                  if (bridge) {
                    bridge.openPhoneDialer('');
                  } else {
                    setShowDialerInput((v) => !v);
                  }
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#1A1C20] hover:bg-[#252830] text-[#F3E5AB] border border-[#D4AF37]/40 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-4 h-4 text-[#D4AF37]" />
                <span>Telefon Çevirici</span>
              </button>
            </div>
            {showDialerInput && (
              <div className="flex gap-2">
                <input
                  type="tel"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(sanitizePhoneNumber(e.target.value))}
                  placeholder="Telefon numarası"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#0E1013] border border-[#D4AF37]/40 text-[#F3E5AB] text-xs font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleDial(customPhone)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-black cursor-pointer"
                >
                  Ara
                </button>
              </div>
            )}
            <p className="text-[10px] text-slate-400 text-center">
              Kiosk modu açıkken dahi telefon aramaları ve acil çağrılar her zaman serbesttir.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
