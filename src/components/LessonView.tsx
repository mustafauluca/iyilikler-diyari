import React, { useState, useEffect, useRef } from 'react';
import { Lesson, Stage, LessonItem } from '../types';
import { sound } from '../services/soundService';
import { storage } from '../services/storageService';
import { useFullscreen } from '../utils/useFullscreen';
import { VoicePracticeModal } from './VoicePracticeModal';
import {
  Volume2,
  Mic,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  Star,
  Award,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface LessonViewProps {
  lesson: Lesson;
  childName: string;
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
  onTestCompleted: () => void;
}

export const LessonView: React.FC<LessonViewProps> = ({
  lesson,
  childName,
  onBackToMenu,
  onAddStars,
  onTestCompleted,
}) => {
  const [currentScreen, setCurrentScreen] = useState<'stages' | 'preview' | 'test' | 'info_screen' | 'result'>('stages');
  const [selectedStage, setSelectedStage] = useState<Stage | null>(null);

  // Preview State with Pacing & Synchronization Controls
  const [previewReading, setPreviewReading] = useState<boolean>(false);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.85); // Slower, clearer for beginners
  const [isAutoAdvance, setIsAutoAdvance] = useState<boolean>(true);

  // Test State
  const [testQuestions, setTestQuestions] = useState<string[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [currentQuestionOptions, setCurrentQuestionOptions] = useState<LessonItem[]>([]);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [mistakesList, setMistakesList] = useState<string[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [isAnsweringLocked, setIsAnsweringLocked] = useState<boolean>(false);
  const [lastMistakeItem, setLastMistakeItem] = useState<LessonItem | null>(null);
  const [infoContinueReady, setInfoContinueReady] = useState<boolean>(false);

  // Voice Test Modal
  const [voiceModalItem, setVoiceModalItem] = useState<LessonItem | null>(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);

  const lessonContainerRef = useRef<HTMLDivElement | null>(null);
  const { isFullscreen, isPseudoFullscreen, toggleFullscreen } = useFullscreen({
    targetRef: lessonContainerRef,
  });

  useEffect(() => {
    sound.warmup();
  }, []);

  // Helper to calculate exact question count requested:
  // 1. aşama: 8, 2. aşama: 10, 3. aşama: 10, 4. aşama: 15, 5+ aşama: 20
  const getStageQuestionCount = (stageId: string): number => {
    const idx = lesson.asamalar.findIndex((s) => s.id === stageId);
    if (idx === 0) return 8;
    if (idx === 1) return 10;
    if (idx === 2) return 10;
    if (idx === 3) return 15;
    return 20;
  };

  const getItem = (id: string): LessonItem => {
    return lesson.ogeler[id] || { yazi: id, okunus: id };
  };

  // Play a single item with rock-solid event-driven visual highlight
  const playSingleItem = async (item: LessonItem, itemId: string) => {
    const sesRel = item.ses_dosya
      ? item.ses_dosya.startsWith('ses/')
        ? `dersler/${lesson.slug}/${item.ses_dosya}`
        : item.ses_dosya
      : `dersler/${lesson.slug}/ses/${itemId}.mp3`;

    const audioCandidates = [
      sesRel,
      item.ses_dosya,
      `dersler/${lesson.slug}/ses/${item.ses_dosya || itemId + '.mp3'}`,
      `ortak/sesler/${item.ses_dosya || ''}`,
    ];

    await sound.playSynchronizedItem({
      audioUrls: audioCandidates,
      turkceOkunus: item.okunus,
      arapcaYazi: item.yazi,
      speed: playbackSpeed,
      onStart: () => setHighlightedItemId(itemId),
      onEnd: () => setHighlightedItemId(null),
    });
  };

  // Launch Stage Preview with Synchronized Event Audio
  const handleSelectStage = async (stage: Stage) => {
    setSelectedStage(stage);
    setCurrentScreen('preview');
    setPreviewReading(true);
    setHighlightedItemId(null);

    await sound.playRandomGentleTransition();
    await sound.speakTurkish(`${stage.ad}: ${stage.alt_ad}. ${stage.aciklama}`);

    for (const itemId of stage.tanitim || []) {
      const item = getItem(itemId);
      await playSingleItem(item, itemId);

      if (isAutoAdvance) {
        // Pedagogical thinking pause: gives student time to observe and repeat
        await new Promise((r) => setTimeout(r, 700));
      }
    }

    setHighlightedItemId(null);
    setPreviewReading(false);
  };

  const handleReplayAll = async () => {
    if (!selectedStage || previewReading) return;
    setPreviewReading(true);
    for (const itemId of selectedStage.tanitim || []) {
      const item = getItem(itemId);
      await playSingleItem(item, itemId);
      if (isAutoAdvance) {
        await new Promise((r) => setTimeout(r, 700));
      }
    }
    setHighlightedItemId(null);
    setPreviewReading(false);
  };

  // Build Distractors based on group or random pool
  const generateOptions = (stage: Stage, correctId: string): LessonItem[] => {
    const correctItem = { ...getItem(correctId), id: correctId };
    const pool = stage.havuz.filter((id) => id !== correctId);

    let distractors: string[] = [];
    if (correctItem.grup) {
      const sameGroup = pool.filter((id) => getItem(id).grup === correctItem.grup);
      if (sameGroup.length > 0) {
        distractors.push(sameGroup[Math.floor(Math.random() * sameGroup.length)]);
      }
    }

    const shuffledPool = [...pool.filter((id) => !distractors.includes(id))].sort(
      () => 0.5 - Math.random()
    );
    while (distractors.length < 2 && shuffledPool.length > 0) {
      distractors.push(shuffledPool.pop()!);
    }

    const all = [correctItem, ...distractors.map((id) => ({ ...getItem(id), id }))];
    return all.sort(() => 0.5 - Math.random());
  };

  // Start Test with ratioed question count
  const handleStartTest = async () => {
    if (!selectedStage) return;
    const count = getStageQuestionCount(selectedStage.id);
    const shuffledPool = [...selectedStage.havuz].sort(() => 0.5 - Math.random());

    const qList: string[] = [];
    while (qList.length < count) {
      for (const id of shuffledPool) {
        qList.push(id);
        if (qList.length >= count) break;
      }
    }

    setTestQuestions(qList);
    setCurrentQuestionIndex(0);
    setCorrectCount(0);
    setMistakesList([]);
    setStartTime(Date.now());
    setCurrentScreen('test');

    await sound.playRandomGentleTransition();
    await sound.speakTurkish(`${selectedStage.ad} testimiz başlıyor. Birlikte gayret edelim!`);
    loadQuestion(qList[0], selectedStage, 0, qList.length);
  };

  const loadQuestion = async (
    qId: string,
    stage: Stage,
    qIdx: number,
    totalQ: number
  ) => {
    setIsAnsweringLocked(true);
    const opts = generateOptions(stage, qId);
    setCurrentQuestionOptions(opts);

    const item = getItem(qId);

    // Play gentle Islamic harmonic transition without sharp click
    await sound.playRandomGentleTransition();
    await new Promise((r) => setTimeout(r, 200));

    if (stage.tip === 'oku_okunus') {
      if (qIdx === 0 || Math.random() < 0.25) {
        await sound.speakTurkish('Bu kelimeyi dikkatle oku ve doğru okunuşu seç!');
      }
    } else {
      // "dinle bakalım her soruda gelmesin arada bir gelsin"
      if (qIdx === 0) {
        await sound.speakTurkish('Hadi dikkatle dinleyelim!');
      } else if (Math.random() < 0.25) {
        const gentlePrompts = [
          'Şimdi buna kulak verelim...',
          'Bu güzel harfe dikkat et...',
          'Hadi dinleyelim...',
        ];
        const prompt = gentlePrompts[Math.floor(Math.random() * gentlePrompts.length)];
        await sound.speakTurkish(prompt);
      }
      const audioCandidates = [
        item.ses_dosya,
        `dersler/${lesson.slug}/ses/${item.ses_dosya || item.id + '.mp3'}`,
        `ortak/sesler/${item.ses_dosya || ''}`,
      ];
      await sound.playSynchronizedItem({
        audioUrls: audioCandidates,
        turkceOkunus: item.okunus,
        arapcaYazi: item.yazi,
        speed: playbackSpeed,
      });
    }

    setIsAnsweringLocked(false);
  };

  const handlePlayQuestionAudioAgain = async () => {
    if (isAnsweringLocked || !selectedStage) return;
    const qId = testQuestions[currentQuestionIndex];
    const item = getItem(qId);
    const audioCandidates = [
      item.ses_dosya,
      `dersler/${lesson.slug}/ses/${item.ses_dosya || item.id + '.mp3'}`,
      `ortak/sesler/${item.ses_dosya || ''}`,
    ];
    await sound.playSynchronizedItem({
      audioUrls: audioCandidates,
      turkceOkunus: item.okunus,
      arapcaYazi: item.yazi,
      speed: playbackSpeed,
    });
  };

  const handleAnswer = async (selected: LessonItem) => {
    if (isAnsweringLocked || !selectedStage) return;
    setIsAnsweringLocked(true);

    const targetId = testQuestions[currentQuestionIndex];
    const isCorrect = selected.id === targetId || selected.yazi === getItem(targetId).yazi;

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      await sound.playEffect('dogru');
      const praises = ['Harikasın!', 'Bravo sana!', 'Mâşâallah, çok güzel!', 'Aferin, devam et!'];
      const praise = praises[Math.floor(Math.random() * praises.length)];
      await sound.speakTurkish(praise);
      proceedToNextQuestion();
    } else {
      setMistakesList((prev) => [...prev, targetId]);
      const targetItem = getItem(targetId);
      setLastMistakeItem(targetItem);
      setCurrentScreen('info_screen');
      setInfoContinueReady(false);

      await sound.playEffect('yanlis');
      await sound.speakTurkish('Hiç üzülme! Hadi bunu birlikte öğrenelim.');
      await sound.playVoiceOrTTS(targetItem.ses_dosya, targetItem.yazi, 'ar');

      const desc = [
        targetItem.ses,
        targetItem.sekil,
        targetItem.benzer ? 'Dikkat: ' + targetItem.benzer : '',
      ]
        .filter(Boolean)
        .join('. ');

      if (desc) {
        await sound.speakTurkish(desc);
      }
      setInfoContinueReady(true);
    }
  };

  const proceedToNextQuestion = () => {
    if (!selectedStage) return;
    const nextIdx = currentQuestionIndex + 1;
    if (nextIdx < testQuestions.length) {
      setCurrentQuestionIndex(nextIdx);
      loadQuestion(testQuestions[nextIdx], selectedStage, nextIdx, testQuestions.length);
    } else {
      finishTest();
    }
  };

  const handleInfoContinue = async () => {
    await sound.playRandomGentleTransition();
    setCurrentScreen('test');
    proceedToNextQuestion();
  };

  const finishTest = async () => {
    if (!selectedStage) return;
    const total = testQuestions.length;
    const percent = Math.round((correctCount / total) * 100);
    const passed = percent >= 80;
    const duration = Math.round((Date.now() - startTime) / 1000);

    storage.saveScore({
      ad: childName,
      lessonSlug: lesson.slug,
      asamaId: selectedStage.id,
      testNo: 1,
      dogru: correctCount,
      toplam: total,
      yuzde: percent,
      gecti: passed,
      sureSn: duration,
      hatalar: mistakesList,
    });

    if (passed) {
      onAddStars(percent >= 95 ? 15 : 10);
      storage.addStars(percent >= 95 ? 15 : 10);
      storage.markLessonCompleted(lesson.slug);
      onTestCompleted();
    }

    setCurrentScreen('result');
    await sound.playEffect(passed ? 'ders' : 'yanlis');
    await sound.speakTurkish(
      passed
        ? `Tebrikler ${childName}! Testi başarıyla tamamladın! ${total} sorunun ${correctCount} tanesini doğru bildin.`
        : 'Gayretin için tebrikler! Tekrar deneyerek çok daha güzel öğreneceksin.'
    );
  };

  return (
    <div
      ref={lessonContainerRef}
      data-testid="lesson-view-container"
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className={
        isPseudoFullscreen
          ? 'fixed inset-0 z-50 bg-[#121316] overflow-y-auto p-3 sm:p-6 flex flex-col gap-4'
          : 'w-full max-w-4xl mx-auto flex flex-col gap-4'
      }
    >
      {/* Top Header in Kaaba Black & Gold Leaf */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121316] border-2 border-[#D4AF37]/60 rounded-3xl p-3 sm:p-4 shadow-xl text-white">
        <button
          type="button"
          onClick={() => {
            sound.stopAll();
            if (currentScreen === 'stages') {
              onBackToMenu();
            } else {
              setCurrentScreen('stages');
            }
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-[#F3E5AB] bg-[#1B4D3E] hover:bg-[#2D6A53] border border-[#D4AF37]/50 px-3 sm:px-3.5 py-2 rounded-xl transition cursor-pointer active:scale-95 shadow"
        >
          <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
          <span>{currentScreen === 'stages' ? 'Derslere Dön' : 'Aşamalara Dön'}</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl sm:text-2xl">{lesson.emoji}</span>
          <h2 className="text-sm sm:text-base font-black text-[#F3E5AB] tracking-wide truncate">
            {lesson.sira}. Ders: {lesson.baslik}
          </h2>
        </div>

        <div className="flex items-center gap-2 ml-auto sm:ml-0">
          <div className="hidden sm:block text-xs font-extrabold text-[#D4AF37] bg-[#1A1C20] px-3.5 py-1.5 rounded-xl border border-[#D4AF37]/40 shadow-inner">
            Öğrenci: <strong className="text-white">{childName}</strong>
          </div>
          <button
            type="button"
            data-testid="lesson-fullscreen-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            title={isFullscreen ? 'Tam Ekrandan Çık' : 'Dersi Tam Ekran Yap'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-black cursor-pointer transition ${
              isFullscreen
                ? 'bg-[#D4AF37] text-[#121316] border-[#FFF8E7]'
                : 'bg-[#1A1C20] hover:bg-[#252830] text-[#F3E5AB] border-[#D4AF37]/60'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-[#D4AF37]" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Çık' : 'Tam Ekran'}</span>
          </button>
        </div>
      </div>

      {/* SCREEN 1: Stages List */}
      {currentScreen === 'stages' && (
        <div className="portal-surface mushaf-page-frame rounded-3xl p-6 shadow-md border-2 flex flex-col gap-5">
          <div className="border-b border-[#D4AF37]/25 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold portal-accent uppercase tracking-wider">
                Aşama Seçimi & Soru Dağılımı
              </span>
            </div>
            <h3 className="text-lg font-black portal-text mt-0.5">
              Aşamalara Başla (1: 8 soru · 2: 10 soru · 3: 10 soru · 4: 15 soru · 5+: 20 soru)
            </h3>
            <p className="text-xs portal-muted leading-relaxed mt-1">{lesson.kisa}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {lesson.asamalar.map((stg) => {
              const qCount = getStageQuestionCount(stg.id);
              return (
                <button
                  key={stg.id}
                  onClick={() => handleSelectStage(stg)}
                  className="portal-card p-5 rounded-3xl border-2 hover:border-[#D4AF37] text-left transition-all active:scale-98 shadow-sm hover:shadow-md group cursor-pointer relative overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-3xl group-hover:scale-110 transition-transform">{stg.emoji}</span>
                    <span className="text-[11px] font-black bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/40 px-3 py-1 rounded-full shadow-sm">
                      {qCount} Soru
                    </span>
                  </div>
                  <h4 className="text-sm font-black portal-text group-hover:text-[#D4AF37] transition-colors">
                    {stg.ad}: {stg.alt_ad}
                  </h4>
                  <p className="text-xs portal-muted mt-1 line-clamp-2 leading-relaxed">{stg.aciklama}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SCREEN 2: Stage Preview (Tanıtım) */}
      {currentScreen === 'preview' && selectedStage && (
        <div className="portal-surface mushaf-page-frame rounded-3xl p-6 shadow-md border-2 flex flex-col gap-5">
          <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-3">
            <div>
              <span className="text-xs font-bold portal-accent uppercase tracking-wide">
                Ön Dinleme ve Hazırlık
              </span>
              <h3 className="text-lg font-black portal-text">
                {selectedStage.ad}: {selectedStage.alt_ad}
              </h3>
            </div>
            <span className="text-xs font-black bg-[#1B4D3E] text-[#F3E5AB] px-3 py-1 rounded-full border border-[#D4AF37]/40">
              {getStageQuestionCount(selectedStage.id)} Soru
            </span>
          </div>

          {/* Pacing & Pedagogical Controls Bar */}
          <div className="bg-[#1A1C20] border border-[#D4AF37]/40 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#F3E5AB]">⏱️ Anlatım Hızı:</span>
              <div className="flex bg-[#121316] p-1 rounded-xl border border-[#D4AF37]/30 text-xs">
                <button
                  type="button"
                  onClick={() => setPlaybackSpeed(0.75)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    playbackSpeed === 0.75
                      ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Başlangıç seviyesi için yavaş ve net anlatım"
                >
                  0.75x (Yavaş)
                </button>
                <button
                  type="button"
                  onClick={() => setPlaybackSpeed(0.9)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    playbackSpeed === 0.9
                      ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setPlaybackSpeed(1.15)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    playbackSpeed === 1.15
                      ? 'bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37]/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  1.15x
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-200">
                <input
                  type="checkbox"
                  checked={isAutoAdvance}
                  onChange={(e) => setIsAutoAdvance(e.target.checked)}
                  className="rounded text-[#1B4D3E] focus:ring-[#D4AF37]"
                />
                <span>Otomatik İlerle</span>
              </label>

              <button
                type="button"
                onClick={handleReplayAll}
                disabled={previewReading}
                className="bg-[#1B4D3E] hover:bg-[#2D6A53] disabled:opacity-50 text-[#F3E5AB] border border-[#D4AF37]/50 text-xs font-black px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 shadow"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Tekrar Dinle</span>
              </button>
            </div>
          </div>

          {/* Cards to Preview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(selectedStage.tanitim || []).map((id) => {
              const item = getItem(id);
              const isHighlight = highlightedItemId === id;
              return (
                <div
                  key={id}
                  onClick={() => playSingleItem(item, id)}
                  className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer relative overflow-hidden ${
                    isHighlight
                      ? 'bg-[#121316] border-[#D4AF37] scale-105 shadow-xl ring-4 ring-[#D4AF37]/40 text-white'
                      : 'portal-card hover:border-[#D4AF37] hover:scale-102 shadow-sm'
                  }`}
                  title="Tekrar dinlemek için dokun"
                >
                  <span
                    className={`font-arabic text-5xl mb-1.5 leading-none ${
                      isHighlight ? 'text-[#F3E5AB]' : 'portal-text'
                    }`}
                  >
                    {item.yazi}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isHighlight ? 'text-[#D4AF37]' : 'portal-accent'
                    }`}
                  >
                    {item.ad || item.okunus}
                  </span>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setVoiceModalItem(item);
                        setIsVoiceModalOpen(true);
                      }}
                      className="text-[10px] bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] px-2.5 py-0.5 rounded-full font-bold border border-[#D4AF37]/40 flex items-center gap-1 shadow-sm"
                      title="Sesli Okuma Testi"
                    >
                      <Mic className="w-2.5 h-2.5" /> Ses Testi
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D4AF37]/20">
            <button
              onClick={handleStartTest}
              className="bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border-2 border-[#D4AF37] font-black text-sm px-8 py-3.5 rounded-2xl shadow-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Play className="w-4 h-4 fill-current text-[#D4AF37]" />
              <span>▶️ Teste Başla ({getStageQuestionCount(selectedStage.id)} Soru)</span>
            </button>
          </div>
        </div>
      )}

      {/* SCREEN 3: Test Question in Theme-Adaptive Mushaf Aesthetics */}
      {currentScreen === 'test' && selectedStage && (
        <div className="portal-surface mushaf-page-frame rounded-3xl p-6 shadow-md border-2 flex flex-col justify-between min-h-[470px]">
          <div>
            {/* Progress Bar in Ravza Green & Gold */}
            <div className="flex items-center justify-between text-xs font-bold portal-muted mb-2">
              <span>
                Soru {currentQuestionIndex + 1} / {testQuestions.length}
              </span>
              <span className="portal-gold font-black flex items-center gap-1">
                <Star className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" /> Doğru: {correctCount}
              </span>
            </div>
            <div className="w-full portal-card-alt h-3 rounded-full overflow-hidden mb-6 border">
              <div
                className="bg-gradient-to-r from-[#1B4D3E] to-[#D4AF37] h-full rounded-full transition-all duration-300"
                style={{ width: `${((currentQuestionIndex + 1) / testQuestions.length) * 100}%` }}
              />
            </div>

            {/* Question Cue Box (Kaaba Black / Illuminated Header) */}
            <div className="mushaf-ayah-banner bg-[#121316] text-white p-6 rounded-3xl border-2 border-[#D4AF37] text-center mb-6 shadow-xl flex flex-col items-center relative overflow-hidden">
              <span className="text-3xl mb-1 text-[#D4AF37]">
                {selectedStage.tip === 'oku_okunus' ? '👀' : '🎧'}
              </span>
              <h3 className="text-sm font-extrabold text-[#F3E5AB] mb-3">
                {selectedStage.tip === 'oku_okunus'
                  ? 'Aşağıdaki kelimeyi oku ve doğru okunuşu seç:'
                  : 'Ne duydun? Doğru yazıyı seç!'}
              </h3>

              {selectedStage.tip === 'oku_okunus' && (
                <div className="font-arabic text-6xl text-white my-2 tracking-wide leading-relaxed">
                  {getItem(testQuestions[currentQuestionIndex]).yazi}
                </div>
              )}

              <div className="flex gap-2.5 mt-2">
                <button
                  onClick={handlePlayQuestionAudioAgain}
                  disabled={isAnsweringLocked}
                  className="flex items-center gap-1.5 bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] text-xs px-4 py-2 rounded-full font-bold shadow-md border border-[#D4AF37]/50 transition active:scale-95 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-[#D4AF37]" />
                  <span>🔊 Tekrar Dinle</span>
                </button>

                <button
                  onClick={() => {
                    const itm = getItem(testQuestions[currentQuestionIndex]);
                    setVoiceModalItem(itm);
                    setIsVoiceModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 bg-[#B8860B]/20 hover:bg-[#B8860B]/30 text-[#F3E5AB] text-xs px-4 py-2 rounded-full font-bold shadow-md border border-[#D4AF37] transition active:scale-95 cursor-pointer"
                >
                  <Mic className="w-4 h-4 text-[#D4AF37]" />
                  <span>🎙️ Sesinle Sına</span>
                </button>
              </div>
            </div>

            {/* Options Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {currentQuestionOptions.map((opt, i) => {
                const isWordReading = selectedStage.tip === 'oku_okunus';
                return (
                  <button
                    key={i}
                    onClick={() => handleAnswer(opt)}
                    disabled={isAnsweringLocked}
                    className="portal-card p-6 rounded-3xl border-2 hover:border-[#D4AF37] shadow-sm hover:shadow-lg transition-all active:scale-95 flex flex-col items-center justify-center cursor-pointer group"
                  >
                    {isWordReading ? (
                      <span className="text-xl font-black portal-accent group-hover:scale-105 transition-transform">
                        {opt.okunus}
                      </span>
                    ) : (
                      <span className="font-arabic text-6xl portal-text group-hover:scale-110 transition-transform">
                        {opt.yazi}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SCREEN 4: Bilgi Ekranı (When wrong answer) */}
      {currentScreen === 'info_screen' && lastMistakeItem && (
        <div className="portal-surface mushaf-page-frame rounded-3xl p-6 shadow-md border-2 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#1B4D3E] text-[#F3E5AB] border border-[#D4AF37] flex items-center justify-center mb-3 shadow">
            <AlertCircle className="w-8 h-8 text-[#D4AF37]" />
          </div>

          <h3 className="text-lg font-black portal-text mb-1">Hadi Bunu Birlikte Öğrenelim!</h3>
          <p className="text-xs portal-muted mb-4">Yanlış yapmak öğrenmenin en doğal parçasıdır.</p>

          <div className="portal-card w-full max-w-sm p-5 rounded-3xl border-2 mb-6 flex flex-col items-center shadow-inner">
            <span className="font-arabic text-7xl portal-text mb-2 leading-none">
              {lastMistakeItem.yazi}
            </span>
            <span className="text-base font-black portal-accent mb-3">
              {lastMistakeItem.ad || lastMistakeItem.okunus}
            </span>

            <div className="text-xs portal-text space-y-2 text-left w-full">
              {lastMistakeItem.ses && (
                <div className="portal-card-alt p-2.5 rounded-xl border">
                  <strong className="portal-accent">🔊 Sesi:</strong> {lastMistakeItem.ses}
                </div>
              )}
              {lastMistakeItem.sekil && (
                <div className="portal-card-alt p-2.5 rounded-xl border">
                  <strong className="portal-accent">✏️ Şekli:</strong> {lastMistakeItem.sekil}
                </div>
              )}
              {lastMistakeItem.benzer && (
                <div className="portal-card-alt p-2.5 rounded-xl border">
                  <strong className="portal-accent">👀 Dikkat:</strong> {lastMistakeItem.benzer}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleInfoContinue}
            disabled={!infoContinueReady}
            className={`px-8 py-3.5 rounded-2xl font-black text-sm transition-all shadow-md flex items-center gap-2 ${
              infoContinueReady
                ? 'bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border-2 border-[#D4AF37] cursor-pointer active:scale-95'
                : 'bg-slate-600/40 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>{infoContinueReady ? '😊 Anladım, Devam!' : '🔊 Dinle…'}</span>
          </button>
        </div>
      )}

      {/* SCREEN 5: Test Result */}
      {currentScreen === 'result' && (
        <div className="portal-surface mushaf-page-frame rounded-3xl p-8 shadow-md border-2 flex flex-col items-center text-center">
          <div className="text-6xl mb-3">
            {correctCount >= Math.round(testQuestions.length * 0.8) ? '🏆' : '💪'}
          </div>

          <h3 className="text-2xl font-black portal-text mb-1">
            {correctCount >= Math.round(testQuestions.length * 0.8)
              ? 'Tebrikler! Testi Geçtin!'
              : 'Bir Daha Deneyelim!'}
          </h3>

          <p className="text-xs portal-muted mb-6 max-w-sm">
            {testQuestions.length} sorunun {correctCount} tanesini doğru bildin (%
            {Math.round((correctCount / testQuestions.length) * 100)}).
          </p>

          <div className="flex gap-1 text-3xl mb-6">
            {correctCount >= testQuestions.length * 0.95 ? (
              <span>⭐⭐⭐</span>
            ) : correctCount >= testQuestions.length * 0.8 ? (
              <span>⭐⭐☆</span>
            ) : (
              <span>⭐☆☆</span>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleStartTest}
              className="portal-card hover:border-[#D4AF37] portal-text border font-bold text-xs px-5 py-3 rounded-2xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#D4AF37]" />
              <span>Tekrar Dene</span>
            </button>

            <button
              onClick={() => setCurrentScreen('stages')}
              className="bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] border border-[#D4AF37] font-black text-xs px-6 py-3 rounded-2xl shadow-md transition active:scale-95 cursor-pointer"
            >
              📋 Aşamalar Listesine Dön
            </button>
          </div>
        </div>
      )}

      {/* Voice Practice Modal */}
      {voiceModalItem && (
        <VoicePracticeModal
          item={voiceModalItem}
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          onSuccess={() => {
            onAddStars(5);
            setIsVoiceModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
