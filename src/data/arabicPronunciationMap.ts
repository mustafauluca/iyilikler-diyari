/**
 * Arapça Harfler ve Harekelerin Pedagojik Türkçe Okunuş Haritası
 *
 * KURAL: TTS motoruna asla doğrudan Arapça karakterler veya BÜYÜK HARF kısaltma gibi
 * algılanacak ("BE", "Tİ", "KE TE BE") metinler gönderilmez!
 * Türkçe TTS motoru kısa büyük harf dizilerini harf harf hecelediği için tüm okunuşlar
 * doğal küçük/baş-harf büyük Türkçe formunda tutulur ve akıcı birleştirilir.
 */

export interface ArabicLetterPhonetic {
  harf: string;
  ad: string;
  arapca_gosterim: string;
  turkce_okunus: string;
  seslendirme_metni: string;
  ses_dosyasi: string;
  mahrec_aciklama: string;
  kalin_mi: boolean;
  peltek_mi: boolean;
}

export const ARABIC_LETTERS_MAP: Record<string, ArabicLetterPhonetic> = {
  elif: {
    harf: 'ا',
    ad: 'Elif',
    arapca_gosterim: 'ا',
    turkce_okunus: 'Elif',
    seslendirme_metni: 'Elif',
    ses_dosyasi: '01.mp3',
    mahrec_aciklama: 'Boğazın en altından ince bir sesle çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  be: {
    harf: 'ب',
    ad: 'Be',
    arapca_gosterim: 'ب',
    turkce_okunus: 'Be',
    seslendirme_metni: 'Be',
    ses_dosyasi: '02.mp3',
    mahrec_aciklama: 'Dudakların ıslak kısımları birbirine değdirilerek çıkarılır.',
    kalin_mi: false,
    peltek_mi: false,
  },
  te: {
    harf: 'ت',
    ad: 'Te',
    arapca_gosterim: 'ت',
    turkce_okunus: 'Te',
    seslendirme_metni: 'Te',
    ses_dosyasi: '03.mp3',
    mahrec_aciklama: 'Dil ucu üst ön dişlerin iç köklerine vurularak çıkarılır.',
    kalin_mi: false,
    peltek_mi: false,
  },
  se: {
    harf: 'ث',
    ad: 'Se',
    arapca_gosterim: 'ث',
    turkce_okunus: 'Peltek se',
    seslendirme_metni: 'Peltek se',
    ses_dosyasi: '04.mp3',
    mahrec_aciklama: 'Dil ucu hafifçe ön dişlerin arasından dışarı çıkarılarak peltek okunur.',
    kalin_mi: false,
    peltek_mi: true,
  },
  cim: {
    harf: 'ج',
    ad: 'Cim',
    arapca_gosterim: 'ج',
    turkce_okunus: 'Cim',
    seslendirme_metni: 'Cim',
    ses_dosyasi: '05.mp3',
    mahrec_aciklama: 'Dil ortası üst damağa basılarak tok ve tatlı bir sesle çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  ha: {
    harf: 'ح',
    ad: 'Ha',
    arapca_gosterim: 'ح',
    turkce_okunus: 'Ha',
    seslendirme_metni: 'Ha',
    ses_dosyasi: '06.mp3',
    mahrec_aciklama: 'Boğazın ortasından tatlı ve temiz bir hışırtıyla çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  hi: {
    harf: 'خ',
    ad: 'Hı',
    arapca_gosterim: 'خ',
    turkce_okunus: 'Hı',
    seslendirme_metni: 'Hı',
    ses_dosyasi: '07.mp3',
    mahrec_aciklama: 'Boğazın ağıza en yakın yerinden kalın ve hırıltılı çıkarılır.',
    kalin_mi: true,
    peltek_mi: false,
  },
  dal: {
    harf: 'د',
    ad: 'Dal',
    arapca_gosterim: 'د',
    turkce_okunus: 'Dal',
    seslendirme_metni: 'Dal',
    ses_dosyasi: '08.mp3',
    mahrec_aciklama: 'Dil ucu üst diş köklerine temas ettirilerek ince çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  zel: {
    harf: 'ذ',
    ad: 'Zel',
    arapca_gosterim: 'ذ',
    turkce_okunus: 'Peltek zel',
    seslendirme_metni: 'Peltek zel',
    ses_dosyasi: '09.mp3',
    mahrec_aciklama: 'Dil ucu ön dişlerin arasından hafifçe çıkarılarak yumuşak peltek okunur.',
    kalin_mi: false,
    peltek_mi: true,
  },
  ra: {
    harf: 'ر',
    ad: 'Ra',
    arapca_gosterim: 'ر',
    turkce_okunus: 'Ra',
    seslendirme_metni: 'Ra',
    ses_dosyasi: '10.mp3',
    mahrec_aciklama: 'Dil ucunun üst damağa hafif dokunmasıyla dolgun çıkar.',
    kalin_mi: true,
    peltek_mi: false,
  },
  ze: {
    harf: 'ز',
    ad: 'Ze',
    arapca_gosterim: 'ز',
    turkce_okunus: 'Keskin ze',
    seslendirme_metni: 'Keskin ze',
    ses_dosyasi: '11.mp3',
    mahrec_aciklama: 'Ön dişler birbirine yaklaştırılarak keskin arı sesi gibi çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  sin: {
    harf: 'س',
    ad: 'Sin',
    arapca_gosterim: 'س',
    turkce_okunus: 'Sin',
    seslendirme_metni: 'Sin',
    ses_dosyasi: '12.mp3',
    mahrec_aciklama: 'Dil ucu alt dişlerin içine dayanarak ıslık gibi ince çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  sin_noktali: {
    harf: 'ش',
    ad: 'Şın',
    arapca_gosterim: 'ش',
    turkce_okunus: 'Şın',
    seslendirme_metni: 'Şın',
    ses_dosyasi: '13.mp3',
    mahrec_aciklama: 'Dil ortası damağa yükseltilerek ses ağıza yayılır.',
    kalin_mi: false,
    peltek_mi: false,
  },
  sad: {
    harf: 'ص',
    ad: 'Sad',
    arapca_gosterim: 'ص',
    turkce_okunus: 'Sad',
    seslendirme_metni: 'Sad',
    ses_dosyasi: '14.mp3',
    mahrec_aciklama: 'Dil kökü yükseltilerek kalın ve dolgun çıkarılır.',
    kalin_mi: true,
    peltek_mi: false,
  },
  dad: {
    harf: 'ض',
    ad: 'Dad',
    arapca_gosterim: 'ض',
    turkce_okunus: 'Dad',
    seslendirme_metni: 'Dad',
    ses_dosyasi: '15.mp3',
    mahrec_aciklama: 'Dilin yan tarafı üst azı dişlerine yaslanarak çıkarılır.',
    kalin_mi: true,
    peltek_mi: false,
  },
  ti: {
    harf: 'ط',
    ad: 'Tı',
    arapca_gosterim: 'ط',
    turkce_okunus: 'Tı',
    seslendirme_metni: 'Tı',
    ses_dosyasi: '16.mp3',
    mahrec_aciklama: 'Dil üst ön diş köklerine yapıştırılarak kuvvetli ve kalın çıkar.',
    kalin_mi: true,
    peltek_mi: false,
  },
  zi: {
    harf: 'ظ',
    ad: 'Zı',
    arapca_gosterim: 'ظ',
    turkce_okunus: 'Kalın peltek zı',
    seslendirme_metni: 'Kalın peltek zı',
    ses_dosyasi: '17.mp3',
    mahrec_aciklama: 'Dil ucu ön dişlerin arasına konarak kalın ve peltek çıkarılır.',
    kalin_mi: true,
    peltek_mi: true,
  },
  ayin: {
    harf: 'ع',
    ad: 'Ayın',
    arapca_gosterim: 'ع',
    turkce_okunus: 'Ayın',
    seslendirme_metni: 'Ayın',
    ses_dosyasi: '18.mp3',
    mahrec_aciklama: 'Boğazın ortası sıkılarak net ve duru çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  gayin: {
    harf: 'غ',
    ad: 'Gayın',
    arapca_gosterim: 'غ',
    turkce_okunus: 'Gayın',
    seslendirme_metni: 'Gayın',
    ses_dosyasi: '19.mp3',
    mahrec_aciklama: 'Boğazın ağza en yakın kısmından kalın ve yumuşak çıkar.',
    kalin_mi: true,
    peltek_mi: false,
  },
  fe: {
    harf: 'ف',
    ad: 'Fe',
    arapca_gosterim: 'ف',
    turkce_okunus: 'Fe',
    seslendirme_metni: 'Fe',
    ses_dosyasi: '20.mp3',
    mahrec_aciklama: 'Üst ön dişlerin uçları alt dudağın içine değdirilerek çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  kaf: {
    harf: 'ق',
    ad: 'Kaf',
    arapca_gosterim: 'ق',
    turkce_okunus: 'Kaf',
    seslendirme_metni: 'Kaf',
    ses_dosyasi: '21.mp3',
    mahrec_aciklama: 'Dil kökü küçük dilin karşısındaki yumuşak damağa basılarak kalın çıkar.',
    kalin_mi: true,
    peltek_mi: false,
  },
  kef: {
    harf: 'ك',
    ad: 'Kef',
    arapca_gosterim: 'ك',
    turkce_okunus: 'Kef',
    seslendirme_metni: 'Kef',
    ses_dosyasi: '22.mp3',
    mahrec_aciklama: 'Kaf mahrecinin biraz önünden ince ve nefesli çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  lam: {
    harf: 'ل',
    ad: 'Lam',
    arapca_gosterim: 'ل',
    turkce_okunus: 'Lam',
    seslendirme_metni: 'Lam',
    ses_dosyasi: '23.mp3',
    mahrec_aciklama: 'Dil ucu üst ön dişlerin etine değdirilerek ince çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  mim: {
    harf: 'م',
    ad: 'Mim',
    arapca_gosterim: 'م',
    turkce_okunus: 'Mim',
    seslendirme_metni: 'Mim',
    ses_dosyasi: '24.mp3',
    mahrec_aciklama: 'Dudaklar birbirine hafifçe kapatılarak ve genizden tınlatılarak çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  nun: {
    harf: 'ن',
    ad: 'Nun',
    arapca_gosterim: 'ن',
    turkce_okunus: 'Nun',
    seslendirme_metni: 'Nun',
    ses_dosyasi: '25.mp3',
    mahrec_aciklama: 'Dil ucu üst ön dişlerin köklerine değerek geniz sesiyle çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  vav: {
    harf: 'و',
    ad: 'Vav',
    arapca_gosterim: 'و',
    turkce_okunus: 'Vav',
    seslendirme_metni: 'Vav',
    ses_dosyasi: '26.mp3',
    mahrec_aciklama: 'Dudaklar ileriye doğru büzülüp yuvarlatılarak çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  he: {
    harf: 'ه',
    ad: 'He',
    arapca_gosterim: 'ه',
    turkce_okunus: 'He',
    seslendirme_metni: 'He',
    ses_dosyasi: '27.mp3',
    mahrec_aciklama: 'Boğazın en altından göğüsten gelen rahat bir nefesle çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
  lamelif: {
    harf: 'لا',
    ad: 'Lam-Elif',
    arapca_gosterim: 'لا',
    turkce_okunus: 'Lam Elif',
    seslendirme_metni: 'Lam Elif',
    ses_dosyasi: '28.mp3',
    mahrec_aciklama: 'Lam ve Elif harflerinin birleşimiyle oluşur.',
    kalin_mi: false,
    peltek_mi: false,
  },
  ye: {
    harf: 'ي',
    ad: 'Ye',
    arapca_gosterim: 'ي',
    turkce_okunus: 'Ye',
    seslendirme_metni: 'Ye',
    ses_dosyasi: '29.mp3',
    mahrec_aciklama: 'Dil ortası üst damağa yükseltilerek yumuşak ve ince çıkar.',
    kalin_mi: false,
    peltek_mi: false,
  },
};

const HAREKE_MAP: Record<string, string> = {
  'اَ': 'ee', 'اِ': 'ii', 'اُ': 'üü',
  'بَ': 'be', 'بِ': 'bi', 'بُ': 'bü',
  'تَ': 'te', 'تِ': 'ti', 'تُ': 'tü',
  'ثَ': 'se', 'ثِ': 'si', 'ثُ': 'sü',
  'جَ': 'ce', 'جِ': 'ci', 'جُ': 'cü',
  'حَ': 'ha', 'حِ': 'hi', 'حُ': 'hu',
  'خَ': 'ha', 'خِ': 'hı', 'خُ': 'hu',
  'دَ': 'de', 'دِ': 'di', 'دُ': 'dü',
  'ذَ': 'ze', 'ذِ': 'zi', 'ذُ': 'zü',
  'رَ': 'ra', 'رِ': 'ri', 'رُ': 'ru',
  'زَ': 'ze', 'زِ': 'zi', 'زُ': 'zü',
  'سَ': 'se', 'سِ': 'si', 'سُ': 'sü',
  'شَ': 'şe', 'شِ': 'şi', 'شُ': 'şü',
  'صَ': 'sa', 'صِ': 'sı', 'صُ': 'su',
  'ضَ': 'da', 'ضِ': 'dı', 'ضُ': 'du',
  'طَ': 'ta', 'طِ': 'tı', 'طُ': 'tu',
  'ظَ': 'za', 'ظِ': 'zı', 'ظُ': 'zu',
  'عَ': 'aa', 'عِ': 'ii', 'عُ': 'uu',
  'غَ': 'ga', 'غِ': 'gı', 'غُ': 'gu',
  'فَ': 'fe', 'فِ': 'fi', 'فُ': 'fü',
  'قَ': 'ka', 'قِ': 'kı', 'قُ': 'ku',
  'كَ': 'ke', 'كِ': 'ki', 'كُ': 'kü',
  'لَ': 'le', 'لِ': 'li', 'لُ': 'lü',
  'مَ': 'me', 'مِ': 'mi', 'مُ': 'mü',
  'نَ': 'ne', 'نِ': 'ni', 'نُ': 'nü',
  'وَ': 've', 'وِ': 'vi', 'وُ': 'vü',
  'هَ': 'he', 'هِ': 'hi', 'هُ': 'hü',
  'يَ': 'ye', 'يِ': 'yi', 'يُ': 'yü',
};

const KNOWN_MULTI_SYLLABLE_GLOSSARY = new Set([
  've', 'ile', 'ya', 'da', 'de', 'ki', 'bu', 'şu', 'o', 'bir', 'iki', 'üç', 'be', 'te', 'se',
  'ne', 'el', 'al', 'ad', 'en', 'az', 'su', 'ay', 'ev', 'ön', 'öz', 'iş', 'iz', 'ol', 'el',
]);

/**
 * Türkçe Web Speech API'nin harf harf heceleme ("B-E", "K-E T-E B-E") yapmasını engeller:
 * 1) Bitişik/boşluklu heceleri (örn. "KE TE BE", "ke te be", "EL HAM DÜ") akıcı kelimeye çevirir.
 * 2) Kısa BÜYÜK HARF tokenlarını doğal Türkçe okunur küçük/baş-harf büyük hale getirir.
 * 3) Tek sesli harfi ("e", "i", "u") harf ismi yerine akıcı sesli ("ee", "ii", "uu") yapar.
 */
export function formatTtsNaturalTurkish(rawText: string): string {
  if (!rawText) return '';
  let text = rawText.trim().replace(/\s+/g, ' ');
  if (!text) return '';

  // Remove emojis / decorative symbols that make TTS pause awkwardly
  text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim().replace(/\s+/g, ' ');

  // Normalize standalone syllable sequences like "KE TE BE" or "EL HAM DÜ" -> "Ketebe", "Elhamdü"
  const rawTokens = text.split(' ');
  const isAllUpperSyllables =
    rawTokens.length >= 2 &&
    rawTokens.length <= 5 &&
    rawTokens.every(
      (tok) =>
        /^[A-ZÇĞİÖŞÜ]{1,3}$/.test(tok)
    );
  const isAllLowerSyllables =
    rawTokens.length >= 2 &&
    rawTokens.length <= 5 &&
    rawTokens.every(
      (tok) =>
        /^[a-zçğıöşüA-ZÇĞİÖŞÜ]{1,3}$/.test(tok) &&
        !KNOWN_MULTI_SYLLABLE_GLOSSARY.has(tok.toLocaleLowerCase('tr-TR'))
    );

  if (isAllUpperSyllables || isAllLowerSyllables) {
    const joined = rawTokens.map((t) => t.toLocaleLowerCase('tr-TR')).join('');
    return joined.charAt(0).toLocaleUpperCase('tr-TR') + joined.slice(1);
  }

  // Convert any ALL-CAPS Turkish words (length >= 2, e.g. "BE", "ELİF", "Tİ") into natural lowercase/Title
  const normalizedTokens = rawTokens.map((tok, idx) => {
    // Strip trailing punctuation temporarily to test letter casing
    const match = tok.match(/^([^a-zçğıöşüA-ZÇĞİÖŞÜ]*)([a-zçğıöşüA-ZÇĞİÖŞÜ]+)([^a-zçğıöşüA-ZÇĞİÖŞÜ]*)$/);
    if (!match) return tok;
    const [, lead, word, trail] = match;
    const isAllUpper =
      word.length >= 2 &&
      word === word.toLocaleUpperCase('tr-TR') &&
      word !== word.toLocaleLowerCase('tr-TR');
    if (isAllUpper) {
      const lower = word.toLocaleLowerCase('tr-TR');
      const shaped = idx === 0 ? lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1) : lower;
      return `${lead}${shaped}${trail}`;
    }
    return tok;
  });

  text = normalizedTokens.join(' ').trim();

  // Single vowel isolated -> sustain slightly so TTS reads sound instead of spelling letter name
  const singleLower = text.toLocaleLowerCase('tr-TR');
  if (singleLower === 'e') return 'ee';
  if (singleLower === 'a') return 'aa';
  if (singleLower === 'i') return 'ii';
  if (singleLower === 'u') return 'uu';
  if (singleLower === 'ü') return 'üü';
  if (singleLower === 'ı') return 'ıı';

  return text;
}

/**
 * Harekeli ve Cezimli Sesler İçin Fonetik Dönüştürücü
 * Arapça karakter gelirse doğrudan akıcı Türkçe karşılığına çevirir.
 */
export function getTurkishPhoneticForArabic(arabicText: string, fallbackName?: string): string {
  if (!arabicText) return formatTtsNaturalTurkish(fallbackName || '');

  const clean = arabicText.trim();

  // 1. Doğrudan harf haritasında ara
  for (const key of Object.keys(ARABIC_LETTERS_MAP)) {
    const item = ARABIC_LETTERS_MAP[key];
    if (item.harf === clean || item.arapca_gosterim === clean || item.ad.toLowerCase() === clean.toLowerCase()) {
      return formatTtsNaturalTurkish(item.turkce_okunus);
    }
  }

  // 2. Yaygın harekeli hece kuralları (Üstün, Esre, Ötre)
  if (HAREKE_MAP[clean]) {
    return HAREKE_MAP[clean];
  }

  // 3. Fallback: Verilen fallback adı veya okunuşunu doğal Türkçe akışına temizle
  if (fallbackName) {
    return formatTtsNaturalTurkish(fallbackName);
  }

  return formatTtsNaturalTurkish(clean);
}
