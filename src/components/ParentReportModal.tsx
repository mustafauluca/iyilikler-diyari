import React from 'react';
import { storage } from '../services/storageService';
import { X, BarChart3, AlertTriangle } from 'lucide-react';

interface ParentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  childName: string;
}

export const ParentReportModal: React.FC<ParentReportModalProps> = ({
  isOpen,
  onClose,
  childName,
}) => {
  if (!isOpen) return null;

  const history = storage.getScoreHistory();
  const mistakes = storage.getMistakes();

  const totalTests = history.length;
  const passedTests = history.filter((h) => h.gecti).length;
  const avgScore = totalTests > 0 ? Math.round(history.reduce((a, b) => a + b.yuzde, 0) / totalTests) : 0;
  const totalSeconds = history.reduce((a, b) => a + (b.sureSn || 0), 0);
  const totalMinutes = Math.round(totalSeconds / 60);

  const sortedMistakes = Object.entries(mistakes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="portal-surface mushaf-page-frame w-full max-w-2xl max-h-[85vh] rounded-3xl p-6 shadow-2xl border-2 flex flex-col overflow-hidden relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#D4AF37]/25">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1B4D3E] border border-[#D4AF37]/60 flex items-center justify-center text-[#D4AF37]">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black portal-text">Ebeveyn &amp; Öğretmen Rapor Paneli</h2>
              <p className="text-xs portal-muted">
                Öğrenci: <strong>{childName}</strong> · Detaylı Öğrenme Karnesi
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#D4AF37]/15 portal-muted hover:text-[#D4AF37] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="portal-card p-3 rounded-2xl border text-center">
              <span className="text-[10px] font-bold portal-accent uppercase">Toplam Test</span>
              <p className="text-xl font-black portal-text mt-0.5">{totalTests}</p>
            </div>
            <div className="portal-card p-3 rounded-2xl border text-center">
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Başarı Oranı</span>
              <p className="text-xl font-black portal-text mt-0.5">%{avgScore}</p>
            </div>
            <div className="portal-card p-3 rounded-2xl border text-center">
              <span className="text-[10px] font-bold portal-gold uppercase">Geçilen Test</span>
              <p className="text-xl font-black portal-text mt-0.5">{passedTests}</p>
            </div>
            <div className="portal-card p-3 rounded-2xl border text-center">
              <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase">Ders Süresi</span>
              <p className="text-xl font-black portal-text mt-0.5">{totalMinutes} dk</p>
            </div>
          </div>

          {/* Mistakes Analysis */}
          <div className="portal-card-alt p-4 rounded-2xl border">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <h4 className="text-xs font-bold portal-text uppercase">
                En Çok Karıştırılan ve Dikkat Edilmesi Gereken Harfler:
              </h4>
            </div>

            {sortedMistakes.length === 0 ? (
              <p className="text-xs portal-muted italic">
                Harika! Henüz kaydedilmiş belirgin bir harf karıştırma hatası yok.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sortedMistakes.map(([harfId, count]) => (
                  <span
                    key={harfId}
                    className="portal-card border text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Harf: <strong>{harfId}</strong></span>
                    <span className="bg-rose-500/20 text-rose-600 dark:text-rose-300 text-[10px] px-1.5 py-0.5 rounded-full font-black">
                      {count} kez
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-bold portal-muted uppercase tracking-wide mb-2">
              Son Test Sonuçları (Son {history.length}):
            </h4>
            {history.length === 0 ? (
              <p className="text-xs portal-muted italic py-4 text-center">Henüz çözülmüş test bulunmuyor.</p>
            ) : (
              <div className="portal-card border rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="portal-card-alt portal-muted font-bold border-b border-[#D4AF37]/25">
                    <tr>
                      <th className="py-2.5 px-3">Tarih</th>
                      <th className="py-2.5 px-3">Ders</th>
                      <th className="py-2.5 px-3">Aşama</th>
                      <th className="py-2.5 px-3">Doğru / Toplam</th>
                      <th className="py-2.5 px-3">Yüzde</th>
                      <th className="py-2.5 px-3">Sonuç</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/15">
                    {history.slice(0, 15).map((row) => (
                      <tr key={row.id} className="hover:bg-[#D4AF37]/5">
                        <td className="py-2 px-3 portal-muted">{row.tarih}</td>
                        <td className="py-2 px-3 font-semibold portal-text">{row.lessonSlug}</td>
                        <td className="py-2 px-3 portal-muted">{row.asamaId}</td>
                        <td className="py-2 px-3 font-mono portal-text">
                          {row.dogru} / {row.toplam}
                        </td>
                        <td className="py-2 px-3 font-bold portal-text">%{row.yuzde}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              row.gecti
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {row.gecti ? '✅ Geçti' : '❌ Kaldı'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#D4AF37]/25 flex items-center justify-between text-xs portal-muted">
          <span>İyilikler Diyarı Ebeveyn Takip Sistemi</span>
          <button
            onClick={onClose}
            className="bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-bold text-xs px-5 py-2 rounded-xl transition cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
