import React, { useState } from 'react';
import { Coffee, Heart, Moon, Droplets, Sun, Unlock, ShieldAlert } from 'lucide-react';

interface BreakModalProps {
  remainingSeconds: number;
  onBypassBreak: () => void;
}

export const BreakModal: React.FC<BreakModalProps> = ({ remainingSeconds, onBypassBreak }) => {
  const [showParentUnlock, setShowParentUnlock] = useState<boolean>(false);
  const [mathAnswer, setMathAnswer] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const handleParentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // 7 + 8 = 15
    if (mathAnswer.trim() === '15') {
      onBypassBreak();
    } else {
      setErrorMsg('Hatalı cevap. Sadece veliler molayı sonlandırabilir.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-gradient-to-b from-indigo-900 via-slate-900 to-indigo-950 text-white w-full max-w-lg rounded-3xl p-8 shadow-2xl border-4 border-indigo-500/50 flex flex-col items-center text-center relative animate-in fade-in zoom-in-95">
        <div className="w-20 h-20 rounded-full bg-indigo-800/80 border-2 border-indigo-400 flex items-center justify-center text-4xl mb-4 shadow-inner">
          <Coffee className="w-10 h-10 text-amber-300" />
        </div>

        <h2 className="text-2xl font-black text-amber-300 mb-1">Gözlerini Dinlendirme Vakti! 🌟</h2>
        <p className="text-xs text-indigo-200 mb-6 max-w-sm">
          30 dakikalık oyun süresi tamamlandı. Sağlıklı bir gelişim için 10 dakika dinlenme ve mola zamanı!
        </p>

        {/* Big Countdown Timer */}
        <div className="bg-indigo-950/80 px-8 py-5 rounded-3xl border-2 border-indigo-500/40 mb-6 shadow-inner">
          <span className="text-5xl font-mono font-black text-emerald-400 tracking-wider">
            {timeFormatted}
          </span>
          <p className="text-[11px] text-indigo-300 mt-1 uppercase font-bold tracking-widest">
            Kalan Dinlenme Süresi
          </p>
        </div>

        {/* Relaxation Recommendations */}
        <div className="grid grid-cols-2 gap-3 w-full mb-6 text-left">
          <div className="bg-indigo-800/40 p-3 rounded-2xl border border-indigo-700/50 flex items-center gap-2.5">
            <Droplets className="w-5 h-5 text-cyan-300 shrink-0" />
            <span className="text-xs text-indigo-100">Bir bardak ılık su iç 💧</span>
          </div>
          <div className="bg-indigo-800/40 p-3 rounded-2xl border border-indigo-700/50 flex items-center gap-2.5">
            <Sun className="w-5 h-5 text-amber-300 shrink-0" />
            <span className="text-xs text-indigo-100">Pencereden uzağa bak 👀</span>
          </div>
          <div className="bg-indigo-800/40 p-3 rounded-2xl border border-indigo-700/50 flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-rose-300 shrink-0" />
            <span className="text-xs text-indigo-100">Anne ve babana sarıl ❤️</span>
          </div>
          <div className="bg-indigo-800/40 p-3 rounded-2xl border border-indigo-700/50 flex items-center gap-2.5">
            <Moon className="w-5 h-5 text-purple-300 shrink-0" />
            <span className="text-xs text-indigo-100">3 kere derin nefes al 🧘</span>
          </div>
        </div>

        {/* Parental Override Option */}
        {!showParentUnlock ? (
          <button
            onClick={() => setShowParentUnlock(true)}
            className="text-[11px] text-indigo-400 hover:text-indigo-200 underline font-semibold transition"
          >
            🔒 Ebeveyn / Öğretmen İzni ile Molayı Bitir
          </button>
        ) : (
          <form onSubmit={handleParentSubmit} className="w-full bg-indigo-950 p-4 rounded-2xl border border-indigo-700 mt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-amber-300 font-bold">Veli Doğrulaması: 7 + 8 = ?</span>
              <button
                type="button"
                onClick={() => setShowParentUnlock(false)}
                className="text-[10px] text-indigo-400 hover:text-indigo-200"
              >
                Kapat ✕
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Cevap"
                value={mathAnswer}
                onChange={(e) => setMathAnswer(e.target.value)}
                className="bg-indigo-900 border border-indigo-600 rounded-xl px-3 py-1.5 text-xs text-white w-full outline-none"
              />
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-1.5 rounded-xl transition shrink-0 cursor-pointer"
              >
                Geç
              </button>
            </div>
            {errorMsg && <p className="text-[10px] text-rose-400 mt-1">{errorMsg}</p>}
          </form>
        )}
      </div>
    </div>
  );
};
