import { ALL_LESSONS } from './lessonsData';

export type AudioCueCategory = 'dersler' | 'oyunlar' | 'ortak' | 'efektler';

export interface AudioCatalogEntry {
  id: string;
  category: AudioCueCategory;
  groupLabel: string;
  label: string;
  arabicText?: string;
  defaultPaths: string[];
  targetUploadPath: string;
  ttsFallbackText: string;
}

function buildLessonEntries(): AudioCatalogEntry[] {
  const entries: AudioCatalogEntry[] = [];
  for (const lesson of ALL_LESSONS) {
    const groupLabel = `${lesson.sira}. Ders: ${lesson.baslik}`;
    for (const [itemId, item] of Object.entries(lesson.ogeler)) {
      const sesFile = item.ses_dosya
        ? item.ses_dosya.startsWith('ses/')
          ? `dersler/${lesson.slug}/${item.ses_dosya}`
          : item.ses_dosya
        : `dersler/${lesson.slug}/ses/${itemId}.mp3`;

      const altFolder =
        lesson.slug === 'ders1_harfler' && item.ses_dosya
          ? `dersler/01_elifba_harfler/${item.ses_dosya}`
          : undefined;

      const paths = [sesFile, ...(altFolder ? [altFolder] : [])];
      const titleName = item.ad || item.okunus || itemId;

      entries.push({
        id: `ders:${lesson.slug}:${itemId}`,
        category: 'dersler',
        groupLabel,
        label: item.okunus && item.okunus !== titleName ? `${titleName} (${item.okunus})` : titleName,
        arabicText: item.yazi,
        defaultPaths: paths,
        targetUploadPath: sesFile,
        ttsFallbackText: item.okunus || item.ad || itemId,
      });
    }
  }
  return entries;
}

