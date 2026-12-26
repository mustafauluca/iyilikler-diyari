import React, { useState, useEffect } from 'react';
import { sound } from '../services/soundService';
import { storage } from '../services/storageService';
import { LessonItem } from '../types';
import { Mic, MicOff, Volume2, Sparkles, X, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface VoicePracticeModalProps {
  item: LessonItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const VoicePracticeModal: React.FC<VoicePracticeModalProps> = ({
  item,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [status, setStatus] = useState<'idle' | 'listening' | 'analyzing' | 'matched' | 'unmatched' | 'error'>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [score, setScore] = useState<number>(0);
  const [recognitionHandle, setRecognitionHandle] = useState<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (isOpen) {
      sound.warmup();
      setStatus('idle');
      setTranscript('');
      setScore(0);
    } else {
      stopListening();
    }
    return () => {
      stopListening();
    };
  }, [isOpen]);

  const stopListening = () => {
    if (recognitionHandle) {
      recognitionHandle.stop();
      setRecognitionHandle(null);
    }
  };

  const startListening = async () => {
    sound.warmup();
    stopListening();
    setStatus('listening');
    setTranscript('');

    const targetText = item.yazi || item.okunus;

    const handle = sound.analyzeVoice(
      targetText,
      'ar-SA',
      async (newState, trans, sc) => {
        setStatus(newState);
        if (trans) setTranscript(trans);
        if (sc) setScore(sc);

        if (newState === 'matched') {
          await sound.playEffect('dogru');
          await sound.speakTurkish('Mâşâallah! Telaffuzun çok güzel! Doğru okudun.');
          onSuccess();
          storage.addStars(4);
        } else if (newState === 'unmatched') {
          await sound.playEffect('yanlis');
          await sound.speakTurkish('Biraz daha gayret! Harfi tekrar dinleyip yeniden dene.');
        }
      }
    );

    setRecognitionHandle(handle);
  };

  const handleListenReference = async () => {
    await sound.playVoiceOrTTS(item.ses_dosya, item.yazi, 'ar');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="portal-surface mushaf-page-frame w-full max-w-md rounded-3xl p-6 shadow-2xl border-2 flex flex-col items-center text-center relative">
        <button
          onClick={() => {
            stopListening();
            onClose();
          }}
          className="absolute top-4 right-4 portal-muted hover:text-[#D4AF37] p-1 rounded-full hover:bg-[#D4AF37]/15 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl">🎙️</span>
          <h2 className="text-lg font-black portal-text">Sesli Okuma ve Telaffuz Testi</h2>
        </div>
        <p className="text-xs portal-muted mb-4">
          Mikrofon düğmesine bas, harfi oku ve telaffuzunu test et!
        </p>

        {/* Big Letter Card */}
        <div className="portal-card w-full p-6 rounded-3xl border-2 mb-4 shadow-inner flex flex-col items-center justify-center">
          <span className="font-arabic text-7xl portal-text mb-2 leading-none">
            {item.yazi}
          </span>
          <span className="text-sm font-extrabold portal-accent">{item.ad || item.okunus}</span>

          <button
            onClick={handleListenReference}
            className="mt-3 flex items-center gap-1.5 bg-[#1B4D3E] hover:bg-[#2D6A53] text-[#F3E5AB] text-xs px-3.5 py-1.5 rounded-full font-bold shadow-sm border border-[#D4AF37]/60 transition cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[#D4AF37]" />
            <span>Doğru Okunuşu Dinle</span>
          </button>
        </div>

        {/* Status and Feedback Box */}
        <div className="w-full min-h-[70px] mb-4 flex flex-col items-center justify-center">
          {status === 'idle' && (
            <p className="text-xs portal-muted font-medium">
              Aşağıdaki mikrofona basarak konuşmaya başla.
            </p>
          )}

          {status === 'listening' && (
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs font-black portal-accent">Seni Dinliyorum... Şimdi Oku! 🎧</span>
              <div className="flex gap-1 items-center mt-1">
                <span className="w-2 h-4 bg-[#1B4D3E] rounded-full animate-bounce"></span>
                <span className="w-2 h-6 bg-[#D4AF37] rounded-full animate-bounce delay-75"></span>
                <span className="w-2 h-4 bg-[#1B4D3E] rounded-full animate-bounce delay-150"></span>
              </div>
            </div>
          )}

          {status === 'analyzing' && (
            <p className="text-xs portal-gold font-bold">
              Ses analizi yapılıyor...
            </p>
          )}

          {status === 'matched' && (
            <div className="flex flex-col items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black text-sm">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" />
                <span>Harika! Telaffuz Eşleşti (%{score})</span>
              </div>
              <span className="text-xs portal-muted font-normal">Algılanan: "{transcript}"</span>
            </div>
          )}

          {status === 'unmatched' && (
            <div className="flex flex-col items-center gap-1 text-rose-500 font-bold text-xs">
              <div className="flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                <span>Tekrar deneyelim! Algılanan: "{transcript || 'anlaşılamadı'}"</span>
              </div>
              <span className="text-[11px] portal-muted font-normal">
                Harfi dinle ve sakin bir şekilde mikrofona oku.
              </span>
            </div>
          )}

          {status === 'error' && (
            <div className="portal-gold text-xs font-medium">
              Ses algılanamadı veya mikrofon izni verilmedi. Tekrar dene!
            </div>
          )}
        </div>

        {/* Microphone Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={status === 'listening' ? stopListening : startListening}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-xl transition-all cursor-pointer active:scale-95 ${
              status === 'listening'
                ? 'bg-rose-600 hover:bg-rose-700 ring-8 ring-rose-500/30'
                : 'bg-[#1B4D3E] hover:bg-[#2D6A53] ring-4 ring-[#D4AF37]/40'
            }`}
          >
            {status === 'listening' ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7 text-[#D4AF37]" />}
          </button>
        </div>

        <span className="text-[11px] portal-muted mt-2">
          {status === 'listening' ? 'Durdurmak için tıkla' : 'Konuşmak için mikrofona dokun'}
        </span>
      </div>
    </div>
  );
};
