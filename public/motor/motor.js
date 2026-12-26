/* Elif-Ba motoru — tüm dersler ortak kullanır. Her dersin içeriği dersler/<klasör>/ders.json'dan gelir. */
'use strict';
const $ = id => document.getElementById(id);
const enc = encodeURIComponent;
const S = { ad: 'Misafir', ozet: null, ders: null, durum: null, asama: null, test: null, sesAcik: true, kilit: true };

/* ================= ŞABLON / YARDIMCI ================= */
const sablon = (m, o) => (m || '').replace(/\{(\w+)\}/g, (x, k) => (o && o[k] !== undefined ? o[k] : x));
const karistir = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bekle = ms => new Promise(r => setTimeout(r, ms));
const rastgele = a => a[Math.random() * a.length | 0];
const ttsMetin = t => String(t || '').replace(/ /g, ', ');   // "be ti su" -> hece hece okunsun

/* ================= SES KUYRUĞU =================
   Tek kanal: hiçbir ses diğerinin üstüne binmez. Her çağrı bir Promise döner ve
   ses BİTİNCE çözülür. durdur() her şeyi keser ve bekleyenleri iptal eder. */
const Ses = (() => {
  let jeton = 0, aktif = null, bekleyen = null, trSes = null, ctx = null;
  const sesleriBul = () => {
    const l = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    trSes = l.find(s => s.lang === 'tr-TR') || l.find(s => (s.lang || '').toLowerCase().startsWith('tr')) || null;
  };
  if (window.speechSynthesis) { sesleriBul(); speechSynthesis.onvoiceschanged = sesleriBul; }

  const ELEM = new Audio();                                   // tek eleman: iOS'ta bir kez açılınca hep açık kalır
  function dosya(url) {
    return new Promise(res => {
      let bitti = false; const a = ELEM; aktif = a;
      const son = ok => { if (bitti) return; bitti = true; a.onended = a.onerror = null; if (aktif === a) aktif = null; bekleyen = null; clearTimeout(t); res(ok); };
      const t = setTimeout(() => { try { a.pause(); } catch (e) {} son(false); }, 15000);   // asılı kalmasın
      bekleyen = son; a.onended = () => son(true); a.onerror = () => son(false);
      a.src = url; const p = a.play(); if (p && p.catch) p.catch(() => son(false));
    });
  }
  function tts(metin, hiz) {
    return new Promise(res => {
      if (!window.speechSynthesis || !metin) return res();
      let bitti = false;
      const son = () => { if (bitti) return; bitti = true; bekleyen = null; clearTimeout(t); res(); };
      const t = setTimeout(son, Math.max(2500, metin.length * 160 + 1500));  // onend gelmezse
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(metin);
        u.lang = 'tr-TR'; u.rate = hiz || .85; u.pitch = 1.1; if (trSes) u.voice = trSes;
        u.onend = u.onerror = son; bekleyen = son; speechSynthesis.speak(u);
      } catch (e) { son(); }
    });
  }
  /* kaynaklar: denenecek dosya yolları (sırayla); hiçbiri yoksa metin TTS ile okunur */
  async function cal(kaynaklar, metin, hiz) {
    if (!S.sesAcik) return true;
    const j = jeton;
    for (const k of [].concat(kaynaklar || [])) {
      if (!k) continue;
      const ok = await dosya(k); if (j !== jeton) return false; if (ok) return true;
    }
    if (metin) { await tts(metin, hiz); if (j !== jeton) return false; }
    return true;
  }
  function durdur() {
    jeton++;
    if (aktif) { try { aktif.pause(); } catch (e) {} aktif = null; }
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
    if (bekleyen) { const b = bekleyen; bekleyen = null; b(false); }
  }
  /* efekt dosyası yoksa WebAudio ile basit yedek melodi */
  async function yedekEfekt(tip) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime, nota = { dogru: [523, 659, 784, 1047], yanlis: [260, 200], secim: [880], gecis: [660, 880], asama: [523, 659, 784, 1047, 1319], ders: [523, 659, 784, 1047, 1319, 1568] }[tip] || [440];
      nota.forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.connect(g); g.connect(ctx.destination);
        o.frequency.value = f; o.type = tip === 'yanlis' ? 'triangle' : 'sine'; g.gain.setValueAtTime(.2, t + i * .12);
        g.gain.exponentialRampToValueAtTime(.001, t + i * .12 + .3); o.start(t + i * .12); o.stop(t + i * .12 + .35); });
      await bekle(nota.length * 120 + 250);
    } catch (e) {}
  }
  /* efekt('dogru') — ders klasöründeki efekt/ dosyalarından birini çalar, BİTİNCE döner */
  async function efekt(tip) {
    if (!S.sesAcik) return;
    const liste = (S.ders && S.ders.efektler && S.ders.efektler[tip]) || [];
    if (!liste.length) return yedekEfekt(tip);
    const j = jeton, ok = await dosya(dersYol(rastgele(liste)));
    if (j === jeton && !ok) await yedekEfekt(tip);
  }
  /* ısınma: ilk dokunuşta ses kilidini aç */
  function isin() { try { ELEM.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = ELEM.play(); p && p.catch && p.catch(() => {}); } catch (e) {} try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} }
  return { cal, efekt, durdur, isin };
})();

