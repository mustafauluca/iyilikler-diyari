import { Lesson, Stage } from "../types";

export const ALL_LESSONS: Lesson[] = [
  {
    "baslik": "Harfler",
    "emoji": "🔤",
    "sira": 1,
    "renk": [
      "#667eea",
      "#764ba2"
    ],
    "kapak_yazi": "ا ب ت",
    "kisa": "28 harfi 4 aşamada öğren: 7 → 14 → 21 → 28",
    "metinler": {
      "ders_adi": "elif ba harfleri"
    },
    "ogeler": {
      "h01": {
        "yazi": "ا",
        "ad": "Elif",
        "okunus": "Elif",
        "ses_dosya": "ses/01.mp3",
        "ses": "'A' sesi çıkarır",
        "sekil": "Düz bir çizgi gibi: | (noktası yok)",
        "benzer": "Lâm'a benzer. Elif tek çizgidir, lâmın yanında bir çizgi daha vardır.",
        "ornek": "أرنب - Tavşan 🐰"
      },
      "h02": {
        "yazi": "ب",
        "ad": "Bâ",
        "okunus": "Be",
        "ses_dosya": "ses/02.mp3",
        "ses": "'B' sesi çıkarır",
        "sekil": "Yatay bir çizgi, altında bir kıvrım, altında 1 nokta",
        "benzer": "Tâ ve Sâ'ya çok benzer! Nokta sayısına dikkat: Bâ'da 1 nokta.",
        "ornek": "باب - Kapı 🚪",
        "grup": "b"
      },
      "h03": {
        "yazi": "ت",
        "ad": "Tâ",
        "okunus": "Te",
        "ses_dosya": "ses/03.mp3",
        "ses": "'T' sesi çıkarır",
        "sekil": "Bâ gibi ama üstünde 2 nokta var",
        "benzer": "Bâ (1 nokta) ve Sâ (3 nokta) ile karıştırma! Tâ'da 2 nokta var.",
        "ornek": "تفاحة - Elma 🍎",
        "grup": "b"
      },
      "h04": {
        "yazi": "ث",
        "ad": "Sâ",
        "okunus": "Se",
        "ses_dosya": "ses/04.mp3",
        "ses": "İnce 'S' sesi çıkarır",
        "sekil": "Bâ gibi ama üstünde 3 nokta var",
        "benzer": "Bâ (1 nokta) ve Tâ (2 nokta) ile karıştırma! Sâ'da 3 nokta var.",
        "ornek": "ثعلب - Tilki 🦊",
        "grup": "b"
      },
      "h05": {
        "yazi": "ج",
        "ad": "Cim",
        "okunus": "Cim",
        "ses_dosya": "ses/05.mp3",
        "ses": "'C' sesi çıkarır",
        "sekil": "Bir çengel gibi, ortasında 1 nokta",
        "benzer": "Hâ'ya benzer ama Cim'de ortada 1 nokta var.",
        "ornek": "جمل - Deve 🐪",
        "grup": "c"
      },
      "h06": {
        "yazi": "ح",
        "ad": "Hâ",
        "okunus": "Ha",
        "ses_dosya": "ses/06.mp3",
        "ses": "Boğazdan gelen nefesli 'H' sesi",
        "sekil": "Cim gibi çengel ama noktasız",
        "benzer": "Cim'e benzer! Hâ'nın noktası yoktur.",
        "ornek": "حوت - Balina 🐋",
        "grup": "c"
      },
      "h07": {
        "yazi": "خ",
        "ad": "Hı",
        "okunus": "Hı",
        "ses_dosya": "ses/07.mp3",
        "ses": "Gırtlağı titreten 'H' sesi",
        "sekil": "Hâ gibi çengel, üstünde 1 nokta",
        "benzer": "Hâ (noktasız) ve Cim (ortada nokta) ile karıştırma! Hı'da nokta üsttedir.",
        "ornek": "خبز - Ekmek 🍞",
        "grup": "c"
      },
      "h08": {
        "yazi": "د",
        "ad": "Dâl",
        "okunus": "Dal",
        "ses_dosya": "ses/08.mp3",
        "ses": "'D' sesi çıkarır",
        "sekil": "Küçük bir yay gibi: )",
        "benzer": "Zel'e benzer! Dâl'in üzerinde nokta yoktur.",
        "ornek": "دب - Ayı 🐻",
        "grup": "d"
      },
      "h09": {
        "yazi": "ذ",
        "ad": "Zel",
        "okunus": "Zel",
        "ses_dosya": "ses/09.mp3",
        "ses": "İnce 'Z' sesi çıkarır",
        "sekil": "Dâl gibi yay, üstünde 1 nokta",
        "benzer": "Dâl ile karıştırma! Zel'in üstünde 1 nokta vardır.",
        "ornek": "ذرة - Mısır 🌽",
        "grup": "d"
      },
      "h10": {
        "yazi": "ر",
        "ad": "Ra",
        "okunus": "Ra",
        "ses_dosya": "ses/10.mp3",
        "ses": "'R' sesi çıkarır",
        "sekil": "Kısa bir kanca gibi, noktasız",
        "benzer": "Zey'e benzer! Ra kısa ve noktasızdır.",
        "ornek": "روزنامة - Takvim 📅",
        "grup": "r"
      },
      "h11": {
        "yazi": "ز",
        "ad": "Zey",
        "okunus": "Zey",
        "ses_dosya": "ses/11.mp3",
        "ses": "'Z' sesi çıkarır",
        "sekil": "Ra gibi kanca, üstünde 1 nokta",
        "benzer": "Ra ile karıştırma! Zey'in üstünde 1 nokta vardır.",
        "ornek": "زرافة - Zürafa 🦒",
        "grup": "r"
      },
      "h12": {
        "yazi": "س",
        "ad": "Sin",
        "okunus": "Sin",
        "ses_dosya": "ses/12.mp3",
        "ses": "'S' sesi çıkarır",
        "sekil": "Üç küçük diş gibi yan yana",
        "benzer": "Şın'a benzer! Sin'de nokta yoktur.",
        "ornek": "سمكة - Balık 🐟",
        "grup": "s"
      },
      "h13": {
        "yazi": "ش",
        "ad": "Şın",
        "okunus": "Şın",
        "ses_dosya": "ses/13.mp3",
        "ses": "'Ş' sesi çıkarır",
        "sekil": "Sin gibi dişler, üstünde 3 nokta",
        "benzer": "Sin ile karıştırma! Şın'da üstte 3 nokta vardır.",
        "ornek": "شمس - Güneş ☀️",
        "grup": "s"
      },
      "h14": {
        "yazi": "ص",
        "ad": "Sad",
        "okunus": "Sad",
        "ses_dosya": "ses/14.mp3",
        "ses": "Kalın 'S' sesi çıkarır",
        "sekil": "Düz bir çizgiden sonra dişler gibi",
        "benzer": "Dad'a benzer! Sad'da nokta yoktur.",
        "ornek": "صباح - Sabah 🌅",
        "grup": "sd"
      },
      "h15": {
        "yazi": "ض",
        "ad": "Dad",
        "okunus": "Dad",
        "ses_dosya": "ses/15.mp3",
        "ses": "Kalın 'D/Z' sesi çıkarır",
        "sekil": "Sad gibi, üstünde 1 nokta",
        "benzer": "Sad ile karıştırma! Dad'ın üstünde 1 nokta vardır.",
        "ornek": "ضوء - Işık 💡",
        "grup": "sd"
      },
      "h16": {
        "yazi": "ط",
        "ad": "Tı",
        "okunus": "Tı",
        "ses_dosya": "ses/16.mp3",
        "ses": "Kalın 'T' sesi çıkarır",
        "sekil": "Elif gibi düz çizgi, yanında küçük kavis",
        "benzer": "Zı ile karıştırma! Tı'nın üstünde nokta yoktur.",
        "ornek": "طائرة - Uçak ✈️",
        "grup": "t"
      },
      "h17": {
        "yazi": "ظ",
        "ad": "Zı",
        "okunus": "Zı",
        "ses_dosya": "ses/17.mp3",
        "ses": "Kalın 'Z' sesi çıkarır",
        "sekil": "Tı gibi, üstünde 1 nokta",
        "benzer": "Tı ile karıştırma! Zı'nın üstünde 1 nokta vardır.",
        "ornek": "ظرف - Zarf ✉️",
        "grup": "t"
      },
      "h18": {
        "yazi": "ع",
        "ad": "Ayn",
        "okunus": "Ayn",
        "ses_dosya": "ses/18.mp3",
        "ses": "Boğazdan gelen özel ses",
        "sekil": "3 rakamına benzeyen küçük bir kavis",
        "benzer": "Gayn'a benzer! Ayn'ın noktası yoktur.",
        "ornek": "عين - Göz 👁️",
        "grup": "a"
      },
      "h19": {
        "yazi": "غ",
        "ad": "Gayn",
        "okunus": "Gayn",
        "ses_dosya": "ses/19.mp3",
        "ses": "Gırtlağı titreten 'Ğ' benzeri ses",
        "sekil": "Ayn gibi kavis, üstünde 1 nokta",
        "benzer": "Ayn ile karıştırma! Gayn'ın üstünde 1 nokta vardır.",
        "ornek": "غزال - Ceylan 🦌",
        "grup": "a"
      },
      "h20": {
        "yazi": "ف",
        "ad": "Fa",
        "okunus": "Fa",
        "ses_dosya": "ses/20.mp3",
        "ses": "'F' sesi çıkarır",
        "sekil": "Bir daire içinde 1 nokta",
        "benzer": "Kaf'a benzer! Fa'da 1 nokta vardır.",
        "ornek": "فيل - Fil 🐘",
        "grup": "f"
      },
      "h21": {
        "yazi": "ق",
        "ad": "Kaf",
        "okunus": "Kaf",
        "ses_dosya": "ses/21.mp3",
        "ses": "Kalın 'K' sesi çıkarır",
        "sekil": "Fa gibi daire, içinde 2 nokta",
        "benzer": "Fa (1 nokta) ile karıştırma! Kaf'ta 2 nokta vardır.",
        "ornek": "قمر - Ay 🌙",
        "grup": "f"
      },
      "h22": {
        "yazi": "ك",
        "ad": "Kef",
        "okunus": "Kef",
        "ses_dosya": "ses/22.mp3",
        "ses": "'K' sesi çıkarır",
        "sekil": "Çengel gibi, içinde küçük çizgi",
        "benzer": "Kaf'a benzer! Kef'in içi boştur, noktasızdır.",
        "ornek": "كتاب - Kitap 📖"
      },
      "h23": {
        "yazi": "ل",
        "ad": "Lâm",
        "okunus": "Lam",
        "ses_dosya": "ses/23.mp3",
        "ses": "'L' sesi çıkarır",
        "sekil": "Bir çizgi ve altta kıvrım",
        "benzer": "Elif ile karıştırma! Lâmın altında kıvrım vardır.",
        "ornek": "ليمون - Limon 🍋"
      },
      "h24": {
        "yazi": "م",
        "ad": "Mim",
        "okunus": "Mim",
        "ses_dosya": "ses/24.mp3",
        "ses": "'M' sesi çıkarır",
        "sekil": "Bir daire ile yanında küçük kavis",
        "benzer": "Benzersizdir, daireye dikkat et!",
        "ornek": "موز - Muz 🍌"
      },
      "h25": {
        "yazi": "ن",
        "ad": "Nun",
        "okunus": "Nun",
        "ses_dosya": "ses/25.mp3",
        "ses": "'N' sesi çıkarır",
        "sekil": "Küçük bir kutu, üstünde 1 nokta",
        "benzer": "Bâ'ya benzer ama Nun bir kutucuktur.",
        "ornek": "نجمة - Yıldız ⭐",
        "grup": "b"
      },
      "h26": {
        "yazi": "و",
        "ad": "Vav",
        "okunus": "Vav",
        "ses_dosya": "ses/26.mp3",
        "ses": "'V' sesi çıkarır",
        "sekil": "Küçük bir damla gibi",
        "benzer": "Râ'ya benzer ama Vav daha uzundur.",
        "ornek": "وردة - Gül 🌹"
      },
      "h27": {
        "yazi": "ه",
        "ad": "He",
        "okunus": "He",
        "ses_dosya": "ses/27.mp3",
        "ses": "Yumuşak 'H' sesi çıkarır",
        "sekil": "Bir küçük çatı gibi",
        "benzer": "Cim'e benzer ama He'de nokta yoktur.",
        "ornek": "هدهد - Kuş 🐦"
      },
      "h28": {
        "yazi": "ي",
        "ad": "Ye",
        "okunus": "Ye",
        "ses_dosya": "ses/28.mp3",
        "ses": "'Y' sesi çıkarır",
        "sekil": "Nun gibi kutu, altında 2 nokta",
        "benzer": "Bâ ile karıştırma! Ye'nin noktaları alttadır.",
        "ornek": "يد - El ✋",
        "grup": "b"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "ilk 7 harf",
        "emoji": "🌱",
        "aciklama": "Bu aşamada şu yeni harfleri öğreniyoruz: Elif, Bâ, Tâ, Sâ, Cim, Hâ, Hı.",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "h01",
          "h02",
          "h03",
          "h04",
          "h05",
          "h06",
          "h07"
        ],
        "yeni": [
          "h01",
          "h02",
          "h03",
          "h04",
          "h05",
          "h06",
          "h07"
        ],
        "tanitim": [
          "h01",
          "h02",
          "h03",
          "h04",
          "h05",
          "h06",
          "h07"
        ]
      },
      {
        "id": "a2",
        "ad": "Aşama 2",
        "alt_ad": "ilk 14 harf",
        "emoji": "🌿",
        "aciklama": "Bu aşamada şu yeni harfleri öğreniyoruz: Dâl, Zel, Ra, Zey, Sin, Şın, Sad.",
        "test_sayisi": 3,
        "soru_sayisi": 10,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "h01",
          "h02",
          "h03",
          "h04",
          "h05",
          "h06",
          "h07",
          "h08",
          "h09",
          "h10",
          "h11",
          "h12",
          "h13",
          "h14"
        ],
        "yeni": [
          "h08",
          "h09",
          "h10",
          "h11",
          "h12",
          "h13",
          "h14"
        ],
        "tanitim": [
          "h08",
          "h09",
          "h10",
          "h11",
          "h12",
          "h13",
          "h14"
        ]
      },
      {
        "id": "a3",
        "ad": "Aşama 3",
        "alt_ad": "ilk 21 harf",
        "emoji": "🌳",
        "aciklama": "Bu aşamada şu yeni harfleri öğreniyoruz: Dad, Tı, Zı, Ayn, Gayn, Fa, Kaf.",
        "test_sayisi": 3,
        "soru_sayisi": 10,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "h01",
          "h02",
          "h03",
          "h04",
          "h05",
          "h06",
          "h07",
          "h08",
          "h09",
          "h10",
          "h11",
          "h12",
          "h13",
          "h14",
          "h15",
          "h16",
          "h17",
          "h18",
          "h19",
          "h20",
          "h21"
        ],
        "yeni": [
          "h15",
          "h16",
          "h17",
          "h18",
          "h19",
          "h20",
          "h21"
        ],
        "tanitim": [
          "h15",
          "h16",
          "h17",
          "h18",
          "h19",
          "h20",
          "h21"
        ]
      },
      {
        "id": "a4",
        "ad": "Aşama 4",
        "alt_ad": "tüm harfler (28)",
        "emoji": "🏆",
        "aciklama": "Bu aşamada tüm harfleri tekrar ediyoruz: Kef, Lâm, Mim, Nun, Vav, He, Ye.",
        "test_sayisi": 3,
        "soru_sayisi": 15,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "h01",
          "h02",
          "h03",
          "h04",
          "h05",
          "h06",
          "h07",
          "h08",
          "h09",
          "h10",
          "h11",
          "h12",
          "h13",
          "h14",
          "h15",
          "h16",
          "h17",
          "h18",
          "h19",
          "h20",
          "h21",
          "h22",
          "h23",
          "h24",
          "h25",
          "h26",
          "h27",
          "h28"
        ],
        "yeni": [
          "h22",
          "h23",
          "h24",
          "h25",
          "h26",
          "h27",
          "h28"
        ],
        "tanitim": [
          "h22",
          "h23",
          "h24",
          "h25",
          "h26",
          "h27",
          "h28"
        ]
      }
    ],
    "kapak": "cover.svg",
    "efektler": {
      "dogru": [
        "efekt/dogru_kanun.mp3",
        "efekt/dogru_ud.mp3",
        "efekt/dogru_ney.mp3"
      ],
      "yanlis": [
        "efekt/yanlis_ney.mp3"
      ],
      "secim": [
        "efekt/tik.mp3"
      ],
      "gecis": [
        "efekt/gecis.mp3"
      ],
      "asama": [
        "efekt/asama_ilahi.mp3"
      ],
      "ders": [
        "efekt/ders_bitti.mp3"
      ]
    },
    "slug": "ders1_harfler",
    "info": "DERS 1: HARFLER\n\nÖZET\n28 harfi 4 aşamada öğren: 7 → 14 → 21 → 28\n\nAŞAMALAR\n- Aşama 1: ilk 7 harf  (3 test x 15 soru, geçme: %80)\n- Aşama 2: ilk 14 harf  (3 test x 15 soru, geçme: %80)\n- Aşama 3: ilk 21 harf  (3 test x 15 soru, geçme: %80)\n- Aşama 4: tüm harfler (28)  (3 test x 15 soru, geçme: %80)\n\nAÇIKLAMA\nÇocuk harfin sesini dinler, üç seçenek arasından doğru yazıyı seçer. Her aşamada yeni 7 harf eklenir, eski harflerle karışık sorulur. Üç testi geçen çocuk sonraki aşamaya geçer.\n\nDOSYALAR\nders.json  : aşamalar, sorular, metinler (düzenlenebilir)\nders.php   : bu dersin kendi PHP dosyası (veri + skor kaydı)\nskor.csv   : test sonuçları\nses/       : harf/hece/anons sesleri (mp3). Dosya yoksa tarayıcı sesi (TTS) okur.\nefekt/     : doğru/yanlış/geçiş efektleri (ud, kanun, ney, ilahi). Aynı adla kendi kayıtlarınızı koyabilirsiniz.\ncover.svg  : ders kapak resmi (png/jpg yapmak için ders.json \"kapak\" alanını değiştirin)\n"
  },
  {
    "baslik": "Harekeler",
    "emoji": "✨",
    "sira": 2,
    "renk": [
      "#f093fb",
      "#f5576c"
    ],
    "kapak_yazi": "بَ بِ بُ",
    "kisa": "Üstün, esre ve ötre ile harfleri oku",
    "metinler": {
      "ders_adi": "harekeler"
    },
    "ogeler": {
      "h01_ustun": {
        "yazi": "أَ",
        "okunus": "e",
        "harf": "h01",
        "hareke": "ustun",
        "ad": "Elif + Üstün",
        "ses": "Elif harfi üstün ile \"e\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "أَ  →  e"
      },
      "h01_esre": {
        "yazi": "إِ",
        "okunus": "i",
        "harf": "h01",
        "hareke": "esre",
        "ad": "Elif + Esre",
        "ses": "Elif harfi esre ile \"i\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "إِ  →  i"
      },
      "h01_otre": {
        "yazi": "أُ",
        "okunus": "u",
        "harf": "h01",
        "hareke": "otre",
        "ad": "Elif + Ötre",
        "ses": "Elif harfi ötre ile \"u\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "أُ  →  u"
      },
      "h02_ustun": {
        "yazi": "بَ",
        "okunus": "be",
        "harf": "h02",
        "hareke": "ustun",
        "ad": "Bâ + Üstün",
        "ses": "Bâ harfi üstün ile \"be\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "بَ  →  be"
      },
      "h02_esre": {
        "yazi": "بِ",
        "okunus": "bi",
        "harf": "h02",
        "hareke": "esre",
        "ad": "Bâ + Esre",
        "ses": "Bâ harfi esre ile \"bi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "بِ  →  bi"
      },
      "h02_otre": {
        "yazi": "بُ",
        "okunus": "bu",
        "harf": "h02",
        "hareke": "otre",
        "ad": "Bâ + Ötre",
        "ses": "Bâ harfi ötre ile \"bu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "بُ  →  bu"
      },
      "h03_ustun": {
        "yazi": "تَ",
        "okunus": "te",
        "harf": "h03",
        "hareke": "ustun",
        "ad": "Tâ + Üstün",
        "ses": "Tâ harfi üstün ile \"te\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "تَ  →  te"
      },
      "h03_esre": {
        "yazi": "تِ",
        "okunus": "ti",
        "harf": "h03",
        "hareke": "esre",
        "ad": "Tâ + Esre",
        "ses": "Tâ harfi esre ile \"ti\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "تِ  →  ti"
      },
      "h03_otre": {
        "yazi": "تُ",
        "okunus": "tu",
        "harf": "h03",
        "hareke": "otre",
        "ad": "Tâ + Ötre",
        "ses": "Tâ harfi ötre ile \"tu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "تُ  →  tu"
      },
      "h04_ustun": {
        "yazi": "ثَ",
        "okunus": "se",
        "harf": "h04",
        "hareke": "ustun",
        "ad": "Sâ + Üstün",
        "ses": "Sâ harfi üstün ile \"se\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "ثَ  →  se"
      },
      "h04_esre": {
        "yazi": "ثِ",
        "okunus": "si",
        "harf": "h04",
        "hareke": "esre",
        "ad": "Sâ + Esre",
        "ses": "Sâ harfi esre ile \"si\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "ثِ  →  si"
      },
      "h04_otre": {
        "yazi": "ثُ",
        "okunus": "su",
        "harf": "h04",
        "hareke": "otre",
        "ad": "Sâ + Ötre",
        "ses": "Sâ harfi ötre ile \"su\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "ثُ  →  su"
      },
      "h05_ustun": {
        "yazi": "جَ",
        "okunus": "ce",
        "harf": "h05",
        "hareke": "ustun",
        "ad": "Cim + Üstün",
        "ses": "Cim harfi üstün ile \"ce\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "جَ  →  ce"
      },
      "h05_esre": {
        "yazi": "جِ",
        "okunus": "ci",
        "harf": "h05",
        "hareke": "esre",
        "ad": "Cim + Esre",
        "ses": "Cim harfi esre ile \"ci\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "جِ  →  ci"
      },
      "h05_otre": {
        "yazi": "جُ",
        "okunus": "cu",
        "harf": "h05",
        "hareke": "otre",
        "ad": "Cim + Ötre",
        "ses": "Cim harfi ötre ile \"cu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "جُ  →  cu"
      },
      "h06_ustun": {
        "yazi": "حَ",
        "okunus": "he",
        "harf": "h06",
        "hareke": "ustun",
        "ad": "Hâ + Üstün",
        "ses": "Hâ harfi üstün ile \"he\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "حَ  →  he"
      },
      "h06_esre": {
        "yazi": "حِ",
        "okunus": "hi",
        "harf": "h06",
        "hareke": "esre",
        "ad": "Hâ + Esre",
        "ses": "Hâ harfi esre ile \"hi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "حِ  →  hi"
      },
      "h06_otre": {
        "yazi": "حُ",
        "okunus": "hu",
        "harf": "h06",
        "hareke": "otre",
        "ad": "Hâ + Ötre",
        "ses": "Hâ harfi ötre ile \"hu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "حُ  →  hu"
      },
      "h07_ustun": {
        "yazi": "خَ",
        "okunus": "ha",
        "harf": "h07",
        "hareke": "ustun",
        "ad": "Hı + Üstün",
        "ses": "Hı harfi üstün ile \"ha\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "خَ  →  ha"
      },
      "h07_esre": {
        "yazi": "خِ",
        "okunus": "hı",
        "harf": "h07",
        "hareke": "esre",
        "ad": "Hı + Esre",
        "ses": "Hı harfi esre ile \"hı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "خِ  →  hı"
      },
      "h07_otre": {
        "yazi": "خُ",
        "okunus": "hu",
        "harf": "h07",
        "hareke": "otre",
        "ad": "Hı + Ötre",
        "ses": "Hı harfi ötre ile \"hu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "خُ  →  hu"
      },
      "h08_ustun": {
        "yazi": "دَ",
        "okunus": "de",
        "harf": "h08",
        "hareke": "ustun",
        "ad": "Dâl + Üstün",
        "ses": "Dâl harfi üstün ile \"de\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "دَ  →  de"
      },
      "h08_esre": {
        "yazi": "دِ",
        "okunus": "di",
        "harf": "h08",
        "hareke": "esre",
        "ad": "Dâl + Esre",
        "ses": "Dâl harfi esre ile \"di\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "دِ  →  di"
      },
      "h08_otre": {
        "yazi": "دُ",
        "okunus": "du",
        "harf": "h08",
        "hareke": "otre",
        "ad": "Dâl + Ötre",
        "ses": "Dâl harfi ötre ile \"du\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "دُ  →  du"
      },
      "h09_ustun": {
        "yazi": "ذَ",
        "okunus": "ze",
        "harf": "h09",
        "hareke": "ustun",
        "ad": "Zel + Üstün",
        "ses": "Zel harfi üstün ile \"ze\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "ذَ  →  ze"
      },
      "h09_esre": {
        "yazi": "ذِ",
        "okunus": "zi",
        "harf": "h09",
        "hareke": "esre",
        "ad": "Zel + Esre",
        "ses": "Zel harfi esre ile \"zi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "ذِ  →  zi"
      },
      "h09_otre": {
        "yazi": "ذُ",
        "okunus": "zu",
        "harf": "h09",
        "hareke": "otre",
        "ad": "Zel + Ötre",
        "ses": "Zel harfi ötre ile \"zu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "ذُ  →  zu"
      },
      "h10_ustun": {
        "yazi": "رَ",
        "okunus": "re",
        "harf": "h10",
        "hareke": "ustun",
        "ad": "Ra + Üstün",
        "ses": "Ra harfi üstün ile \"re\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "رَ  →  re"
      },
      "h10_esre": {
        "yazi": "رِ",
        "okunus": "ri",
        "harf": "h10",
        "hareke": "esre",
        "ad": "Ra + Esre",
        "ses": "Ra harfi esre ile \"ri\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "رِ  →  ri"
      },
      "h10_otre": {
        "yazi": "رُ",
        "okunus": "ru",
        "harf": "h10",
        "hareke": "otre",
        "ad": "Ra + Ötre",
        "ses": "Ra harfi ötre ile \"ru\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "رُ  →  ru"
      },
      "h11_ustun": {
        "yazi": "زَ",
        "okunus": "ze",
        "harf": "h11",
        "hareke": "ustun",
        "ad": "Zey + Üstün",
        "ses": "Zey harfi üstün ile \"ze\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "زَ  →  ze"
      },
      "h11_esre": {
        "yazi": "زِ",
        "okunus": "zi",
        "harf": "h11",
        "hareke": "esre",
        "ad": "Zey + Esre",
        "ses": "Zey harfi esre ile \"zi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "زِ  →  zi"
      },
      "h11_otre": {
        "yazi": "زُ",
        "okunus": "zu",
        "harf": "h11",
        "hareke": "otre",
        "ad": "Zey + Ötre",
        "ses": "Zey harfi ötre ile \"zu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "زُ  →  zu"
      },
      "h12_ustun": {
        "yazi": "سَ",
        "okunus": "se",
        "harf": "h12",
        "hareke": "ustun",
        "ad": "Sin + Üstün",
        "ses": "Sin harfi üstün ile \"se\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "سَ  →  se"
      },
      "h12_esre": {
        "yazi": "سِ",
        "okunus": "si",
        "harf": "h12",
        "hareke": "esre",
        "ad": "Sin + Esre",
        "ses": "Sin harfi esre ile \"si\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "سِ  →  si"
      },
      "h12_otre": {
        "yazi": "سُ",
        "okunus": "su",
        "harf": "h12",
        "hareke": "otre",
        "ad": "Sin + Ötre",
        "ses": "Sin harfi ötre ile \"su\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "سُ  →  su"
      },
      "h13_ustun": {
        "yazi": "شَ",
        "okunus": "şe",
        "harf": "h13",
        "hareke": "ustun",
        "ad": "Şın + Üstün",
        "ses": "Şın harfi üstün ile \"şe\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "شَ  →  şe"
      },
      "h13_esre": {
        "yazi": "شِ",
        "okunus": "şi",
        "harf": "h13",
        "hareke": "esre",
        "ad": "Şın + Esre",
        "ses": "Şın harfi esre ile \"şi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "شِ  →  şi"
      },
      "h13_otre": {
        "yazi": "شُ",
        "okunus": "şu",
        "harf": "h13",
        "hareke": "otre",
        "ad": "Şın + Ötre",
        "ses": "Şın harfi ötre ile \"şu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "شُ  →  şu"
      },
      "h14_ustun": {
        "yazi": "صَ",
        "okunus": "sa",
        "harf": "h14",
        "hareke": "ustun",
        "ad": "Sad + Üstün",
        "ses": "Sad harfi üstün ile \"sa\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "صَ  →  sa"
      },
      "h14_esre": {
        "yazi": "صِ",
        "okunus": "sı",
        "harf": "h14",
        "hareke": "esre",
        "ad": "Sad + Esre",
        "ses": "Sad harfi esre ile \"sı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "صِ  →  sı"
      },
      "h14_otre": {
        "yazi": "صُ",
        "okunus": "su",
        "harf": "h14",
        "hareke": "otre",
        "ad": "Sad + Ötre",
        "ses": "Sad harfi ötre ile \"su\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "صُ  →  su"
      },
      "h15_ustun": {
        "yazi": "ضَ",
        "okunus": "da",
        "harf": "h15",
        "hareke": "ustun",
        "ad": "Dad + Üstün",
        "ses": "Dad harfi üstün ile \"da\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "ضَ  →  da"
      },
      "h15_esre": {
        "yazi": "ضِ",
        "okunus": "dı",
        "harf": "h15",
        "hareke": "esre",
        "ad": "Dad + Esre",
        "ses": "Dad harfi esre ile \"dı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "ضِ  →  dı"
      },
      "h15_otre": {
        "yazi": "ضُ",
        "okunus": "du",
        "harf": "h15",
        "hareke": "otre",
        "ad": "Dad + Ötre",
        "ses": "Dad harfi ötre ile \"du\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "ضُ  →  du"
      },
      "h16_ustun": {
        "yazi": "طَ",
        "okunus": "ta",
        "harf": "h16",
        "hareke": "ustun",
        "ad": "Tı + Üstün",
        "ses": "Tı harfi üstün ile \"ta\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "طَ  →  ta"
      },
      "h16_esre": {
        "yazi": "طِ",
        "okunus": "tı",
        "harf": "h16",
        "hareke": "esre",
        "ad": "Tı + Esre",
        "ses": "Tı harfi esre ile \"tı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "طِ  →  tı"
      },
      "h16_otre": {
        "yazi": "طُ",
        "okunus": "tu",
        "harf": "h16",
        "hareke": "otre",
        "ad": "Tı + Ötre",
        "ses": "Tı harfi ötre ile \"tu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "طُ  →  tu"
      },
      "h17_ustun": {
        "yazi": "ظَ",
        "okunus": "za",
        "harf": "h17",
        "hareke": "ustun",
        "ad": "Zı + Üstün",
        "ses": "Zı harfi üstün ile \"za\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "ظَ  →  za"
      },
      "h17_esre": {
        "yazi": "ظِ",
        "okunus": "zı",
        "harf": "h17",
        "hareke": "esre",
        "ad": "Zı + Esre",
        "ses": "Zı harfi esre ile \"zı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "ظِ  →  zı"
      },
      "h17_otre": {
        "yazi": "ظُ",
        "okunus": "zu",
        "harf": "h17",
        "hareke": "otre",
        "ad": "Zı + Ötre",
        "ses": "Zı harfi ötre ile \"zu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "ظُ  →  zu"
      },
      "h18_ustun": {
        "yazi": "عَ",
        "okunus": "a",
        "harf": "h18",
        "hareke": "ustun",
        "ad": "Ayn + Üstün",
        "ses": "Ayn harfi üstün ile \"a\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "عَ  →  a"
      },
      "h18_esre": {
        "yazi": "عِ",
        "okunus": "i",
        "harf": "h18",
        "hareke": "esre",
        "ad": "Ayn + Esre",
        "ses": "Ayn harfi esre ile \"i\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "عِ  →  i"
      },
      "h18_otre": {
        "yazi": "عُ",
        "okunus": "u",
        "harf": "h18",
        "hareke": "otre",
        "ad": "Ayn + Ötre",
        "ses": "Ayn harfi ötre ile \"u\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "عُ  →  u"
      },
      "h19_ustun": {
        "yazi": "غَ",
        "okunus": "ga",
        "harf": "h19",
        "hareke": "ustun",
        "ad": "Gayn + Üstün",
        "ses": "Gayn harfi üstün ile \"ga\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "غَ  →  ga"
      },
      "h19_esre": {
        "yazi": "غِ",
        "okunus": "gı",
        "harf": "h19",
        "hareke": "esre",
        "ad": "Gayn + Esre",
        "ses": "Gayn harfi esre ile \"gı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "غِ  →  gı"
      },
      "h19_otre": {
        "yazi": "غُ",
        "okunus": "gu",
        "harf": "h19",
        "hareke": "otre",
        "ad": "Gayn + Ötre",
        "ses": "Gayn harfi ötre ile \"gu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "غُ  →  gu"
      },
      "h20_ustun": {
        "yazi": "فَ",
        "okunus": "fe",
        "harf": "h20",
        "hareke": "ustun",
        "ad": "Fa + Üstün",
        "ses": "Fa harfi üstün ile \"fe\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "فَ  →  fe"
      },
      "h20_esre": {
        "yazi": "فِ",
        "okunus": "fi",
        "harf": "h20",
        "hareke": "esre",
        "ad": "Fa + Esre",
        "ses": "Fa harfi esre ile \"fi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "فِ  →  fi"
      },
      "h20_otre": {
        "yazi": "فُ",
        "okunus": "fu",
        "harf": "h20",
        "hareke": "otre",
        "ad": "Fa + Ötre",
        "ses": "Fa harfi ötre ile \"fu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "فُ  →  fu"
      },
      "h21_ustun": {
        "yazi": "قَ",
        "okunus": "ka",
        "harf": "h21",
        "hareke": "ustun",
        "ad": "Kaf + Üstün",
        "ses": "Kaf harfi üstün ile \"ka\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "قَ  →  ka"
      },
      "h21_esre": {
        "yazi": "قِ",
        "okunus": "kı",
        "harf": "h21",
        "hareke": "esre",
        "ad": "Kaf + Esre",
        "ses": "Kaf harfi esre ile \"kı\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "قِ  →  kı"
      },
      "h21_otre": {
        "yazi": "قُ",
        "okunus": "ku",
        "harf": "h21",
        "hareke": "otre",
        "ad": "Kaf + Ötre",
        "ses": "Kaf harfi ötre ile \"ku\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "قُ  →  ku"
      },
      "h22_ustun": {
        "yazi": "كَ",
        "okunus": "ke",
        "harf": "h22",
        "hareke": "ustun",
        "ad": "Kef + Üstün",
        "ses": "Kef harfi üstün ile \"ke\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "كَ  →  ke"
      },
      "h22_esre": {
        "yazi": "كِ",
        "okunus": "ki",
        "harf": "h22",
        "hareke": "esre",
        "ad": "Kef + Esre",
        "ses": "Kef harfi esre ile \"ki\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "كِ  →  ki"
      },
      "h22_otre": {
        "yazi": "كُ",
        "okunus": "ku",
        "harf": "h22",
        "hareke": "otre",
        "ad": "Kef + Ötre",
        "ses": "Kef harfi ötre ile \"ku\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "كُ  →  ku"
      },
      "h23_ustun": {
        "yazi": "لَ",
        "okunus": "le",
        "harf": "h23",
        "hareke": "ustun",
        "ad": "Lâm + Üstün",
        "ses": "Lâm harfi üstün ile \"le\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "لَ  →  le"
      },
      "h23_esre": {
        "yazi": "لِ",
        "okunus": "li",
        "harf": "h23",
        "hareke": "esre",
        "ad": "Lâm + Esre",
        "ses": "Lâm harfi esre ile \"li\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "لِ  →  li"
      },
      "h23_otre": {
        "yazi": "لُ",
        "okunus": "lu",
        "harf": "h23",
        "hareke": "otre",
        "ad": "Lâm + Ötre",
        "ses": "Lâm harfi ötre ile \"lu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "لُ  →  lu"
      },
      "h24_ustun": {
        "yazi": "مَ",
        "okunus": "me",
        "harf": "h24",
        "hareke": "ustun",
        "ad": "Mim + Üstün",
        "ses": "Mim harfi üstün ile \"me\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "مَ  →  me"
      },
      "h24_esre": {
        "yazi": "مِ",
        "okunus": "mi",
        "harf": "h24",
        "hareke": "esre",
        "ad": "Mim + Esre",
        "ses": "Mim harfi esre ile \"mi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "مِ  →  mi"
      },
      "h24_otre": {
        "yazi": "مُ",
        "okunus": "mu",
        "harf": "h24",
        "hareke": "otre",
        "ad": "Mim + Ötre",
        "ses": "Mim harfi ötre ile \"mu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "مُ  →  mu"
      },
      "h25_ustun": {
        "yazi": "نَ",
        "okunus": "ne",
        "harf": "h25",
        "hareke": "ustun",
        "ad": "Nun + Üstün",
        "ses": "Nun harfi üstün ile \"ne\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "نَ  →  ne"
      },
      "h25_esre": {
        "yazi": "نِ",
        "okunus": "ni",
        "harf": "h25",
        "hareke": "esre",
        "ad": "Nun + Esre",
        "ses": "Nun harfi esre ile \"ni\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "نِ  →  ni"
      },
      "h25_otre": {
        "yazi": "نُ",
        "okunus": "nu",
        "harf": "h25",
        "hareke": "otre",
        "ad": "Nun + Ötre",
        "ses": "Nun harfi ötre ile \"nu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "نُ  →  nu"
      },
      "h26_ustun": {
        "yazi": "وَ",
        "okunus": "ve",
        "harf": "h26",
        "hareke": "ustun",
        "ad": "Vav + Üstün",
        "ses": "Vav harfi üstün ile \"ve\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "وَ  →  ve"
      },
      "h26_esre": {
        "yazi": "وِ",
        "okunus": "vi",
        "harf": "h26",
        "hareke": "esre",
        "ad": "Vav + Esre",
        "ses": "Vav harfi esre ile \"vi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "وِ  →  vi"
      },
      "h26_otre": {
        "yazi": "وُ",
        "okunus": "vu",
        "harf": "h26",
        "hareke": "otre",
        "ad": "Vav + Ötre",
        "ses": "Vav harfi ötre ile \"vu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "وُ  →  vu"
      },
      "h27_ustun": {
        "yazi": "هَ",
        "okunus": "he",
        "harf": "h27",
        "hareke": "ustun",
        "ad": "He + Üstün",
        "ses": "He harfi üstün ile \"he\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "هَ  →  he"
      },
      "h27_esre": {
        "yazi": "هِ",
        "okunus": "hi",
        "harf": "h27",
        "hareke": "esre",
        "ad": "He + Esre",
        "ses": "He harfi esre ile \"hi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "هِ  →  hi"
      },
      "h27_otre": {
        "yazi": "هُ",
        "okunus": "hu",
        "harf": "h27",
        "hareke": "otre",
        "ad": "He + Ötre",
        "ses": "He harfi ötre ile \"hu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "هُ  →  hu"
      },
      "h28_ustun": {
        "yazi": "يَ",
        "okunus": "ye",
        "harf": "h28",
        "hareke": "ustun",
        "ad": "Ye + Üstün",
        "ses": "Ye harfi üstün ile \"ye\" okunur",
        "sekil": "Üstün harfin üstüne konur; 'e' ya da 'a' sesi verir",
        "ornek": "يَ  →  ye"
      },
      "h28_esre": {
        "yazi": "يِ",
        "okunus": "yi",
        "harf": "h28",
        "hareke": "esre",
        "ad": "Ye + Esre",
        "ses": "Ye harfi esre ile \"yi\" okunur",
        "sekil": "Esre harfin altına konur; 'i' ya da 'ı' sesi verir",
        "ornek": "يِ  →  yi"
      },
      "h28_otre": {
        "yazi": "يُ",
        "okunus": "yu",
        "harf": "h28",
        "hareke": "otre",
        "ad": "Ye + Ötre",
        "ses": "Ye harfi ötre ile \"yu\" okunur",
        "sekil": "Ötre harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir",
        "ornek": "يُ  →  yu"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "Üstün",
        "emoji": "⬆️",
        "aciklama": "Üstün, harfin üstüne konan küçük bir çizgidir. E ya da a sesi verir.",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "hareke_izin": [
          "ustun"
        ],
        "havuz": [
          "h01_ustun",
          "h02_ustun",
          "h03_ustun",
          "h04_ustun",
          "h05_ustun",
          "h06_ustun",
          "h07_ustun",
          "h08_ustun",
          "h09_ustun",
          "h10_ustun",
          "h11_ustun",
          "h12_ustun",
          "h13_ustun",
          "h14_ustun",
          "h15_ustun",
          "h16_ustun",
          "h17_ustun",
          "h18_ustun",
          "h19_ustun",
          "h20_ustun",
          "h21_ustun",
          "h22_ustun",
          "h23_ustun",
          "h24_ustun",
          "h25_ustun",
          "h26_ustun",
          "h27_ustun",
          "h28_ustun"
        ],
        "yeni": [
          "h02_ustun",
          "h03_ustun",
          "h08_ustun",
          "h12_ustun",
          "h22_ustun",
          "h24_ustun"
        ],
        "tanitim": [
          "h02_ustun",
          "h03_ustun",
          "h08_ustun",
          "h12_ustun",
          "h22_ustun",
          "h24_ustun"
        ]
      },
      {
        "id": "a2",
        "ad": "Aşama 2",
        "alt_ad": "Esre",
        "emoji": "⬇️",
        "aciklama": "Esre, harfin altına konan küçük bir çizgidir. İ ya da ı sesi verir.",
        "test_sayisi": 3,
        "soru_sayisi": 10,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "karma",
        "hareke_izin": [
          "ustun",
          "esre"
        ],
        "havuz": [
          "h01_esre",
          "h02_esre",
          "h03_esre",
          "h04_esre",
          "h05_esre",
          "h06_esre",
          "h07_esre",
          "h08_esre",
          "h09_esre",
          "h10_esre",
          "h11_esre",
          "h12_esre",
          "h13_esre",
          "h14_esre",
          "h15_esre",
          "h16_esre",
          "h17_esre",
          "h18_esre",
          "h19_esre",
          "h20_esre",
          "h21_esre",
          "h22_esre",
          "h23_esre",
          "h24_esre",
          "h25_esre",
          "h26_esre",
          "h27_esre",
          "h28_esre"
        ],
        "yeni": [
          "h02_esre",
          "h03_esre",
          "h08_esre",
          "h12_esre",
          "h22_esre",
          "h24_esre"
        ],
        "tanitim": [
          "h02_esre",
          "h03_esre",
          "h08_esre",
          "h12_esre",
          "h22_esre",
          "h24_esre"
        ]
      },
      {
        "id": "a3",
        "ad": "Aşama 3",
        "alt_ad": "Ötre",
        "emoji": "🔹",
        "aciklama": "Ötre, harfin üstüne konan küçük bir vav gibidir. U sesi verir.",
        "test_sayisi": 3,
        "soru_sayisi": 10,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "karma",
        "hareke_izin": [
          "ustun",
          "esre",
          "otre"
        ],
        "havuz": [
          "h01_otre",
          "h02_otre",
          "h03_otre",
          "h04_otre",
          "h05_otre",
          "h06_otre",
          "h07_otre",
          "h08_otre",
          "h09_otre",
          "h10_otre",
          "h11_otre",
          "h12_otre",
          "h13_otre",
          "h14_otre",
          "h15_otre",
          "h16_otre",
          "h17_otre",
          "h18_otre",
          "h19_otre",
          "h20_otre",
          "h21_otre",
          "h22_otre",
          "h23_otre",
          "h24_otre",
          "h25_otre",
          "h26_otre",
          "h27_otre",
          "h28_otre"
        ],
        "yeni": [
          "h02_otre",
          "h03_otre",
          "h08_otre",
          "h12_otre",
          "h22_otre",
          "h24_otre"
        ],
        "tanitim": [
          "h02_otre",
          "h03_otre",
          "h08_otre",
          "h12_otre",
          "h22_otre",
          "h24_otre"
        ]
      },
      {
        "id": "a4",
        "ad": "Aşama 4",
        "alt_ad": "Karışık tekrar",
        "emoji": "🏆",
        "aciklama": "Üstün, esre ve ötre karışık. Dikkatle dinle!",
        "test_sayisi": 3,
        "soru_sayisi": 15,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "karma",
        "hareke_izin": [
          "ustun",
          "esre",
          "otre"
        ],
        "havuz": [
          "h01_ustun",
          "h02_ustun",
          "h03_ustun",
          "h04_ustun",
          "h05_ustun",
          "h06_ustun",
          "h07_ustun",
          "h08_ustun",
          "h09_ustun",
          "h10_ustun",
          "h11_ustun",
          "h12_ustun",
          "h13_ustun",
          "h14_ustun",
          "h15_ustun",
          "h16_ustun",
          "h17_ustun",
          "h18_ustun",
          "h19_ustun",
          "h20_ustun",
          "h21_ustun",
          "h22_ustun",
          "h23_ustun",
          "h24_ustun",
          "h25_ustun",
          "h26_ustun",
          "h27_ustun",
          "h28_ustun",
          "h01_esre",
          "h02_esre",
          "h03_esre",
          "h04_esre",
          "h05_esre",
          "h06_esre",
          "h07_esre",
          "h08_esre",
          "h09_esre",
          "h10_esre",
          "h11_esre",
          "h12_esre",
          "h13_esre",
          "h14_esre",
          "h15_esre",
          "h16_esre",
          "h17_esre",
          "h18_esre",
          "h19_esre",
          "h20_esre",
          "h21_esre",
          "h22_esre",
          "h23_esre",
          "h24_esre",
          "h25_esre",
          "h26_esre",
          "h27_esre",
          "h28_esre",
          "h01_otre",
          "h02_otre",
          "h03_otre",
          "h04_otre",
          "h05_otre",
          "h06_otre",
          "h07_otre",
          "h08_otre",
          "h09_otre",
          "h10_otre",
          "h11_otre",
          "h12_otre",
          "h13_otre",
          "h14_otre",
          "h15_otre",
          "h16_otre",
          "h17_otre",
          "h18_otre",
          "h19_otre",
          "h20_otre",
          "h21_otre",
          "h22_otre",
          "h23_otre",
          "h24_otre",
          "h25_otre",
          "h26_otre",
          "h27_otre",
          "h28_otre"
        ],
        "yeni": [],
        "tanitim": [
          "h02_ustun",
          "h03_ustun",
          "h02_esre",
          "h03_esre",
          "h02_otre",
          "h03_otre"
        ]
      }
    ],
    "kapak": "cover.svg",
    "efektler": {
      "dogru": [
        "efekt/dogru_kanun.mp3",
        "efekt/dogru_ud.mp3",
        "efekt/dogru_ney.mp3"
      ],
      "yanlis": [
        "efekt/yanlis_ney.mp3"
      ],
      "secim": [
        "efekt/tik.mp3"
      ],
      "gecis": [
        "efekt/gecis.mp3"
      ],
      "asama": [
        "efekt/asama_ilahi.mp3"
      ],
      "ders": [
        "efekt/ders_bitti.mp3"
      ]
    },
    "slug": "ders2_harekeler",
    "info": "DERS 2: HAREKELER\n\nÖZET\nÜstün, esre ve ötre ile harfleri oku\n\nAŞAMALAR\n- Aşama 1: Üstün  (3 test x 15 soru, geçme: %80)\n- Aşama 2: Esre  (3 test x 15 soru, geçme: %80)\n- Aşama 3: Ötre  (3 test x 15 soru, geçme: %80)\n- Aşama 4: Karışık tekrar  (3 test x 15 soru, geçme: %80)\n\nAÇIKLAMA\nHarflerin üstün, esre ve ötre ile okunuşu öğretilir. Çocuk dinler ve doğru harekeli harfi seçer. Son aşama karışık tekrardır.\n\nDOSYALAR\nders.json  : aşamalar, sorular, metinler (düzenlenebilir)\nders.php   : bu dersin kendi PHP dosyası (veri + skor kaydı)\nskor.csv   : test sonuçları\nses/       : harf/hece/anons sesleri (mp3). Dosya yoksa tarayıcı sesi (TTS) okur.\nefekt/     : doğru/yanlış/geçiş efektleri (ud, kanun, ney, ilahi). Aynı adla kendi kayıtlarınızı koyabilirsiniz.\ncover.svg  : ders kapak resmi (png/jpg yapmak için ders.json \"kapak\" alanını değiştirin)\n"
  },
  {
    "baslik": "Üç Harfli",
    "emoji": "📚",
    "sira": 3,
    "renk": [
      "#43e97b",
      "#38b6c4"
    ],
    "kapak_yazi": "كَتَبَ",
    "kisa": "Heceleme, ayrık ve bitişik üç harfli kelimeler",
    "metinler": {
      "ders_adi": "üç harfli kelimeler"
    },
    "ogeler": {
      "hc01": {
        "yazi": "لَنُتَ",
        "parcalar": [
          "لَ",
          "نُ",
          "تَ"
        ],
        "okunus": "le nu te",
        "ad": "le-nu-te",
        "ses": "3 heceyi birlikte oku: le-nu-te",
        "celdirici": [
          {
            "parcalar": [
              "لَ",
              "نُ",
              "تِ"
            ],
            "yazi": "لَنُتِ",
            "okunus": "le nu ti"
          },
          {
            "parcalar": [
              "لَ",
              "نَ",
              "تَ"
            ],
            "yazi": "لَنَتَ",
            "okunus": "le ne te"
          }
        ]
      },
      "hc02": {
        "yazi": "ثُوَجَ",
        "parcalar": [
          "ثُ",
          "وَ",
          "جَ"
        ],
        "okunus": "su ve ce",
        "ad": "su-ve-ce",
        "ses": "3 heceyi birlikte oku: su-ve-ce",
        "celdirici": [
          {
            "parcalar": [
              "ثُ",
              "وَ",
              "تَ"
            ],
            "yazi": "ثُوَتَ",
            "okunus": "su ve te"
          },
          {
            "parcalar": [
              "ثُ",
              "وَ",
              "جِ"
            ],
            "yazi": "ثُوَجِ",
            "okunus": "su ve ci"
          }
        ]
      },
      "hc03": {
        "yazi": "شَدِوَ",
        "parcalar": [
          "شَ",
          "دِ",
          "وَ"
        ],
        "okunus": "şe di ve",
        "ad": "şe-di-ve",
        "ses": "3 heceyi birlikte oku: şe-di-ve",
        "celdirici": [
          {
            "parcalar": [
              "شَ",
              "دِ",
              "وُ"
            ],
            "yazi": "شَدِوُ",
            "okunus": "şe di vu"
          },
          {
            "parcalar": [
              "شَ",
              "دِ",
              "رَ"
            ],
            "yazi": "شَدِرَ",
            "okunus": "şe di re"
          }
        ]
      },
      "hc04": {
        "yazi": "ثُتُسِ",
        "parcalar": [
          "ثُ",
          "تُ",
          "سِ"
        ],
        "okunus": "su tu si",
        "ad": "su-tu-si",
        "ses": "3 heceyi birlikte oku: su-tu-si",
        "celdirici": [
          {
            "parcalar": [
              "ثُ",
              "تُ",
              "سُ"
            ],
            "yazi": "ثُتُسُ",
            "okunus": "su tu su"
          },
          {
            "parcalar": [
              "ثُ",
              "تِ",
              "سِ"
            ],
            "yazi": "ثُتِسِ",
            "okunus": "su ti si"
          }
        ]
      },
      "hc05": {
        "yazi": "كُيِهِ",
        "parcalar": [
          "كُ",
          "يِ",
          "هِ"
        ],
        "okunus": "ku yi hi",
        "ad": "ku-yi-hi",
        "ses": "3 heceyi birlikte oku: ku-yi-hi",
        "celdirici": [
          {
            "parcalar": [
              "كُ",
              "يِ",
              "جِ"
            ],
            "yazi": "كُيِجِ",
            "okunus": "ku yi ci"
          },
          {
            "parcalar": [
              "كُ",
              "يِ",
              "هُ"
            ],
            "yazi": "كُيِهُ",
            "okunus": "ku yi hu"
          }
        ]
      },
      "hc06": {
        "yazi": "دِوَثُ",
        "parcalar": [
          "دِ",
          "وَ",
          "ثُ"
        ],
        "okunus": "di ve su",
        "ad": "di-ve-su",
        "ses": "3 heceyi birlikte oku: di-ve-su",
        "celdirici": [
          {
            "parcalar": [
              "دِ",
              "وَ",
              "لُ"
            ],
            "yazi": "دِوَلُ",
            "okunus": "di ve lu"
          },
          {
            "parcalar": [
              "دِ",
              "يَ",
              "ثُ"
            ],
            "yazi": "دِيَثُ",
            "okunus": "di ye su"
          }
        ]
      },
      "hc07": {
        "yazi": "هَثِيُ",
        "parcalar": [
          "هَ",
          "ثِ",
          "يُ"
        ],
        "okunus": "he si yu",
        "ad": "he-si-yu",
        "ses": "3 heceyi birlikte oku: he-si-yu",
        "celdirici": [
          {
            "parcalar": [
              "هَ",
              "ثِ",
              "يِ"
            ],
            "yazi": "هَثِيِ",
            "okunus": "he si yi"
          },
          {
            "parcalar": [
              "هَ",
              "مِ",
              "يُ"
            ],
            "yazi": "هَمِيُ",
            "okunus": "he mi yu"
          }
        ]
      },
      "hc08": {
        "yazi": "بِمَجِ",
        "parcalar": [
          "بِ",
          "مَ",
          "جِ"
        ],
        "okunus": "bi me ci",
        "ad": "bi-me-ci",
        "ses": "3 heceyi birlikte oku: bi-me-ci",
        "celdirici": [
          {
            "parcalar": [
              "بُ",
              "مَ",
              "جِ"
            ],
            "yazi": "بُمَجِ",
            "okunus": "bu me ci"
          },
          {
            "parcalar": [
              "نِ",
              "مَ",
              "جِ"
            ],
            "yazi": "نِمَجِ",
            "okunus": "ni me ci"
          }
        ]
      },
      "hc09": {
        "yazi": "نِثَهِ",
        "parcalar": [
          "نِ",
          "ثَ",
          "هِ"
        ],
        "okunus": "ni se hi",
        "ad": "ni-se-hi",
        "ses": "3 heceyi birlikte oku: ni-se-hi",
        "celdirici": [
          {
            "parcalar": [
              "نِ",
              "ثَ",
              "هَ"
            ],
            "yazi": "نِثَهَ",
            "okunus": "ni se he"
          },
          {
            "parcalar": [
              "نِ",
              "فَ",
              "هِ"
            ],
            "yazi": "نِفَهِ",
            "okunus": "ni fe hi"
          }
        ]
      },
      "hc10": {
        "yazi": "وِنَدَ",
        "parcalar": [
          "وِ",
          "نَ",
          "دَ"
        ],
        "okunus": "vi ne de",
        "ad": "vi-ne-de",
        "ses": "3 heceyi birlikte oku: vi-ne-de",
        "celdirici": [
          {
            "parcalar": [
              "وَ",
              "نَ",
              "دَ"
            ],
            "yazi": "وَنَدَ",
            "okunus": "ve ne de"
          },
          {
            "parcalar": [
              "وِ",
              "نِ",
              "دَ"
            ],
            "yazi": "وِنِدَ",
            "okunus": "vi ni de"
          }
        ]
      },
      "hc11": {
        "yazi": "وُمُلَ",
        "parcalar": [
          "وُ",
          "مُ",
          "لَ"
        ],
        "okunus": "vu mu le",
        "ad": "vu-mu-le",
        "ses": "3 heceyi birlikte oku: vu-mu-le",
        "celdirici": [
          {
            "parcalar": [
              "وُ",
              "مُ",
              "تَ"
            ],
            "yazi": "وُمُتَ",
            "okunus": "vu mu te"
          },
          {
            "parcalar": [
              "وُ",
              "نُ",
              "لَ"
            ],
            "yazi": "وُنُلَ",
            "okunus": "vu nu le"
          }
        ]
      },
      "hc12": {
        "yazi": "رَلُتَ",
        "parcalar": [
          "رَ",
          "لُ",
          "تَ"
        ],
        "okunus": "re lu te",
        "ad": "re-lu-te",
        "ses": "3 heceyi birlikte oku: re-lu-te",
        "celdirici": [
          {
            "parcalar": [
              "رِ",
              "لُ",
              "تَ"
            ],
            "yazi": "رِلُتَ",
            "okunus": "ri lu te"
          },
          {
            "parcalar": [
              "رَ",
              "ثُ",
              "تَ"
            ],
            "yazi": "رَثُتَ",
            "okunus": "re su te"
          }
        ]
      },
      "hc13": {
        "yazi": "سُنَفِ",
        "parcalar": [
          "سُ",
          "نَ",
          "فِ"
        ],
        "okunus": "su ne fi",
        "ad": "su-ne-fi",
        "ses": "3 heceyi birlikte oku: su-ne-fi",
        "celdirici": [
          {
            "parcalar": [
              "سُ",
              "نَ",
              "فَ"
            ],
            "yazi": "سُنَفَ",
            "okunus": "su ne fe"
          },
          {
            "parcalar": [
              "هُ",
              "نَ",
              "فِ"
            ],
            "yazi": "هُنَفِ",
            "okunus": "hu ne fi"
          }
        ]
      },
      "hc14": {
        "yazi": "يِكَدَ",
        "parcalar": [
          "يِ",
          "كَ",
          "دَ"
        ],
        "okunus": "yi ke de",
        "ad": "yi-ke-de",
        "ses": "3 heceyi birlikte oku: yi-ke-de",
        "celdirici": [
          {
            "parcalar": [
              "يِ",
              "كَ",
              "دُ"
            ],
            "yazi": "يِكَدُ",
            "okunus": "yi ke du"
          },
          {
            "parcalar": [
              "يِ",
              "رَ",
              "دَ"
            ],
            "yazi": "يِرَدَ",
            "okunus": "yi re de"
          }
        ]
      },
      "hc15": {
        "yazi": "كُثُفُ",
        "parcalar": [
          "كُ",
          "ثُ",
          "فُ"
        ],
        "okunus": "ku su fu",
        "ad": "ku-su-fu",
        "ses": "3 heceyi birlikte oku: ku-su-fu",
        "celdirici": [
          {
            "parcalar": [
              "كُ",
              "مُ",
              "فُ"
            ],
            "yazi": "كُمُفُ",
            "okunus": "ku mu fu"
          },
          {
            "parcalar": [
              "كِ",
              "ثُ",
              "فُ"
            ],
            "yazi": "كِثُفُ",
            "okunus": "ki su fu"
          }
        ]
      },
      "hc16": {
        "yazi": "شُسَنُ",
        "parcalar": [
          "شُ",
          "سَ",
          "نُ"
        ],
        "okunus": "şu se nu",
        "ad": "şu-se-nu",
        "ses": "3 heceyi birlikte oku: şu-se-nu",
        "celdirici": [
          {
            "parcalar": [
              "شِ",
              "سَ",
              "نُ"
            ],
            "yazi": "شِسَنُ",
            "okunus": "şi se nu"
          },
          {
            "parcalar": [
              "شُ",
              "بَ",
              "نُ"
            ],
            "yazi": "شُبَنُ",
            "okunus": "şu be nu"
          }
        ]
      },
      "hc17": {
        "yazi": "مِثَجَ",
        "parcalar": [
          "مِ",
          "ثَ",
          "جَ"
        ],
        "okunus": "mi se ce",
        "ad": "mi-se-ce",
        "ses": "3 heceyi birlikte oku: mi-se-ce",
        "celdirici": [
          {
            "parcalar": [
              "مِ",
              "ثِ",
              "جَ"
            ],
            "yazi": "مِثِجَ",
            "okunus": "mi si ce"
          },
          {
            "parcalar": [
              "مِ",
              "بَ",
              "جَ"
            ],
            "yazi": "مِبَجَ",
            "okunus": "mi be ce"
          }
        ]
      },
      "hc18": {
        "yazi": "يُمُثُ",
        "parcalar": [
          "يُ",
          "مُ",
          "ثُ"
        ],
        "okunus": "yu mu su",
        "ad": "yu-mu-su",
        "ses": "3 heceyi birlikte oku: yu-mu-su",
        "celdirici": [
          {
            "parcalar": [
              "سُ",
              "مُ",
              "ثُ"
            ],
            "yazi": "سُمُثُ",
            "okunus": "su mu su"
          },
          {
            "parcalar": [
              "يُ",
              "وُ",
              "ثُ"
            ],
            "yazi": "يُوُثُ",
            "okunus": "yu vu su"
          }
        ]
      },
      "hc19": {
        "yazi": "ثُرَدَ",
        "parcalar": [
          "ثُ",
          "رَ",
          "دَ"
        ],
        "okunus": "su re de",
        "ad": "su-re-de",
        "ses": "3 heceyi birlikte oku: su-re-de",
        "celdirici": [
          {
            "parcalar": [
              "ثِ",
              "رَ",
              "دَ"
            ],
            "yazi": "ثِرَدَ",
            "okunus": "si re de"
          },
          {
            "parcalar": [
              "ثُ",
              "رَ",
              "دُ"
            ],
            "yazi": "ثُرَدُ",
            "okunus": "su re du"
          }
        ]
      },
      "hc20": {
        "yazi": "مَدَبُ",
        "parcalar": [
          "مَ",
          "دَ",
          "بُ"
        ],
        "okunus": "me de bu",
        "ad": "me-de-bu",
        "ses": "3 heceyi birlikte oku: me-de-bu",
        "celdirici": [
          {
            "parcalar": [
              "مَ",
              "دَ",
              "بَ"
            ],
            "yazi": "مَدَبَ",
            "okunus": "me de be"
          },
          {
            "parcalar": [
              "مَ",
              "سَ",
              "بُ"
            ],
            "yazi": "مَسَبُ",
            "okunus": "me se bu"
          }
        ]
      },
      "hc21": {
        "yazi": "سَفَكُ",
        "parcalar": [
          "سَ",
          "فَ",
          "كُ"
        ],
        "okunus": "se fe ku",
        "ad": "se-fe-ku",
        "ses": "3 heceyi birlikte oku: se-fe-ku",
        "celdirici": [
          {
            "parcalar": [
              "لَ",
              "فَ",
              "كُ"
            ],
            "yazi": "لَفَكُ",
            "okunus": "le fe ku"
          },
          {
            "parcalar": [
              "سَ",
              "فِ",
              "كُ"
            ],
            "yazi": "سَفِكُ",
            "okunus": "se fi ku"
          }
        ]
      },
      "hc22": {
        "yazi": "تُمِوُ",
        "parcalar": [
          "تُ",
          "مِ",
          "وُ"
        ],
        "okunus": "tu mi vu",
        "ad": "tu-mi-vu",
        "ses": "3 heceyi birlikte oku: tu-mi-vu",
        "celdirici": [
          {
            "parcalar": [
              "تَ",
              "مِ",
              "وُ"
            ],
            "yazi": "تَمِوُ",
            "okunus": "te mi vu"
          },
          {
            "parcalar": [
              "تُ",
              "بِ",
              "وُ"
            ],
            "yazi": "تُبِوُ",
            "okunus": "tu bi vu"
          }
        ]
      },
      "hc23": {
        "yazi": "سِتَهُ",
        "parcalar": [
          "سِ",
          "تَ",
          "هُ"
        ],
        "okunus": "si te hu",
        "ad": "si-te-hu",
        "ses": "3 heceyi birlikte oku: si-te-hu",
        "celdirici": [
          {
            "parcalar": [
              "سِ",
              "تِ",
              "هُ"
            ],
            "yazi": "سِتِهُ",
            "okunus": "si ti hu"
          },
          {
            "parcalar": [
              "سِ",
              "تَ",
              "هِ"
            ],
            "yazi": "سِتَهِ",
            "okunus": "si te hi"
          }
        ]
      },
      "hc24": {
        "yazi": "شُفُسِ",
        "parcalar": [
          "شُ",
          "فُ",
          "سِ"
        ],
        "okunus": "şu fu si",
        "ad": "şu-fu-si",
        "ses": "3 heceyi birlikte oku: şu-fu-si",
        "celdirici": [
          {
            "parcalar": [
              "شِ",
              "فُ",
              "سِ"
            ],
            "yazi": "شِفُسِ",
            "okunus": "şi fu si"
          },
          {
            "parcalar": [
              "شُ",
              "فَ",
              "سِ"
            ],
            "yazi": "شُفَسِ",
            "okunus": "şu fe si"
          }
        ]
      },
      "kl01": {
        "yazi": "كَتَبَ",
        "parcalar": [
          "كَ",
          "تَ",
          "بَ"
        ],
        "okunus": "ke te be",
        "ad": "كَتَبَ",
        "ses": "Okunuşu: ketebe",
        "anlam": "yazdı",
        "sekil": "Harfleri sırayla oku: Kef - Tâ - Bâ",
        "celdirici": [
          {
            "okunus": "ke ti be"
          },
          {
            "okunus": "ku te be"
          }
        ]
      },
      "kl02": {
        "yazi": "ذَهَبَ",
        "parcalar": [
          "ذَ",
          "هَ",
          "بَ"
        ],
        "okunus": "ze he be",
        "ad": "ذَهَبَ",
        "ses": "Okunuşu: zehebe",
        "anlam": "gitti",
        "sekil": "Harfleri sırayla oku: Zel - He - Bâ",
        "celdirici": [
          {
            "okunus": "zi he be"
          },
          {
            "okunus": "ze he bu"
          }
        ]
      },
      "kl03": {
        "yazi": "فَتَحَ",
        "parcalar": [
          "فَ",
          "تَ",
          "حَ"
        ],
        "okunus": "fe te he",
        "ad": "فَتَحَ",
        "ses": "Okunuşu: fetehe",
        "anlam": "açtı",
        "sekil": "Harfleri sırayla oku: Fa - Tâ - Hâ",
        "celdirici": [
          {
            "okunus": "fu te he"
          },
          {
            "okunus": "fi te he"
          }
        ]
      },
      "kl04": {
        "yazi": "جَلَسَ",
        "parcalar": [
          "جَ",
          "لَ",
          "سَ"
        ],
        "okunus": "ce le se",
        "ad": "جَلَسَ",
        "ses": "Okunuşu: celese",
        "anlam": "oturdu",
        "sekil": "Harfleri sırayla oku: Cim - Lâm - Sin",
        "celdirici": [
          {
            "okunus": "ce lu se"
          },
          {
            "okunus": "ci le se"
          }
        ]
      },
      "kl05": {
        "yazi": "خَرَجَ",
        "parcalar": [
          "خَ",
          "رَ",
          "جَ"
        ],
        "okunus": "ha re ce",
        "ad": "خَرَجَ",
        "ses": "Okunuşu: harece",
        "anlam": "çıktı",
        "sekil": "Harfleri sırayla oku: Hı - Ra - Cim",
        "celdirici": [
          {
            "okunus": "hu re ce"
          },
          {
            "okunus": "ha re cu"
          }
        ]
      },
      "kl06": {
        "yazi": "حَمَلَ",
        "parcalar": [
          "حَ",
          "مَ",
          "لَ"
        ],
        "okunus": "he me le",
        "ad": "حَمَلَ",
        "ses": "Okunuşu: hemele",
        "anlam": "taşıdı",
        "sekil": "Harfleri sırayla oku: Hâ - Mim - Lâm",
        "celdirici": [
          {
            "okunus": "he mu le"
          },
          {
            "okunus": "hu me le"
          }
        ]
      },
      "kl07": {
        "yazi": "دَخَلَ",
        "parcalar": [
          "دَ",
          "خَ",
          "لَ"
        ],
        "okunus": "de ha le",
        "ad": "دَخَلَ",
        "ses": "Okunuşu: dehale",
        "anlam": "girdi",
        "sekil": "Harfleri sırayla oku: Dâl - Hı - Lâm",
        "celdirici": [
          {
            "okunus": "de hı le"
          },
          {
            "okunus": "de ha lu"
          }
        ]
      },
      "kl08": {
        "yazi": "نَصَرَ",
        "parcalar": [
          "نَ",
          "صَ",
          "رَ"
        ],
        "okunus": "ne sa re",
        "ad": "نَصَرَ",
        "ses": "Okunuşu: nesare",
        "anlam": "yardım etti",
        "sekil": "Harfleri sırayla oku: Nun - Sad - Ra",
        "celdirici": [
          {
            "okunus": "nu sa re"
          },
          {
            "okunus": "ne sa ru"
          }
        ]
      },
      "kl09": {
        "yazi": "شَرِبَ",
        "parcalar": [
          "شَ",
          "رِ",
          "بَ"
        ],
        "okunus": "şe ri be",
        "ad": "شَرِبَ",
        "ses": "Okunuşu: şeribe",
        "anlam": "içti",
        "sekil": "Harfleri sırayla oku: Şın - Ra - Bâ",
        "celdirici": [
          {
            "okunus": "şe re be"
          },
          {
            "okunus": "şe ru be"
          }
        ]
      },
      "kl10": {
        "yazi": "سَمِعَ",
        "parcalar": [
          "سَ",
          "مِ",
          "عَ"
        ],
        "okunus": "se mi a",
        "ad": "سَمِعَ",
        "ses": "Okunuşu: semia",
        "anlam": "işitti",
        "sekil": "Harfleri sırayla oku: Sin - Mim - Ayn",
        "celdirici": [
          {
            "okunus": "se mi u"
          },
          {
            "okunus": "se mi i"
          }
        ]
      },
      "kl11": {
        "yazi": "عَلِمَ",
        "parcalar": [
          "عَ",
          "لِ",
          "مَ"
        ],
        "okunus": "a li me",
        "ad": "عَلِمَ",
        "ses": "Okunuşu: alime",
        "anlam": "bildi",
        "sekil": "Harfleri sırayla oku: Ayn - Lâm - Mim",
        "celdirici": [
          {
            "okunus": "i li me"
          },
          {
            "okunus": "a lu me"
          }
        ]
      },
      "kl12": {
        "yazi": "فَهِمَ",
        "parcalar": [
          "فَ",
          "هِ",
          "مَ"
        ],
        "okunus": "fe hi me",
        "ad": "فَهِمَ",
        "ses": "Okunuşu: fehime",
        "anlam": "anladı",
        "sekil": "Harfleri sırayla oku: Fa - He - Mim",
        "celdirici": [
          {
            "okunus": "fi hi me"
          },
          {
            "okunus": "fe he me"
          }
        ]
      },
      "kl13": {
        "yazi": "سَجَدَ",
        "parcalar": [
          "سَ",
          "جَ",
          "دَ"
        ],
        "okunus": "se ce de",
        "ad": "سَجَدَ",
        "ses": "Okunuşu: secede",
        "anlam": "secde etti",
        "sekil": "Harfleri sırayla oku: Sin - Cim - Dâl",
        "celdirici": [
          {
            "okunus": "se cu de"
          },
          {
            "okunus": "se ci de"
          }
        ]
      },
      "kl14": {
        "yazi": "رَكَعَ",
        "parcalar": [
          "رَ",
          "كَ",
          "عَ"
        ],
        "okunus": "re ke a",
        "ad": "رَكَعَ",
        "ses": "Okunuşu: rekea",
        "anlam": "rükû etti",
        "sekil": "Harfleri sırayla oku: Ra - Kef - Ayn",
        "celdirici": [
          {
            "okunus": "re ke u"
          },
          {
            "okunus": "ru ke a"
          }
        ]
      },
      "kl15": {
        "yazi": "خَلَقَ",
        "parcalar": [
          "خَ",
          "لَ",
          "قَ"
        ],
        "okunus": "ha le ka",
        "ad": "خَلَقَ",
        "ses": "Okunuşu: haleka",
        "anlam": "yarattı",
        "sekil": "Harfleri sırayla oku: Hı - Lâm - Kaf",
        "celdirici": [
          {
            "okunus": "hı le ka"
          },
          {
            "okunus": "ha li ka"
          }
        ]
      },
      "kl16": {
        "yazi": "وَجَدَ",
        "parcalar": [
          "وَ",
          "جَ",
          "دَ"
        ],
        "okunus": "ve ce de",
        "ad": "وَجَدَ",
        "ses": "Okunuşu: vecede",
        "anlam": "buldu",
        "sekil": "Harfleri sırayla oku: Vav - Cim - Dâl",
        "celdirici": [
          {
            "okunus": "ve ci de"
          },
          {
            "okunus": "ve ce di"
          }
        ]
      },
      "kl17": {
        "yazi": "غَفَرَ",
        "parcalar": [
          "غَ",
          "فَ",
          "رَ"
        ],
        "okunus": "ga fe re",
        "ad": "غَفَرَ",
        "ses": "Okunuşu: gafere",
        "anlam": "bağışladı",
        "sekil": "Harfleri sırayla oku: Gayn - Fa - Ra",
        "celdirici": [
          {
            "okunus": "ga fi re"
          },
          {
            "okunus": "ga fe ri"
          }
        ]
      },
      "kl18": {
        "yazi": "ذَكَرَ",
        "parcalar": [
          "ذَ",
          "كَ",
          "رَ"
        ],
        "okunus": "ze ke re",
        "ad": "ذَكَرَ",
        "ses": "Okunuşu: zekere",
        "anlam": "andı (zikretti)",
        "sekil": "Harfleri sırayla oku: Zel - Kef - Ra",
        "celdirici": [
          {
            "okunus": "zu ke re"
          },
          {
            "okunus": "ze ke ru"
          }
        ]
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "3 harfli hecelemeler",
        "emoji": "🧩",
        "aciklama": "Üç harfi tek tek hecele. Her harf kendi sesiyle okunur. Dinle ve doğru yazıyı seç.",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "ayrik",
        "celdirici": "kendi",
        "havuz": [
          "hc01",
          "hc02",
          "hc03",
          "hc04",
          "hc05",
          "hc06",
          "hc07",
          "hc08",
          "hc09",
          "hc10",
          "hc11",
          "hc12",
          "hc13",
          "hc14",
          "hc15",
          "hc16",
          "hc17",
          "hc18",
          "hc19",
          "hc20",
          "hc21",
          "hc22",
          "hc23",
          "hc24"
        ],
        "yeni": [],
        "tanitim": [
          "hc01",
          "hc02",
          "hc03"
        ]
      },
      {
        "id": "a2",
        "ad": "Aşama 2",
        "alt_ad": "3 harfli ayrık kelimeler",
        "emoji": "🔡",
        "aciklama": "Harfleri ayrı yazılmış kelimeleri oku ve doğru okunuşu seç.",
        "test_sayisi": 3,
        "soru_sayisi": 10,
        "tip": "oku_okunus",
        "yazim": "ayrik",
        "celdirici": "kendi",
        "havuz": [
          "kl01",
          "kl02",
          "kl03",
          "kl04",
          "kl05",
          "kl06",
          "kl07",
          "kl08",
          "kl09",
          "kl10",
          "kl11",
          "kl12"
        ],
        "yeni": [],
        "tanitim": [
          "kl01",
          "kl02",
          "kl03"
        ]
      },
      {
        "id": "a3",
        "ad": "Aşama 3",
        "alt_ad": "3 harfli bitişik kelimeler",
        "emoji": "🔗",
        "aciklama": "Şimdi harfler birbirine bitişik! Kelimeyi oku ve doğru okunuşu seç.",
        "test_sayisi": 5,
        "soru_sayisi": 10,
        "tip": "oku_okunus",
        "yazim": "bitisik",
        "celdirici": "kendi",
        "havuz": [
          "kl01",
          "kl02",
          "kl03",
          "kl04",
          "kl05",
          "kl06",
          "kl07",
          "kl08",
          "kl09",
          "kl10",
          "kl11",
          "kl12",
          "kl13",
          "kl14",
          "kl15",
          "kl16",
          "kl17",
          "kl18"
        ],
        "yeni": [],
        "tanitim": [
          "kl01",
          "kl02",
          "kl03"
        ]
      }
    ],
    "kapak": "cover.svg",
    "efektler": {
      "dogru": [
        "efekt/dogru_kanun.mp3",
        "efekt/dogru_ud.mp3",
        "efekt/dogru_ney.mp3"
      ],
      "yanlis": [
        "efekt/yanlis_ney.mp3"
      ],
      "secim": [
        "efekt/tik.mp3"
      ],
      "gecis": [
        "efekt/gecis.mp3"
      ],
      "asama": [
        "efekt/asama_ilahi.mp3"
      ],
      "ders": [
        "efekt/ders_bitti.mp3"
      ]
    },
    "slug": "ders3_uc_harfli",
    "info": "DERS 3: ÜÇ HARFLI\n\nÖZET\nHeceleme, ayrık ve bitişik üç harfli kelimeler\n\nAŞAMALAR\n- Aşama 1: 3 harfli hecelemeler  (3 test x 15 soru, geçme: %80)\n- Aşama 2: 3 harfli ayrık kelimeler  (3 test x 15 soru, geçme: %80)\n- Aşama 3: 3 harfli bitişik kelimeler  (5 test x 15 soru, geçme: %80)\n\nAÇIKLAMA\nÖnce 3 heceyi birlikte okuma, sonra ayrık, sonra bitişik yazılmış üç harfli kelimeler. Kelimeyi okur ve doğru okunuşu seçer. Aşama 3 için 5 test gerekir.\n\nDOSYALAR\nders.json  : aşamalar, sorular, metinler (düzenlenebilir)\nders.php   : bu dersin kendi PHP dosyası (veri + skor kaydı)\nskor.csv   : test sonuçları\nses/       : harf/hece/anons sesleri (mp3). Dosya yoksa tarayıcı sesi (TTS) okur.\nefekt/     : doğru/yanlış/geçiş efektleri (ud, kanun, ney, ilahi). Aynı adla kendi kayıtlarınızı koyabilirsiniz.\ncover.svg  : ders kapak resmi (png/jpg yapmak için ders.json \"kapak\" alanını değiştirin)\n"
  },
  {
    "slug": "ders4_cezm",
    "baslik": "Cezm (Sükun)",
    "emoji": "⏹️",
    "sira": 4,
    "renk": [
      "#f6d365",
      "#fda085"
    ],
    "kapak_yazi": "اَبْ اَتْ قُلْ",
    "kisa": "Harfi sakin kılma, tutturma ve durak işareti",
    "info": "Cezm, harfin üzerine konan küçük yuvarlak bir işarettir. Harfi harekesiz okutur, önceki harfe bağlar.",
    "ogeler": {
      "cz01": {
        "yazi": "اَبْ",
        "okunus": "Eb",
        "ad": "Elif + Üstün + Bâ (Cezm)",
        "ses": "Eb sesi verir",
        "sekil": "Harfin üstündeki küçük halka",
        "anlam": "Tutturarak oku"
      },
      "cz02": {
        "yazi": "اَتْ",
        "okunus": "Et",
        "ad": "Elif + Üstün + Tâ (Cezm)",
        "ses": "Et sesi verir",
        "sekil": "Tâ üzerinde cezm",
        "anlam": "Tutturarak oku"
      },
      "cz03": {
        "yazi": "اَسْ",
        "okunus": "Es",
        "ad": "Elif + Üstün + Sâ (Cezm)",
        "ses": "Es sesi verir",
        "sekil": "Peltek Sâ üzerinde cezm",
        "anlam": "Tutturarak oku"
      },
      "cz04": {
        "yazi": "قُلْ",
        "okunus": "Kul",
        "ad": "Kaf + Ötre + Lâm (Cezm)",
        "ses": "Kul sesi verir",
        "sekil": "Lâm üzerinde cezm",
        "anlam": "De ki"
      },
      "cz05": {
        "yazi": "هَلْ",
        "okunus": "Hel",
        "ad": "He + Üstün + Lâm (Cezm)",
        "ses": "Hel sesi verir",
        "sekil": "Lâm üzerinde cezm",
        "anlam": "Acaba mı?"
      },
      "cz06": {
        "yazi": "مَنْ",
        "okunus": "Men",
        "ad": "Mim + Üstün + Nun (Cezm)",
        "ses": "Men sesi verir",
        "sekil": "Nun üzerinde cezm",
        "anlam": "Kim"
      },
      "cz07": {
        "yazi": "كَمْ",
        "okunus": "Kem",
        "ad": "Kef + Üstün + Mim (Cezm)",
        "ses": "Kem sesi verir",
        "sekil": "Mim üzerinde cezm",
        "anlam": "Kaç tane"
      },
      "cz08": {
        "yazi": "عَنْ",
        "okunus": "An",
        "ad": "Ayn + Üstün + Nun (Cezm)",
        "ses": "An sesi verir",
        "sekil": "Nun üzerinde cezm",
        "anlam": "...den/-dan"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "Cezmli İki Harfli Kelimeler",
        "emoji": "🔹",
        "aciklama": "Cezm harfi durdurur ve bağlar: Eb, Et, Kul, Hel, Men. Dinle ve doğru yazıyı seç!",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "cz01",
          "cz02",
          "cz03",
          "cz04",
          "cz05",
          "cz06",
          "cz07",
          "cz08"
        ],
        "yeni": [
          "cz01",
          "cz02",
          "cz03",
          "cz04"
        ],
        "tanitim": [
          "cz01",
          "cz02",
          "cz04",
          "cz05"
        ]
      }
    ]
  },
  {
    "slug": "ders5_sedde",
    "baslik": "Şedde",
    "emoji": "⚡",
    "sira": 5,
    "renk": [
      "#ff758c",
      "#ff7eb3"
    ],
    "kapak_yazi": "اِنَّ رَبَّ مَدَّ",
    "kisa": "Harfi iki defa kuvvetli okuma (şeddeli harfler)",
    "info": "Şedde, harfin üzerine konur ve harfi iki defa, ilki cezimli ikincisi harekeli gibi kuvvetli okutur.",
    "ogeler": {
      "sd01": {
        "yazi": "اِنَّ",
        "okunus": "İnne",
        "ad": "Elif + Esre + Nun (Şedde)",
        "ses": "İnne sesi verir (Şüphesiz)",
        "sekil": "Üç dişli küçük işaret",
        "anlam": "Muhakkak ki"
      },
      "sd02": {
        "yazi": "رَبَّ",
        "okunus": "Rabbe",
        "ad": "Ra + Üstün + Bâ (Şedde)",
        "ses": "Rabbe sesi verir",
        "sekil": "Bâ üzerinde şedde",
        "anlam": "Rabbimiz"
      },
      "sd03": {
        "yazi": "مَدَّ",
        "okunus": "Medde",
        "ad": "Mim + Üstün + Dâl (Şedde)",
        "ses": "Medde sesi verir",
        "sekil": "Dâl üzerinde şedde",
        "anlam": "Uzatmak"
      },
      "sd04": {
        "yazi": "ثُمَّ",
        "okunus": "Sümme",
        "ad": "Sâ + Ötre + Mim (Şedde)",
        "ses": "Sümme sesi verir",
        "sekil": "Mim üzerinde şedde",
        "anlam": "Sonra"
      },
      "sd05": {
        "yazi": "كُلَّ",
        "okunus": "Külle",
        "ad": "Kef + Ötre + Lâm (Şedde)",
        "ses": "Külle sesi verir",
        "sekil": "Lâm üzerinde şedde",
        "anlam": "Her biri"
      },
      "sd06": {
        "yazi": "حَقَّ",
        "okunus": "Hakka",
        "ad": "Hâ + Üstün + Kaf (Şedde)",
        "ses": "Hakka sesi verir",
        "sekil": "Kaf üzerinde şedde",
        "anlam": "Gerçek, hak"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "Şeddeli Kelimeler",
        "emoji": "⚡",
        "aciklama": "Şedde harfi iki kere okutur: İnne, Rabbe, Sümme. Dinle ve doğru olanı seç!",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "sd01",
          "sd02",
          "sd03",
          "sd04",
          "sd05",
          "sd06"
        ],
        "yeni": [
          "sd01",
          "sd02",
          "sd03",
          "sd04"
        ],
        "tanitim": [
          "sd01",
          "sd02",
          "sd04"
        ]
      }
    ]
  },
  {
    "slug": "ders6_tenvin",
    "baslik": "Tenvin",
    "emoji": "🔔",
    "sira": 6,
    "renk": [
      "#a18cd1",
      "#fbc2eb"
    ],
    "kapak_yazi": "كِتَابًا عَلِيمٌ",
    "kisa": "İki üstün (-en/-an), iki esre (-in/-ın), iki ötre (-ün/-un)",
    "info": "Tenvin kelimenin sonuna gelir ve gizli bir nun sesi verir: -en, -in, -ün.",
    "ogeler": {
      "tv01": {
        "yazi": "كِتَابًا",
        "okunus": "Kitâben",
        "ad": "Kitâb + İki Üstün",
        "ses": "Kitâben okunur",
        "anlam": "Bir kitap"
      },
      "tv02": {
        "yazi": "عَلِيمٌ",
        "okunus": "Alîmun",
        "ad": "Alîm + İki Ötre",
        "ses": "Alîmun okunur",
        "anlam": "Hakkıyla bilen"
      },
      "tv03": {
        "yazi": "رَحِيمٍ",
        "okunus": "Rahîmin",
        "ad": "Rahîm + İki Esre",
        "ses": "Rahîmin okunur",
        "anlam": "Çok merhametli"
      },
      "tv04": {
        "yazi": "خَيْرًا",
        "okunus": "Hayran",
        "ad": "Hayr + İki Üstün",
        "ses": "Hayran okunur",
        "anlam": "İyilik, hayır"
      },
      "tv05": {
        "yazi": "قَرِيبٌ",
        "okunus": "Karîbun",
        "ad": "Karîb + İki Ötre",
        "ses": "Karîbun okunur",
        "anlam": "Yakın olan"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "Tenvinli Kelimeler",
        "emoji": "🔔",
        "aciklama": "Tenvin: Kitâben, Alîmun, Rahîmin. Sesi dinle ve doğru kelimeyi bul!",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "tv01",
          "tv02",
          "tv03",
          "tv04",
          "tv05"
        ],
        "yeni": [
          "tv01",
          "tv02",
          "tv03"
        ],
        "tanitim": [
          "tv01",
          "tv02",
          "tv03"
        ]
      }
    ]
  },
  {
    "slug": "ders7_med",
    "baslik": "Med (Uzatma)",
    "emoji": "〰️",
    "sira": 7,
    "renk": [
      "#00c6ff",
      "#0072ff"
    ],
    "kapak_yazi": "قَالَ يَقُولُ قِيلَ",
    "kisa": "Elif, Vav ve Ya ile harfleri bir elif miktarı uzatma",
    "info": "Med harfleri (Elif, Vav, Ye) harekesiz geldiğinde önceki harfin sesini uzatır.",
    "ogeler": {
      "md01": {
        "yazi": "قَالَ",
        "okunus": "Kâle",
        "ad": "Kaf + Elif (Med) + Lâm",
        "ses": "Kâ-le diye uzatılarak okunur",
        "anlam": "Dedi"
      },
      "md02": {
        "yazi": "يَقُولُ",
        "okunus": "Yekûlu",
        "ad": "Vav ile uzatma",
        "ses": "Ye-kû-lu okunur",
        "anlam": "Diyor"
      },
      "md03": {
        "yazi": "قِيلَ",
        "okunus": "Kîle",
        "ad": "Ya ile uzatma",
        "ses": "Kî-le okunur",
        "anlam": "Denildi"
      },
      "md04": {
        "yazi": "نُوحٍ",
        "okunus": "Nûhin",
        "ad": "Vav uzatması",
        "ses": "Nû-hin okunur",
        "anlam": "Nuh peygamber"
      },
      "md05": {
        "yazi": "صَابِرِينَ",
        "okunus": "Sâbirîne",
        "ad": "Elif ve Ya uzatması",
        "ses": "Sâ-bi-rî-ne okunur",
        "anlam": "Sabredenler"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "Medli Kelimeleri Tanıma",
        "emoji": "〰️",
        "aciklama": "Uzatma harfleri: Kâle, Yekûlu, Kîle. Uzatarak oku ve doğru seçeneği işaretle!",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "oku_okunus",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "md01",
          "md02",
          "md03",
          "md04",
          "md05"
        ],
        "yeni": [
          "md01",
          "md02",
          "md03"
        ],
        "tanitim": [
          "md01",
          "md02",
          "md03"
        ]
      }
    ]
  },
  {
    "slug": "ders8_sureler",
    "baslik": "Kısa Sureler",
    "emoji": "📖",
    "sira": 8,
    "renk": [
      "#11998e",
      "#38ef7d"
    ],
    "kapak_yazi": "الفَاتِحَة الإِخْلَاص",
    "kisa": "Kur'an-ı Kerim'den ilk sureleri kelime kelime ve ayet ayet okuma",
    "info": "Tebrikler! Artık Kur'an okumayı öğrendin. Şimdi Fâtiha ve İhlâs surelerini okuyalım.",
    "ogeler": {
      "sr01": {
        "yazi": "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
        "okunus": "Bismillâhir-rahmânir-rahîm",
        "ad": "Besmele-i Şerif",
        "ses": "Rahman ve Rahim olan Allah'ın adıyla",
        "anlam": "Besmele"
      },
      "sr02": {
        "yazi": "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
        "okunus": "Elhamdü lillâhi rabbil-âlemîn",
        "ad": "Fâtiha 2. Ayet",
        "ses": "Hamd, alemlerin Rabbi olan Allah'a aittir",
        "anlam": "Hamd alemlerin Rabbine"
      },
      "sr03": {
        "yazi": "قُلْ هُوَ اللَّهُ أَحَدٌ",
        "okunus": "Kul hüvallâhu ehad",
        "ad": "İhlâs 1. Ayet",
        "ses": "De ki: O Allah tektir",
        "anlam": "İhlas suresi 1"
      },
      "sr04": {
        "yazi": "اللَّهُ الصَّمَدُ",
        "okunus": "Allâhüs-samed",
        "ad": "İhlâs 2. Ayet",
        "ses": "Allah Samed'dir (Her şey O'na muhtaçtır)",
        "anlam": "İhlas suresi 2"
      },
      "sr05": {
        "yazi": "لَمْ يَلِدْ وَلَمْ يُولَدْ",
        "okunus": "Lem yelid ve lem yûled",
        "ad": "İhlâs 3. Ayet",
        "ses": "O doğurmamış ve doğmamıştır",
        "anlam": "İhlas suresi 3"
      },
      "sr06": {
        "yazi": "وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
        "okunus": "Ve lem yekün lehû küfüven ehad",
        "ad": "İhlâs 4. Ayet",
        "ses": "Hiçbir şey O'nun dengi değildir",
        "anlam": "İhlas suresi 4"
      }
    },
    "asamalar": [
      {
        "id": "a1",
        "ad": "Aşama 1",
        "alt_ad": "Fâtiha ve İhlâs Okuma",
        "emoji": "🌟",
        "aciklama": "Kur'an-ı Kerim ayetlerini dinle ve doğru okunuşu eşleştir!",
        "test_sayisi": 3,
        "soru_sayisi": 8,
        "tip": "dinle_yazi",
        "yazim": "tek",
        "celdirici": "harf",
        "havuz": [
          "sr01",
          "sr02",
          "sr03",
          "sr04",
          "sr05",
          "sr06"
        ],
        "yeni": [
          "sr01",
          "sr03",
          "sr04"
        ],
        "tanitim": [
          "sr01",
          "sr03"
        ]
      }
    ]
  }
];

export function getStageQuestionCount(stageIndex: number): number {
  if (stageIndex === 0) return 8;
  if (stageIndex === 1) return 10;
  if (stageIndex === 2) return 10;
  if (stageIndex === 3) return 15;
  return 20;
}

export function getLesson(slug: string): Lesson | undefined {
  return ALL_LESSONS.find(l => l.slug === slug);
}

export function getStage(lessonSlug: string, stageId: string): Stage | undefined {
  const lesson = getLesson(lessonSlug);
  return lesson?.asamalar.find(s => s.id === stageId);
}
