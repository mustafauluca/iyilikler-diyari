import React, { useState } from 'react';
import {
  DEFAULT_INSTALL_CONFIG,
  InstallWizardConfig,
  sanitizeSqliteFilename,
  validateInstallStep,
} from '../engine/installLogic';
import { apiClient, EnvCheckItem } from '../services/apiClient';
import {
  Database,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Clock,
  Rocket,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  HardDrive,
} from 'lucide-react';

interface InstallWizardProps {
  checks: EnvCheckItem[];
  dbEngine: string;
  initialDbFile: string;
  onCompleted: (result: { db_file: string; db_size_bytes: number; user?: string }) => void;
}

const STEP_LABELS = [
  { id: 1, label: '1. Sistem' },
  { id: 2, label: '2. SQLite DB' },
  { id: 3, label: '3. Yönetici' },
  { id: 4, label: '4. Süreler' },
] as const;

export const InstallWizard: React.FC<InstallWizardProps> = ({
  checks,
  dbEngine,
  initialDbFile,
  onCompleted,
}) => {
  const cleanInitialFile = initialDbFile.replace(/^database\//, '') || 'iyilikler_diyari.sqlite';
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [config, setConfig] = useState<InstallWizardConfig>({
    ...DEFAULT_INSTALL_CONFIG,
    dbFilename: cleanInitialFile,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPass, setShowPass] = useState<boolean>(false);
  const [completedInfo, setCompletedInfo] = useState<{
    db_file: string;
    db_size_bytes: number;
    user?: string;
  } | null>(null);

  const allChecksPassed = checks.length === 0 || checks.every((c) => c.passed);
  const filenamePreview = sanitizeSqliteFilename(config.dbFilename);

  const handleNext = () => {
    setSubmitError('');
    if (step === 1) {
      if (!allChecksPassed) {
        setSubmitError('Devam etmeden önce sistem kontrollerinin tümü geçmelidir.');
        return;
      }
      setErrors({});
      setStep(2);
      return;
    }

    if (step === 2 || step === 3) {
      const check = validateInstallStep(step, config);
      if (!check.ok) {
        setErrors(check.errors);
        return;
      }
      setErrors({});
      setStep((step + 1) as 3 | 4);
      return;
    }
  };

  const handleSubmitInstall = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const step4Check = validateInstallStep(4, config);
    if (!step4Check.ok) {
      setErrors(step4Check.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const normalized = sanitizeSqliteFilename(config.dbFilename);
      const res = await apiClient.runInstall({
        ...config,
        dbFilename: normalized.filename,
      });
      const donePayload = {
        db_file: res.db_file,
        db_size_bytes: res.db_size_bytes,
        user: res.user || config.adminUsername,
      };
      setCompletedInfo(donePayload);
      setStep(5);
    } catch (err: any) {
      setSubmitError(err?.message || 'Kurulum tamamlanırken beklenmeyen bir hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-testid="install-wizard"
      className="min-h-screen bg-[#0E0F12] bg-islamic-pattern text-[#FAF7F0] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-2xl bg-[#121316] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#D4AF37]/30">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#1B4D3E] border border-[#D4AF37] flex items-center justify-center text-[#F3E5AB] shadow">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-[#F3E5AB]">
                İyilikler Diyarı — Kurulum Sihirbazı
              </h1>
              <p className="text-xs text-[#D4AF37]/90 font-bold">
                Yerel SQLite Dosya Veritabanı &amp; Yönetici Kurulumu
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#1A1C20] border border-[#D4AF37]/50 text-[11px] font-black text-[#F3E5AB]">
            <HardDrive className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{dbEngine || 'SQLite 3'}</span>
          </span>
        </div>

        {/* Stepper */}
        {step <= 4 && (
          <div className="grid grid-cols-4 gap-2 my-5" role="tablist" aria-label="Kurulum Adımları">
            {STEP_LABELS.map((item) => {
              const isCurrent = step === item.id;
              const isDone = step > item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl px-2 py-2 text-center text-[11px] sm:text-xs font-black border transition ${
                    isCurrent
                      ? 'bg-[#1B4D3E] border-[#D4AF37] text-[#F3E5AB] shadow'
                      : isDone
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#1A1C20] border-slate-800 text-slate-400'
                  }`}
                >
                  {isDone ? `✓ ${item.label}` : item.label}
                </div>
              );
            })}
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="mb-4 bg-rose-950/80 border border-rose-500 text-rose-200 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* STEP 1: System & SQLite Readiness Checks */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-[#1A1C20] rounded-2xl border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h2 className="text-sm font-black text-[#F3E5AB]">
                  1. Sunucu ve SQLite Dosya DB Hazırlık Kontrolü
                </h2>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Platform hiçbir harici veritabanı sunucusuna (MySQL vb.) ihtiyaç duymadan tüm ders,
                öğrenci, duyuru ve takvim verilerini tek bir yerel <strong>.sqlite</strong> dosyasında
                saklar.
              </p>

              <div className="divide-y divide-slate-800">
                {checks.map((chk) => (
                  <div key={chk.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-white">{chk.label}</div>
                      <div className="text-[11px] text-slate-400">{chk.detail}</div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-black ${
                        chk.passed
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                          : 'bg-rose-950/80 text-rose-300 border border-rose-500/40'
                      }`}
                    >
                      {chk.passed ? '✓ Hazır' : '✕ Eksik'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-xs px-6 py-3 rounded-xl shadow transition flex items-center gap-2 cursor-pointer"
              >
                <span>Veritabanı Ayarlarına Geç</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: SQLite Local File DB Config */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="bg-[#1A1C20] rounded-2xl border border-[#D4AF37]/30 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-sm font-black text-[#F3E5AB]">
                  2. Yerel SQLite Dosya Veritabanı Yapılandırması
                </h2>
              </div>

              <div>
                <label htmlFor="wizard-db-filename" className="block text-xs font-bold text-[#F3E5AB] mb-1.5">
                  SQLite Veritabanı Dosya Adı (.sqlite)
                </label>
                <input
                  id="wizard-db-filename"
                  type="text"
                  value={config.dbFilename}
                  onChange={(e) => setConfig((prev) => ({ ...prev, dbFilename: e.target.value }))}
                  placeholder="iyilikler_diyari.sqlite"
                  className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none focus:border-[#D4AF37]"
                />
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Konum önizlemesi:{' '}
                  <code className="text-emerald-300">database/{filenamePreview.filename}</code>
                </p>
                {errors.dbFilename && (
                  <p className="text-xs text-rose-400 font-bold mt-1">{errors.dbFilename}</p>
                )}
              </div>

              <div>
                <label htmlFor="wizard-site-title" className="block text-xs font-bold text-[#F3E5AB] mb-1.5">
                  Platform Başlığı
                </label>
                <input
                  id="wizard-site-title"
                  type="text"
                  value={config.siteTitle}
                  onChange={(e) => setConfig((prev) => ({ ...prev, siteTitle: e.target.value }))}
                  className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                />
                {errors.siteTitle && (
                  <p className="text-xs text-rose-400 font-bold mt-1">{errors.siteTitle}</p>
                )}
              </div>

              <label className="flex items-start gap-2.5 bg-[#121316] p-3 rounded-xl border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.seedSampleData}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, seedSampleData: e.target.checked }))
                  }
                  className="mt-0.5 accent-[#D4AF37]"
                />
                <span className="text-xs text-slate-200 leading-relaxed">
                  <strong>Başlangıç Verilerini Yükle:</strong> Ramazan/Kurban Bayramı takvim kuralları,
                  varsayılan kullanım profilleri ve örnek öğrenci duyurusu otomatik oluşturulsun.
                </span>
              </label>
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="bg-[#1A1C20] hover:bg-[#252830] text-[#D4AF37] border border-[#D4AF37]/40 font-black text-xs px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Geri</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-xs px-6 py-3 rounded-xl shadow flex items-center gap-2 cursor-pointer"
              >
                <span>Yönetici Hesabına Geç</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Admin Account Credentials */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="bg-[#1A1C20] rounded-2xl border border-[#D4AF37]/30 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-sm font-black text-[#F3E5AB]">
                  3. Yönetici Hesabı ve Güvenlik Anahtarı
                </h2>
              </div>
              <p className="text-xs text-slate-300">
                Yönetici şifreniz doğrudan yerel SQLite veritabanına güçlü şifreli özet (hash) olarak
                kaydedilir; açık metin olarak saklanmaz.
              </p>

              <div>
                <label htmlFor="wizard-admin-user" className="block text-xs font-bold text-[#F3E5AB] mb-1.5">
                  Yönetici Kullanıcı Adı
                </label>
                <input
                  id="wizard-admin-user"
                  type="text"
                  value={config.adminUsername}
                  onChange={(e) => setConfig((prev) => ({ ...prev, adminUsername: e.target.value }))}
                  className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                />
                {errors.adminUsername && (
                  <p className="text-xs text-rose-400 font-bold mt-1">{errors.adminUsername}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="wizard-admin-pass" className="block text-xs font-bold text-[#F3E5AB] mb-1.5">
                    Yönetici Şifresi (En az 8 karakter)
                  </label>
                  <div className="relative">
                    <input
                      id="wizard-admin-pass"
                      type={showPass ? 'text' : 'password'}
                      value={config.adminPassword}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, adminPassword: e.target.value }))
                      }
                      placeholder="Şifre belirleyin"
                      className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label={showPass ? 'Şifreyi Gizle' : 'Şifreyi Göster'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#D4AF37] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.adminPassword && (
                    <p className="text-xs text-rose-400 font-bold mt-1">{errors.adminPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="wizard-admin-pass-confirm" className="block text-xs font-bold text-[#F3E5AB] mb-1.5">
                    Şifre Tekrar
                  </label>
                  <input
                    id="wizard-admin-pass-confirm"
                    type={showPass ? 'text' : 'password'}
                    value={config.adminPasswordConfirm}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, adminPasswordConfirm: e.target.value }))
                    }
                    placeholder="Şifreyi doğrulayın"
                    className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                  />
                  {errors.adminPasswordConfirm && (
                    <p className="text-xs text-rose-400 font-bold mt-1">
                      {errors.adminPasswordConfirm}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="bg-[#1A1C20] hover:bg-[#252830] text-[#D4AF37] border border-[#D4AF37]/40 font-black text-xs px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Geri</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-xs px-6 py-3 rounded-xl shadow flex items-center gap-2 cursor-pointer"
              >
                <span>Süre Kurallarına Geç</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Duration Profiles & Bayram Rule */}
        {step === 4 && (
          <form onSubmit={handleSubmitInstall} className="space-y-4">
            <div className="bg-[#1A1C20] rounded-2xl border border-[#D4AF37]/30 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-sm font-black text-[#F3E5AB]">
                  4. Günlük Oyun Süreleri &amp; Bayram Modu
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="wizard-weekday-min" className="block text-xs font-bold text-[#F3E5AB] mb-1">
                    Hafta İçi Oyun (Dk)
                  </label>
                  <input
                    id="wizard-weekday-min"
                    type="number"
                    min={5}
                    max={240}
                    value={config.weekdayPlayMin}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        weekdayPlayMin: Number(e.target.value) || 30,
                      }))
                    }
                    className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-3 py-2 text-sm text-white font-black text-center outline-none"
                  />
                  {errors.weekdayPlayMin && (
                    <p className="text-[11px] text-rose-400 font-bold mt-1">{errors.weekdayPlayMin}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="wizard-weekend-min" className="block text-xs font-bold text-[#F3E5AB] mb-1">
                    Hafta Sonu Oyun (Dk)
                  </label>
                  <input
                    id="wizard-weekend-min"
                    type="number"
                    min={5}
                    max={300}
                    value={config.weekendPlayMin}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        weekendPlayMin: Number(e.target.value) || 60,
                      }))
                    }
                    className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-3 py-2 text-sm text-white font-black text-center outline-none"
                  />
                  {errors.weekendPlayMin && (
                    <p className="text-[11px] text-rose-400 font-bold mt-1">{errors.weekendPlayMin}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="wizard-break-min" className="block text-xs font-bold text-[#F3E5AB] mb-1">
                    Zorunlu Mola (Dk)
                  </label>
                  <input
                    id="wizard-break-min"
                    type="number"
                    min={0}
                    max={60}
                    value={config.breakMin}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        breakMin: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full bg-[#121316] border border-[#D4AF37]/50 rounded-xl px-3 py-2 text-sm text-white font-black text-center outline-none"
                  />
                  {errors.breakMin && (
                    <p className="text-[11px] text-rose-400 font-bold mt-1">{errors.breakMin}</p>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-2.5 bg-[#121316] p-3 rounded-xl border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.bayramTatilModu}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, bayramTatilModu: e.target.checked }))
                  }
                  className="mt-0.5 accent-[#D4AF37]"
                />
                <span className="text-xs text-slate-200 leading-relaxed">
                  <strong>🌙 Bayram &amp; Tatil Modu:</strong> Açık başlatılırsa öğrenciler ders/test
                  çözmeden doğrudan 3D oyunlara erişebilir (Yönetici Panelinden her an değiştirilebilir).
                </span>
              </label>
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="bg-[#1A1C20] hover:bg-[#252830] text-[#D4AF37] border border-[#D4AF37]/40 font-black text-xs px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Geri</span>
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#1B4D3E] hover:bg-[#2D6A53] disabled:opacity-50 text-[#F3E5AB] border-2 border-[#D4AF37] font-black text-xs px-6 py-3 rounded-xl shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <Rocket className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  {isSubmitting ? 'SQLite Veritabanı Oluşturuluyor...' : 'Kurulumu Tamamla ve Başlat'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 5: Completed Summary */}
        {step === 5 && completedInfo && (
          <div className="bg-[#1A1C20] rounded-2xl border border-emerald-500/40 p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-950 border-2 border-emerald-400 flex items-center justify-center mx-auto text-emerald-300">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#F3E5AB]">
                Kurulum Başarıyla Tamamlandı!
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Yerel SQLite veritabanı dosyası oluşturuldu ve yönetici hesabınız güvenle kilitlendi.
              </p>
            </div>

            <div className="bg-[#121316] rounded-xl border border-slate-800 p-4 text-xs text-left space-y-1.5 max-w-md mx-auto">
              <div className="flex justify-between">
                <span className="text-slate-400">Veritabanı Motoru:</span>
                <span className="font-bold text-emerald-300">SQLite 3 (Yerel Dosya)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Dosya Konumu:</span>
                <code className="text-[#F3E5AB]">{completedInfo.db_file}</code>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Boyut:</span>
                <span className="font-bold text-white">
                  {Math.max(1, Math.round((completedInfo.db_size_bytes || 0) / 1024))} KB
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Yönetici:</span>
                <span className="font-bold text-white">{completedInfo.user || config.adminUsername}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onCompleted(completedInfo)}
              className="bg-[#D4AF37] hover:bg-[#F3E5AB] text-[#121316] font-black text-sm px-8 py-3.5 rounded-2xl shadow-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Platforma Geç</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