const dersYol = r => 'dersler/' + S.ders.slug + '/' + r;
/* anons: dersin ses/ klasörü → ortak/konusmalar/ → TTS */
const anonsKaynak = d => d ? [dersYol('ses/' + d), 'ortak/konusmalar/' + d] : [];
const anons = (anahtar, o) => {
  let m = S.ders.metinler[anahtar]; if (Array.isArray(m)) m = rastgele(m); if (!m) return Promise.resolve();
  o = Object.assign({ ad: S.ad, ders: (S.ders.metinler.ders_adi || S.ders.baslik) }, o || {});
  return Ses.cal(m.dosya ? anonsKaynak(m.dosya) : [], sablon(m.metin, o));
};
/* bir öğenin sesi: kendi ses dosyası → TTS(okunus) */
const ogeSes = (o, onMetin) => Ses.cal(o.ses_dosya ? [dersYol(o.ses_dosya)] : [], ttsMetin(o.okunus));

/* ================= KONFETİ ================= */
const kc = $('konfeti'), kx = kc.getContext('2d'); let parca = [];
const kBoyut = () => { kc.width = innerWidth; kc.height = innerHeight; }; kBoyut(); addEventListener('resize', kBoyut);
function konfeti(n = 120) {
  const r = ['#ff6b6b', '#feca57', '#48dbfb', '#1dd1a1', '#f368e0', '#ff9f43'];
  for (let i = 0; i < n; i++) parca.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight / 2, vx: (Math.random() - .5) * 14, vy: -Math.random() * 15 - 5, g: .35,
    r: Math.random() * 8 + 4, c: rastgele(r), d: Math.random() * .3 - .15, o: 120 + Math.random() * 40 });
}
(function ciz() {
  kx.clearRect(0, 0, kc.width, kc.height); parca = parca.filter(p => p.o > 0 && p.y < kc.height + 30);
  parca.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.o--; kx.save(); kx.translate(p.x, p.y); kx.rotate(p.o * p.d);
    kx.fillStyle = p.c; kx.globalAlpha = Math.min(1, p.o / 40); kx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); kx.restore(); });
  requestAnimationFrame(ciz);
})();

/* ================= TAM EKRAN / EKRAN UYANIK ================= */
const tamVarMi = () => document.fullscreenElement || document.webkitFullscreenElement;
function tamEkranAc() {
  const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen;
  if (f && !tamVarMi()) try { const p = f.call(e, { navigationUI: 'hide' }); p && p.catch && p.catch(() => {}); } catch (x) {}
  try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (x) {}
}
function tamEkranKapat() { const f = document.exitFullscreen || document.webkitExitFullscreen; if (tamVarMi() && f) try { f.call(document); } catch (x) {} }
$('b-tam').onclick = () => tamVarMi() ? tamEkranKapat() : tamEkranAc();
document.addEventListener('visibilitychange', () => { if (document.hidden) Ses.durdur(); else if (S.test || S.asama) tamEkranAc(); });

