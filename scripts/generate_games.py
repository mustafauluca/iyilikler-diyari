import os
import json

GAMES_CONFIG = [
    {
        "id": "elifba",
        "title": "Kedi Müezzâ ile Elif-Ba Öğreniyorum",
        "desc": "Sevimli kedi Müezzâ ile harfleri dinle, doğru telaffuzu seç ve ödülleri topla.",
        "icon": "🐱",
        "category": "elifba",
        "color": "#1B4D3E",
        "questions": [
            {"q": "Müezzâ diyor ki: 'Elif' harfini bulabilir misin?", "ans": "ا", "opts": ["ا", "ب", "ت", "ث"], "sound": "elif"},
            {"q": "Müezzâ diyor ki: 'Be' harfi hangisi?", "ans": "ب", "opts": ["ت", "ب", "ج", "د"], "sound": "be"},
            {"q": "Müezzâ diyor ki: 'Cim' harfini göster!", "ans": "ج", "opts": ["ح", "خ", "ج", "ر"], "sound": "cim"},
            {"q": "Müezzâ diyor ki: 'Dal' harfi nerede?", "ans": "د", "opts": ["ذ", "د", "ز", "س"], "sound": "dal"},
            {"q": "Müezzâ diyor ki: 'Ra' harfini bul bakalım!", "ans": "ر", "opts": ["ز", "ر", "و", "ي"], "sound": "ra"}
        ]
    },
    {
        "id": "harf-tanima",
        "title": "Harf Tanıma & Balon Patlatma",
        "desc": "Yukarı süzülen renkli balonlardan doğru okunan Arapça harfi patlat.",
        "icon": "🎈",
        "category": "harfler",
        "color": "#8B5CF6",
        "questions": [
            {"q": "Uçan balonlardan 'TE' harfini patlat!", "ans": "ت", "opts": ["ب", "ت", "ث", "ن"], "sound": "te"},
            {"q": "Peltek 'SE' balonunu yakala!", "ans": "ث", "opts": ["ت", "ث", "ش", "س"], "sound": "se"},
            {"q": "Boğaz harfi temiz 'HA' nerede?", "ans": "ح", "opts": ["ج", "ح", "خ", "ع"], "sound": "ha"},
            {"q": "Kalın 'SAD' harfi balonunu patlat!", "ans": "ص", "opts": ["س", "ص", "ض", "ط"], "sound": "sad"},
            {"q": "İnce 'KEF' harfini yakala!", "ans": "ك", "opts": ["ق", "ك", "ل", "م"], "sound": "kef"}
        ]
    },
    {
        "id": "hece-oyunlari",
        "title": "Harekeli Hece Treni",
        "desc": "Üstün, esre ve ötreli vagonları doğru dizerek hece trenini hedefe ulaştır.",
        "icon": "🚂",
        "category": "harekeler",
        "color": "#D97706",
        "questions": [
            {"q": "Üstün harekeli 'BE' vagonunu seç!", "ans": "بَ", "opts": ["بَ", "بِ", "بُ", "تَ"], "sound": "be_ustun"},
            {"q": "Esre harekeli 'Tİ' vagonunu trene ekle!", "ans": "تِ", "opts": ["تَ", "تِ", "تُ", "ثِ"], "sound": "te_esre"},
            {"q": "Ötre harekeli 'SÜ' vagonunu bul!", "ans": "ثُ", "opts": ["ثَ", "ثِ", "ثُ", "جُ"], "sound": "se_otre"},
            {"q": "Üstünlü 'CE' vagonunu lokomotife bağla!", "ans": "جَ", "opts": ["جَ", "جِ", "جُ", "حَ"], "sound": "cim_ustun"},
            {"q": "Ötreli 'DÜ' sesini veren vagon hangisidir?", "ans": "دُ", "opts": ["دَ", "دِ", "دُ", "ذُ"], "sound": "dal_otre"}
        ]
    },
    {
        "id": "kelime-oyunlari",
        "title": "Kelime Yapbozu & Yıldız Avı",
        "desc": "Ayrı harfleri birleştir, 3 harfli nurlu kelimeleri doğru oku ve yıldızları kazan.",
        "icon": "🧩",
        "category": "kelimeler",
        "color": "#059669",
        "questions": [
            {"q": "ك - ت - ب harflerinin bitişik yazılışı nedir?", "ans": "كَتَبَ", "opts": ["كَتَبَ", "بَتَكَ", "كَبَتَ", "تَكَبَ"], "sound": "ketebe"},
            {"q": "ج - ل - س harfleri birleşince ne olur?", "ans": "جَلَسَ", "opts": ["جَلَسَ", "سَلَجَ", "لَجَسَ", "جَسَلَ"], "sound": "celese"},
            {"q": "ذ - ه - ب harflerinin doğru kelime hali hangisidir?", "ans": "ذَهَبَ", "opts": ["ذَهَبَ", "بَهَذَ", "هَذَبَ", "ذَبَهَ"], "sound": "zehebe"},
            {"q": "ن - ص - ر harfleri bir araya gelince ne okunur?", "ans": "نَصَرَ", "opts": ["نَصَرَ", "صَنَرَ", "رَصَنَ", "نَرَصَ"], "sound": "nasara"}
        ]
    },
    {
        "id": "namaz",
        "title": "5 Vakit Namaz & Rekat Rehberi",
        "desc": "Sabah, Öğle, İkindi, Akşam ve Yatsı namazlarının vakit ve rekatlarını öğren.",
        "icon": "🕌",
        "category": "ibadet",
        "color": "#0284C7",
        "questions": [
            {"q": "Günün ilk namazı olan Sabah Namazı toplam kaç rekattır?", "ans": "4 Rekat (2 Sünnet + 2 Farz)", "opts": ["4 Rekat (2 Sünnet + 2 Farz)", "2 Rekat", "5 Rekat", "10 Rekat"], "sound": "sabah"},
            {"q": "Güneş tam tepeyi aştığında kılınan Öğle Namazı toplam kaç rekattır?", "ans": "10 Rekat", "opts": ["10 Rekat", "8 Rekat", "4 Rekat", "12 Rekat"], "sound": "ogle"},
            {"q": "Akşam namazının farzı kaç rekattır?", "ans": "3 Rekat Farz", "opts": ["3 Rekat Farz", "2 Rekat Farz", "4 Rekat Farz", "1 Rekat"], "sound": "aksam"},
            {"q": "Yatsı namazından sonra kılınan 3 rekatlık vacip namaz hangisidir?", "ans": "Vitir Namazı", "opts": ["Vitir Namazı", "Teheccüd", "Kuşluk", "Teravih"], "sound": "vitir"}
        ]
    },
    {
        "id": "abdest",
        "title": "Adım Adım Abdest Sıralaması",
        "desc": "Niyetten ayakları yıkamaya kadar tüm abdest adımlarını doğru sıraya koy.",
        "icon": "💧",
        "category": "ibadet",
        "color": "#0D9488",
        "questions": [
            {"q": "Abdest almaya başlarken ilk olarak ne yapılır?", "ans": "Eûzü-Besmele çekilip niyet edilir ve eller yıkanır", "opts": ["Eûzü-Besmele çekilip niyet edilir ve eller yıkanır", "Yüz yıkanır", "Kollar yıkanır", "Ayaklar yıkanır"], "sound": "abdest_1"},
            {"q": "Ağza ve burna 3'er kere su verdikten sonra hangi organ yıkanır?", "ans": "Yüz 3 defa yıkanır", "opts": ["Yüz 3 defa yıkanır", "Kollar yıkanır", "Kulaklar meshedilir", "Baş meshedilir"], "sound": "abdest_2"},
            {"q": "Kollar dirseklerle beraber yıkandıktan sonraki adım nedir?", "ans": "Başın dörtte biri ıslak elle meshedilir", "opts": ["Başın dörtte biri ıslak elle meshedilir", "Ayaklar yıkanır", "Gözler kapatılır", "Su içilir"], "sound": "abdest_3"},
            {"q": "Abdestin en son tamamlayıcı adımı nedir?", "ans": "Topuklarla beraber önce sağ sonra sol ayak yıkanır", "opts": ["Topuklarla beraber önce sağ sonra sol ayak yıkanır", "Kollar silinir", "Baş yıkanır", "Ayna bakılır"], "sound": "abdest_4"}
        ]
    },
    {
        "id": "oruc",
        "title": "Ramazan Sevinci: Sahur & İftar",
        "desc": "Orucun bereketi, sahur hazırlığı ve iftar vaktinde dua ile oruç açma.",
        "icon": "🌙",
        "category": "ibadet",
        "color": "#B45309",
        "questions": [
            {"q": "Oruç tutmak için imsak vaktinden önce kalkıp yenen bereketli yemeğe ne denir?", "ans": "Sahur", "opts": ["Sahur", "İftar", "Kuşluk", "Ziyafet"], "sound": "sahur"},
            {"q": "Akşam ezanı okunduğunda orucun açıldığı vakit hangisidir?", "ans": "İftar", "opts": ["İftar", "Sahur", "İmsak", "Öğle"], "sound": "iftar"},
            {"q": "Oruç hangi ayda farz kılınmıştır?", "ans": "Ramazan Ayı", "opts": ["Ramazan Ayı", "Recep Ayı", "Şaban Ayı", "Muharrem Ayı"], "sound": "ramazan"},
            {"q": "Ramazan gecelerinde yatsı namazından sonra kılınan sünnet namaz hangisidir?", "ans": "Teravih Namazı", "opts": ["Teravih Namazı", "Bayram Namazı", "Cuma Namazı", "Cenaze Namazı"], "sound": "teravih"}
        ]
    },
    {
        "id": "islamin-sartlari",
        "title": "İslam'ın 5 Temel Şartı Macerası",
        "desc": "Kelime-i Şehadet, Namaz, Oruç, Zekat ve Hac şartlarını görevlerle tamamla.",
        "icon": "⭐",
        "category": "akaid",
        "color": "#15803D",
        "questions": [
            {"q": "İslam'ın birinci ve en temel şartı nedir?", "ans": "Kelime-i Şehadet getirmek", "opts": ["Kelime-i Şehadet getirmek", "Hacca gitmek", "Zekat vermek", "Oruç tutmak"], "sound": "sehadet"},
            {"q": "Günde 5 vakit yerine getirmemiz gereken direk ibadet hangisidir?", "ans": "Namaz Kılmak", "opts": ["Namaz Kılmak", "Sadaka Vermek", "Gülümsemek", "Yolculuk Yapmak"], "sound": "namaz"},
            {"q": "Zengin Müslümanların yılda bir kez ihtiyaç sahiplerine verdiği pay nedir?", "ans": "Zekat Vermek", "opts": ["Zekat Vermek", "Fidye", "Kefaret", "Hediye"], "sound": "zekat"},
            {"q": "Maddi ve bedeni gücü yetenlerin Kabe'yi ziyaret etmesi şartı hangisidir?", "ans": "Hacca Gitmek", "opts": ["Hacca Gitmek", "Sıla-i Rahim", "Gezmek", "Ticaret"], "sound": "hac"}
        ]
    },
    {
        "id": "imanin-sartlari",
        "title": "İmanın 6 Şartı Yıldızları",
        "desc": "Allah'a, Meleklere, Kitaplara, Peygamberlere, Ahirete ve Kadere iman esasları.",
        "icon": "✨",
        "category": "akaid",
        "color": "#4338CA",
        "questions": [
            {"q": "İmanın ilk şartı nedir?", "ans": "Allah'ın varlığına ve birliğine inanmak", "opts": ["Allah'ın varlığına ve birliğine inanmak", "Meleklere inanmak", "Kitaplara inanmak", "Kaderin varlığına inanmak"], "sound": "iman_allah"},
            {"q": "Nurdan yaratılmış, günahsız ve Allah'a itaat eden varlıklara inanmak hangi şarttır?", "ans": "Meleklere İnanmak", "opts": ["Meleklere İnanmak", "Görünmez Varlıklar", "Yıldızlar", "Rüzgarlar"], "sound": "iman_melek"},
            {"q": "Kur'an-ı Kerim, Tevrat, Zebur ve İncil'e inanmak hangi esastır?", "ans": "Kitaplara İnanmak", "opts": ["Kitaplara İnanmak", "Kütüphanelere İnanmak", "Tarihe İnanmak", "İlimlere İnanmak"], "sound": "iman_kitap"},
            {"q": "Hayır ve şerrin Allah'ın takdiriyle olduğuna inanmak hangi şarttır?", "ans": "Kadere İnanmak", "opts": ["Kadere İnanmak", "Kısmete İnanmak", "Zamane İnanmak", "Şansa İnanmak"], "sound": "iman_kader"}
        ]
    },
    {
        "id": "hac-macerasi",
        "title": "Kervan & 4 Aşamalı Hicret Macera Oyunu",
        "desc": "Develeri bağlama, Sevr mağarası ve örümcek, güvercinleri besleme, Medine'ye varış ve Talâ'al Bedru ezgisi.",
        "icon": "🐪",
        "category": "macera",
        "color": "#D4AF37",
        "questions": [
            {"q": "1. Aşama (Toplanma): Yolculuk için develeri birbirine bağla ve erzakları hazırla!", "ans": "Develeri sırayla iplerle bağla ve su tulumlarını yükle", "opts": ["Develeri sırayla iplerle bağla ve su tulumlarını yükle", "Tek başına aceleyle yola çık", "Erzaksız yola koyul", "Uyu"], "sound": "hicret_1"},
            {"q": "2. Aşama (Sevr Mağarası): Düşmanlar yaklaşınca mağara kapısına ne örüldü?", "ans": "Örümcek ağı ve güvercin yuvası düşmanları yanılttı", "opts": ["Örümcek ağı ve güvercin yuvası düşmanları yanılttı", "Demir kapı kilitlendi", "Büyük tahta kondu", "Perde çekildi"], "sound": "hicret_2"},
            {"q": "3. Aşama (İyilik Kervanı): Çöl yolunda susuz bir kedi ve yolcularla karşılaşınca ne yapılır?", "ans": "Su ve yiyecek paylaşılır, şefkatle yardım edilir", "opts": ["Su ve yiyecek paylaşılır, şefkatle yardım edilir", "Yol değiştirilir", "Hiçbir şey verilmez", "Aceleyle kaçılır"], "sound": "hicret_3"},
            {"q": "4. Aşama (Medine'ye Varış): Medineli Ensar kervanı hangi güzel ezgiyle karşıladı?", "ans": "Talâ'al Bedru Aleynâ (Ay doğdu üzerimize)", "opts": ["Talâ'al Bedru Aleynâ (Ay doğdu üzerimize)", "Çöl Türküsü", "Zafer Marşı", "Sessizce beklediler"], "sound": "hicret_4"}
        ]
    }
]

HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>{title} | İyilikler Diyarı</title>
    <link rel="stylesheet" href="style.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Nunito:wght@600;800;900&display=swap" rel="stylesheet">
</head>
<body>
    <div class="game-container">
        <!-- Game Header -->
        <header class="game-header">
            <a href="../../index.php" class="btn-back" title="Ana Menüye Dön">← Ana Menü</a>
            <div class="header-center">
                <span class="game-icon">{icon}</span>
                <h1 class="game-title">{title}</h1>
            </div>
            <div class="star-badge">⭐ <span id="star-count">0</span></div>
        </header>

        <!-- Main Screen -->
        <main class="game-main">
            <!-- Stage / Question Tracker -->
            <div class="progress-bar-container">
                <div class="progress-fill" id="progress-fill" style="width: 0%;"></div>
            </div>

            <div class="question-box">
                <p class="question-text" id="question-text">Yükleniyor...</p>
                <button class="btn-voice-replay" id="btn-sound" title="Sesli Dinle">🔊 Dinle</button>
            </div>

            <!-- Options Grid -->
            <div class="options-grid" id="options-grid"></div>

            <!-- Feedback / Result Area -->
            <div class="feedback-box" id="feedback-box" style="display: none;"></div>
        </main>

        <!-- Footer Actions -->
        <footer class="game-footer">
            <span class="footer-info">İyilikler Diyarı Modüler Oyun Sistemi</span>
            <button class="btn-next" id="btn-next" style="display: none;">Sonraki Soru ➡️</button>
        </footer>
    </div>

    <script src="game.js"></script>