const GAME_ENTRIES: AudioCatalogEntry[] = [
  // 01_hicret
  {
    id: 'oyun:01_hicret:sevr_web',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'Sevr Mağarası — Örümcek Ağı',
    defaultPaths: ['oyunlar/01_hicret/sesler/sevr_web.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/sevr_web.mp3',
    ttsFallbackText: 'Sevr mağarasının girişini örümcek ağı ördü!',
  },
  {
    id: 'oyun:01_hicret:sevr_doves',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'Sevr Mağarası — Güvercinler',
    defaultPaths: ['oyunlar/01_hicret/sesler/sevr_doves.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/sevr_doves.mp3',
    ttsFallbackText: 'Güvercinleri sevgiyle besledin!',
  },
  {
    id: 'oyun:01_hicret:sevr_cat',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'Çöl Kedisine Su Verme',
    defaultPaths: ['oyunlar/01_hicret/sesler/sevr_cat.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/sevr_cat.mp3',
    ttsFallbackText: 'Susamış kediye su verdin!',
  },
  {
    id: 'oyun:01_hicret:deed_water',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'İyilik Görevi — Susayana Su Ver',
    defaultPaths: ['oyunlar/01_hicret/sesler/deed_water.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/deed_water.mp3',
    ttsFallbackText: 'Susayana Su Ver görevi tamamlandı!',
  },
  {
    id: 'oyun:01_hicret:deed_dates',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'İyilik Görevi — Hurma Paylaş',
    defaultPaths: ['oyunlar/01_hicret/sesler/deed_dates.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/deed_dates.mp3',
    ttsFallbackText: 'Aç Yolcuya Hurma Paylaş görevi tamamlandı!',
  },
  {
    id: 'oyun:01_hicret:deed_basket',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'İyilik Görevi — Yaşlıya Yardım',
    defaultPaths: ['oyunlar/01_hicret/sesler/deed_basket.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/deed_basket.mp3',
    ttsFallbackText: 'Yaşlının Sepetini Taşı görevi tamamlandı!',
  },
  {
    id: 'oyun:01_hicret:deed_mercy',
    category: 'oyunlar',
    groupLabel: 'Oyun 1: Hicret Macerası',
    label: 'İyilik Görevi — Merhamet & Güven',
    defaultPaths: ['oyunlar/01_hicret/sesler/deed_mercy.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/deed_mercy.mp3',
    ttsFallbackText: 'Merhamet & Güven Ver görevi tamamlandı!',
  },

  // 02_muezza
  {
    id: 'oyun:02_muezza:intro',
    category: 'oyunlar',
    groupLabel: 'Oyun 2: Müezzâ Avlusu',
    label: 'Müezzâ Hoş Geldin Anonsu',
    defaultPaths: ['oyunlar/02_muezza/sesler/intro.mp3'],
    targetUploadPath: 'oyunlar/02_muezza/sesler/intro.mp3',
    ttsFallbackText: 'Miyav! Bugün avluda harf ve hece işaretlerini arıyoruz!',
  },
  {
    id: 'oyun:02_muezza:stage2',
    category: 'oyunlar',
    groupLabel: 'Oyun 2: Müezzâ Avlusu',
    label: '2. Aşama: Teras Zıplaması Yönergesi',
    defaultPaths: ['oyunlar/02_muezza/sesler/stage2.mp3'],
    targetUploadPath: 'oyunlar/02_muezza/sesler/stage2.mp3',
    ttsFallbackText: 'Şimdi 2. Aşama: Zıplama minderinden atlayıp terastaki harfi bul!',
  },
  {
    id: 'oyun:02_muezza:stage3',
    category: 'oyunlar',
    groupLabel: 'Oyun 2: Müezzâ Avlusu',
    label: '3. Aşama: Harf Sandığı Yönergesi',
    defaultPaths: ['oyunlar/02_muezza/sesler/stage3.mp3'],
    targetUploadPath: 'oyunlar/02_muezza/sesler/stage3.mp3',
    ttsFallbackText: 'Son Aşama: Doğru harf hazine sandığını aç!',
  },
  {
    id: 'oyun:02_muezza:victory',
    category: 'oyunlar',
    groupLabel: 'Oyun 2: Müezzâ Avlusu',
    label: 'Müezzâ Şampiyonu Kutlaması',
    defaultPaths: ['oyunlar/02_muezza/sesler/victory.mp3'],
    targetUploadPath: 'oyunlar/02_muezza/sesler/victory.mp3',
    ttsFallbackText: 'Miyav! Aferin sana! Medrese avlusundaki tüm aşamaları başardın!',
  },

  // 03_kitmir (All Prayer / Dua parts!)
  {
    id: 'oyun:03_kitmir:dua_bismillah',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Bismillâh',
    arabicText: 'بِسْمِ اللّٰهِ',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_bismillah.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_bismillah.mp3',
    ttsFallbackText: 'Bismillâh',
  },
  {
    id: 'oyun:03_kitmir:dua_ve_ala',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Ve Alâ',
    arabicText: 'وَعَلَى',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_ve_ala.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_ve_ala.mp3',
    ttsFallbackText: 'Ve Alâ',
  },
  {
    id: 'oyun:03_kitmir:dua_bereketillah',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Bereketillâh',
    arabicText: 'بَرَكَةِ اللّٰهِ',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_bereketillah.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_bereketillah.mp3',
    ttsFallbackText: 'Bereketillâh',
  },
  {
    id: 'oyun:03_kitmir:dua_elhamdulillah',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Elhamdülillâh',
    arabicText: 'اَلْحَمْدُ لِلّٰهِ',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_elhamdulillah.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_elhamdulillah.mp3',
    ttsFallbackText: 'Elhamdülillâh',
  },
  {
    id: 'oyun:03_kitmir:dua_sukran',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Şükran',
    arabicText: 'شُكْرًا',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_sukran.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_sukran.mp3',
    ttsFallbackText: 'Şükran',
  },
  {
    id: 'oyun:03_kitmir:dua_ya_rabb',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Yâ Rabb',
    arabicText: 'يَا رَبِّ',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_ya_rabb.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_ya_rabb.mp3',
    ttsFallbackText: 'Yâ Rabb',
  },
  {
    id: 'oyun:03_kitmir:dua_tevekkeltu',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Tevekkeltü',
    arabicText: 'تَوَكَّلْتُ',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_tevekkeltu.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_tevekkeltu.mp3',
    ttsFallbackText: 'Tevekkeltü',
  },
  {
    id: 'oyun:03_kitmir:dua_alallah',
    category: 'oyunlar',
    groupLabel: 'Oyun 3: Kıtmir Dua Vahası',
    label: 'Dua Kelimesi: Alallâh',
    arabicText: 'عَلَى اللّٰهِ',
    defaultPaths: ['oyunlar/03_kitmir/sesler/dua_alallah.mp3'],
    targetUploadPath: 'oyunlar/03_kitmir/sesler/dua_alallah.mp3',
    ttsFallbackText: 'Alallâh',
  },

  // 04_abdest
  {
    id: 'oyun:04_abdest:step_1',
    category: 'oyunlar',
    groupLabel: 'Oyun 4: Şadırvan Avlusu',
    label: '1. Adım: Niyet & Eller (Besmele)',
    defaultPaths: ['oyunlar/04_abdest/sesler/step_1.mp3'],
    targetUploadPath: 'oyunlar/04_abdest/sesler/step_1.mp3',
    ttsFallbackText: '1. Adım: Niyet ve Eller. Besmele çekip elleri bileklere kadar 3 kez yıka!',
  },
  {
    id: 'oyun:04_abdest:step_2',
    category: 'oyunlar',
    groupLabel: 'Oyun 4: Şadırvan Avlusu',
    label: '2. Adım: Ağız & Burun',
    defaultPaths: ['oyunlar/04_abdest/sesler/step_2.mp3'],
    targetUploadPath: 'oyunlar/04_abdest/sesler/step_2.mp3',
    ttsFallbackText: '2. Adım: Ağız ve Burun. Sağ elle ağzı ve burnu 3 kez temizle!',
  },
  {
    id: 'oyun:04_abdest:step_3',
    category: 'oyunlar',
    groupLabel: 'Oyun 4: Şadırvan Avlusu',
    label: '3. Adım: Yüz & Kollar',
    defaultPaths: ['oyunlar/04_abdest/sesler/step_3.mp3'],
    targetUploadPath: 'oyunlar/04_abdest/sesler/step_3.mp3',
    ttsFallbackText: '3. Adım: Yüz ve Kollar. Yüzü ve dirseklerle kolları 3 kez yıka!',
  },
  {
    id: 'oyun:04_abdest:step_4',
    category: 'oyunlar',
    groupLabel: 'Oyun 4: Şadırvan Avlusu',
    label: '4. Adım: Baş & Kulak Mesh',
    defaultPaths: ['oyunlar/04_abdest/sesler/step_4.mp3'],
    targetUploadPath: 'oyunlar/04_abdest/sesler/step_4.mp3',
    ttsFallbackText: '4. Adım: Baş ve Kulak. Islak elle başı, kulakları ve boynu mesh et.',
  },
  {
    id: 'oyun:04_abdest:step_5',
    category: 'oyunlar',
    groupLabel: 'Oyun 4: Şadırvan Avlusu',
    label: '5. Adım: Ayakların Yıkanması',
    defaultPaths: ['oyunlar/04_abdest/sesler/step_5.mp3'],
    targetUploadPath: 'oyunlar/04_abdest/sesler/step_5.mp3',
    ttsFallbackText: '5. Adım: Ayaklar. Sağ ve sol ayağı topuklarla 3 kez yıka!',
  },

  // 05_zeka
  {
    id: 'oyun:05_zeka:tip_elif',
    category: 'oyunlar',
    groupLabel: 'Oyun 5: Yıldızlı Rasathane',
    label: 'Hafıza İpucu — Elif',
    arabicText: 'ا',
    defaultPaths: ['oyunlar/05_zeka/sesler/tip_elif.mp3'],
    targetUploadPath: 'oyunlar/05_zeka/sesler/tip_elif.mp3',
    ttsFallbackText: 'Elif harfi! Alfabenin ilk harfidir.',
  },
  {
    id: 'oyun:05_zeka:tip_ba',
    category: 'oyunlar',
    groupLabel: 'Oyun 5: Yıldızlı Rasathane',
    label: 'Hafıza İpucu — Bâ',
    arabicText: 'ب',
    defaultPaths: ['oyunlar/05_zeka/sesler/tip_ba.mp3'],
    targetUploadPath: 'oyunlar/05_zeka/sesler/tip_ba.mp3',
    ttsFallbackText: 'Bâ harfi! Altında tek nokta vardır.',
  },
  {
    id: 'oyun:05_zeka:tip_ta',
    category: 'oyunlar',
    groupLabel: 'Oyun 5: Yıldızlı Rasathane',
    label: 'Hafıza İpucu — Tâ',
    arabicText: 'ت',
    defaultPaths: ['oyunlar/05_zeka/sesler/tip_ta.mp3'],
    targetUploadPath: 'oyunlar/05_zeka/sesler/tip_ta.mp3',
    ttsFallbackText: 'Tâ harfi! İçinde iki nokta bulunur.',
  },
  {
    id: 'oyun:05_zeka:tip_cim',
    category: 'oyunlar',
    groupLabel: 'Oyun 5: Yıldızlı Rasathane',
    label: 'Hafıza İpucu — Cim',
    arabicText: 'ج',
    defaultPaths: ['oyunlar/05_zeka/sesler/tip_cim.mp3'],
    targetUploadPath: 'oyunlar/05_zeka/sesler/tip_cim.mp3',
    ttsFallbackText: 'Cim harfi! Ortasında tek nokta vardır.',
  },
  {
    id: 'oyun:05_zeka:victory',
    category: 'oyunlar',
    groupLabel: 'Oyun 5: Yıldızlı Rasathane',
    label: 'Rasathane Zaferi',
    defaultPaths: ['oyunlar/05_zeka/sesler/victory.mp3'],
    targetUploadPath: 'oyunlar/05_zeka/sesler/victory.mp3',
    ttsFallbackText: 'Mâşâallah! Rasathanedeki tüm hafıza turlarını kazandın!',
  },

  // 06_sartlar
  {
    id: 'oyun:06_sartlar:islam_1',
    category: 'oyunlar',
    groupLabel: 'Oyun 6: İslam & İman Şartları',
    label: 'İslam Şartı 1: Kelime-i Şehadet',
    defaultPaths: ['oyunlar/06_sartlar/sesler/islam_1.mp3'],
    targetUploadPath: 'oyunlar/06_sartlar/sesler/islam_1.mp3',
    ttsFallbackText: "1. Kelime-i Şehadet: Allah'ın birliğine ve Hz. Muhammed'in elçisi olduğuna inanmak.",
  },
  {
    id: 'oyun:06_sartlar:islam_2',
    category: 'oyunlar',
    groupLabel: 'Oyun 6: İslam & İman Şartları',
    label: 'İslam Şartı 2: Namaz Kılmak',
    defaultPaths: ['oyunlar/06_sartlar/sesler/islam_2.mp3'],
    targetUploadPath: 'oyunlar/06_sartlar/sesler/islam_2.mp3',
    ttsFallbackText: '2. Namaz Kılmak: Günde beş vakit namaz kılarak Allah ile bağ kurmak.',
  },
  {
    id: 'oyun:06_sartlar:islam_3',
    category: 'oyunlar',
    groupLabel: 'Oyun 6: İslam & İman Şartları',
    label: 'İslam Şartı 3: Zekât Vermek',
    defaultPaths: ['oyunlar/06_sartlar/sesler/islam_3.mp3'],
    targetUploadPath: 'oyunlar/06_sartlar/sesler/islam_3.mp3',
    ttsFallbackText: '3. Zekât Vermek: Malımızın bir kısmını ihtiyaç sahipleriyle paylaşmak.',
  },
  {
    id: 'oyun:06_sartlar:islam_4',
    category: 'oyunlar',
    groupLabel: 'Oyun 6: İslam & İman Şartları',
    label: 'İslam Şartı 4: Oruç Tutmak',
    defaultPaths: ['oyunlar/06_sartlar/sesler/islam_4.mp3'],
    targetUploadPath: 'oyunlar/06_sartlar/sesler/islam_4.mp3',
    ttsFallbackText: '4. Oruç Tutmak: Ramazan ayında oruç tutarak sabır ve şükrü yaşamak.',
  },
  {
    id: 'oyun:06_sartlar:islam_5',
    category: 'oyunlar',
    groupLabel: 'Oyun 6: İslam & İman Şartları',
    label: 'İslam Şartı 5: Hacca Gitmek',
    defaultPaths: ['oyunlar/06_sartlar/sesler/islam_5.mp3'],
    targetUploadPath: 'oyunlar/06_sartlar/sesler/islam_5.mp3',
    ttsFallbackText: '5. Hacca Gitmek: Gücü yetenlerin ömründe bir defa Kâbe’yi ziyaret etmesi.',
  },
];

const COMMON_AND_EFFECT_ENTRIES: AudioCatalogEntry[] = [
  {
    id: 'ortak:basla',
    category: 'ortak',
    groupLabel: 'Ortak Konuşmalar',
    label: 'Başlangıç Karşılaması',
    defaultPaths: ['ortak/konusmalar/basla.mp3'],
    targetUploadPath: 'ortak/konusmalar/basla.mp3',
    ttsFallbackText: 'Hadi dersimize ve maceramıza başlayalım!',
  },
  {
    id: 'ortak:ovgu1',
    category: 'ortak',
    groupLabel: 'Ortak Konuşmalar',
    label: 'Övgü 1 (Aferin / Mâşâallah)',
    defaultPaths: ['ortak/konusmalar/ovgu1.mp3'],
    targetUploadPath: 'ortak/konusmalar/ovgu1.mp3',
    ttsFallbackText: 'Mâşâallah! Çok güzel!',
  },
  {
    id: 'ortak:ovgu2',
    category: 'ortak',
    groupLabel: 'Ortak Konuşmalar',
    label: 'Övgü 2 (Harikasın)',
    defaultPaths: ['ortak/konusmalar/ovgu2.mp3'],
    targetUploadPath: 'ortak/konusmalar/ovgu2.mp3',
    ttsFallbackText: 'Harikasın, böyle devam et!',
  },
  {
    id: 'ortak:devam',
    category: 'ortak',
    groupLabel: 'Ortak Konuşmalar',
    label: 'Sonraki Aşamaya Geçiş',
    defaultPaths: ['ortak/konusmalar/devam.mp3'],
    targetUploadPath: 'ortak/konusmalar/devam.mp3',
    ttsFallbackText: 'Şimdi sıradaki bölüme geçelim!',
  },
  {
    id: 'ortak:bitis',
    category: 'ortak',
    groupLabel: 'Ortak Konuşmalar',
    label: 'Ders / Oyun Bitiş Kutlaması',
    defaultPaths: ['ortak/konusmalar/bitis.mp3'],
    targetUploadPath: 'ortak/konusmalar/bitis.mp3',
    ttsFallbackText: 'Tebrikler, bu bölümü başarıyla tamamladın!',
  },
  {
    id: 'efekt:dogru',
    category: 'efektler',
    groupLabel: 'Oyun & Ders Efektleri',
    label: 'Doğru Cevap (Kanun / Ud)',
    defaultPaths: ['dersler/ders1_harfler/efekt/dogru_kanun.mp3'],
    targetUploadPath: 'dersler/ders1_harfler/efekt/dogru_kanun.mp3',
    ttsFallbackText: 'Doğru cevap zil sesi',
  },
  {
    id: 'efekt:yanlis',
    category: 'efektler',
    groupLabel: 'Oyun & Ders Efektleri',
    label: 'Yanlış / Uyarı Sesi (Ney)',
    defaultPaths: ['dersler/ders1_harfler/efekt/yanlis_ney.mp3'],
    targetUploadPath: 'dersler/ders1_harfler/efekt/yanlis_ney.mp3',
    ttsFallbackText: 'Yumuşak uyarı sesi',
  },
  {
    id: 'efekt:asama',
    category: 'efektler',
    groupLabel: 'Oyun & Ders Efektleri',
    label: 'Aşama Tamamlandı (İlahi)',
    defaultPaths: ['dersler/ders1_harfler/efekt/asama_ilahi.mp3'],
    targetUploadPath: 'dersler/ders1_harfler/efekt/asama_ilahi.mp3',
    ttsFallbackText: 'Aşama geçiş melodisi',
  },
  {
    id: 'efekt:talaal',
    category: 'efektler',
    groupLabel: 'Oyun & Ders Efektleri',
    label: 'Kutlama Ezgisi (Talâl Bedrü Aleynâ)',
    defaultPaths: ['oyunlar/01_hicret/sesler/talaal_bedru.mp3'],
    targetUploadPath: 'oyunlar/01_hicret/sesler/talaal_bedru.mp3',
    ttsFallbackText: 'Talâl bedru aleynâ min seniyyâtil vedâ',
  },
];

export const AUDIO_CATALOG: AudioCatalogEntry[] = [
  ...buildLessonEntries(),
  ...GAME_ENTRIES,
  ...COMMON_AND_EFFECT_ENTRIES,
];

export function findAudioCatalogEntryByUrl(url: string): AudioCatalogEntry | undefined {
  const clean = url.replace(/^\.?\//, '');
  return AUDIO_CATALOG.find(
    (entry) =>
      entry.targetUploadPath === clean ||
      entry.defaultPaths.some((p) => p.replace(/^\.?\//, '') === clean)
  );
}