/* ================= EKRAN YÖNETİMİ ================= */
function ekran(id) {
  document.querySelectorAll('.ekran').forEach(e => e.classList.remove('aktif'));
  $(id).classList.add('aktif');
  $('ust-bar').hidden = (id === 'ekran-menu' && $('ders-kartlari').hidden);
  $('ust-skor').hidden = !(id === 'ekran-oyun' || id === 'ekran-bilgi');
  $('ust-baslik').textContent = S.ders && id !== 'ekran-menu' ? S.ders.emoji + ' ' + S.ders.baslik + (S.asama ? ' · ' + S.asama.ad : '') : 'Elif-Ba';
}
const apiGet = u => fetch(u, { cache: 'no-store' }).then(r => r.json());

/* ================= MENÜ ================= */
$('cocuk-adi').value = localStorage.getItem('elifba_ad') || '';
$('btn-basla').onclick = async () => {
  S.ad = $('cocuk-adi').value.trim() || 'Misafir'; try { localStorage.setItem('elifba_ad', $('cocuk-adi').value.trim()); } catch (e) {}
  tamEkranAc(); Ses.isin(); await menuYukle();
  $('giris-kutu').querySelector('#btn-basla').textContent = '🔄 Adı değiştir';
  $('giris-kutu').hidden = true; $('ders-kartlari').hidden = false; ekran('ekran-menu');
  S.ders = null; S.asama = null;
  Ses.cal(['ortak/konusmalar/basla.mp3'], 'Merhaba ' + S.ad + '! Hadi birlikte öğrenelim!');
};
$('b-ev').onclick = () => { Ses.durdur(); tanitimNo++; S.test = null; S.asama = null; S.ders = null; menuYukle().then(() => ekran('ekran-menu')); };
$('b-ses').onclick = () => { S.sesAcik = !S.sesAcik; $('b-ses').textContent = S.sesAcik ? '🔊' : '🔇'; if (!S.sesAcik) Ses.durdur(); };

async function menuYukle() {
  const r = await apiGet('index.php?api=ozet&ad=' + enc(S.ad)); S.ozet = r.dersler; S.kilit = r.kilit;
  const kutu = $('ders-kartlari'); kutu.innerHTML = '';
  r.dersler.forEach(d => {
    const k = document.createElement('div'); k.className = 'ders-kart' + (d.kilitli ? ' kilitli' : '');
    const yuzde = d.toplam ? Math.round(d.gecen * 100 / d.toplam) : 0;
    k.innerHTML = '<img src="' + d.kapak + '" alt=""><span class="rozet">' + (d.kilitli ? '🔒' : d.tamam ? '✅' : d.emoji) + '</span>' +
      '<button class="bilgi-btn" title="Ders hakkında">ℹ️</button><div class="alt"><b>' + d.sira + '. ' + d.baslik + '</b><small>' + d.kisa + '</small>' +
      '<div class="cubuk"><i style="width:' + yuzde + '%"></i></div></div>';
    k.querySelector('.bilgi-btn').onclick = e => { e.stopPropagation(); alert(d.info || d.kisa); };
    k.onclick = () => { if (d.kilitli) { Ses.efekt && Ses.cal([], 'Önce önceki dersi bitirmelisin!'); return; } dersAc(d.slug); };
    kutu.appendChild(k);
  });
}