</body>
</html>
"""

PHP_TEMPLATE = """<?php
/**
 * Modüler Oyun Girişi: {title}
 */
header('Content-Type: text/html; charset=UTF-8');
require_once __DIR__ . '/index.html';
"""

CSS_TEMPLATE = """* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    font-family: 'Nunito', -apple-system, sans-serif;
}

body {
    background: #0E0F12 radial-gradient(circle at center, #1B4D3E 0%, #121316 85%);
    color: #FAF7F0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
}

.game-container {
    width: 100%;
    max-width: 680px;
    background: #121316;
    border: 2px solid #D4AF37;
    border-radius: 28px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
    overflow: hidden;
    display: flex;
    flex-direction: column;
}

.game-header {
    background: #1A1C20;
    border-bottom: 2px solid rgba(212, 175, 55, 0.4);
    padding: 14px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.btn-back {
    color: #F3E5AB;
    background: #1B4D3E;
    border: 1px solid #D4AF37;
    padding: 6px 12px;
    border-radius: 12px;
    text-decoration: none;
    font-size: 11px;
    font-weight: 800;
    transition: all 0.2s;
}
.btn-back:hover {
    background: #2D6A53;
}

.header-center {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow: hidden;
}

.game-icon {
    font-size: 24px;
}

.game-title {
    font-size: 14px;
    font-weight: 900;
    color: #F3E5AB;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.star-badge {
    background: #121316;
    border: 1px solid #D4AF37;
    color: #F3E5AB;
    padding: 6px 12px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 900;
}

.game-main {
    padding: 24px 20px;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.progress-bar-container {
    width: 100%;
    height: 8px;
    background: #1A1C20;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid rgba(212, 175, 55, 0.3);
}

.progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #1B4D3E, #D4AF37);
    transition: width 0.3s ease;
}

.question-box {
    background: #1A1C20;
    border: 1px solid rgba(212, 175, 55, 0.4);
    border-radius: 20px;
    padding: 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.question-text {
    font-size: 15px;
    font-weight: 800;
    color: #FAF7F0;
    line-height: 1.4;
}

.btn-voice-replay {
    background: #1B4D3E;
    color: #F3E5AB;
    border: 1px solid #D4AF37;
    padding: 8px 14px;
    border-radius: 12px;
    font-weight: 900;
    font-size: 12px;
    cursor: pointer;
    flex-shrink: 0;
    transition: all 0.2s;
}
.btn-voice-replay:hover {
    background: #2D6A53;
}

.options-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
}

.option-card {
    background: #1A1C20;
    border: 2px solid rgba(212, 175, 55, 0.3);
    border-radius: 18px;
    padding: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 20px;
    font-weight: 800;
    color: #FAF7F0;
    cursor: pointer;
    transition: all 0.2s;
    user-select: none;
    min-height: 85px;
}

.option-card:hover {
    border-color: #D4AF37;
    background: #252830;
    transform: translateY(-2px);
}

.option-card.arabic {
    font-family: 'Amiri', serif;
    font-size: 42px;
}

.option-card.correct {
    background: #1B4D3E !important;
    border-color: #10B981 !important;
    color: #A7F3D0 !important;
}

.option-card.wrong {
    background: #4C0519 !important;
    border-color: #F43F5E !important;
    color: #FECDD3 !important;
}

.feedback-box {
    padding: 14px;
    border-radius: 16px;
    font-size: 13px;
    font-weight: 800;
    text-align: center;
}
.feedback-box.correct {
    background: rgba(27, 77, 62, 0.6);
    border: 1px solid #10B981;
    color: #6EE7B7;
}
.feedback-box.wrong {
    background: rgba(159, 18, 57, 0.4);
    border: 1px solid #F43F5E;
    color: #FDA4AF;
}

.game-footer {
    background: #1A1C20;
    border-top: 1px solid rgba(212, 175, 55, 0.3);
    padding: 14px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.footer-info {
    font-size: 11px;
    color: #D4AF37;
    font-weight: 700;
}

.btn-next {
    background: #D4AF37;
    color: #121316;
    border: none;
    padding: 9px 18px;
    border-radius: 14px;
    font-weight: 900;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
}
.btn-next:hover {
    background: #F3E5AB;
}
"""

JS_TEMPLATE = """// Modüler Oyun Mantığı
const GAME_DATA = {game_data_json};

let currentIdx = 0;
let stars = parseInt(localStorage.getItem('elifba_total_stars') || '0', 10);
let isLocked = false;

const qText = document.getElementById('question-text');
const optionsGrid = document.getElementById('options-grid');
const feedbackBox = document.getElementById('feedback-box');
const btnNext = document.getElementById('btn-next');
const btnSound = document.getElementById('btn-sound');
const starDisplay = document.getElementById('star-count');
const progressFill = document.getElementById('progress-fill');

starDisplay.textContent = stars;

function speak(text) {
    if (!window.speechSynthesis) return;
    try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'tr-TR';
        u.rate = 0.85;
        u.pitch = 1.15;
        window.speechSynthesis.speak(u);
    } catch(e) {}
}

function loadQuestion() {
    isLocked = false;
    feedbackBox.style.display = 'none';
    btnNext.style.display = 'none';

    if (currentIdx >= GAME_DATA.questions.length) {
        // Game Completed
        qText.innerHTML = '🎉 Tebrikler! Tüm aşamaları başarıyla tamamladın!';
        optionsGrid.innerHTML = '';
        progressFill.style.width = '100%';
        speak('Tebrikler! Oyunu başarıyla tamamladın! Mâşâallah!');
        return;
    }

    const q = GAME_DATA.questions[currentIdx];
    qText.textContent = q.q;
    progressFill.style.width = ((currentIdx / GAME_DATA.questions.length) * 100) + '%';
    optionsGrid.innerHTML = '';

    speak(q.q);

    // Shuffle options
    const opts = [...q.opts].sort(() => Math.random() - 0.5);

    opts.forEach(opt => {
        const btn = document.createElement('div');
        btn.className = 'option-card';
        if (/[\u0600-\u06FF]/.test(opt)) {
            btn.classList.add('arabic');
        }
        btn.textContent = opt;
        btn.onclick = () => selectOption(btn, opt, q.ans);
        optionsGrid.appendChild(btn);
    });
}

function selectOption(btn, selected, correct) {
    if (isLocked) return;
    isLocked = true;

    if (selected === correct) {
        btn.classList.add('correct');
        feedbackBox.className = 'feedback-box correct';
        feedbackBox.textContent = '🌟 Mükemmel! Doğru cevap!';
        feedbackBox.style.display = 'block';
        stars += 2;
        starDisplay.textContent = stars;
        localStorage.setItem('elifba_total_stars', stars.toString());
        speak('Harikasın! Doğru cevap!');
    } else {
        btn.classList.add('wrong');
        feedbackBox.className = 'feedback-box wrong';
        feedbackBox.textContent = '💡 Doğru cevap: ' + correct;
        feedbackBox.style.display = 'block';
        speak('Bir dahaki sefere başaracaksın!');
    }

    currentIdx++;
    if (currentIdx < GAME_DATA.questions.length) {
        btnNext.style.display = 'block';
    } else {
        setTimeout(loadQuestion, 2000);
    }
}

btnNext.onclick = loadQuestion;
btnSound.onclick = () => {
    if (currentIdx < GAME_DATA.questions.length) {
        speak(GAME_DATA.questions[currentIdx].q);
    }
};

loadQuestion();
"""

def generate_all():
    targets = ['dist/oyunlar', 'public/oyunlar']
    for base in targets:
        for g in GAMES_CONFIG:
            g_dir = os.path.join(base, g['id'])
            os.makedirs(g_dir, exist_ok=True)
            os.makedirs(os.path.join(g_dir, 'sesler'), exist_ok=True)
            
            # 1. oyun.json
            with open(os.path.join(g_dir, 'oyun.json'), 'w', encoding='utf-8') as f:
                json.dump(g, f, ensure_ascii=False, indent=2)
                
            # 2. index.html
            html_content = HTML_TEMPLATE.format(
                title=g['title'],
                icon=g['icon'],
                desc=g['desc']
            )
            with open(os.path.join(g_dir, 'index.html'), 'w', encoding='utf-8') as f:
                f.write(html_content)
                
            # 3. index.php
            php_content = PHP_TEMPLATE.format(title=g['title'])
            with open(os.path.join(g_dir, 'index.php'), 'w', encoding='utf-8') as f:
                f.write(php_content)
                
            # 4. style.css
            with open(os.path.join(g_dir, 'style.css'), 'w', encoding='utf-8') as f:
                f.write(CSS_TEMPLATE)
                
            # 5. game.js
            js_content = JS_TEMPLATE.replace('{game_data_json}', json.dumps(g, ensure_ascii=False))
            with open(os.path.join(g_dir, 'game.js'), 'w', encoding='utf-8') as f:
                f.write(js_content)
                
    print(f"Generated all {len(GAMES_CONFIG)} modular games in dist/oyunlar and public/oyunlar successfully!")

if __name__ == '__main__':
    generate_all()
