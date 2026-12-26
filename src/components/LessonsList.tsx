import React from 'react';
import { Lesson, GameSessionState } from '../types';
import { storage } from '../services/storageService';
import { CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';

interface LessonsListProps {
  lessons: Lesson[];
  sessionState: GameSessionState;
  onSelectLesson: (lesson: Lesson) => void;
  onGoToGames: () => void;
}

export const LessonsList: React.FC<LessonsListProps> = ({
  lessons,
  sessionState,
  onSelectLesson,
  onGoToGames,
}) => {
  const completedList = storage.getCompletedLessons();

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-5">
      {/* Daily Challenge Banner with Light / Dark / Mushaf support */}
      <div className="portal-hero-banner mushaf-ayah-banner border-2 rounded-3xl p-6 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1B4D3E] dark:bg-[#1A1C20] mushaf:bg-[#12372C] border-2 border-[#D4AF37] flex items-center justify-center text-3xl shadow-inner shrink-0 text-[#D4AF37]">
            ⭐
          </div>
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-[#1B4D3E] dark:text-[#D4AF37] mushaf:text-[#D4AF37]">
              Manevi Yolculuk &amp; Günlük Hedef
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#121316] dark:text-[#F3E5AB] mushaf:text-[#F3E5AB]">
              1 Ders ve 1 Test Tamamla, 30 Dk Oyun Kazan!
            </h2>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-[#4A4338] dark:text-[#D4AF37]/90 mushaf:text-[#D4AF37]/90 font-medium">
              <span className="bg-white/90 dark:bg-[#1A1C20]/80 mushaf:bg-[#12372C]/80 px-2.5 py-1 rounded-lg border border-[#D4AF37]/40">
                Ders:{' '}
                <strong className="text-[#1B4D3E] dark:text-white mushaf:text-white">
                  {sessionState.completedLessonsInSession >= 1 ? '✅ 1/1 Tamam' : '0/1 Bekleniyor'}
                </strong>
              </span>
              <span>·</span>
              <span className="bg-white/90 dark:bg-[#1A1C20]/80 mushaf:bg-[#12372C]/80 px-2.5 py-1 rounded-lg border border-[#D4AF37]/40">
                Test:{' '}
                <strong className="text-[#1B4D3E] dark:text-white mushaf:text-white">
                  {sessionState.completedTestsInSession >= 1 ? '✅ 1/1 Tamam' : '0/1 Bekleniyor'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {sessionState.gameUnlocked ? (
          <button
            onClick={onGoToGames}
            className="bg-[#1B4D3E] hover:bg-[#2D6A53] mushaf:bg-[#D4AF37] mushaf:hover:bg-[#F3E5AB] mushaf:text-[#121316] text-[#F3E5AB] border-2 border-[#D4AF37] font-black text-xs px-6 py-3.5 rounded-2xl shadow-xl transition-all active:scale-95 flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#D4AF37] mushaf:text-[#1B4D3E]" />
            <span>🎮 Oyun Alanına Git (Açıldı)</span>
          </button>
        ) : (
          <div className="bg-[#1B4D3E] dark:bg-[#1A1C20]/90 mushaf:bg-[#12372C]/90 border border-[#D4AF37]/50 px-4 py-2.5 rounded-2xl text-xs text-[#F3E5AB] text-center font-bold shrink-0">
            Oyunlar için bir ders testi tamamla 🔓
          </div>
        )}
      </div>

      {/* Curriculum Grid framed cleanly for Light, Dark & Mushaf themes */}
      <div className="mushaf:mushaf-page-frame mushaf:rounded-3xl mushaf:p-5 sm:mushaf:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-1">
          <h3 className="text-sm font-black portal-text uppercase tracking-wide flex items-center gap-2">
            <span>Elif-Ba'dan Kur'an-ı Kerim'e Eğitim Basamakları ({lessons.length} Ders):</span>
          </h3>
          <span className="text-xs font-bold portal-accent portal-card px-3 py-1 rounded-full border">
            {completedList.length} / {lessons.length} Ders Bitirildi
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {lessons.map((lesson) => {
            const isCompleted = completedList.includes(lesson.slug);

            return (
              <div
                key={lesson.slug}
                onClick={() => onSelectLesson(lesson)}
                className="portal-surface rounded-3xl overflow-hidden shadow-sm hover:shadow-lg border-2 hover:border-[#D4AF37] flex flex-col justify-between transition-all group cursor-pointer active:scale-98 relative"
              >
                {/* Header Preview Banner */}
                <div className="lesson-card-top p-5 relative flex flex-col justify-between h-36 border-b">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black bg-[#1B4D3E] mushaf:bg-[#12372C] text-[#F3E5AB] border border-[#D4AF37]/45 px-2.5 py-0.5 rounded-full shadow-sm">
                      {lesson.sira}. Ders
                    </span>
                    {isCompleted ? (
                      <span className="bg-[#1B4D3E] text-[#D4AF37] border border-[#D4AF37] text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
                        <CheckCircle2 className="w-3 h-3" /> Bitirildi
                      </span>
                    ) : (
                      <span className="text-2xl group-hover:scale-110 transition-transform">
                        {lesson.emoji}
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-base font-black leading-tight text-[#121316] dark:text-[#F3E5AB] mushaf:text-[#F3E5AB] mb-0.5">
                      {lesson.baslik}
                    </h4>
                    <span className="font-arabic text-2xl text-[#1B4D3E] dark:text-[#D4AF37] mushaf:text-[#D4AF37] block" dir="rtl">
                      {lesson.kapak_yazi}
                    </span>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-4 flex-1 flex flex-col justify-between portal-card">
                  <p className="text-xs portal-muted leading-relaxed mb-4 line-clamp-2">
                    {lesson.kisa}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-[#D4AF37]/25">
                    <span className="text-[11px] font-extrabold portal-accent">
                      {lesson.asamalar.length} Aşama
                    </span>
                    <span className="text-xs font-black portal-gold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      <span>Öğren</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