/* ================= DERS / AŞAMA LİSTESİ ================= */
async function dersAc(slug) {
  Ses.durdur(); S.asama = null;
  const r = await apiGet('dersler/' + slug + '/ders.php?islem=veri&ad=' + enc(S.ad));
  S.ders = r.ders; S.durum = r.durum; asamaListesi();
}
function asamaListesi() {
  const d = S.ders; Ses.durdur(); tanitimNo++; S.asama = null; S.test = null;
  $('ders-baslik').textContent = d.emoji + ' ' + d.sira + '. Ders: ' + d.baslik; $('ders-kisa').textContent = d.kisa;
  const L = $('asama-listesi'); L.innerHTML = '';
  d.asamalar.forEach(a => {
    const du = S.durum.asamalar[a.id], k = document.createElement('div');
    k.className = 'asama-kart' + (du.kilitli ? ' kilitli' : '') + (du.tamam ? ' tamam' : '');
    let nokta = ''; for (let i = 0; i < du.gerekli; i++) nokta += i < du.gecen ? '⭐' : '☆';
    k.innerHTML = '<span class="em">' + (du.kilitli ? '🔒' : a.emoji) + '</span><div><b>' + a.ad + ': ' + a.alt_ad + '</b><small>' + du.gerekli + ' test · her testte ' + a.soru_sayisi +
      ' soru</small></div><span class="noktalar">' + nokta + '</span>';
    k.onclick = () => { if (du.kilitli) { Ses.cal([], 'Bu aşama henüz kilitli. Önceki aşamadaki testleri geç!'); return; } asamaBaslat(a); };
    L.appendChild(k);
  });
  ekran('ekran-ders');
}
$('b-ders-geri').onclick = () => { Ses.durdur(); tanitimNo++; S.asama = null; S.ders = null; menuYukle().then(() => ekran('ekran-menu')); };

/* ================= AŞAMA TANITIMI =================
   Konuşma BİTMEDEN "Başla" açılmaz → soru, açıklamanın üstüne binmez. */
async function asamaBaslat(a) {
  Ses.durdur(); S.asama = a; S.test = null;
  const kimlik = ++tanitimNo;
  $('tanitim-baslik').textContent = a.emoji + ' ' + a.ad + ': ' + a.alt_ad; $('tanitim-metin').textContent = a.aciklama;
  const K = $('tanitim-kartlar'); K.innerHTML = '';
  const kartlar = (a.tanitim || []).map(id => {
    const o = S.ders.ogeler[id], el = document.createElement('div'); el.className = 'tk';
    el.innerHTML = '<div class="ar">' + yaziHtml(o, a.yazim) + '</div><small>' + (o.ad || o.okunus) + '</small>';
    el.onclick = async () => { if (!tanitimBitti) return; Ses.durdur(); await ogeSes(o); };
    K.appendChild(el); return { o, el };
  });
  const b = $('b-tanitim-basla'); b.disabled = true; b.textContent = '🔊 Dinle…'; $('b-tanitim-atla').hidden = false; tanitimBitti = false;
  ekran('ekran-tanitim');
  const aktifMi = () => kimlik === tanitimNo && S.asama === a && !tanitimBitti;
  const bitir = () => { if (!aktifMi()) return; tanitimBitti = true; b.disabled = false; b.textContent = '▶️ Teste Başla'; $('b-tanitim-atla').hidden = true; kartlar.forEach(k => k.el.classList.remove('okunuyor')); };
  $('b-tanitim-atla').onclick = () => { Ses.durdur(); bitir(); };
  await Ses.efekt('gecis'); if (!aktifMi()) return;
  await anons('asama_giris', { asama: a.ad, aciklama: a.aciklama }); if (!aktifMi()) return;
  for (const k of kartlar) { if (!aktifMi()) return; k.el.classList.add('okunuyor'); await ogeSes(k.o); k.el.classList.remove('okunuyor'); if (!aktifMi()) return; await bekle(250); }
  bitir();
}
let tanitimNo = 0, tanitimBitti = false;
$('b-tanitim-basla').onclick = () => { if (tanitimBitti) testBaslat(); };

/* ================= ARAPÇA YAZIM ================= */
function yaziHtml(o, yazim) {
  if (o.parcalar && (yazim === 'ayrik')) return '<span class="yazi-ayrik">' + o.parcalar.map(p => '<span>' + p + '</span>').join('') + '</span>';
  if (o.parcalar) return o.parcalar.join('');   // bitişik: tarayıcı harfleri birleştirir
  return o.yazi;
}

