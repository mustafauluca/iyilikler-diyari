import React from 'react';

interface IconProps {
  id: string;
  size?: number;
  className?: string;
}

export const SeljukStarBurst: React.FC<{ size?: number; color?: string }> = ({
  size = 180,
  color = '#D4AF37',
}) => (
  <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
    <g opacity="0.28" stroke={color} strokeWidth="2.5">
      <rect x="24" y="24" width="72" height="72" rx="4" />
      <rect x="24" y="24" width="72" height="72" rx="4" transform="rotate(45 60 60)" />
    </g>
    <circle cx="60" cy="60" r="48" stroke={color} strokeWidth="1.5" strokeDasharray="5 5" opacity="0.4" />
  </svg>
);

export const AlchemySvgIcon: React.FC<IconProps> = ({ id, size = 44, className = '' }) => {
  const s = size;
  const renderShape = () => {
    switch (id) {
      case 'su':
        return (
          <>
            <path d="M32 8C32 8 14 28 14 40a18 18 0 0 0 36 0C50 28 32 8 32 8Z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="3" />
            <path d="M24 38a8 8 0 0 0 8 8" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" fill="none" />
          </>
        );
      case 'ates':
        return (
          <>
            <path d="M32 8c6 10 16 18 16 30a16 16 0 1 1-32 0c0-8 5-16 9-22 1 5 4 7 7-8Z" fill="#F97316" stroke="#C2410C" strokeWidth="2.5" />
            <path d="M32 24c4 6 8 10 8 16a8 8 0 1 1-16 0c0-5 4-10 8-16Z" fill="#FDE047" />
          </>
        );
      case 'toprak':
        return (
          <>
            <path d="M8 46L22 22l12 12 10-16 12 28H8Z" fill="#92400E" stroke="#78350F" strokeWidth="2.5" />
            <rect x="8" y="46" width="48" height="8" rx="3" fill="#B45309" />
          </>
        );
      case 'hava':
        return (
          <>
            <path d="M10 24h30a6 6 0 1 0-6-6" stroke="#0EA5E9" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M8 34h40a6 6 0 1 1-6 6" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M16 44h22" stroke="#7DD3FC" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'camur':
        return (
          <>
            <ellipse cx="32" cy="40" rx="22" ry="12" fill="#78350F" />
            <ellipse cx="32" cy="36" rx="16" ry="9" fill="#92400E" />
            <circle cx="24" cy="24" r="4" fill="#B45309" />
            <circle cx="40" cy="22" r="3" fill="#B45309" />
          </>
        );
      case 'buhar':
        return (
          <>
            <path d="M22 46c-4-6 4-12 0-18s4-12 0-16" stroke="#64748B" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M34 46c-4-6 4-12 0-18s4-12 0-16" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M44 46c-4-6 4-12 0-18" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" fill="none" />
          </>
        );
      case 'ruzgar':
        return (
          <>
            <circle cx="32" cy="32" r="20" stroke="#0284C7" strokeWidth="3" strokeDasharray="10 6" fill="none" />
            <path d="M14 28h28a5 5 0 1 0-5-5" stroke="#0EA5E9" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M18 38h24a5 5 0 1 1-5 5" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'lav':
        return (
          <>
            <path d="M12 48L24 20h16l12 28H12Z" fill="#7F1D1D" />
            <path d="M26 20c2 8 10 10 6 20-4-6-10-4-6-20Z" fill="#F97316" />
            <circle cx="32" cy="14" r="4" fill="#FDE047" />
          </>
        );
      case 'yagmur':
        return (
          <>
            <path d="M18 32a10 10 0 0 1 2-19 12 12 0 0 1 22 2 8 8 0 0 1 2 17H18Z" fill="#94A3B8" />
            <path d="M22 39l-3 10M33 39l-3 10M44 39l-3 10" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'tas':
        return (
          <>
            <polygon points="16,46 12,28 26,16 44,18 52,34 44,48" fill="#64748B" stroke="#334155" strokeWidth="3" />
            <line x1="22" y1="26" x2="36" y2="24" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case 'kum':
        return (
          <>
            <path d="M8 46Q24 24 40 36T56 46Z" fill="#F59E0B" />
            <path d="M6 50Q28 32 58 50Z" fill="#D97706" />
            <circle cx="24" cy="22" r="2" fill="#B45309" />
            <circle cx="38" cy="18" r="2" fill="#B45309" />
          </>
        );
      case 'kerpic':
        return (
          <>
            <rect x="10" y="20" width="20" height="11" rx="2" fill="#B45309" stroke="#78350F" strokeWidth="2" />
            <rect x="34" y="20" width="20" height="11" rx="2" fill="#D97706" stroke="#78350F" strokeWidth="2" />
            <rect x="20" y="34" width="24" height="11" rx="2" fill="#C2410C" stroke="#78350F" strokeWidth="2" />
          </>
        );
      case 'cam':
        return (
          <>
            <polygon points="20,12 44,12 52,32 32,52 12,32" fill="#A5F3FC" stroke="#06B6D4" strokeWidth="3" />
            <line x1="22" y1="20" x2="32" y2="42" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case 'bitki':
        return (
          <>
            <path d="M32 50V24" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
            <path d="M32 34C20 34 16 22 16 22s14-2 16 12Z" fill="#22C55E" />
            <path d="M32 28c12 0 16-12 16-12s-14-2-16 12Z" fill="#4ADE80" />
          </>
        );
      case 'agac':
        return (
          <>
            <rect x="28" y="34" width="8" height="18" rx="2" fill="#78350F" />
            <circle cx="32" cy="24" r="14" fill="#15803D" />
            <circle cx="22" cy="28" r="9" fill="#16A34A" />
            <circle cx="42" cy="28" r="9" fill="#16A34A" />
          </>
        );
      case 'enerji':
        return (
          <polygon points="36,8 16,34 30,34 26,56 48,28 34,28" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" />
        );
      case 'komur':
        return (
          <>
            <polygon points="16,44 14,24 30,14 48,22 50,42 32,50" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="28" cy="28" r="3" fill="#F97316" />
            <circle cx="38" cy="36" r="2.5" fill="#EF4444" />
          </>
        );
      case 'metal':
        return (
          <>
            <polygon points="14,42 22,22 46,22 52,42" fill="#94A3B8" stroke="#475569" strokeWidth="3" />
            <line x1="24" y1="28" x2="40" y2="28" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case 'celik':
        return (
          <>
            <path d="M16 48L46 12l6 6L22 54l-6-6Z" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
            <path d="M14 42l8 8" stroke="#D4AF37" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'hurma':
        return (
          <>
            <ellipse cx="26" cy="34" rx="8" ry="13" transform="rotate(-18 26 34)" fill="#78350F" />
            <ellipse cx="38" cy="32" rx="8" ry="13" transform="rotate(15 38 32)" fill="#92400E" />
            <path d="M26 21l2 4M38 19l-2 4" stroke="#D97706" strokeWidth="2.5" />
          </>
        );
      case 'zeytin':
        return (
          <>
            <path d="M16 18c10 0 22 6 30 14" stroke="#15803D" strokeWidth="3" strokeLinecap="round" fill="none" />
            <ellipse cx="26" cy="34" rx="7" ry="10" fill="#4D7C0F" />
            <ellipse cx="40" cy="40" rx="7" ry="10" fill="#65A30D" />
          </>
        );
      case 'zeytinyagi':
        return (
          <>
            <path d="M26 14h12v8l8 10v18H18V32l8-10v-8Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" />
            <rect x="25" y="10" width="14" height="4" rx="2" fill="#92400E" />
          </>
        );
      case 'kagit':
        return (
          <>
            <rect x="16" y="10" width="32" height="44" rx="4" fill="#FFFBEB" stroke="#D97706" strokeWidth="2.5" />
            <line x1="23" y1="22" x2="41" y2="22" stroke="#B45309" strokeWidth="2.5" />
            <line x1="23" y1="30" x2="41" y2="30" stroke="#B45309" strokeWidth="2.5" />
            <line x1="23" y1="38" x2="35" y2="38" stroke="#B45309" strokeWidth="2.5" />
          </>
        );
      case 'murekkep':
        return (
          <>
            <rect x="18" y="24" width="28" height="26" rx="6" fill="#1E1B4B" stroke="#4338CA" strokeWidth="2.5" />
            <rect x="24" y="14" width="16" height="10" rx="2" fill="#312E81" />
            <circle cx="32" cy="37" r="5" fill="#E0E7FF" opacity="0.5" />
          </>
        );
      case 'kalem':
        return (
          <>
            <path d="M16 48l6-14L44 12l8 8L30 42l-14 6Z" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />
            <path d="M16 48l4-4" stroke="#1E1B4B" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case 'kitap':
        return (
          <>
            <rect x="14" y="12" width="36" height="40" rx="4" fill="#1B4D3E" stroke="#D4AF37" strokeWidth="3" />
            <rect x="22" y="20" width="20" height="14" rx="2" fill="#FEF3C7" />
            <circle cx="32" cy="42" r="3.5" fill="#D4AF37" />
          </>
        );
      case 'kandil':
        return (
          <>
            <path d="M16 46h28c4-8 2-14-6-16H24c-6 2-10 8-8 16Z" fill="#D97706" stroke="#92400E" strokeWidth="2.5" />
            <path d="M44 36c6 0 8-6 4-10" stroke="#92400E" strokeWidth="3" fill="none" />
            <path d="M22 20c3-8 6-8 6 0 0 4-6 4-6 0Z" fill="#FDE047" stroke="#F97316" strokeWidth="1.5" />
          </>
        );
      case 'gulsuyu':
        return (
          <>
            <path d="M24 24h16l6 24H18l6-24Z" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2.5" />
            <circle cx="32" cy="16" r="7" fill="#FB7185" />
            <circle cx="32" cy="16" r="3" fill="#FFE4E6" />
          </>
        );
      case 'sabun':
        return (
          <>
            <rect x="14" y="24" width="36" height="22" rx="10" fill="#6EE7B7" stroke="#059669" strokeWidth="2.5" />
            <circle cx="22" cy="16" r="4" fill="#A7F3D0" stroke="#10B981" strokeWidth="1.5" />
            <circle cx="38" cy="14" r="5" fill="#A7F3D0" stroke="#10B981" strokeWidth="1.5" />
          </>
        );
      case 'cini':
        return (
          <>
            <rect x="12" y="12" width="40" height="40" rx="6" fill="#0284C7" stroke="#E0F2FE" strokeWidth="2.5" />
            <rect x="21" y="21" width="22" height="22" fill="none" stroke="#FDE047" strokeWidth="2.5" />
            <rect x="21" y="21" width="22" height="22" transform="rotate(45 32 32)" fill="none" stroke="#FDE047" strokeWidth="2.5" />
          </>
        );
      case 'kumas':
        return (
          <>
            <path d="M12 18c8-4 14 4 22 0s14-4 18 0v28c-4-4-10-4-18 0s-14-4-22 0V18Z" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="2.5" />
            <line x1="18" y1="28" x2="46" y2="28" stroke="#DDD6FE" strokeWidth="2" strokeDasharray="4 3" />
          </>
        );
      case 'miknatis':
        return (
          <>
            <path d="M18 16v20a14 14 0 0 0 28 0V16" fill="none" stroke="#DC2626" strokeWidth="8" strokeLinecap="round" />
            <rect x="14" y="12" width="8" height="8" fill="#CBD5E1" />
            <rect x="42" y="12" width="8" height="8" fill="#CBD5E1" />
          </>
        );
      case 'mercek':
        return (
          <>
            <circle cx="28" cy="28" r="15" fill="#CFFAFE" stroke="#0891B2" strokeWidth="4" />
            <line x1="39" y1="39" x2="52" y2="52" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
            <path d="M22 22a8 8 0 0 1 8-4" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'kamera_obscura':
        return (
          <>
            <rect x="12" y="18" width="40" height="28" rx="4" fill="#312E81" stroke="#D4AF37" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="9" fill="#06B6D4" stroke="#E0F2FE" strokeWidth="2.5" />
            <circle cx="46" cy="24" r="2.5" fill="#FDE047" />
          </>
        );
      case 'teleskop':
        return (
          <>
            <path d="M12 40l36-22 6 10-36 22-6-10Z" fill="#1D4ED8" stroke="#D4AF37" strokeWidth="2.5" />
            <line x1="30" y1="38" x2="22" y2="54" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="34" y1="38" x2="42" y2="54" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'usturlab':
        return (
          <>
            <circle cx="32" cy="36" r="18" fill="#FDE68A" stroke="#B45309" strokeWidth="3.5" />
            <circle cx="32" cy="14" r="4" fill="none" stroke="#B45309" strokeWidth="3" />
            <circle cx="32" cy="36" r="10" fill="none" stroke="#78350F" strokeWidth="2" />
            <line x1="20" y1="46" x2="44" y2="26" stroke="#78350F" strokeWidth="3" />
          </>
        );
      case 'rasathane':
        return (
          <>
            <path d="M14 34a18 18 0 0 1 36 0H14Z" fill="#1E3A8A" stroke="#D4AF37" strokeWidth="2.5" />
            <rect x="12" y="34" width="40" height="18" rx="2" fill="#334155" />
            <line x1="38" y1="22" x2="52" y2="10" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'pusula':
        return (
          <>
            <circle cx="32" cy="32" r="20" fill="#FEF3C7" stroke="#0369A1" strokeWidth="3.5" />
            <polygon points="32,16 37,32 32,32" fill="#EF4444" />
            <polygon points="32,48 27,32 32,32" fill="#1E293B" />
          </>
        );
      case 'su_carki':
        return (
          <>
            <circle cx="32" cy="32" r="18" fill="none" stroke="#92400E" strokeWidth="4" />
            <line x1="14" y1="32" x2="50" y2="32" stroke="#B45309" strokeWidth="3" />
            <line x1="32" y1="14" x2="32" y2="50" stroke="#B45309" strokeWidth="3" />
            <path d="M12 52q20-6 40 0" stroke="#0284C7" strokeWidth="4" fill="none" />
          </>
        );
      case 'fil_saati':
        return (
          <>
            <ellipse cx="32" cy="38" rx="18" ry="12" fill="#64748B" />
            <circle cx="48" cy="34" r="7" fill="#64748B" />
            <path d="M52 38c4 4 4 10 0 12" stroke="#64748B" strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="24" y="16" width="16" height="14" rx="2" fill="#D4AF37" />
            <circle cx="32" cy="23" r="4" fill="#FFF8E7" />
          </>
        );
      case 'otomat':
        return (
          <>
            <rect x="20" y="22" width="24" height="24" rx="5" fill="#0F766E" stroke="#D4AF37" strokeWidth="2.5" />
            <circle cx="32" cy="14" r="6" fill="#FDE68A" stroke="#0F766E" strokeWidth="2" />
            <circle cx="27" cy="34" r="4" fill="#FDE047" />
            <circle cx="37" cy="34" r="4" fill="#FDE047" />
          </>
        );
      case 'kanat':
        return (
          <>
            <path d="M8 38Q24 12 54 18Q42 36 8 38Z" fill="#8B5CF6" stroke="#FDE047" strokeWidth="2.5" />
            <line x1="16" y1="35" x2="44" y2="23" stroke="#EDE9FE" strokeWidth="2" />
          </>
        );
      case 'ucan_makine':
        return (
          <>
            <polygon points="8,30 32,16 56,30 32,38" fill="#4338CA" stroke="#FDE047" strokeWidth="2.5" />
            <line x1="32" y1="16" x2="32" y2="48" stroke="#D97706" strokeWidth="3.5" />
          </>
        );
      case 'ansiklopedi':
        return (
          <>
            <rect x="12" y="16" width="16" height="36" rx="3" fill="#047857" stroke="#D4AF37" strokeWidth="2" />
            <rect x="30" y="12" width="18" height="40" rx="3" fill="#1B4D3E" stroke="#D4AF37" strokeWidth="2" />
            <line x1="35" y1="22" x2="43" y2="22" stroke="#FDE047" strokeWidth="2.5" />
          </>
        );
      case 'beytulhikme':
        return (
          <>
            <path d="M14 26a18 14 0 0 1 36 0Z" fill="#D4AF37" />
            <rect x="12" y="26" width="40" height="24" rx="2" fill="#1B4D3E" stroke="#D4AF37" strokeWidth="2" />
            <path d="M27 50V36a5 5 0 0 1 10 0v14Z" fill="#FEF3C7" />
          </>
        );
      case 'harita':
        return (
          <>
            <polygon points="10,16 26,12 38,18 54,14 54,48 38,52 26,46 10,50" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="24" cy="30" r="5" fill="#16A34A" opacity="0.6" />
            <circle cx="42" cy="34" r="6" fill="#0284C7" opacity="0.5" />
          </>
        );
      case 'yelkenli':
        return (
          <>
            <path d="M12 42h40l-6 10H18l-6-10Z" fill="#78350F" />
            <path d="M32 12v28H16L32 12Z" fill="#FFFBEB" stroke="#0369A1" strokeWidth="2" />
            <path d="M34 18v22h14L34 18Z" fill="#E0F2FE" />
          </>
        );
      case 'sifahane':
        return (
          <>
            <rect x="12" y="20" width="40" height="32" rx="4" fill="#ECFDF5" stroke="#059669" strokeWidth="2.5" />
            <rect x="29" y="26" width="6" height="16" rx="1" fill="#10B981" />
            <rect x="24" y="31" width="16" height="6" rx="1" fill="#10B981" />
          </>
        );
      case 'macun':
        return (
          <>
            <path d="M20 26h24v22a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6V26Z" fill="#BE123C" stroke="#881337" strokeWidth="2.5" />
            <rect x="22" y="18" width="20" height="8" rx="3" fill="#D4AF37" />
          </>
        );
      case 'tip_kanunu':
        return (
          <>
            <rect x="14" y="12" width="36" height="40" rx="4" fill="#9F1239" stroke="#FDE047" strokeWidth="2.5" />
            <path d="M24 32h16M32 24v16" stroke="#FFE4E6" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'kubbe':
        return (
          <>
            <path d="M12 38a20 22 0 0 1 40 0Z" fill="#0284C7" stroke="#FDE047" strokeWidth="2.5" />
            <rect x="10" y="38" width="44" height="12" rx="2" fill="#B45309" />
            <line x1="32" y1="8" x2="32" y2="16" stroke="#FDE047" strokeWidth="3" />
          </>
        );
      case 'elhamra':
        return (
          <>
            <rect x="10" y="22" width="44" height="30" rx="3" fill="#B45309" stroke="#FDE68A" strokeWidth="2" />
            <path d="M18 52V36a6 6 0 0 1 12 0v16Z" fill="#FFFBEB" />
            <path d="M34 52V36a6 6 0 0 1 12 0v16Z" fill="#FFFBEB" />
            <path d="M10 22l22-12 22 12Z" fill="#DC2626" />
          </>
        );
      case 'sadirvan':
        return (
          <>
            <ellipse cx="32" cy="46" rx="22" ry="7" fill="#38BDF8" stroke="#0284C7" strokeWidth="2.5" />
            <rect x="28" y="28" width="8" height="18" fill="#CBD5E1" />
            <path d="M32 26c-6-8-12-2-14 6M32 26c6-8 12-2 14 6" stroke="#7DD3FC" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        );
      case 'pergel':
        return (
          <>
            <circle cx="32" cy="14" r="5" fill="#D4AF37" />
            <line x1="30" y1="18" x2="18" y2="52" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
            <line x1="34" y1="18" x2="46" y2="52" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
            <path d="M22 40a16 16 0 0 0 20 0" stroke="#0284C7" strokeWidth="2.5" fill="none" />
          </>
        );
      case 'cebir':
        return (
          <>
            <rect x="14" y="12" width="36" height="40" rx="4" fill="#312E81" stroke="#D4AF37" strokeWidth="2.5" />
            <text x="32" y="38" textAnchor="middle" fill="#FDE047" fontSize="20" fontWeight="bold" fontFamily="serif">
              x²
            </text>
          </>
        );
      case 'medrese':
      default:
        return (
          <>
            <path d="M12 26L32 10l20 16H12Z" fill="#D97706" />
            <rect x="12" y="26" width="40" height="26" rx="3" fill="#FFFBEB" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="32" cy="39" r="6" fill="#1B4D3E" />
            <circle cx="32" cy="39" r="3" fill="#FDE047" />
          </>
        );
    }
  };

  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {renderShape()}
    </svg>
  );
};
