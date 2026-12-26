#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Elif-Ba: ders verisi + efekt sesi + kapak + info.txt üretici.
Kullanım:  python3 araclar/uret_veri.py   (proje kök klasöründen)
Üretilen dosyalar elle düzenlenebilir; betik sadece ilk kurulum içindir."""
import json, os, random, subprocess, wave
import numpy as np
from scipy.signal import fftconvolve

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DERSLER = os.path.join(KOK, 'dersler')
random.seed(7)
kaynak = json.load(open(os.path.join(KOK, 'araclar', 'kaynak_harfler_v1.json'), encoding='utf-8'))
H = kaynak['harfler']                       # 28 harf (eski proje verisi)

# ---------------------------------------------------------------- ortak tablolar
GRUP = {2: 'b', 3: 'b', 4: 'b', 25: 'b', 28: 'b', 5: 'c', 6: 'c', 7: 'c', 8: 'd', 9: 'd', 10: 'r', 11: 'r',
        12: 's', 13: 's', 14: 'sd', 15: 'sd', 16: 't', 17: 't', 18: 'a', 19: 'a', 20: 'f', 21: 'f'}
# harf no -> (üstün, esre, ötre) okunuşları (Türkçe, TTS için)
SES = {1: ('e', 'i', 'u'), 2: ('be', 'bi', 'bu'), 3: ('te', 'ti', 'tu'), 4: ('se', 'si', 'su'),
       5: ('ce', 'ci', 'cu'), 6: ('he', 'hi', 'hu'), 7: ('ha', 'hı', 'hu'), 8: ('de', 'di', 'du'),
       9: ('ze', 'zi', 'zu'), 10: ('re', 'ri', 'ru'), 11: ('ze', 'zi', 'zu'), 12: ('se', 'si', 'su'),
       13: ('şe', 'şi', 'şu'), 14: ('sa', 'sı', 'su'), 15: ('da', 'dı', 'du'), 16: ('ta', 'tı', 'tu'),
       17: ('za', 'zı', 'zu'), 18: ('a', 'i', 'u'), 19: ('ga', 'gı', 'gu'), 20: ('fe', 'fi', 'fu'),
       21: ('ka', 'kı', 'ku'), 22: ('ke', 'ki', 'ku'), 23: ('le', 'li', 'lu'), 24: ('me', 'mi', 'mu'),
       25: ('ne', 'ni', 'nu'), 26: ('ve', 'vi', 'vu'), 27: ('he', 'hi', 'hu'), 28: ('ye', 'yi', 'yu')}
HAREKE = {'ustun': '\u064E', 'esre': '\u0650', 'otre': '\u064F'}
HAD = {'ustun': 'Üstün', 'esre': 'Esre', 'otre': 'Ötre'}
HIDX = {'ustun': 0, 'esre': 1, 'otre': 2}
HNOT = {'ustun': "harfin üstüne konur; 'e' ya da 'a' sesi verir",
        'esre': "harfin altına konur; 'i' ya da 'ı' sesi verir",
        'otre': "harfin üstüne konur (küçük bir vav gibi); 'u' sesi verir"}


def harf_yazi(n, h):
    c = H[n - 1]['harf']
    if n == 1:                                   # elif + hareke: hemzeli yazılır
        c = '\u0625' if h == 'esre' else '\u0623'
    return c + HAREKE[h]


def hid(n): return 'h%02d' % n


def yaz(yol, veri):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, 'w', encoding='utf-8') as f:
        json.dump(veri, f, ensure_ascii=False, indent=1)


# ================================================================ DERS 1: HARFLER
def ders1():
    og = {}
    for i, h in enumerate(H, 1):
        o = {'yazi': h['harf'], 'ad': h['ad'], 'okunus': h['telaffuz'], 'ses_dosya': 'ses/%02d.mp3' % i,
             'ses': h['ses'], 'sekil': h['sekil'], 'benzer': h['benzer'], 'ornek': h['ornek']}
        if i in GRUP: o['grup'] = GRUP[i]
        og[hid(i)] = o
    adlar = ['ilk 7 harf', 'ilk 14 harf', 'ilk 21 harf', 'tüm harfler (28)']
    asama = []
    for k in range(4):
        son = 7 * (k + 1)
        yeni = [hid(i) for i in range(7 * k + 1, son + 1)]
        asama.append({
            'id': 'a%d' % (k + 1), 'ad': 'Aşama %d' % (k + 1), 'alt_ad': adlar[k], 'emoji': ['🌱', '🌿', '🌳', '🏆'][k],
            'aciklama': 'Bu aşamada %s: %s.' % ('şu yeni harfleri öğreniyoruz' if k < 3 else 'tüm harfleri tekrar ediyoruz',
                                              ', '.join(H[i - 1]['ad'] for i in range(7 * k + 1, son + 1))),
            'test_sayisi': 3, 'soru_sayisi': 15, 'tip': 'dinle_yazi', 'yazim': 'tek', 'celdirici': 'harf',
            'havuz': [hid(i) for i in range(1, son + 1)], 'yeni': yeni, 'tanitim': yeni})
    return {'baslik': 'Harfler', 'emoji': '🔤', 'sira': 1, 'renk': ['#667eea', '#764ba2'], 'kapak_yazi': 'ا ب ت',
            'kisa': '28 harfi 4 aşamada öğren: 7 → 14 → 21 → 28',
            'metinler': {'ders_adi': 'elif ba harfleri'}, 'ogeler': og, 'asamalar': asama}


# ================================================================ DERS 2: HAREKELER
def ders2():
    og = {}
    for n in range(1, 29):
        for h in HAREKE:
            ad = H[n - 1]['ad']
            og['%s_%s' % (hid(n), h)] = {
                'yazi': harf_yazi(n, h), 'okunus': SES[n][HIDX[h]], 'harf': hid(n), 'hareke': h,
                'ad': '%s + %s' % (ad, HAD[h]),
                'ses': '%s harfi %s ile "%s" okunur' % (ad, HAD[h].lower(), SES[n][HIDX[h]]),
                'sekil': '%s %s' % (HAD[h], HNOT[h]), 'ornek': harf_yazi(n, h) + '  →  ' + SES[n][HIDX[h]]}

    def havuz(hl): return ['%s_%s' % (hid(n), h) for h in hl for n in range(1, 29)]
    tan = lambda h: ['%s_%s' % (hid(n), h) for n in (2, 3, 8, 12, 22, 24)]
    tmp = [('ustun', 'Üstün', '⬆️', ['ustun'], 'harf', 'Üstün, harfin üstüne konan küçük bir çizgidir. E ya da a sesi verir.'),
           ('esre', 'Esre', '⬇️', ['ustun', 'esre'], 'karma', 'Esre, harfin altına konan küçük bir çizgidir. İ ya da ı sesi verir.'),
           ('otre', 'Ötre', '🔹', ['ustun', 'esre', 'otre'], 'karma', 'Ötre, harfin üstüne konan küçük bir vav gibidir. U sesi verir.')]
    asama = []
    for k, (h, ad, em, izin, cel, ac) in enumerate(tmp):
        asama.append({'id': 'a%d' % (k + 1), 'ad': 'Aşama %d' % (k + 1), 'alt_ad': ad, 'emoji': em, 'aciklama': ac,
                      'test_sayisi': 3, 'soru_sayisi': 15, 'tip': 'dinle_yazi', 'yazim': 'tek', 'celdirici': cel,
                      'hareke_izin': izin, 'havuz': havuz([h]), 'yeni': tan(h), 'tanitim': tan(h)})
    asama.append({'id': 'a4', 'ad': 'Aşama 4', 'alt_ad': 'Karışık tekrar', 'emoji': '🏆',
                  'aciklama': 'Üstün, esre ve ötre karışık. Dikkatle dinle!', 'test_sayisi': 3, 'soru_sayisi': 15,
                  'tip': 'dinle_yazi', 'yazim': 'tek', 'celdirici': 'karma', 'hareke_izin': ['ustun', 'esre', 'otre'],
                  'havuz': havuz(['ustun', 'esre', 'otre']), 'yeni': [], 'tanitim': tan('ustun')[:2] + tan('esre')[:2] + tan('otre')[:2]})
    return {'baslik': 'Harekeler', 'emoji': '✨', 'sira': 2, 'renk': ['#f093fb', '#f5576c'], 'kapak_yazi': 'بَ بِ بُ',
            'kisa': 'Üstün, esre ve ötre ile harfleri oku',
            'metinler': {'ders_adi': 'harekeler'}, 'ogeler': og, 'asamalar': asama}


# ================================================================ DERS 3: ÜÇ HARFLİ
def hece(n, h): return {'p': harf_yazi(n, h), 's': SES[n][HIDX[h]]}


def ders3():
    og = {}
    kolay = [2, 3, 4, 5, 8, 10, 12, 13, 20, 22, 23, 24, 25, 26, 27, 28]
    # ---- aşama 1: hecelemeler (3 hece)
    ids1 = []
    kombi = set()
    while len(ids1) < 24:
        d = tuple((random.choice(kolay), random.choice(list(HAREKE))) for _ in range(3))
        if len({x[0] for x in d}) < 3 or d in kombi: continue
        kombi.add(d)
        i = 'hc%02d' % (len(ids1) + 1)
        par = [hece(*x)['p'] for x in d]
        oku = ' '.join(hece(*x)['s'] for x in d)
        cel = []
        for _ in range(2):                      # her seferinde tek heceyi değiştir
            while True:
                d2 = list(d)
                j = random.randrange(3)
                d2[j] = (d[j][0], random.choice([x for x in HAREKE if x != d[j][1]])) if random.random() < .6 \
                    else (random.choice(kolay), d[j][1])
                oku2 = ' '.join(hece(*x)['s'] for x in d2)
                if oku2 != oku and oku2 not in [c['okunus'] for c in cel]: break
            cel.append({'parcalar': [hece(*x)['p'] for x in d2], 'yazi': ''.join(hece(*x)['p'] for x in d2), 'okunus': oku2})
        og[i] = {'yazi': ''.join(par), 'parcalar': par, 'okunus': oku, 'ad': oku.replace(' ', '-'),
                 'ses': '3 heceyi birlikte oku: ' + oku.replace(' ', '-'), 'celdirici': cel}
        ids1.append(i)

    # ---- aşama 2-3: 3 harfli kelimeler (fiiller)
    K = [('كتب', 'ustun', 'ustun', 'ustun', 'yazdı'), ('ذهب', 'ustun', 'ustun', 'ustun', 'gitti'),
         ('فتح', 'ustun', 'ustun', 'ustun', 'açtı'), ('جلس', 'ustun', 'ustun', 'ustun', 'oturdu'),
         ('خرج', 'ustun', 'ustun', 'ustun', 'çıktı'), ('حمل', 'ustun', 'ustun', 'ustun', 'taşıdı'),
         ('دخل', 'ustun', 'ustun', 'ustun', 'girdi'), ('نصر', 'ustun', 'ustun', 'ustun', 'yardım etti'),
         ('شرب', 'ustun', 'esre', 'ustun', 'içti'), ('سمع', 'ustun', 'esre', 'ustun', 'işitti'),
         ('علم', 'ustun', 'esre', 'ustun', 'bildi'), ('فهم', 'ustun', 'esre', 'ustun', 'anladı'),
         ('سجد', 'ustun', 'ustun', 'ustun', 'secde etti'), ('ركع', 'ustun', 'ustun', 'ustun', 'rükû etti'),
         ('خلق', 'ustun', 'ustun', 'ustun', 'yarattı'), ('وجد', 'ustun', 'ustun', 'ustun', 'buldu'),
         ('غفر', 'ustun', 'ustun', 'ustun', 'bağışladı'), ('ذكر', 'ustun', 'ustun', 'ustun', 'andı (zikretti)')]
    harf_no = {h['harf']: i for i, h in enumerate(H, 1)}
    ids2 = []
    for j, (kok, h1, h2, h3, anlam) in enumerate(K, 1):
        hl = (h1, h2, h3)
        ns = [harf_no[c] for c in kok]
        par = [harf_yazi(n, h) for n, h in zip(ns, hl)]
        oku = ' '.join(SES[n][HIDX[h]] for n, h in zip(ns, hl))
        cel = []
        while len(cel) < 2:
            hl2 = list(hl)
            p = random.randrange(3)
            hl2[p] = random.choice([x for x in HAREKE if x != hl[p]])
            o2 = ' '.join(SES[n][HIDX[h]] for n, h in zip(ns, hl2))
            if o2 != oku and o2 not in [c['okunus'] for c in cel]: cel.append({'okunus': o2})
        i = 'kl%02d' % j
        og[i] = {'yazi': ''.join(par), 'parcalar': par, 'okunus': oku, 'ad': ''.join(par),
                 'ses': 'Okunuşu: ' + oku.replace(' ', ''), 'anlam': anlam,
                 'sekil': 'Harfleri sırayla oku: ' + ' - '.join(H[n - 1]['ad'] for n in ns), 'celdirici': cel}
        ids2.append(i)

    asama = [
        {'id': 'a1', 'ad': 'Aşama 1', 'alt_ad': '3 harfli hecelemeler', 'emoji': '🧩',
         'aciklama': 'Üç harfi tek tek hecele. Her harf kendi sesiyle okunur. Dinle ve doğru yazıyı seç.',
         'test_sayisi': 3, 'soru_sayisi': 15, 'tip': 'dinle_yazi', 'yazim': 'ayrik', 'celdirici': 'kendi',
         'havuz': ids1, 'yeni': [], 'tanitim': ids1[:3]},
        {'id': 'a2', 'ad': 'Aşama 2', 'alt_ad': '3 harfli ayrık kelimeler', 'emoji': '🔡',
         'aciklama': 'Harfleri ayrı yazılmış kelimeleri oku ve doğru okunuşu seç.',
         'test_sayisi': 3, 'soru_sayisi': 15, 'tip': 'oku_okunus', 'yazim': 'ayrik', 'celdirici': 'kendi',
         'havuz': ids2[:12], 'yeni': [], 'tanitim': ids2[:3]},
        {'id': 'a3', 'ad': 'Aşama 3', 'alt_ad': '3 harfli bitişik kelimeler', 'emoji': '🔗',
         'aciklama': 'Şimdi harfler birbirine bitişik! Kelimeyi oku ve doğru okunuşu seç.',
         'test_sayisi': 5, 'soru_sayisi': 15, 'tip': 'oku_okunus', 'yazim': 'bitisik', 'celdirici': 'kendi',
         'havuz': ids2, 'yeni': [], 'tanitim': ids2[:3]}]
    return {'baslik': 'Üç Harfli', 'emoji': '📚', 'sira': 3, 'renk': ['#43e97b', '#38b6c4'], 'kapak_yazi': 'كَتَبَ',
            'kisa': 'Heceleme, ayrık ve bitişik üç harfli kelimeler',
            'metinler': {'ders_adi': 'üç harfli kelimeler'}, 'ogeler': og, 'asamalar': asama}


# ================================================================ SES SENTEZİ (efektler)
SR = 22050


def pluck(f, dur, ses_tonu=.5, omur=.996):           # Karplus-Strong (ud / kanun tınısı)
    n = int(SR * dur); N = max(2, int(SR / f))
    buf = np.random.uniform(-1, 1, N) * np.hanning(N) ** .3
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % N]
        buf[i % N] = omur * (ses_tonu * buf[i % N] + (1 - ses_tonu) * buf[(i + 1) % N])
    return out * np.exp(-np.arange(n) / (SR * dur * .45))


def ney(f, dur, genlik=1.0):                          # nefesli, vibratolu
    t = np.arange(int(SR * dur)) / SR
    vib = 1 + .006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .25)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    s = np.sin(ph) + .25 * np.sin(2 * ph) + .08 * np.sin(3 * ph)
    nz = np.random.randn(len(t)); nz = np.convolve(nz, np.ones(6) / 6, 'same') * .08
    env = np.minimum(1, t / .09) * np.minimum(1, (dur - t) / .12)
    return (s + nz) * env * .55 * genlik


def koro(f, dur):                                     # ilahi tınısı: "aa" formantlı pad
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    for det in (-.004, 0, .004):
        vib = 1 + .004 * np.sin(2 * np.pi * 5 * t + det * 900)
        ph = 2 * np.pi * np.cumsum(f * (1 + det) * vib) / SR
        for k in range(1, 14):
            fk = f * k
            g = np.exp(-((fk - 800) / 350) ** 2) + .6 * np.exp(-((fk - 1200) / 400) ** 2) + .08 / k
            out += g * np.sin(k * ph) / 3
    env = np.minimum(1, t / .5) * np.minimum(1, (dur - t) / .8)
    return out * env * .12


def yerlestir(parcalar, toplam):
    m = np.zeros(int(SR * toplam))
    for baslangic, ses, g in parcalar:
        i = int(SR * baslangic); s = ses[:max(0, len(m) - i)]
        m[i:i + len(s)] += s * g
    return m


def yanki(x, sure=.9, miktar=.22):
    ir = np.random.randn(int(SR * sure)) * np.exp(-np.arange(int(SR * sure)) / (SR * sure * .3))
    ir[0] = 0
    y = fftconvolve(x, ir * .02)[:len(x)]
    return x + miktar * y / (np.abs(y).max() + 1e-9) * np.abs(x).max()


HZ = lambda root, semi: root * 2 ** (semi / 12)
HICAZ = [0, 1, 4, 5, 7, 8, 10, 12]


def kaydet(ad, x, klasor):
    x = yanki(x); x = x / (np.abs(x).max() + 1e-9) * .85
    w = os.path.join(klasor, ad + '.wav')
    with wave.open(w, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-b:a', '56k', os.path.join(klasor, ad + '.mp3')])
    os.remove(w)


def efektler(klasor, root):
    os.makedirs(klasor, exist_ok=True)
    np.random.seed(int(root))
    n = lambda s, o=0: HZ(root, s + 12 * o)
    # doğru (kanun / ud / ney)
    kaydet('dogru_kanun', yerlestir([(i * .09, pluck(n(s), 1.5, .45, .998), .8) for i, s in enumerate([0, 4, 5, 7, 12])], 1.9), klasor)
    kaydet('dogru_ud', yerlestir([(i * .2, pluck(n(s, -1), 1.3, .35, .995), 1) for i, s in enumerate([7, 5, 4, 0])], 1.8), klasor)
    kaydet('dogru_ney', yerlestir([(0, ney(n(0), .5), 1), (.45, ney(n(4), .5), 1), (.9, ney(n(7), .9), 1)], 1.9), klasor)
    # yanlış (yumuşak, korkutmayan)
    kaydet('yanlis_ney', yerlestir([(0, ney(n(4), .45, .7), 1), (.4, ney(n(1), .8, .6), 1)], 1.3), klasor)
    # seçim tıkı / ekran geçişi
    kaydet('tik', pluck(n(12), .25, .5, .99), klasor)
    kaydet('gecis', yerlestir([(i * .05, pluck(n(s, 1), .7, .5, .996), .6) for i, s in enumerate([0, 1, 4, 5, 7, 8])], 1.1), klasor)
    # aşama geçildi: ilahi korosu + kanun
    ch = koro(n(0, -1), 3.4) + koro(n(7, -1), 3.4) + koro(n(12, -1), 3.4)
    k = yerlestir([(i * .12, pluck(n(s, 1), 1.4, .45, .998), .5) for i, s in enumerate(HICAZ)], 3.4)
    kaydet('asama_ilahi', ch + k, klasor)
    # ders bitti: uzun final
    mel = yerlestir([(0, ney(n(7), .7), 1), (.7, ney(n(8), .5), 1), (1.2, ney(n(7), .5), 1), (1.7, ney(n(4), .6), 1), (2.3, ney(n(0), 1.6), 1)], 4.2)
    ch = koro(n(0, -1), 4.4) + koro(n(7, -1), 4.4) + koro(n(4, 0), 4.4)
    k = yerlestir([(i * .1, pluck(n(s, 1), 1.5, .45, .998), .45) for i, s in enumerate(HICAZ + HICAZ[::-1])], 4.4)
    x = np.zeros(int(SR * 4.4)); x[:len(mel)] += mel; kaydet('ders_bitti', x + ch + k, klasor)


EFEKT = {'dogru': ['efekt/dogru_kanun.mp3', 'efekt/dogru_ud.mp3', 'efekt/dogru_ney.mp3'], 'yanlis': ['efekt/yanlis_ney.mp3'],
         'secim': ['efekt/tik.mp3'], 'gecis': ['efekt/gecis.mp3'], 'asama': ['efekt/asama_ilahi.mp3'], 'ders': ['efekt/ders_bitti.mp3']}


def kapak(klasor, d):
    c1, c2 = d['renk']
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
           '<stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>'
           '<rect width="400" height="260" rx="28" fill="url(#g)"/><circle cx="340" cy="40" r="70" fill="#fff" opacity=".12"/>'
           '<circle cx="40" cy="240" r="90" fill="#fff" opacity=".10"/>'
           '<text x="200" y="150" font-size="88" text-anchor="middle" fill="#fff" font-family="Amiri,Scheherazade New,Traditional Arabic,serif">%s</text>'
           '<text x="200" y="225" font-size="30" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="bold">%d. Ders · %s</text></svg>'
           % (c1, c2, d['kapak_yazi'], d['sira'], d['baslik']))
    open(os.path.join(klasor, 'cover.svg'), 'w', encoding='utf-8').write(svg)


def bilgi(klasor, d, ek):
    s = ['DERS %d: %s' % (d['sira'], d['baslik'].upper()), '', 'ÖZET', d['kisa'], '', 'AŞAMALAR']
    for a in d['asamalar']:
        s.append('- %s: %s  (%d test x %d soru, geçme: %%80)' % (a['ad'], a['alt_ad'], a['test_sayisi'], a['soru_sayisi']))
    s += ['', 'AÇIKLAMA', ek, '', 'DOSYALAR', 'ders.json  : aşamalar, sorular, metinler (düzenlenebilir)',
          'ders.php   : bu dersin kendi PHP dosyası (veri + skor kaydı)', 'skor.csv   : test sonuçları',
          'ses/       : harf/hece/anons sesleri (mp3). Dosya yoksa tarayıcı sesi (TTS) okur.',
          'efekt/     : doğru/yanlış/geçiş efektleri (ud, kanun, ney, ilahi). Aynı adla kendi kayıtlarınızı koyabilirsiniz.',
          'cover.svg  : ders kapak resmi (png/jpg yapmak için ders.json "kapak" alanını değiştirin)']
    open(os.path.join(klasor, 'info.txt'), 'w', encoding='utf-8').write('\n'.join(s) + '\n')


EK = {1: 'Çocuk harfin sesini dinler, üç seçenek arasından doğru yazıyı seçer. Her aşamada yeni 7 harf eklenir, eski harflerle karışık sorulur. Üç testi geçen çocuk sonraki aşamaya geçer.',
      2: 'Harflerin üstün, esre ve ötre ile okunuşu öğretilir. Çocuk dinler ve doğru harekeli harfi seçer. Son aşama karışık tekrardır.',
      3: 'Önce 3 heceyi birlikte okuma, sonra ayrık, sonra bitişik yazılmış üç harfli kelimeler. Kelimeyi okur ve doğru okunuşu seçer. Aşama 3 için 5 test gerekir.'}
KLASOR = {1: 'ders1_harfler', 2: 'ders2_harekeler', 3: 'ders3_uc_harfli'}
ROOT = {1: 293.66, 2: 329.63, 3: 392.0}      # re, mi, sol (hicaz dizisi)

if __name__ == '__main__':
    for no, fn in ((1, ders1), (2, ders2), (3, ders3)):
        d = fn(); k = os.path.join(DERSLER, KLASOR[no])
        os.makedirs(os.path.join(k, 'ses'), exist_ok=True)
        d['kapak'] = 'cover.svg'; d['efektler'] = EFEKT
        yaz(os.path.join(k, 'ders.json'), d)
        kapak(k, d); bilgi(k, d, EK[no])
        open(os.path.join(k, 'skor.csv'), 'w', encoding='utf-8').write('tarih,ad,asama,test_no,dogru,toplam,yuzde,gecti,sure_sn,hatalar\n')
        if not os.listdir(os.path.join(k, 'ses')):
            open(os.path.join(k, 'ses', 'OKUBENI.txt'), 'w', encoding='utf-8').write(
                'Bu klasore dersin ses dosyalarini (mp3) koyun. ders.json icindeki "ses_dosya" alani hangi adi bekledigini gosterir.\n'
                'Dosya yoksa tarayicinin Turkce sesi (TTS) okur.\n')
        efektler(os.path.join(k, 'efekt'), ROOT[no])
        print('ders', no, 'tamam')