/* ================= SORU ÜRETİMİ ================= */
function soruSec(a, sayi) {
  const O = S.ders.ogeler, havuz = a.havuz, yeni = a.yeni || [], sira = [];
  let torba = [];
  while (sira.length < sayi) {
    if (!torba.length) torba = karistir(havuz.concat(yeni));         // yeni öğeler 2 kat sık sorulur
    let id = torba.pop();
    if (sira.length && sira[sira.length - 1] === id) { const j = torba.findIndex(x => x !== id); if (j >= 0) { const tmp = torba[j]; torba[j] = id; id = tmp; } }
    if (sira.includes(id) && havuz.length >= sayi) continue;         // havuz yeterliyse tekrar yok
    sira.push(id);
  }
  return sira.map(id => ({ id, o: O[id] }));
}
function celdiriciBul(a, id) {
  const O = S.ders.ogeler, o = O[id], k = a.celdirici;
  const sec = (liste, n) => karistir(liste).slice(0, n);
  const ayniSes = x => x.okunus === o.okunus;                         // aynı okunan harfler birbirinin çeldiricisi olmasın
  if (k === 'kendi') return (o.celdirici || []).slice(0, 2).map((c, i) => Object.assign({ id: id + '_c' + i }, c));
  const ids = Object.keys(O).filter(x => x !== id && !ayniSes(O[x]));
  const havuzDigerleri = a.havuz.filter(x => x !== id && !ayniSes(O[x]));
  const izin = a.hareke_izin || null;
  const hareke = ids.filter(x => O[x].harf === o.harf && o.harf && (!izin || izin.includes(O[x].hareke)));
  const harf = havuzDigerleri.filter(x => O[x].hareke === o.hareke);
  let secilen = [];
  if (k === 'hareke') secilen = sec(hareke, 2);
  else if (k === 'karma') secilen = sec(hareke, 1).concat(sec(harf.filter(x => O[x].harf !== o.harf), 1));
  else {                                                              // 'harf': önce benzer şekilli (aynı grup), sonra rastgele
    const benzer = o.grup ? havuzDigerleri.filter(x => O[x].grup === o.grup) : [];
    secilen = sec(benzer, 1);
  }
  const yok = x => !eksik.some(y => O[y].okunus === O[x].okunus);   // çeldiriciler kendi aralarında da farklı okunmalı
  const eksik = [];
  secilen.forEach(x => { if (yok(x)) eksik.push(x); });
  for (const x of sec(k === 'karma' || k === 'hareke' ? harf.concat(havuzDigerleri) : havuzDigerleri, 40)) { if (eksik.length >= 2) break; if (yok(x)) eksik.push(x); }
  return eksik.slice(0, 2).map(x => Object.assign({ id: x }, O[x]));
}

/* ================= TEST ================= */
async function testBaslat() {
  Ses.durdur(); tanitimNo++;
  const a = S.asama, du = S.durum.asamalar[a.id], n = a.soru_sayisi || 15;
  S.test = { no: du.sonraki_test, sorular: soruSec(a, n), i: 0, dogru: 0, hatalar: [], t0: Date.now(), kilit: true };
  $('ust-skor').textContent = '⭐ 0'; $('ilerleme-dolu').style.width = '0';
  ekran('ekran-oyun'); $('secenekler').innerHTML = ''; $('secenekler').classList.add('bekle');
  $('soru-kutu').textContent = '🧘 ' + a.alt_ad; $('soru-yazi').hidden = true;
  const t = S.test;
  await Ses.efekt('gecis'); if (S.test !== t) return;
  await anons('test_giris', { n: t.no, sayi: n }); if (S.test !== t) return;
  sonrakiSoru();
}

