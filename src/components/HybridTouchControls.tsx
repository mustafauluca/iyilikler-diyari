import React, { useCallback, useEffect, useRef, useState } from 'react';
import { computeJoystickVector, JoystickVector } from '../engine/hybridInputLogic';
import { Sparkles, Zap } from 'lucide-react';

interface HybridTouchControlsProps {
  visible: boolean;
  resetKey?: string | number;
  actionLabel: string;
  specialLabel: string;
  specialCharge: number; // 0..100
  onVectorChange: (vec: JoystickVector) => void;
  onActionStart: () => void;
  onActionEnd?: () => void;
  onSpecialTrigger: () => void;
}

const ZERO_VEC: JoystickVector = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  magnitude: 0,
};

export const HybridTouchControls: React.FC<HybridTouchControlsProps> = ({
  visible,
  resetKey,
  actionLabel,
  specialLabel,
  specialCharge,
  onVectorChange,
  onActionStart,
  onActionEnd,
  onSpecialTrigger,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [actionDown, setActionDown] = useState<boolean>(false);
  const [specialDown, setSpecialDown] = useState<boolean>(false);

  const onVectorChangeRef = useRef(onVectorChange);
  onVectorChangeRef.current = onVectorChange;
  const onActionEndRef = useRef(onActionEnd);
  onActionEndRef.current = onActionEnd;

  const maxRadius = 32; // Tight PUBG-grade throw distance for crisp reflex response

  const resetStick = useCallback(() => {
    activePointerId.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    onVectorChangeRef.current(ZERO_VEC);
  }, []);

  // Prevent stuck/frozen joystick across levels, pause, gameover, or hide/show transitions
  useEffect(() => {
    resetStick();
    setActionDown(false);
    setSpecialDown(false);
    onActionEndRef.current?.();
  }, [visible, resetKey, resetStick]);

  // Window-level recovery ensures lost pointer capture or multitouch release never freezes stick
  useEffect(() => {
    if (!visible) return;
    const onGlobalRelease = (e: PointerEvent) => {
      if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
        resetStick();
      }
    };
    const onGlobalBlur = () => resetStick();
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalRelease);
    window.addEventListener('blur', onGlobalBlur);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalRelease);
      window.removeEventListener('blur', onGlobalBlur);
    };
  }, [visible, resetStick]);

  if (!visible) return null;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    setKnobOffset({
      x: dist < 0.01 ? 0 : Math.cos(angle) * clampedDist,
      y: dist < 0.01 ? 0 : Math.sin(angle) * clampedDist,
    });
    onVectorChangeRef.current(computeJoystickVector(dx, dy, maxRadius, 0.05));
  };

  const specialReady = specialCharge >= 100;

  return (
    <div
      data-testid="hybrid-touch-controls"
      className="fixed inset-x-0 bottom-0 pointer-events-none flex items-end justify-between px-3 pb-3 sm:px-6 sm:pb-5 z-40"
    >
      {/* Left Thumb: Instant-Response PUBG-Grade Virtual Analog Joystick */}
      <div
        ref={baseRef}
        data-testid="virtual-joystick"
        aria-label="Sanal Yönlendirme Joystick"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          // Allow seamless fresh touch without staying locked if previous touch was orphaned
          activePointerId.current = e.pointerId;
          setIsDragging(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // fallback handled by window listeners
          }
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.preventDefault();
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.stopPropagation();
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          resetStick();
        }}
        onLostPointerCapture={() => {
          resetStick();
        }}
        className={`pointer-events-auto relative w-28 h-28 sm:w-34 sm:h-34 rounded-full border-2 shadow-2xl flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing ${
          isDragging
            ? 'bg-[#121316]/70 border-[#FFF8E7]/85'
            : 'bg-[#121316]/50 border-[#D4AF37]/65'
        }`}
      >
        {/* Subtle cardinal direction ticks */}
        <span className="absolute top-1.5 text-[10px] font-black text-[#F3E5AB]/70 pointer-events-none">▲</span>
        <span className="absolute bottom-1.5 text-[10px] font-black text-[#F3E5AB]/70 pointer-events-none">▼</span>
        <span className="absolute left-2 text-[10px] font-black text-[#F3E5AB]/70 pointer-events-none">◀</span>
        <span className="absolute right-2 text-[10px] font-black text-[#F3E5AB]/70 pointer-events-none">▶</span>

        {/* Inner guide ring */}
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-[#D4AF37]/30 pointer-events-none" />

        {/* Zero-lag Joystick Knob during drag; crisp 100ms spring-back only on release */}
        <div
          data-testid="virtual-joystick-knob"
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className={`absolute w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#9A7B1C] border-2 border-[#FFF8E7] shadow-xl flex items-center justify-center pointer-events-none will-change-transform ${
            isDragging ? 'transition-none scale-105' : 'transition-transform duration-100 ease-out'
          }`}
        >
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#121316]/40 border border-[#FFF8E7]/50" />
        </div>
      </div>

      {/* Right Thumb: Curved 2-Button Cluster (Upper Special Power + Large Primary Action) */}
      <div className="pointer-events-auto relative w-36 h-32 sm:w-44 sm:h-38 touch-none select-none">
        {/* Smaller Upper Special Power Button */}
        <button
          type="button"
          data-testid="touch-special-btn"
          aria-label={`Özel Güç: ${specialLabel}`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSpecialDown(true);
            onSpecialTrigger();
          }}
          onPointerUp={() => setSpecialDown(false)}
          onPointerLeave={() => setSpecialDown(false)}
          onPointerCancel={() => setSpecialDown(false)}
          className={`absolute top-0 left-1 w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-transform cursor-pointer touch-none ${
            specialReady
              ? 'bg-gradient-to-br from-amber-400 via-[#D4AF37] to-amber-600 border-[#FFF8E7] text-[#121316] ring-4 ring-amber-300/60 scale-105'
              : 'bg-[#121316]/75 border-[#D4AF37]/55 text-[#F3E5AB]'
          } ${specialDown ? 'scale-95' : ''}`}
        >
          <Zap className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${specialReady ? 'text-[#121316] fill-[#121316]' : 'text-[#D4AF37]'}`} />
          <span className="text-[9px] font-black leading-tight mt-0.5 text-center px-1 truncate max-w-[54px]">
            {specialReady ? specialLabel.split(' ')[0] : `%${Math.min(100, Math.round(specialCharge))}`}
          </span>
        </button>

        {/* Large Primary Action Button */}
        <button
          type="button"
          data-testid="touch-action-btn"
          aria-label={`Ana Aksiyon: ${actionLabel}`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setActionDown(true);
            onActionStart();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            setActionDown(false);
            onActionEnd?.();
          }}
          onPointerLeave={() => {
            if (actionDown) {
              setActionDown(false);
              onActionEnd?.();
            }
          }}
          onPointerCancel={() => {
            setActionDown(false);
            onActionEnd?.();
          }}
          className={`absolute bottom-0 right-0 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#1B4D3E] via-[#175B47] to-[#0F352A] border-[3px] border-[#D4AF37] text-[#F3E5AB] shadow-2xl flex flex-col items-center justify-center gap-0.5 transition-transform cursor-pointer touch-none ${
            actionDown ? 'scale-92 bg-[#D4AF37] text-[#121316]' : 'hover:brightness-110'
          }`}
        >
          <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37]" />
          <span className="text-[10px] sm:text-[11px] font-black text-center leading-tight px-1.5">
            {actionLabel}
          </span>
        </button>
      </div>
    </div>
  );
};