async function sonrakiSoru() {
  const t = S.test, a = S.asama; if (!t) return;
  if (t.i >= t.sorular.length) return testBitir();
  const q = t.sorular[t.i]; t.q = q; t.kilit = true;
  const cel = celdiriciBul(a, q.id), secs = karistir([Object.assign({ id: q.id }, q.o)].concat(cel));
  const oku = a.tip === 'oku_okunus';
  ekran('ekran-oyun'); $('ilerleme-dolu').style.width = (t.i * 100 / t.sorular.length) + '%';
  $('yildizlar').textContent = ''; $('soru-emoji').textContent = oku ? '👀' : '🎧';
  $('soru-kutu').textContent = oku ? S.ders.metinler.soru_oku_ekran || 'Bu kelimeyi oku!' : (S.ders.metinler.soru_ekran || 'Ne duydun? Doğru olanı seç!');
  const yz = $('soru-yazi'); yz.hidden = !oku; if (oku) yz.innerHTML = '<div class="ar">' + yaziHtml(q.o, a.yazim) + '</div>';
  const kutu = $('secenekler'); kutu.innerHTML = ''; kutu.classList.add('bekle');
  secs.forEach(s => {
    const b = document.createElement('button'); b.className = 'secenek' + (oku ? ' metin-sec' : (s.parcalar ? ' hece' : ' ar'));
    b.innerHTML = oku ? String(s.okunus).replace(/ /g, '·') : yaziHtml(s, a.yazim === 'ayrik' ? 'ayrik' : 'tek');
    b.dataset.id = s.id; b.onclick = () => cevapVer(b, s); kutu.appendChild(b);
  });
  $('tekrar-dinle').onclick = () => { if (!t.kilit) soruyuSoyle(false); };
  await soruyuSoyle(true);
}
/* soru anonsu → harf/hece sesi; BİTİNCE seçenekler açılır */
async function soruyuSoyle(ilk) {
  const t = S.test, q = t.q, a = S.asama; Ses.durdur(); const kilit0 = t.kilit; t.kilit = true; $('secenekler').classList.add('bekle');
  if (ilk) await bekle(350);
  if (S.test !== t || t.q !== q) return;
  if (a.tip === 'oku_okunus') { if (ilk) { await anons('soru_oku'); if (S.test !== t || t.q !== q) return; } }
  else {
    if (ilk) { await anons('soru'); if (S.test !== t || t.q !== q) return; }
    await ogeSes(q.o); if (S.test !== t || t.q !== q) return;
  }
  t.kilit = false; $('secenekler').classList.remove('bekle');
}

async function cevapVer(btn, secim) {
  const t = S.test; if (!t || t.kilit) return; t.kilit = true; const q = t.q;
  Ses.durdur(); $('secenekler').classList.add('bekle');
  const dogru = secim.id === q.id;
  btn.classList.add(dogru ? 'dogru' : 'yanlis');
  $('secenekler').classList.remove('bekle'); $('secenekler').style.pointerEvents = 'none';
  if (dogru) {
    t.dogru++; $('ust-skor').textContent = '⭐ ' + t.dogru; $('yildizlar').textContent = '⭐⭐⭐'; konfeti();
    await Ses.efekt('dogru'); if (S.test !== t) return;
    await anons('ovgu'); if (S.test !== t) return;
    $('secenekler').style.pointerEvents = ''; t.i++; sonrakiSoru();
  } else {
    t.hatalar.push(q.id);
    await Ses.efekt('yanlis'); if (S.test !== t) return;
    $('secenekler').style.pointerEvents = '';
    bilgiGoster(q.o, t);
  }
}

/* ================= BİLGİ SAYFASI (yanlış cevap) ================= */
async function bilgiGoster(o, t) {
  $('bilgi-harf').innerHTML = '<span class="ar">' + yaziHtml(o, S.asama.yazim === 'ayrik' ? 'ayrik' : 'tek') + '</span>';
  $('bilgi-ad').textContent = o.ad || o.okunus;
  const satir = [['🔊 Okunuşu', o.parcalar ? o.okunus.replace(/ /g, '-') : (o.ses ? null : o.okunus)], ['🗣️ Sesi', o.ses], ['✏️ Şekli', o.sekil], ['👀 Dikkat', o.benzer], ['💡 Anlamı', o.anlam], ['📝 Örnek', o.ornek]];
  $('bilgi-satirlar').innerHTML = satir.filter(s => s[1]).map(s => '<div class="bilgi-satir"><b>' + s[0] + ':</b> ' + s[1] + '</div>').join('');
  const b = $('btn-devam'); b.disabled = true; b.textContent = '🔊 Dinle…';
  ekran('ekran-bilgi'); $('ust-baslik').textContent = S.ders.emoji + ' ' + S.ders.baslik;
  await Ses.efekt('gecis'); if (S.test !== t) return;
  await anons('yanlis'); if (S.test !== t) return;
  await ogeSes(o); if (S.test !== t) return;
  const acik = [o.ses, o.anlam && ('Anlamı: ' + o.anlam), o.sekil, o.benzer].filter(Boolean).join('. ');
  if (acik) { await Ses.cal([], acik); if (S.test !== t) return; }
  b.disabled = false; b.textContent = '😊 Anladım, Devam!';
  b.onclick = async () => { b.disabled = true; Ses.durdur(); await Ses.efekt('secim'); if (S.test !== t) return; await anons('devam'); if (S.test !== t) return; t.i++; sonrakiSoru(); };
}

/* ================= TEST SONUCU ================= */
async function testBitir() {
  const t = S.test, a = S.asama, n = t.sorular.length, oran = t.dogru / n, gecti = oran >= S.ders.gecme_orani;
  S.test = null; Ses.durdur(); $('ilerleme-dolu').style.width = '100%';
  let r = null;
  try {
    r = await fetch('dersler/' + S.ders.slug + '/ders.php?islem=kaydet', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ad: S.ad, asama: a.id, test_no: t.no, dogru: t.dogru, toplam: n, sure: Math.round((Date.now() - t.t0) / 1000), hatalar: t.hatalar.join(';') }) }).then(x => x.json());
    if (r.ok) S.durum = r.durum;
  } catch (e) {}
  const du = S.durum.asamalar[a.id], asamaTamam = du.tamam, dersTamam = S.durum.tamam;
  const yildiz = oran >= .95 ? 3 : oran >= S.ders.gecme_orani ? 2 : oran >= .5 ? 1 : 0;
  $('sonuc-emoji').textContent = gecti ? (dersTamam ? '🏆' : '🎉') : '💪';
  $('sonuc-baslik').textContent = gecti ? (dersTamam ? 'Dersi bitirdin!' : asamaTamam ? 'Aşama tamam!' : 'Test geçildi!') : 'Bir daha deneyelim!';
  $('sonuc-detay').textContent = n + ' sorunun ' + t.dogru + ' tanesini doğru bildin. (' + du.gecen + '/' + du.gerekli + ' test)';
  $('sonuc-yildiz').textContent = '⭐'.repeat(yildiz) + '☆'.repeat(3 - yildiz);
  const B = $('sonuc-butonlar'); B.innerHTML = '';
  const buton = (m, c, f) => { const b = document.createElement('button'); b.className = 'buton ' + c; b.textContent = m; b.disabled = true; b.onclick = f; B.appendChild(b); return b; };
  const sonraki = S.ders.asamalar[S.ders.asamalar.findIndex(x => x.id === a.id) + 1];
  const btnler = [];
  if (!gecti) btnler.push(buton('🔄 Tekrar dene', 'yesil', () => testBaslat()));
  else if (!asamaTamam) btnler.push(buton('▶️ Sonraki test (' + (du.gecen + 1) + '/' + du.gerekli + ')', 'yesil', () => testBaslat()));
  else if (sonraki) btnler.push(buton('🚀 Sonraki aşama', 'yesil', () => asamaBaslat(sonraki)));
  btnler.push(buton(dersTamam && gecti ? '🏠 Derslere dön' : '📋 Aşamalar', '', () => dersTamam && gecti ? $('b-ders-geri').onclick() : asamaListesi()));
  ekran('ekran-sonuc'); $('ust-baslik').textContent = S.ders.emoji + ' ' + S.ders.baslik + ' · ' + a.ad;
  if (gecti) { konfeti(asamaTamam ? 260 : 140); }
  await Ses.efekt(gecti ? (dersTamam ? 'ders' : asamaTamam ? 'asama' : 'dogru') : 'yanlis');
  if (S.ders && !S.test) {
    if (!gecti) await anons('test_kaldi');
    else { await anons('bitis', { skor: t.dogru }); await anons(dersTamam ? 'ders_gecti' : asamaTamam ? 'asama_gecti' : 'test_gecti'); }
  }
  btnler.forEach(b => b.disabled = false);
}

/* Kapanışta sesi kes */
addEventListener('pagehide', () => Ses.durdur());
