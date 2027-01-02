// Canlı harita: ajanlar, dosyalar ve aralarındaki ipler. Olaylar açık bütün Claude sohbetlerinden gelir.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, tost, dene, ikon, md, eylemIkon, motorIkon, modelAdi, hareketAz, isikBagla, kademeVer, sayiSay, durumNokta, bosDurum } from './ortak.js';
import { sohbetYenile, sohbetleri, sohbetDinle } from './sohbetler.js';
import { sohbetYap } from './sohbet.js';
import { devir, devirAc, devirDinle, kisa, motorAdi, sinirYazi } from './devir.js';
import { stil } from './stiller/index.js';
import { stilKazan, gezginYap, gezginler, suslerCiz } from './stilli.js';
import { ayar } from './ayarlar.js';
const NS = 'http://www.w3.org/2000/svg';
const svg = (t, o = {}) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); return e; };
const SPEKTRUM_CUBUK = [
  [1, 5, '5;10;4;8;5', '3.5;1;4;2;3.5', '0.95s', '1'],
  [5, 9, '9;4;11;6;9', '1.5;4;0.5;3;1.5', '0.85s', '0.76'],
  [9, 6, '6;11;5;9;6', '3;0.5;3.5;1.5;3', '1.05s', '0.88'],
  [13, 8, '8;5;10;4;8', '2;3.5;1;4;2', '0.9s', '0.68'],
];
function spektrumDalga(canli = true) {
  const s = svg('svg', { viewBox: '0 0 16 12', width: '14', height: '11', 'aria-hidden': 'true' });
  s.style.cssText = 'flex:none;display:inline-block;vertical-align:-1px;overflow:visible;color:var(--claude)';
  const oynat = canli && !hareketAz();
  for (const [x, boy, hDeger, yDeger, sure, opak] of SPEKTRUM_CUBUK) {
    const r = svg('rect', { x: String(x), y: String((12 - boy) / 2), width: '2.2', height: String(boy), rx: '1.1', fill: 'currentColor', opacity: opak });
    if (oynat) {
      r.append(
        svg('animate', { attributeName: 'height', values: hDeger, dur: sure, repeatCount: 'indefinite' }),
        svg('animate', { attributeName: 'y', values: yDeger, dur: sure, repeatCount: 'indefinite' }),
      );
    }
    s.append(r);
  }
  return s;
}
const GEN = 168, BOY = 36, HUB = 92;
const taban = (d) => {
  const p = d.rel.split('/');
  return p.at(-1) === 'SKILL.md' && p.length > 1 ? p.at(-2) : p.at(-1).replace(/\.md$/, '');
};

// tuvalin hafızası: sayfalar arasında gezince ve uygulama kapanınca kalır
const kayit = (() => { try { return JSON.parse(localStorage.getItem('defter.canli')) || {}; } catch { return {}; } })();
// pyer: elle taşınan sohbet pencereleri (ajan -> [sol, üst]), tepsiYer: elle taşınan sol liste, tepsiDar/rafDar: paneller daraltılmış mı
const K = { konum: kayit.konum || {}, ajan: kayit.ajan || null, serbest: kayit.serbest || [], acik: new Set(kayit.acik || []), pyer: kayit.pyer || {}, pacik: new Set(kayit.pacik || []), tepsiYer: kayit.tepsiYer || null, tepsiDar: !!kayit.tepsiDar, rafDar: !!kayit.rafDar };
const sakla = () => { try { localStorage.setItem('defter.canli', JSON.stringify({ ...K, acik: [...K.acik], pacik: [...K.pacik], tepsiKapali: [...tepsiKapali] })); } catch {} };
const pencereler = new Map();     // ajan -> { kap, s }
const isler = new Map();          // araç kimliği -> { alan, uclar, t0 }
const hal = new Map();            // ajan -> { yazi, zaman, oturumlar: Map(id -> zaman) }
const BOSTA = { motorlar: [], arka: 0 };
const halAl = (a) => { if (!hal.has(a)) hal.set(a, { yazi: '', zaman: 0, oturumlar: new Map(), motor: 'claude', baglam: null, sorulan: 0, dis: BOSTA }); return hal.get(a); };
// Kim çalışıyor: Claude'un sohbetleri, o klasörde açılan Gemini ve ChatGPT. Arkada kalan komut kazanı yakmaz, yalnız sayılır.
const isteMi = (x) => x.oturumlar.size > 0 || x.dis.motorlar.some((m) => m.durum === 'calisiyor');
function kimler(x) {
  const l = [...x.dis.motorlar].sort((a, b) => (a.durum === 'acik') - (b.durum === 'acik'));
  if (x.oturumlar.size && !l.some((m) => m.motor === x.motor && m.durum === 'calisiyor')) l.unshift({ motor: x.motor, durum: 'calisiyor', model: x.motor === 'claude' ? x.baglam?.model : null });
  return l.filter((m, i) => l.findIndex((q) => q.motor === m.motor) === i);
}
// Kazanın işareti: o an kim varsa o, birlikte çalışanlar yan yana. Kimse yoksa son sohbetin aracı.
const kazanMotorlari = (x) => { const l = kimler(x).map((m) => m.motor); return l.length ? l : [x.motor]; };
// Detay haritasındaki kazan da aynı işareti taşır. is: Claude'dan başka şu an çalışanlar
export function kazandaki(alan) { const x = halAl(alan), l = kazanMotorlari(x); return { m: l.includes(x.motor) ? x.motor : l[0], l, is: kimler(x).filter((q) => q.durum === 'calisiyor' && q.motor !== 'claude').map((q) => q.motor) }; }
// Clue'nun dışında açılan Gemini ve ChatGPT, klasörü haritada yoksa kendi kazanını alır
const hubMotor = (a) => { const x = halAl(a), l = kazanMotorlari(x); return l.includes(x.motor) ? x.motor : l[0]; };
const motorEtiket = (m) => cevir(m === 'gemini' ? 'engineGemini' : m === 'codex' ? 'engineCodex' : 'engineClaude');
let disAjan = [];
const ayriAjan = () => disAjan.filter((m) => !K.ajan?.includes(m.alan));
const disAdi = (m, ctx) => `${motorAdi(m.motor)} · ${(m.alan && ctx.alan(m.alan)?.ad) || m.klasor}`;
export function calisanOlay({ alanlar, disarda = [] }) {
  const onceMotor = (K.ajan || []).map((a) => `${a}:${hubMotor(a)}`).join(',');
  for (const x of hal.values()) x.dis = BOSTA;
  for (const [a, d] of Object.entries(alanlar)) halAl(a).dis = d;
  const imza = () => ayriAjan().map((m) => m.k).join('|'), once = imza(); disAjan = disarda.map((m) => ({ ...m, k: `x:${m.motor}:${m.alan || '/' + m.klasor}` }));
  for (const m of disAjan) if (m.alan) { const x = halAl(m.alan); x.dis = { ...x.dis, motorlar: [...x.dis.motorlar, m] }; }
  const yeniMotor = (K.ajan || []).map((a) => `${a}:${hubMotor(a)}`).join(',');
  if (once === imza() && onceMotor === yeniMotor) sahne?.halCiz(); else sahne?.guncelle();
}
const gecici = new Map();         // `ajan>yol` -> bitiş: ipi olmayan ama okunan dosya
let sahne = null; const hepsiAcik = new Set(), adsizAcik = new Set();
const tepsiKapali = new Set(kayit.tepsiKapali || []);   // sol tepsi: sohbet listesi kapalı ajanlar
const ADSIZ_ADLAR = new Set(['Untitled chat', 'Adsız sohbet', 'Adsız söhbət']);
const sohbetZamani = (t) => {
  if (!t) return '';
  const d = new Date(t), bugun = new Date().setHours(0, 0, 0, 0);
  return t >= bugun
    ? d.toLocaleTimeString(LOKAL, { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' });
};

// Ayarlar sayfasından: taşınan liste ve pencereler kendi yerlerine döner
export function panelYerSifirla() { K.pyer = {}; K.tepsiYer = null; sakla(); sahne?.panelKoy(); }

export function motorVer(alan, motor, token) {
  const x = halAl(alan), degisti = x.motor !== motor; x.motor = motor;
  if (token != null) x.tasinan = token;
  if (degisti && sahne) sahne.guncelle(); else sahne?.kazanCiz(alan);
}
export function canliOlay(o, ctx) {
  if (o.e === 'yer') return;   // yalnız Bilgisayar sekmesini ilgilendirir
  const x = halAl(o.alan);
  if (o.e === 'baglam') { x.baglam = { oturum: o.oturum, model: o.model, token: o.token, pencere: o.pencere }; return sahne?.kazanCiz(o.alan); }
  if (o.e === 'devir') { x.motor = o.motor; x.tasinan = o.token; return sahne?.devret(o.alan); }
  if (o.e === 'sinir') { if (Date.now() - x.sorulan > 6e5) { x.sorulan = Date.now(); tost(cevir('limitReachedIn', { agent: ctx.alan(o.alan)?.ad || o.alan }), cevir('handOff'), () => ctx.devret(o.alan, o.oturum)); } return; }
  x.zaman = Date.now(); if (o.e === 'istek' && !o.motor) x.motor = 'claude';
  if (o.e === 'cevap') { x.yazi = ''; x.oturumlar.delete(o.oturum); } else x.oturumlar.set(o.oturum, Date.now());
  if (o.e === 'istek') x.yazi = cevir('thinking');
  if (o.e === 'basla') {
    const f = o.yollar.map(ctx.dosya).filter(Boolean), y = o.yollar[0]?.split('/').at(-1).replace(/\.md$/, '');
    x.yazi = y ? cevir(o.ey?.ne === 'sil' ? 'erasingFile' : o.yaz ? 'writingFile' : 'readingFile', { file: y }) : o.ne || ({ Bash: cevir('runningCommand'), WebSearch: cevir('searchingWeb'), Grep: cevir('searchingInFiles'), Glob: cevir('lookingForFile') }[o.ad] || o.ad.replace(/^mcp__.*?__/, ''));
    // Haritada olmayan dosyada (kod gibi) simge ajanın üstünde görünür
    const yollar = f.map((d) => d.yol), ustte = yollar.length ? yollar : o.yollar.length || (o.ey && o.ey.ne !== 'oku') ? ['a:' + o.alan] : [];
    isler.set(o.id, { alan: o.alan, yollar, ustte, yaz: o.yaz, ey: o.ey, t0: performance.now() });
    if (isler.size > 200) isler.delete(isler.keys().next().value);
  }
  sahne?.olay(o);
  if (o.e === 'bitir') isler.delete(o.id);
}

export function canliHarita(tuval, ctx) {
  const D = () => ctx.D();
  K.ajan = (K.ajan || ctx.ajanlar().map((a) => a.id)).filter(ctx.alan);
  const ipler = svg('svg', { class: 'ipler' }), dunya = h('div.dunya'), gezinti = h('div.gezinti');
  const ust = h('div.canliust', {
    role: 'toolbar',
    'aria-label': cevir('toolbar'),
    onkeydown: (o) => {
      if (o.altKey || o.ctrlKey || o.metaKey || o.shiftKey) return;
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(o.key)) return;
      const dugmeler = [...ust.querySelectorAll('button:not(:disabled)')];
      const i = dugmeler.indexOf(o.target.closest?.('button'));
      if (i < 0 || dugmeler.length < 2) return;
      o.preventDefault();
      const yeni = o.key === 'Home' ? 0 : o.key === 'End' ? dugmeler.length - 1 : (i + (o.key === 'ArrowRight' ? 1 : -1) + dugmeler.length) % dugmeler.length;
      dugmeler.forEach((b, idx) => { b.tabIndex = idx === yeni ? 0 : -1; });
      dugmeler[yeni]?.focus({ preventScroll: true });
    },
  });
  const tepsi = h('aside.tepsi', { role: 'region', 'aria-label': cevir('agents') }), rafta = h('aside.raf', { role: 'region', 'aria-labelledby': 'canli-handoff-toggle' });
  const kes = h('button.kes', { type: 'button', hidden: true });
  const bosKutu = h('div', { hidden: true, style: 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;width:min(360px,calc(100% - 32px));cursor:default' });
  dunya.append(ipler, kes); doldur(tuval, h('div.canli', dunya, bosKutu, ust, tepsi, rafta));
  const kok = tuval.firstChild;
  if (kayit.tepsiDar === undefined && kok.clientWidth > 0 && kok.clientWidth < 640) K.tepsiDar = true;
  if (kayit.rafDar === undefined && kok.clientWidth > 0 && kok.clientWidth < 640) K.rafDar = true;
  const isik = tuval.closest?.('#ana') ? null : isikBagla(kok);
  let N = new Map(), E = new Map(), G = { x: 0, y: 0, o: 1 }, kesIp = null, kesZ, seciliKart = null, seciliKartDugum = null, canliMi = true, gezZ = null, kameraRaf = 0, gorunumRaf = 0;
  let yeniAcilanGrup = null, rafKuruldu = false, tepsiStagger = true, sonTepsiSayi = null, sonRafSinir = null, tbasDalga = null;
  let odakDugum = null, vurguluDugumler = new Set(), sonUzakOlcek = -1, sonYanikImza = '';
  const tliste = h('div.tliste', { id: 'canli-agents-list' }), tbas = h('button.tbas', { type: 'button', id: 'canli-agents-toggle', title: cevir('dragOrClick'), 'aria-label': cevir(K.tepsiDar ? 'expandList' : 'collapseList'), 'aria-expanded': String(!K.tepsiDar), 'aria-controls': 'canli-agents-list' }); tepsi.setAttribute('aria-labelledby', 'canli-agents-toggle'); tepsi.append(tbas, tliste);
  const ric = h('div.rafic', { id: 'canli-handoff-body' }), rbas = h('button.tbas', { type: 'button', id: 'canli-handoff-toggle', 'aria-label': cevir(K.rafDar ? 'expandList' : 'collapseList'), 'aria-expanded': String(!K.rafDar), 'aria-controls': 'canli-handoff-body', onclick: () => rafDaralt(false), onkeydown: (o) => { if (o.key === 'Enter' || o.key === ' ') { o.preventDefault(); rafDaralt(true); } } }); rafta.append(rbas, ric);
  ric.addEventListener('keydown', (o) => {
    if (o.altKey || o.ctrlKey || o.metaKey || o.shiftKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(o.key)) return;
    const ogeler = [...ric.querySelectorAll('button:not(:disabled)')].filter((el) => el.offsetParent !== null);
    if (!ogeler.length) return;
    const i = ogeler.indexOf(o.target.closest?.('button'));
    if (i < 0 && o.key !== 'Home' && o.key !== 'End') return;
    o.preventDefault();
    const hedef = o.key === 'Home' ? ogeler[0] : o.key === 'End' ? ogeler[ogeler.length - 1] : ogeler[(i + (o.key === 'ArrowDown' ? 1 : -1) + ogeler.length) % ogeler.length];
    hedef?.focus({ preventScroll: true });
  });

  function vurguTemizle() {
    if (kok.classList.contains('cekiyor')) return;
    const degisti = odakDugum !== null || vurguluDugumler.size > 0;
    odakDugum = null;
    vurguluDugumler = new Set();
    for (const e of E.values()) if (e.cizgi) { e.cizgi.style.opacity = ''; e.cizgi.style.strokeWidth = ''; e.cizgi.style.stroke = ''; }
    for (const m of N.values()) if (m.e) {
      if (m.tur === 'ajan' || m.tur === 'dis') m.e.classList.remove('hedef');
      else m.e.style.opacity = '';
    }
    if (degisti) uzaklikUygula(true);
  }
  function dugumVurgula(n, hubParlat = false) {
    if (!canliMi || kok.classList.contains('tutuyor') || kok.classList.contains('cekiyor')) return;
    for (const e of E.values()) if (e.cizgi) { e.cizgi.style.opacity = ''; e.cizgi.style.strokeWidth = ''; e.cizgi.style.stroke = ''; }
    for (const m of N.values()) if (m.e) {
      if (m.tur === 'ajan' || m.tur === 'dis') m.e.classList.remove('hedef');
      else m.e.style.opacity = '';
    }
    if (hubParlat && (n.tur === 'ajan' || n.tur === 'dis')) n.e?.classList.add('hedef');
    const bagliDugum = new Set([n.k]);
    const bagliIp = new Set();
    for (const e of E.values()) {
      if (e.a === n.k || e.b === n.k) { bagliIp.add(e); bagliDugum.add(e.a); bagliDugum.add(e.b); }
    }
    if (n.ust) {
      bagliDugum.add(n.ust);
      for (const e of E.values()) if (e.b === n.ust) { bagliIp.add(e); bagliDugum.add(e.a); }
    }
    odakDugum = n;
    vurguluDugumler = bagliDugum;
    uzaklikUygula(true);
    if (!bagliIp.size) return;
    for (const e of E.values()) {
      if (!e.cizgi || e.cizgi.classList.contains('yanik') || e.cizgi.classList.contains('secili')) continue;
      if (bagliIp.has(e)) {
        e.cizgi.style.opacity = '0.96';
        e.cizgi.style.strokeWidth = e.tur === 'bastan' ? '3.5' : '2.3';
        if (e.tur !== 'bastan') e.cizgi.style.stroke = e.motor === 'gemini' ? 'var(--gemini, #4a80e8)' : e.motor === 'codex' ? 'var(--codex, #2b9e80)' : 'var(--claude)';
      } else {
        e.cizgi.style.opacity = '0.16';
      }
    }
    for (const m of N.values()) {
      if (!m.e) continue;
      if (m.tur === 'ajan' || m.tur === 'dis') {
        if (bagliDugum.has(m.k) && (m !== n || hubParlat)) m.e.classList.add('hedef');
      } else if (!m.e.classList.contains('yanik')) {
        m.e.style.opacity = bagliDugum.has(m.k) ? '1' : '0.46';
      }
    }
  }
  function komsuOdakla(n, tus) {
    const YON = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[tus];
    if (!YON) return false;
    let enIyi = null, enSkor = Infinity;
    for (const m of N.values()) {
      if (m === n || !m.e?.isConnected) continue;
      const dx = m.x - n.x, dy = m.y - n.y;
      const ileri = dx * YON[0] + dy * YON[1];
      if (ileri <= 8) continue;
      const yan = Math.abs(dx * YON[1] - dy * YON[0]);
      const skor = ileri + yan * 1.85;
      if (skor < enSkor) { enSkor = skor; enIyi = m; }
    }
    if (!enIyi) return false;
    enIyi.e.focus({ preventScroll: true });
    const sx = enIyi.x * G.o + G.x, sy = enIyi.y * G.o + G.y;
    const sol = K.tepsiDar ? 60 : tepsi.offsetWidth + 24, sag = kok.clientWidth - rafta.offsetWidth - 24, kenar = 80;
    if (sx < sol + kenar || sx > sag - kenar || sy < kenar || sy > kok.clientHeight - kenar) {
      kameraGit(kok.clientWidth / 2 - enIyi.x * G.o, kok.clientHeight / 2 - enIyi.y * G.o, G.o, true);
    }
    return true;
  }

  // ---- veriden düğüm ve ip ----
  const motorHaritasi = (alan, motor = 'claude') => {
    const ma = D().motorAjanlar?.[alan]?.[motor];
    if (ma && typeof ma === 'object') return ma;
    return motor === 'claude' ? (D().ajanlar?.[alan] || {}) : {};
  };
  const ajanAktifMotor = (a) => {
    const x = halAl(a), l = kazanMotorlari(x);
    return l.includes(x.motor) ? x.motor : l[0];
  };
  function kur() {
    const dugum = new Map(), ip = new Map();
    const ekle = (k, v) => { if (!dugum.has(k)) dugum.set(k, { k, ajanlar: new Set(), ...v }); return dugum.get(k); };
    const bag = (a, b, v) => { const k = a + '>' + b; const e = ip.get(k); if (e) e.yollar.push(...v.yollar); else ip.set(k, { k, a, b, ...v }); };
    const disList = ayriAjan();
    for (const a of K.ajan) ekle('a:' + a, { tur: 'ajan', a, motor: ajanAktifMotor(a) });
    for (const m of disList) ekle(m.k, { tur: 'dis', motor: m.motor, alan: m.alan || null });
    const tek = new Set(K.serbest.filter(ctx.dosya));
    for (const a of K.ajan) {
      const m = ajanAktifMotor(a);
      for (const [p, s] of Object.entries(motorHaritasi(a, m))) { const d = ctx.dosya(p); if (!d) continue; if (s.d === 'bastan' || (s.d === 'yol' && d.alan !== a) || (s.d === 'gizli') || (!d.rel.includes('/') && !d.hafiza)) tek.add(p); }
    }
    for (const dm of disList) {
      if (!dm.alan) continue;
      for (const [p, s] of Object.entries(motorHaritasi(dm.alan, dm.motor))) { const d = ctx.dosya(p); if (!d) continue; if (s.d === 'bastan' || (s.d === 'yol' && d.alan !== dm.alan) || (!d.rel.includes('/') && !d.hafiza)) tek.add(p); }
    }
    for (const [k, t] of gecici) { if (t < Date.now()) gecici.delete(k); else tek.add(k.slice(k.indexOf('>') + 1)); }
    for (const p of tek) ekle('d:' + p, { tur: 'dosya', d: ctx.dosya(p) });
    const grupAnahtari = (d) => `k:${d.alan}/${d.hafiza ? cevir('memory') : d.rel.split('/')[0]}`;
    for (const a of K.ajan) {
      const m = ajanAktifMotor(a);
      for (const [p, s] of Object.entries(motorHaritasi(a, m))) {
        const d = ctx.dosya(p); if (!d) continue;
        if (tek.has(p)) { const n = dugum.get('d:' + p); if (s.d === 'bastan' || s.d === 'yol' || s.d === 'klasor') { n.ajanlar.add(a); bag('a:' + a, n.k, { tur: s.d === 'bastan' ? 'bastan' : 'yol', alan: a, motor: m, yollar: [p] }); } else if (!n.ajanlar.size) n.yakin = a; if (s.d === 'gizli' && d.alan === a) n.gizli = true; continue; }
        const gk = grupAnahtari(d), n = ekle(gk, { tur: 'grup', ad: gk.slice(gk.indexOf('/') + 1), l: [], hafiza: d.hafiza });
        if (!n.l.includes(d)) n.l.push(d);
        if (s.d === 'habersiz') { if (!n.ajanlar.size) n.yakin = a; } else { n.ajanlar.add(a); bag('a:' + a, gk, { tur: 'yol', alan: a, motor: m, yollar: [p] }); }
      }
    }
    for (const dm of disList) {
      if (!dm.alan) continue;
      for (const [p, s] of Object.entries(motorHaritasi(dm.alan, dm.motor))) {
        if (s.d !== 'bastan' && s.d !== 'yol' && s.d !== 'klasor') continue;
        const d = ctx.dosya(p); if (!d) continue;
        if (tek.has(p)) { const n = dugum.get('d:' + p); n.ajanlar.add(dm.alan); bag(dm.k, n.k, { tur: s.d === 'bastan' ? 'bastan' : 'yol', alan: dm.alan, motor: dm.motor, yollar: [p] }); }
        else { const gk = grupAnahtari(d), n = ekle(gk, { tur: 'grup', ad: gk.slice(gk.indexOf('/') + 1), l: [], hafiza: d.hafiza }); if (!n.l.includes(d)) n.l.push(d); n.ajanlar.add(dm.alan); bag(dm.k, gk, { tur: 'yol', alan: dm.alan, motor: dm.motor, yollar: [p] }); }
      }
    }
    for (const k of gecici.keys()) { const i = k.indexOf('>'), a = k.slice(0, i), p = k.slice(i + 1); if (dugum.has('a:' + a) && !ip.has(`a:${a}>d:${p}`)) { dugum.get('d:' + p).ajanlar.add(a); bag('a:' + a, 'd:' + p, { tur: 'gecici', alan: a, yollar: [p] }); } }
    for (const n of [...dugum.values()]) if (n.tur === 'grup' && K.acik.has(n.k)) for (const d of n.l) { ekle('d:' + d.yol, { tur: 'dosya', d, ust: n.k }); bag(n.k, 'd:' + d.yol, { tur: 'ic', yollar: [d.yol] }); }
    return [dugum, ip];
  }

  // ---- yerleşim: ajanlar çember üstünde, ortak dosyalar aralarında ----
  function yerlestir(dugum) {
    const ajan = K.ajan, n = ajan.length, R = n < 2 ? 0 : n === 2 ? 370 : Math.max(560, 330 / Math.sin(Math.PI / n));
    const yer = (k, x, y) => { const s = K.konum[k]; const d = dugum.get(k); d.x = s ? s[0] : x; d.y = s ? s[1] : y; d.sabit = !!s; };
    ajan.forEach((a, i) => { const t = n === 2 ? Math.PI * (1 - i) : -Math.PI / 2 - Math.PI / n + (2 * Math.PI * i) / n; yer('a:' + a, Math.cos(t) * R * 1.15, Math.sin(t) * R * .8); });
    // yeni bırakılan ajana yer aç: elle konulmayan komşu yana kayar
    for (let t = 0; t < 12; t++) for (const a of ajan) for (const b of ajan) {
      const A = dugum.get('a:' + a), B = dugum.get('a:' + b); if (A === B || B.sabit || Math.abs(B.x - A.x) >= 739 || Math.abs(B.y - A.y) >= 520) continue;
      B.x = A.x + (B.x < A.x || (B.x === A.x && a > b) ? -740 : 740);
    }
    const grup = new Map();
    for (const d of dugum.values()) if (d.tur !== 'ajan' && d.tur !== 'dis' && !d.ust) { const s = [...d.ajanlar].sort().join('|') || d.yakin || ''; if (!grup.has(s)) grup.set(s, []); grup.get(s).push(d); }
    for (const [s, l] of grup) {
      const h_ = s.split('|').map((a) => dugum.get('a:' + a)).filter(Boolean);
      if (h_.length === 1) {
        const c = h_[0], b = l.filter((d) => d.tur === 'dosya'), g = l.filter((d) => d.tur === 'grup');
        const izgara = (m, yon) => m.forEach((d, i) => { const sut = Math.min(3, m.length - Math.floor(i / 3) * 3); yer(d.k, c.x + ((i % 3) - (sut - 1) / 2) * (GEN + 22), c.y + yon * (130 + Math.floor(i / 3) * (BOY + 26))); });
        izgara(b, -1); izgara(g, 1);
      } else {
        const x = h_.length ? h_.reduce((t, d) => t + d.x, 0) / h_.length : 0, y = h_.length ? h_.reduce((t, d) => t + d.y, 0) / h_.length : 0;
        l.forEach((d, i) => yer(d.k, x, y + (i - (l.length - 1) / 2) * (BOY + 26)));
      }
    }
    // Klasörü haritada olmayan ajanlar altta sıralanır
    const alt = Math.max(0, ...[...dugum.values()].filter((d) => d.y != null).map((d) => d.y)) + 230; let disSira = 0;
    for (const d of dugum.values()) if (d.tur === 'dis') yer(d.k, disSira++ * (HUB + 120), alt);
    const say = new Map();
    for (const d of dugum.values()) if (d.ust) { const u = dugum.get(d.ust), i = say.get(d.ust) || 0; say.set(d.ust, i + 1); yer(d.k, u.x + ((i % 2) - .5) * (GEN + 14), u.y + 62 + Math.floor(i / 2) * (BOY + 12)); }
    // çakışanları it, elle konulana dokunma
    const boy = (d) => (d.tur === 'ajan' || d.tur === 'dis' ? [HUB + 70, HUB + 98] : [GEN + 14, BOY + 10]), l = [...dugum.values()];
    for (let t = 0; t < 120; t++) {
      let oynadi = false;
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const a = l[i], b = l[j]; if (a.sabit && b.sabit) continue;
        const [aw, ah] = boy(a), [bw, bh] = boy(b), dx = b.x - a.x, dy = b.y - a.y, ox = (aw + bw) / 2 - Math.abs(dx), oy = (ah + bh) / 2 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        oynadi = true; const ya = a.sabit || (a.tur === 'ajan' && b.tur !== 'ajan') ? 0 : b.sabit || (b.tur === 'ajan' && a.tur !== 'ajan') ? 1 : .5;
        if (oy <= ox) { const s = dy < 0 ? -1 : 1; a.y -= s * oy * ya; b.y += s * oy * (1 - ya); } else { const s = dx < 0 ? -1 : 1; a.x -= s * ox * ya; b.x += s * ox * (1 - ya); }
      }
      if (!oynadi) break;
    }
  }

  // ---- çizim ----
  const yolu = (a, b) => { const sark = Math.min(70, Math.hypot(b.x - a.x, b.y - a.y) * .13); return `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + sark} ${b.x} ${b.y}`; };
  const orta = (e) => { const a = N.get(e.a), b = N.get(e.b), s = Math.min(70, Math.hypot(b.x - a.x, b.y - a.y) * .13); return [(a.x + b.x) / 2, (a.y + b.y) / 2 + s / 2]; };
  function koy(n) {
    const s = n.olcek && Math.abs(n.olcek - 1) > 0.005 ? ` scale(${n.olcek.toFixed(3)})` : '';
    n.e.style.transform = `translate3d(${n.x}px,${n.y}px,0) translate(-50%,-50%)${s}`;
  }
  // Uzaklaşınca okunamayacak kadar küçülen dosya adlarını ve boşta "Click to chat" yazısını sadeleştir; yakınlaşınca veya odaklanınca göster.
  function uzaklikUygula(zorla = false) {
    if (!zorla && Math.abs(G.o - sonUzakOlcek) < 0.004) return;
    sonUzakOlcek = G.o;
    const uzak = G.o < 0.54 ? 2 : G.o < 0.78 ? 1 : 0;
    const bOlcek = Math.min(2.6, Math.max(1, 0.8 / G.o));
    const yOlcek = Math.min(2.3, Math.max(1, 0.82 / G.o));
    for (const n of N.values()) {
      if (!n.e) continue;
      if (n.tur === 'ajan' || n.tur === 'dis') {
        const calisiyor = n.e.classList.contains('calisiyor'), acik = odakDugum === n;
        if (n.yazi) {
          if (uzak === 0) {
            n.yazi.style.opacity = '';
            n.yazi.style.visibility = '';
            n.yazi.style.transform = '';
            n.yazi.style.transformOrigin = '';
          } else if (acik || (calisiyor && G.o >= 0.46)) {
            n.yazi.style.opacity = '1';
            n.yazi.style.visibility = 'visible';
            n.yazi.style.transformOrigin = '50% 0';
            n.yazi.style.transform = `translateY(${(20 * (bOlcek - 1)).toFixed(1)}px) scale(${yOlcek.toFixed(3)})`;
          } else {
            n.yazi.style.opacity = '0';
            n.yazi.style.visibility = 'hidden';
            n.yazi.style.transform = '';
            n.yazi.style.transformOrigin = '';
          }
        }
        if (n.kim) {
          const kimGizli = uzak === 2 && !calisiyor && !acik;
          n.kim.style.opacity = kimGizli ? '0' : '';
          n.kim.style.visibility = kimGizli ? 'hidden' : '';
        }
        continue;
      }
      if (!n.etiketEl) continue;
      const odakta = odakDugum === n;
      const aktif = n.e.classList.contains('yanik') || seciliKartDugum === n.k;
      const bagliAcik = odakDugum && (odakDugum.tur === 'ajan' || odakDugum.tur === 'dis') && vurguluDugumler.has(n.k) && G.o >= 0.54;
      let etiketGizli = false, hedefOlcek = 1;
      if (uzak === 1) {
        if (odakta || aktif) hedefOlcek = Math.min(1.65, Math.max(1, 0.86 / G.o));
        else if (n.tur === 'grup' || n.bastan || n.ust || bagliAcik) hedefOlcek = Math.min(1.32, Math.max(1, 0.78 / G.o));
        else etiketGizli = true;
      } else if (uzak === 2) {
        if (odakta || aktif) {
          hedefOlcek = Math.min(2.35, Math.max(1, 0.88 / G.o));
        } else if (n.tur === 'grup') {
          if (G.o >= 0.42) hedefOlcek = Math.min(1.5, Math.max(1, 0.72 / G.o));
          else { etiketGizli = true; hedefOlcek = Math.min(1.75, Math.max(1, 0.65 / G.o)); }
        } else {
          etiketGizli = true;
          hedefOlcek = Math.min(1.35, Math.max(1, 0.56 / G.o));
        }
      }
      n.etiketEl.hidden = etiketGizli;
      n.etiketEl.style.opacity = !etiketGizli && uzak > 0 ? '1' : '';
      if (n.sayacEl) {
        n.sayacEl.style.opacity = uzak > 0 ? '1' : '';
        n.sayacEl.style.marginLeft = etiketGizli && n.tur === 'grup' ? '0' : '';
      }
      if (etiketGizli && n.tur === 'dosya') {
        n.e.style.width = uzak === 2 ? '36px' : '38px';
        n.e.style.padding = '0';
        n.e.style.justifyContent = 'center';
        n.e.style.gap = '0';
      } else if (etiketGizli && n.tur === 'grup') {
        n.e.style.width = 'auto';
        n.e.style.padding = '0 9px';
        n.e.style.justifyContent = 'center';
        n.e.style.gap = '5px';
      } else {
        n.e.style.width = '';
        n.e.style.padding = '';
        n.e.style.justifyContent = '';
        n.e.style.gap = '';
      }
      n.e.style.zIndex = odakta ? '4' : aktif && uzak > 0 ? '3' : '';
      if (Math.abs((n.olcek || 1) - hedefOlcek) > 0.005) {
        n.olcek = hedefOlcek;
        koy(n);
      }
    }
  }
  function ipKoy(e) { const y = yolu(N.get(e.a), N.get(e.b)); e.boy = 0; e.cizgi.setAttribute('d', y); e.dokun.setAttribute('d', y); }
  const ekleHepsi = (e, ...c) => e.append(...c.filter(Boolean));
  function dugumCiz(n) {
    const nokta = h('span.nokta', { title: cevir('dragToConnect') });
    if (n.tur === 'ajan') {
      n.e = h('div.hub', { tabIndex: 0, role: 'button', 'aria-label': cevir('openChatOf', { agent: ctx.alan(n.a).ad }) });
      n.yazi = h('div.huby'); n.kazan = stilKazan(halAl(n.a).motor); ekleHepsi(n.e, h('div.top', n.kazan, n.kim = h('div.kimler'), nokta), stil().gezgin && gezginYap('bekliyor', halAl(n.a).motor), h('b', ctx.alan(n.a).ad), n.yazi);
      n.tikla = () => sohbetAc(n.a); n.e.addEventListener('dblclick', () => ctx.detay(n.a));   // ikinci tık açılan pencereyi zaten kapatır
    } else if (n.tur === 'dis') {
      const m = disAjan.find((x) => x.k === n.k); n.e = h('div.hub.dis', { tabIndex: 0, role: 'button', 'aria-label': disAdi(m, ctx) });
      n.yazi = h('div.huby'); n.kazan = stilKazan(m.motor); ekleHepsi(n.e, h('div.top', n.kazan), stil().gezgin && gezginYap('bekliyor', m.motor), n.ad = h('b'), n.yazi); n.e.dataset.motor = m.motor;
      n.tikla = () => tost(cevir('outsideAgent', { name: motorAdi(m.motor) }));
    } else if (n.tur === 'grup') {
      n.etiketEl = h('span.t', n.ad);
      n.sayacEl = h('span.sy.rb-sayac', n.l.length);
      n.e = h('div.dg.grup' + (n.ajanlar.size ? '' : '.bosta'), { tabIndex: 0, role: 'button', 'aria-expanded': String(K.acik.has(n.k)), title: K.acik.has(n.k) ? cevir('close') : cevir('showContents') }, n.hafiza ? ikon('beyin') : ctx.simge(`${ctx.alan(n.l[0].alan).kok}/${n.ad}`, 'klasor'), n.etiketEl, n.sayacEl);
      n.tikla = () => { const aciliyor = !K.acik.has(n.k); aciliyor ? K.acik.add(n.k) : K.acik.delete(n.k); yeniAcilanGrup = aciliyor ? n.k : null; sakla(); guncelle(); yeniAcilanGrup = null; };
    } else {
      const b = [...K.ajan].some((a) => motorHaritasi(a, ajanAktifMotor(a))[n.d.yol]?.d === 'bastan') || ayriAjan().some((dm) => dm.alan && motorHaritasi(dm.alan, dm.motor)[n.d.yol]?.d === 'bastan');
      n.bastan = b;
      n.etiketEl = h('span.t', taban(n.d));
      n.e = h('div.dg' + (b ? '.bastan' : '') + (n.gizli ? '.gizli' : '') + (n.ajanlar.size || n.ust ? '' : '.bosta'), { tabIndex: 0, role: 'button', title: `${ctx.alan(n.d.alan).ad} / ${n.d.rel}` }, ctx.simge(n.d.yol, n.gizli ? 'kapaligoz' : b ? 'simsek' : 'dosya'), n.etiketEl, nokta);
      n.e.setAttribute('aria-label', n.e.title);
      n.tikla = () => kartAc(n);
    }
    n.e.addEventListener('pointerenter', () => dugumVurgula(n));
    n.e.addEventListener('pointerleave', vurguTemizle);
    n.e.addEventListener('focusin', () => dugumVurgula(n));
    n.e.addEventListener('focusout', vurguTemizle);
    n.e.addEventListener('pointerdown', (o) => (o.target === nokta ? ipCek(o, n) : surukle(o, n)));
    const bilgi = [cevir('mapArrows')];
    if (n.tur === 'dosya') {
      for (const a of K.ajan) {
        const m = ajanAktifMotor(a), durum = motorHaritasi(a, m)[n.d.yol]?.d;
        const ad = { bastan: 'alwaysReads', yol: 'onDemandTitle', klasor: 'onDemandTitle', gizli: 'hiddenTitle' }[durum];
        bilgi.push(`${ctx.alan(a).ad} (${motorEtiket(m)}): ${cevir(ad || 'unknownTitle')}`);
      }
      if (!n.d.hafiza) bilgi.push(cevir('mapVisibility'));
    }
    n.e.setAttribute('aria-description', bilgi.join('. '));
    n.e.addEventListener('keydown', (o) => {
      if (o.target !== n.e || o.altKey || o.ctrlKey || o.metaKey || o.shiftKey) return;
      const yon = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[o.key];
      if (yon || o.key === 'Home' || o.key === 'End') {
        o.preventDefault();
        if (yon && komsuOdakla(n, o.key)) return;
        const liste = [...N.values()];
        const hedef = o.key === 'Home' ? liste[0] : o.key === 'End' ? liste[liste.length - 1] : liste[(liste.indexOf(n) + yon + liste.length) % liste.length];
        if (!hedef) return;
        odakla(hedef.k);
        hedef.e.focus({ preventScroll: true });
      } else if (o.key === 'Enter' || o.key === ' ') {
        o.preventDefault();
        if (n.tur === 'dosya') kartAc(n, true);
        else n.tikla();
      }
    });
  }
  function guncelle() {
    if (!canliMi) return;
    const odak = [...N.values()].find((n) => n.e === document.activeElement)?.k
      ?? (seciliKart?.contains(document.activeElement) ? seciliKart.dataset.dugum : null);
    const sira = odak ? [...N.keys()].indexOf(odak) : -1;
    const [d, i] = kur(); yerlestir(d);
    N = d; E = i; odakDugum = null; vurguluDugumler = new Set(); kes.hidden = true; kesIp = null; kartKapat();
    const parca = svg('g'), ust_ = svg('g');
    for (const n of N.values()) dugumCiz(n);
    for (const e of E.values()) {
      e.cizgi = svg('path', { class: 'ip ' + e.tur + (e.motor && e.motor !== 'claude' ? ' m-' + e.motor : '') }); e.dokun = svg('path', { class: 'ipdokun' });
      const hafiza = e.yollar.every((p) => ctx.dosya(p)?.hafiza);
      if (e.alan && !hafiza && e.tur !== 'gecici' && (!e.motor || e.motor === 'claude')) { e.dokun.addEventListener('pointerenter', () => kesGoster(e)); e.dokun.addEventListener('pointerleave', kesGizle); e.dokun.addEventListener('click', () => kesGoster(e)); } else e.dokun.style.pointerEvents = 'none';
      parca.append(e.cizgi, e.dokun); ipKoy(e);
    }
    ipler.replaceChildren(parca, ust_); ipler.ust = ust_;
    doldur(dunya, suslerCiz([...N.values()]), ipler, [...N.values()].map((n) => { koy(n); return n.e; }), gezinti, kes);
    if (!N.size) {
      const mevcutAjanlar = ctx.ajanlar();
      bosKutu.hidden = false;
      doldur(bosKutu, bosDurum({
        ik: 'harita',
        baslik: cevir('map'),
        acikla: cevir('liveHint'),
        islem: mevcutAjanlar.length
          ? h('button.dugme.ana', {
            type: 'button',
            onclick: () => {
              K.ajan = mevcutAjanlar.map((a) => a.id);
              K.konum = {};
              for (const a of K.ajan) baglamAl(a);
              sakla(); guncelle(); sigdir(true);
            },
          }, ikon('diz'), cevir('rearrange'))
          : h('button.dugme.ana', { type: 'button', onclick: () => ctx.yeniDosya((p) => dosyaEkle(p)) }, ikon('arti'), cevir('newRule')),
      }));
    } else {
      bosKutu.hidden = true;
      doldur(bosKutu);
    }
    for (const p of parcalar) p.nokta && ust_.append(p.nokta);
    eylemCiz(); yakCiz(); halCiz(); uzaklikUygula(true);
    if (yeniAcilanGrup && !hareketAz()) {
      const u = N.get(yeniAcilanGrup);
      if (u) {
        let siraNo = 0;
        for (const n of N.values()) if (n.ust === yeniAcilanGrup) {
          const sonOlcek = n.olcek && Math.abs(n.olcek - 1) > 0.005 ? n.olcek.toFixed(3) : '1';
          n.e.animate?.([
            { opacity: 0, transform: `translate3d(${u.x}px,${u.y}px,0) translate(-50%,-50%) scale(.86)` },
            { opacity: 1, transform: `translate3d(${n.x}px,${n.y}px,0) translate(-50%,-50%) scale(${sonOlcek})` },
          ], { duration: 280, delay: Math.min(220, siraNo++ * 26), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        }
      }
    }
    if (odak) {
      const hedef = N.get(odak) ?? [...N.values()][Math.min(sira, N.size - 1)];
      if (hedef && hedef.k !== odak) odakla(hedef.k);
      (hedef?.e ?? ust.querySelector('button'))?.focus({ preventScroll: true });
    }
  }
  function hubYaziYaz(n, aktif, metin) {
    const imza = `${aktif ? 1 : 0}\0${metin}`;
    if (n.yaziImza === imza) return;
    n.yaziImza = imza;
    if (!aktif) {
      n.yazi.style.display = '';
      n.yazi.style.alignItems = '';
      n.yazi.style.gap = '';
      n.yazi.textContent = metin;
      return;
    }
    n.yazi.style.display = 'inline-flex';
    n.yazi.style.alignItems = 'center';
    n.yazi.style.gap = '5px';
    doldur(n.yazi, spektrumDalga(), h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0' }, metin));
  }
  function halCiz() {
    for (const m of disAjan) {
      const n = N.get(m.k); if (!n) continue;
      const aktif = m.durum === 'calisiyor';
      n.e.classList.toggle('calisiyor', aktif);
      n.ad.textContent = m.model ? modelAdi(m.model) : motorAdi(m.motor);
      hubYaziYaz(n, aktif, cevir(aktif ? 'workingIn' : 'openIn', { place: (m.alan && ctx.alan(m.alan)?.ad) || m.klasor }));
    }
    for (const n of N.values()) if (n.tur === 'ajan') {
      const x = halAl(n.a); for (const [o, t] of x.oturumlar) if (Date.now() - t > 180e3) x.oturumlar.delete(o);
      const calisiyor = isteMi(x), l = kimler(x), is = l.filter((m) => m.durum === 'calisiyor'); if (!x.oturumlar.size) x.yazi = '';
      n.e.classList.toggle('calisiyor', calisiyor);
      const metin = x.oturumlar.size ? x.yazi || cevir('working') : is.length ? cevir('nameWorking', { name: is.map((m) => motorAdi(m.motor)).join(' + ') }) : l.length ? cevir('nameOpen', { name: motorAdi(l[0].motor) }) : x.dis.arka ? cevir('backgroundRunning', { n: x.dis.arka }) : cevir('clickToTalk');
      hubYaziYaz(n, calisiyor, metin);
      const imza = JSON.stringify([l, x.dis.arka]); if (n.kim.imza === imza) continue; n.kim.imza = imza;
      doldur(n.kim, l.map((m) => { const e = h('span.kim' + (m.durum === 'acik' ? '.acik' : ''), { title: cevir(m.durum === 'acik' ? 'nameOpen' : 'nameWorking', { name: motorAdi(m.motor) }) }, motorIkon(m.motor), m.model ? modelAdi(m.model) : motorAdi(m.motor)); e.dataset.motor = m.motor; return e; }),
        x.dis.arka > 0 && h('span.kim.arka', { title: cevir('backgroundRunning', { n: x.dis.arka }) }, ikon('terminal'), x.dis.arka));
    }
    for (const a of K.ajan) kazanCiz(a);
    uzaklikUygula(true);
    tepsiCiz();
  }
  function kazanCiz(a) {
    const n = N.get('a:' + a), x = halAl(a), b = x.baglam; if (!n) return;
    const l = kazanMotorlari(x), m = l.includes(x.motor) ? x.motor : l[0];
    n.kazan.motor(m, l); n.e.dataset.motor = m; const g = n.e.querySelector(':scope>.gezgin'); if (g) g.dataset.motor = m;
    if (m !== x.motor) { x.sonYuzde = null; n.kazan.doldur(null); n.e.title = ''; return; }   // dışarıda çalışanın bağlamı bilinmez
    if (x.motor !== 'claude') { x.sonYuzde = null; n.kazan.doldur(Math.min(1, x.tasinan / 200e3), kisa(x.tasinan)); n.e.title = cevir('carriedTokens', { name: motorAdi(x.motor), n: kisa(x.tasinan) }); return; }
    const yuzde = b ? Math.round((b.token / b.pencere) * 100) : null;
    n.kazan.doldur(b ? b.token / b.pencere : null, yuzde != null ? `${yuzde}%` : '');
    if (yuzde != null) {
      const yaziEl = n.kazan.querySelector?.('.yuzde');
      if (yaziEl && x.sonYuzde != null && x.sonYuzde !== yuzde) {
        sayiSay(yaziEl, yuzde, { baslangic: x.sonYuzde, sure: 420, animasyon: true, bicim: (v) => `${Math.round(v)}%` });
      }
      x.sonYuzde = yuzde;
    } else x.sonYuzde = null;
    n.e.title = b ? cevir('contextOf', { n: kisa(b.token), max: kisa(b.pencere) }) : '';
  }

  // ---- devir rafı: kazanı buraya sürükle ----
  function rafDaralt(klavye = false) {
    K.rafDar = !K.rafDar;
    sakla(); rafCiz();
    if (klavye) {
      const hedef = K.rafDar ? rbas : (ric.querySelector('.rafhedef:not(:disabled), .rafoto') || rbas);
      hedef?.focus({ preventScroll: true });
    }
  }
  function rafCiz() {
    const s = sinirYazi(), oto = devir.ayar.oto;
    const yuzde = s ? Math.round(s.yuzde) : null;
    const oncekiYuzde = sonRafSinir;
    sonRafSinir = yuzde;
    rafta.classList.toggle('dar', K.rafDar); rafta.classList.toggle('kapali', K.rafDar); rafta.dataset.collapsed = String(K.rafDar);
    rbas.setAttribute('aria-expanded', String(!K.rafDar));
    rbas.setAttribute('aria-label', cevir(K.rafDar ? 'expandList' : 'collapseList'));
    rbas.title = cevir(K.rafDar ? 'expandList' : 'collapseList');
    ric.hidden = K.rafDar;
    const darYuzdeEl = K.rafDar && yuzde != null && h('span.sayi.rb-sayac', `${yuzde}%`);
    if (darYuzdeEl && oncekiYuzde != null && oncekiYuzde !== yuzde) {
      sayiSay(darYuzdeEl, yuzde, { baslangic: oncekiYuzde, sure: 420, animasyon: true, bicim: (v) => `${Math.round(v)}%` });
    }
    doldur(rbas, h('span.tok' + (K.rafDar ? '' : '.acik'), { 'aria-hidden': 'true' }, ikon('ok')), h('span.n', cevir('handOff')), darYuzdeEl);
    if (K.rafDar) { doldur(ric); return; }
    const yuzdeEl = h('span.rb-sayac', yuzde != null ? `${yuzde}%` : '?');
    if (yuzde != null && oncekiYuzde != null && oncekiYuzde !== yuzde) {
      sayiSay(yuzdeEl, yuzde, { baslangic: oncekiYuzde, sure: 420, animasyon: true, bicim: (v) => `${Math.round(v)}%` });
    }
    doldur(ric,
      h('small', cevir('dragHere')),
      devir.hedefler.map((x) => { const b = h('button.rafhedef', { type: 'button', disabled: !x.var, title: x.var ? cevir('handOffTo', { name: x.ad }) : cevir('notInstalled'), onclick: () => devirIste(null, x.id) }, stilKazan(x.id), h('span', x.ad)); b.dataset.motor = x.id; return b; }),
      h('div.rafsinir', { title: cevir('claudeLimit') },
        h('span', cevir('claudeLimit')),
        yuzdeEl,
        h('i', { role: 'progressbar', 'aria-label': cevir('claudeLimit'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': yuzde != null ? String(Math.max(0, Math.min(100, yuzde))) : '0' },
          h('u', { style: `width:${s ? Math.min(100, s.yuzde) : 0}%;background:${yuzde != null && yuzde >= 85 ? 'var(--kirmizi)' : 'var(--claude)'};transition:width var(--t-yavas,.26s) var(--egri-akis,ease)` }))),
      h('button.rafoto', { type: 'button', onclick: () => devirIste(null, oto || null) }, oto ? cevir('autoAt', { n: devir.ayar.esik, name: motorAdi(oto) }) : cevir('autoOff')));
    if (!rafKuruldu) { rafKuruldu = true; kademeVer(rafta, '.rafhedef', { adim: 40, maks: 180 }); }
  }
  const sonAjan = () => [...K.ajan].sort((a, b) => halAl(b).zaman - halAl(a).zaman)[0];
  function devirIste(a, motor, oturum = null) {
    const secili = a || sonAjan(); if (!secili) return;
    devirAc(ctx, { alan: secili, motor, oturum: oturum || pencereler.get(secili)?.s.kaynak() || halAl(secili).baglam?.oturum || null, ajanlar: a ? null : K.ajan.map(ctx.alan), taslak: (x) => pencereler.get(x)?.s.taslak(), basla: (g) => { ajanEkle(g.alan); const p = pencereler.get(g.alan); if (!p || p.kapali || !p.kap.isConnected) sohbetAc(g.alan); pencereler.get(g.alan).s.devret(g); } });
  }
  // baştan okunan dosyaların ipleri ajana, oradan rafa akar; sonra kazan yeni aracın rengine döner
  function devret(a) {
    const n = N.get('a:' + a), hedef = [...rafta.querySelectorAll('.rafhedef')].find((e) => e.dataset.motor === halAl(a).motor); if (!n) return;
    akit(a, Object.entries(motorHaritasi(a, halAl(a).motor)).filter(([, s]) => s.d === 'bastan').map(([p]) => p), true, true);
    const az = hareketAz();
    if (hedef && !az) {
      const r = hedef.getBoundingClientRect(), [x, y] = dunyada({ clientX: r.left + 24, clientY: r.top + r.height / 2 }), c = svg('path', { class: 'ip yanik', d: yolu(n, { x, y }) }); ipler.ust.append(c);
      const u = c.getTotalLength(); c.style.strokeDasharray = u; c.animate([{ strokeDashoffset: u }, { strokeDashoffset: 0, offset: .55 }, { strokeDashoffset: 0, opacity: 0 }], { duration: 2200, delay: 500, fill: 'backwards', easing: 'ease-in-out' }).finished.then(() => c.remove(), () => c.remove());
    }
    setTimeout(() => { if (canliMi) kazanCiz(a); }, az ? 0 : 1500);
  }

  // ---- görünüm: kaydır, yakınlaştır ----
  const gorunum = () => {
    if (gorunumRaf) { cancelAnimationFrame(gorunumRaf); gorunumRaf = 0; }
    dunya.style.setProperty('--olcek', G.o);
    dunya.style.transform = `translate3d(${G.x}px,${G.y}px,0) scale(${G.o})`;
    kok.style.backgroundPosition = `${G.x}px ${G.y}px`;
    uzaklikUygula();
    pencereKoy();
  };
  const gorunumPlanla = () => {
    if (!gorunumRaf) gorunumRaf = requestAnimationFrame(() => { gorunumRaf = 0; if (canliMi) gorunum(); });
  };
  const dunyada = (o) => { const r = kok.getBoundingClientRect(); return [(o.clientX - r.left - G.x) / G.o, (o.clientY - r.top - G.y) / G.o]; };
  const kameraDur = () => { if (kameraRaf) { cancelAnimationFrame(kameraRaf); kameraRaf = 0; } };
  function kameraGit(hx, hy, ho = G.o, yumusak = false) {
    kameraDur();
    if (!yumusak || hareketAz() || document.visibilityState !== 'visible' || (Math.abs(hx - G.x) < .5 && Math.abs(hy - G.y) < .5 && Math.abs(ho - G.o) < .002)) {
      G.x = hx; G.y = hy; G.o = ho; gorunum(); return;
    }
    const bx = G.x, by = G.y, bo = G.o, t0 = performance.now(), sure = 340;
    const adim = (simdi) => {
      const k = Math.min(1, (simdi - t0) / sure), e = 1 - Math.pow(1 - k, 3);
      G.x = bx + (hx - bx) * e; G.y = by + (hy - by) * e; G.o = bo + (ho - bo) * e;
      gorunum();
      if (k < 1 && canliMi) kameraRaf = requestAnimationFrame(adim);
      else kameraRaf = 0;
    };
    kameraRaf = requestAnimationFrame(adim);
  }
  function sigdir(yumusak = false) {
    const l = [...N.values()]; if (!l.length) return;
    const x0 = Math.min(...l.map((n) => n.x)) - 110, x1 = Math.max(...l.map((n) => n.x)) + 110, y0 = Math.min(...l.map((n) => n.y)) - 60, y1 = Math.max(...l.map((n) => n.y)) + 90;
    const cw = kok.clientWidth || 800, ch = kok.clientHeight || 600, dar = cw < 620;
    const sol = dar ? 14 : (K.tepsiDar ? Math.min(tepsi.offsetWidth + 20, 176) : tepsi.offsetWidth + 24);
    const sag = dar ? 14 : rafta.offsetWidth + 12;
    const ustPay = dar ? 52 : 20, altPay = dar ? 36 : 18;
    const w = Math.max(160, cw - sol - sag), b = Math.max(140, ch - ustPay - altPay);
    const ho = Math.max(.25, Math.min(1.1, w / Math.max(1, x1 - x0), b / Math.max(1, y1 - y0)));
    kameraGit(sol + (w - (x0 + x1) * ho) / 2, ustPay + (b - (y0 + y1) * ho) / 2, ho, yumusak === true);
  }
  kok.addEventListener('wheel', (o) => {
    if (o.target.closest('.kpencere,.tepsi,.raf,.dkart')) return; o.preventDefault(); kameraDur();
    if (o.ctrlKey || o.metaKey) { const r = kok.getBoundingClientRect(), x = o.clientX - r.left, y = o.clientY - r.top, y_ = Math.max(.25, Math.min(2, G.o * Math.exp(-o.deltaY * .01))); G.x = x - ((x - G.x) * y_) / G.o; G.y = y - ((y - G.y) * y_) / G.o; G.o = y_; } else { G.x -= o.deltaX; G.y -= o.deltaY; }
    gezBasla(); gezBitir(); gorunumPlanla();
  }, { passive: false });
  const izle = (is, son) => { const b = (o) => { removeEventListener('pointermove', is); removeEventListener('pointerup', b); removeEventListener('pointercancel', b); son(o); }; addEventListener('pointermove', is); addEventListener('pointerup', b); addEventListener('pointercancel', b); };
  kok.addEventListener('pointerdown', (o) => { if (o.target !== kok && o.target !== dunya && o.target !== ipler) return; kameraDur(); vurguTemizle(); kartKapat(); const x = o.clientX - G.x, y = o.clientY - G.y; kok.classList.add('tutuyor'); izle((q) => { if (Math.hypot(q.clientX - o.clientX, q.clientY - o.clientY) > 4) gezBasla(); G.x = q.clientX - x; G.y = q.clientY - y; gorunumPlanla(); }, () => { kok.classList.remove('tutuyor'); gezBitir(); }); });
  // Haritada gezerken liste ve sohbet pencereleri küçülür, gezme bitince geri açılır (Ayarlar'dan kapatılabilir)
  function gezBasla() { if (!ayar('gezinceKucult')) return; clearTimeout(gezZ); gezZ = null; if (kok.contains(document.activeElement) && document.activeElement.closest('.tepsi,.kpencere,.raf')) return; kok.classList.add('geziyor'); }
  function gezBitir() { if (!kok.classList.contains('geziyor')) return; clearTimeout(gezZ); gezZ = setTimeout(() => kok.classList.remove('geziyor'), 450); }

  // ---- liste ve pencereleri elle taşı ----
  const sinirla = (e, l, t) => [Math.max(8, Math.min(kok.clientWidth - e.offsetWidth - 8, l)), Math.max(8, Math.min(kok.clientHeight - Math.min(e.offsetHeight, 40) - 8, t))];
  function tepsiKoy() {
    if (!K.tepsiYer) { tepsi.style.left = tepsi.style.top = tepsi.style.maxHeight = ''; return; }
    const [l, t] = sinirla(tepsi, ...K.tepsiYer); tepsi.style.left = l + 'px'; tepsi.style.top = t + 'px'; tepsi.style.maxHeight = `calc(100% - ${t + 12}px)`;
  }
  // Basıp çekince taşır, kımıldamadan bırakınca tik() çalışır
  function tasi(o, e, yaz, tik) {
    if (o.button) return; o.preventDefault(); const fx = o.clientX - e.offsetLeft, fy = o.clientY - e.offsetTop; let oynadi = false;
    izle((q) => {
      if (!oynadi && Math.hypot(q.clientX - o.clientX, q.clientY - o.clientY) < 4) return; oynadi = true; e.classList.add('tasiniyor');
      const [l, t] = sinirla(e, q.clientX - fx, q.clientY - fy); e.style.left = l + 'px'; e.style.top = t + 'px'; yaz([l, t]);
    }, () => { e.classList.remove('tasiniyor'); if (oynadi) sakla(); else tik?.(); });
  }
  tbas.addEventListener('pointerdown', (o) => tasi(o, tepsi, (y) => { K.tepsiYer = y; tepsi.style.maxHeight = `calc(100% - ${y[1] + 12}px)`; }, tepsiDaralt));
  tbas.addEventListener('keydown', (o) => { if (o.key === 'Enter' || o.key === ' ') { o.preventDefault(); tepsiDaralt(true); } });
  tliste.addEventListener('keydown', (o) => {
    if (o.altKey || o.ctrlKey || o.metaKey || o.shiftKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(o.key)) return;
    const ogeler = [...tliste.querySelectorAll('button.tad, button.tsohbet, button.tdaha')].filter((el) => !el.disabled && el.offsetParent !== null);
    if (!ogeler.length) return;
    const i = ogeler.indexOf(o.target.closest?.('button.tad, button.tsohbet, button.tdaha'));
    if (i < 0 && o.key !== 'Home' && o.key !== 'End') return;
    o.preventDefault();
    const hedef = o.key === 'Home' ? ogeler[0] : o.key === 'End' ? ogeler[ogeler.length - 1] : ogeler[(i + (o.key === 'ArrowDown' ? 1 : -1) + ogeler.length) % ogeler.length];
    hedef?.focus({ preventScroll: true });
  });
  function tepsiDaralt(klavye = false) {
    K.tepsiDar = !K.tepsiDar;
    if (!K.tepsiDar) tepsiStagger = true;
    sakla(); tepsiCiz();
    if (klavye && !K.tepsiDar) (tliste.querySelector('.tad, .tsohbet') || tbas).focus({ preventScroll: true });
  }

  // ---- düğümü taşı ----
  const rafAlti = (o) => document.elementsFromPoint(o.clientX, o.clientY).map((e) => e.closest(K.rafDar ? '.raf' : '.rafhedef:not(:disabled)')).find(Boolean);
  function surukle(o, n) {
    if (o.button) return; o.preventDefault(); n.e.focus({ preventScroll: true });
    const [x, y] = dunyada(o), fx = n.x - x, fy = n.y - y, bx = n.x, by = n.y; let oynadi = false;
    const birlikte = n.tur === 'grup' ? [...N.values()].filter((m) => m.ust === n.k) : [];
    izle((q) => {
      if (!oynadi && Math.hypot(q.clientX - o.clientX, q.clientY - o.clientY) < 4) return; if (!oynadi) vurguTemizle(); oynadi = true; kes.hidden = true;
      const [a, b] = dunyada(q), dx = a + fx - n.x, dy = b + fy - n.y;
      for (const m of [n, ...birlikte]) { m.x += dx; m.y += dy; koy(m); }
      for (const e of E.values()) if ([n, ...birlikte].some((m) => e.a === m.k || e.b === m.k)) ipKoy(e);
      if (n.tur === 'ajan') { pencereKoy(); const r = rafAlti(q); rafta.classList.toggle('hedef', K.rafDar && r === rafta); for (const e of rafta.querySelectorAll('.rafhedef')) e.classList.toggle('hedef', e === r); }
    }, (q) => {
      if (!oynadi) return n.tikla();
      const r = n.tur === 'ajan' && rafAlti(q);
      if (r) { r.classList.remove('hedef'); rafta.classList.remove('hedef'); n.x = bx; n.y = by; koy(n); for (const e of E.values()) if (e.a === n.k) ipKoy(e); pencereKoy(); return devirIste(n.a, r.dataset.motor || null); }
      rafta.classList.remove('hedef');
      for (const m of [n, ...birlikte]) K.konum[m.k] = [Math.round(m.x), Math.round(m.y)]; sakla(); });
  }

  // ---- ip çek, ip kes ----
  function ipCek(o, n) {
    o.preventDefault(); o.stopPropagation(); vurguTemizle();
    const c = svg('path', { class: 'ip cekilen' }); ipler.ust.append(c); let hedef = null; kok.classList.add('cekiyor');
    izle((q) => {
      const [x, y] = dunyada(q); c.setAttribute('d', yolu(n, { x, y }));
      const el = document.elementFromPoint(q.clientX, q.clientY)?.closest('.hub,.dg'), m = el && [...N.values()].find((z) => z.e === el);
      const uygun = m && m !== n && m.tur !== 'grup' && m.tur !== 'dis' && !(m.tur === 'ajan' && n.tur === 'ajan') ? m : null;
      if (uygun !== hedef) { hedef?.e.classList.remove('hedef'); uygun?.e.classList.add('hedef'); hedef = uygun; }
    }, () => { c.remove(); kok.classList.remove('cekiyor'); hedef?.e.classList.remove('hedef'); if (!hedef) return; if (n.tur === 'dosya' && hedef.tur === 'dosya') return ctx.bagla(n.d.yol, hedef.d.yol); const a = n.tur === 'ajan' ? n : hedef, d = a === n ? hedef : n; bagla(a.a, d.d.yol); });
  }
  const bagla = dene(async (a, p) => { if (D().ajanlar[a][p]?.d === 'bastan') return tost(cevir('alreadyAlways', { agent: ctx.alan(a).ad })); if (!K.serbest.includes(p) && ctx.dosya(p).alan !== a) K.serbest.push(p); sakla(); await ctx.durumVer(a, p, 'bastan'); akit(a, [p], false, true); });
  function kesGoster(e) {
    clearTimeout(kesZ); kesIp?.cizgi.classList.remove('secili'); kesIp = e; e.cizgi.classList.add('secili');
    const [x, y] = orta(e); kes.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${Math.max(1, .9 / G.o)})`; kes.hidden = false;
    kes.textContent = e.yollar.length > 1 ? cevir('cutFiles', { n: e.yollar.length }) : cevir('cut');
    kes.setAttribute('aria-label', cevir('cutLinkWith', { agent: ctx.alan(e.alan).ad }));
  }
  const kesGizle = () => { clearTimeout(kesZ); kesZ = setTimeout(() => { kes.hidden = true; kesIp?.cizgi.classList.remove('secili'); kesIp = null; }, 350); };
  kes.addEventListener('pointerenter', () => clearTimeout(kesZ)); kes.addEventListener('pointerleave', kesGizle);
  kes.addEventListener('click', dene(async () => { const e = kesIp; if (!e) return; kes.hidden = true; for (const p of e.yollar) if (ctx.dosya(p).alan !== e.alan && !K.serbest.includes(p)) K.serbest.push(p); sakla(); await ctx.durumVer(e.alan, e.yollar, 'gizli'); }));

  // ---- dosya kartı ----
  function kartKapat(odak = false) {
    const k = seciliKartDugum;
    seciliKart?.remove();
    seciliKart = null;
    seciliKartDugum = null;
    if (k) uzaklikUygula(true);
    if (odak && k) N.get(k)?.e?.focus({ preventScroll: true });
  }
  // Kartın yeri: düğümün altı, ekranın içinde kalacak şekilde (dar ekranda taşmaz)
  function kartYerlestir(n, kart) {
    if (kok.clientWidth > 0) kart.style.maxWidth = Math.max(220, kok.clientWidth - 16) + 'px';
    const x = n.x * G.o + G.x, y = n.y * G.o + G.y + Math.round(18 * Math.max(1, (n.olcek || 1) * G.o) + 8);
    kart.style.left = Math.max(8, Math.min(kok.clientWidth - kart.offsetWidth - 8, x - kart.offsetWidth / 2)) + 'px';
    kart.style.top = Math.max(8, Math.min(kok.clientHeight - kart.offsetHeight - 8, y)) + 'px';
  }
  function kartAc(n, klavye = false) {
    kartKapat(); const p = n.d.yol; seciliKartDugum = n.k; uzaklikUygula(true);
    // Dosyanın içeriği kartta okunur, içindeki bağlantılar o dosyayı açar
    const onizle = h('div.donizle.md', { onclick: (o) => { const a = o.target.closest('.bag'); if (a) ctx.ac(a.dataset.p); } }, h('p.bos', '…'));
    // Dosyanın hangi motorlarca okunduğunu gösteren rozetler (D.motorAjanlar mevcutsa)
    const okuyanRozetler = (() => {
      if (!D().motorAjanlar) return null;
      const kaynak = D().motorAjanlar[n.d.alan] || Object.values(D().motorAjanlar)[0];
      if (!kaynak) return null;
      const rozetler = [];
      for (const m of ['claude', 'gemini', 'codex']) {
        const durum = kaynak[m]?.[p]?.d;
        if (durum !== 'bastan' && durum !== 'yol' && durum !== 'klasor') continue;
        const ad = motorEtiket(m);
        const acikla = durum === 'bastan' ? cevir('readsFile', { engine: ad }) : `${ad} · ${cevir('onDemandTitle')}`;
        const r = h('span.motorrozet' + (durum === 'bastan' ? '.bastan' : '.yol'), { title: acikla, 'aria-label': acikla }, motorIkon(m), h('span', ad));
        r.dataset.motor = m;
        rozetler.push(r);
      }
      return rozetler.length ? h('div.motorrozetler', rozetler) : null;
    })();
    const baslikAd = n.d.baslik === 'SKILL' ? taban(n.d) : n.d.baslik;
    const yabanciGenel = n.d.alan === 'genel' && /^(?:\.gemini|\.codex|\.agents)\//.test(n.d.rel);
    const silinebilir = !n.d.hafiza && !(n.d.alan === 'genel' && n.d.rel.startsWith('.gemini/plugins/'));
    const kartMeta = [
      `${ctx.alan(n.d.alan).ad} / ${n.d.rel}`,
      Number.isFinite(n.d.satir) && cevir('lineCount', { n: n.d.satir }),
      Number.isFinite(n.d.token) && cevir('tokenCount', { n: n.d.token, count: n.d.token.toLocaleString(LOKAL) }),
    ].filter(Boolean).join(' · ');
    const kart = seciliKart = h('div.dkart', { role: 'dialog', 'aria-label': baslikAd }, h('b', baslikAd), h('small.kisa', { title: kartMeta }, kartMeta), okuyanRozetler, onizle,
      n.d.hafiza ? h('p.bos', cevir('memoryManaged')) : yabanciGenel ? null : K.ajan.filter((a) => D().ajanlar[a][p] || n.d.alan !== a).map((a) => {
        const s = D().ajanlar[a][p]?.d, su = s === 'bastan' ? 'bastan' : !s || s === 'gizli' ? 'gizli' : 'gerekince', dis = n.d.alan !== a && n.d.alan !== 'genel';
        return h('label', h('span', ctx.alan(a).ad), h('select', { 'aria-label': ctx.alan(a).ad + ': ' + cevir('visibilityOf', { file: n.d.rel }), onchange: (o) => (o.target.value === 'bastan' ? bagla(a, p) : ctx.durumVer(a, p, o.target.value).catch((x) => { tost(x.message); guncelle(); })) },
          [['bastan', cevir('alwaysReads')], (!dis || su === 'gerekince') && ['gerekince', cevir('onDemandTitle')], ['gizli', cevir('doesNotRead')]].filter(Boolean).map(([v, t]) => h('option', { value: v, selected: v === su }, t))));
      }),
      h('div.alt_',
        h('button.dugme.ana', { type: 'button', onclick: () => ctx.ac(p) }, ikon('kalem'), cevir('openAndEdit')),
        silinebilir && ctx.sil && h('button.dugme', { type: 'button', style: 'color:var(--kirmizi)', onclick: () => ctx.sil(p, { kal: true, sonra: () => kartKapat() }) }, ikon('cop'), cevir('delete')),
        K.serbest.includes(p) && h('button.dugme', { type: 'button', onclick: () => { K.serbest = K.serbest.filter((x) => x !== p); sakla(); guncelle(); } }, cevir('removeFromMap'))));
    kart.dataset.dugum = n.k;
    kart.addEventListener('keydown', (o) => {
      if (o.key !== 'Escape') return;
      o.stopPropagation();
      kartKapat();
      n.e.focus({ preventScroll: true });
    });
    kademeVer(kart, 'label', { adim: 28, maks: 180 });
    kok.append(kart); kartYerlestir(n, kart);
    if (klavye) kart.querySelector('select, button')?.focus();
    const bagBul = (ref) => n.d.baglar?.find((l) => l.ref === ref || l.ref.replace(/\\ /g, ' ') === ref);
    api('dosya?p=' + encodeURIComponent(p)).then((v) => {
      if (seciliKart !== kart) return;
      const m = v.metin.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
      if (m) onizle.innerHTML = md(m, bagBul); else doldur(onizle, h('p.bos', cevir('emptyFile')));
      kartYerlestir(n, kart);
    }).catch((e) => { if (seciliKart === kart) doldur(onizle, h('p.hata', e.message)); });
  }

  // ---- küçük sohbet pencereleri ----
  function sohbetAc(a, oturum, odaksiz = false) {
    let p = pencereler.get(a);
    if (p && oturum) { p.kapali = false; K.pacik.add(a); sakla(); if (!p.kap.isConnected) kok.append(p.kap); pencereKoy(); p.s.devam({ alan: a, cli: oturum.id, baslik: oturum.baslik }); return; }
    if (!p) {
      const kap = h('div.kpencere', { role: 'dialog', 'aria-label': cevir('chatOf', { agent: ctx.alan(a).ad }) });
      const kapat = () => { p.kapali = true; K.pacik.delete(a); sakla(); kap.remove(); };
      p = { kap, kapali: false, kapat, s: sohbetYap(kap, ctx, { sabit: a, oturum: oturum?.id, baslik: oturum?.baslik, kapat }) };
      pencereler.set(a, p);
      // Başlıktan tutup taşınır, bırakılan yerde kalır
      kap.addEventListener('pointerdown', (o) => { if (o.target.closest('header') && !o.target.closest('button,select,input,textarea,a,[role=button]')) tasi(o, kap, (y) => { K.pyer[a] = y; }); });
    } else if (!p.kapali && p.kap.isConnected) { p.kapali = true; K.pacik.delete(a); sakla(); p.kap.remove(); return; }
    p.kapali = false; K.pacik.add(a); sakla(); kok.append(p.kap); pencereKoy(); if (!odaksiz) p.s.odak();
  }
  function pencereKoy() {
    let aktifVar = false;
    for (const p of pencereler.values()) if (!p.kapali && p.kap.isConnected) { aktifVar = true; break; }
    if (!aktifVar) return;
    const W = kok.clientWidth, H = kok.clientHeight;
    for (const [a, p] of pencereler) {
      const n = N.get('a:' + a); if (!n || p.kapali || !p.kap.isConnected) continue;
      if (W > 0) p.kap.style.maxWidth = Math.max(240, W - 16) + 'px';
      if (K.pyer[a]) { const [l, t] = sinirla(p.kap, ...K.pyer[a]); p.kap.style.left = l + 'px'; p.kap.style.top = t + 'px'; continue; }
      // iplerini en az kapatan yeri seç
      const x = n.x * G.o + G.x, y = n.y * G.o + G.y, w = p.kap.offsetWidth, b = p.kap.offsetHeight, r = 60 * G.o, sol = W < 620 ? 12 : tepsi.offsetWidth + 24;
      const bagli = [...N.values()].filter((m) => m.tur === 'ajan' || m.ajanlar.has(a) || m.yakin === a).map((m) => [m.x * G.o + G.x, m.y * G.o + G.y, (m.tur === 'ajan' ? 60 : GEN / 2) * G.o, (m.tur === 'ajan' ? 85 : BOY / 2) * G.o, m.tur === 'ajan' ? 9 : 1]);
      const digerleri = [...pencereler.values()].filter((q) => q !== p && !q.kapali && q.kap.isConnected).map((q) => [q.kap.offsetLeft + w / 2, q.kap.offsetTop + b / 2, w / 2, b / 2, 8]);
      let iyi = null;
      for (const X of [x + r, x - r - w, x - w / 2, W - w - 12, sol]) for (const Y of [y - b / 2, y + r + 30, y - r - b, 56, H - b - 12]) {
        const l = Math.max(8, Math.min(W - w - 8, X)), t = Math.max(8, Math.min(H - b - 8, Y));
        const puan = [...bagli, ...digerleri].reduce((q, [mx, my, gx, gy, c]) => q + (mx + gx > l && mx - gx < l + w && my + gy > t && my - gy < t + b ? c : 0), 0) + Math.hypot(l + w / 2 - x, t + b / 2 - y) / 500 + (l < sol - 8 ? 3 : 0);
        if (!iyi || puan < iyi[0]) iyi = [puan, l, t];
      }
      p.kap.style.left = iyi[1] + 'px'; p.kap.style.top = iyi[2] + 'px';
    }
  }

  // ---- ışık ----
  const parcalar = new Set(); const yanan = new Map(); let donuyor = false;
  const uclar = (a, p) => { // ajandan dosyaya giden ip zinciri
    const d = `d:${p}`, dog = E.get(`a:${a}>${d}`); if (dog) return [dog];
    for (const e of E.values()) if (e.a === 'a:' + a && e.yollar.includes(p)) { const ic = E.get(`${e.b}>${d}`); return ic ? [e, ic] : [e]; }
    return null;
  };
  function yakCiz() {
    const s = performance.now(), dg = new Set();
    for (const [k, v] of yanan) if (v.bitis < s) yanan.delete(k);
    for (const e of E.values()) { const v = yanan.get(e.k); e.cizgi.classList.toggle('yanik', !!v); e.cizgi.classList.toggle('yaziyor', !!v?.yaz); if (v) { dg.add(e.b); if (e.a.startsWith('k:')) dg.add(e.a); } }
    for (const n of N.values()) if (n.tur !== 'ajan') { n.e.classList.toggle('yanik', dg.has(n.k)); if (n.tur === 'grup') { const v = [...yanan.values()].find((x) => x.grup === n.k); n.e.querySelector('.t').textContent = v ? v.ad : n.ad; } }
    const imza = [...dg].sort().join('\0');
    if (imza !== sonYanikImza) { sonYanikImza = imza; uzaklikUygula(true); }
  }
  function don() {
    const s = performance.now();
    for (const p of parcalar) {
      const t = (s - p.t0) / p.sure; if (t < 0) continue;
      const e = E.get(p.ip); if (t >= 1 || !e) { p.nokta?.remove(); parcalar.delete(p); continue; }
      if (!p.nokta) { p.nokta = svg('circle', { r: 5, class: 'isik' + (p.yaz ? ' yaziyor' : '') }); ipler.ust.append(p.nokta); }
      const u = e.boy || (e.boy = e.cizgi.getTotalLength()), k = t * t * (3 - 2 * t), q = e.cizgi.getPointAtLength(u * (p.geri ? 1 - k : k)); p.nokta.setAttribute('cx', q.x); p.nokta.setAttribute('cy', q.y);
    }
    gezen.don(s); yakCiz();
    if ((parcalar.size || yanan.size || gezen.var) && canliMi) requestAnimationFrame(don); else donuyor = false;
  }
  const adi = (p) => (ctx.dosya(p) ? taban(ctx.dosya(p)) : '');
  const gezen = gezginler({ katman: gezinti, zincir: uclar, dugum: (k) => N.get(k), yak: (z, v) => { for (const e of z) yanan.set(e.k, { bitis: performance.now() + 250, yaz: v.ne !== 'oku', grup: e.b.startsWith('k:') ? e.b : null, ad: adi(v.p) }); } });
  // Stil seçiliyse dosyaya biri yürür. Yürüyemeyenlerin (çok kalabalık) ışığı akar.
  function yurut(a, yollar, oz) { if (!stil().gezgin) return yollar; const kalan = yollar.filter((p) => !gezen.yolla(a, p, { ...oz, motor: halAl(a).motor })); if (!donuyor) { donuyor = true; requestAnimationFrame(don); } return kalan; }
  // geri=false: ajan dosyaya gidiyor, geri=true: bilgi dönüyor
  function akit(a, yollar, yaz, geri, gecikme = 0) {
    const s = performance.now() + gecikme;
    for (const p of yollar) {
      let z = uclar(a, p); if (!z) continue; if (geri) z = [...z].reverse();
      z.forEach((e, i) => {
        yanan.set(e.k, { bitis: geri ? s + z.length * 650 + 500 : performance.now() + 60e3, yaz, grup: e.b.startsWith('k:') ? e.b : null, ad: adi(p) });
        if (!hareketAz()) for (let j = 0; j < (geri ? 3 : 1); j++) parcalar.add({ ip: e.k, geri, yaz, t0: s + i * 420 + j * 110, sure: 600 });
      });
    }
    if (!donuyor) { donuyor = true; requestAnimationFrame(don); }
  }
  // ---- ne yapıyor: dosyanın üstünde kalem, silgi veya büyüteç ----
  const eylemler = new Map();   // yol -> { ey, e, bitis }
  function eylemCiz() {
    const s = Date.now(), dolu = new Set();
    for (const [p, v] of eylemler) {
      if (v.bitis && v.bitis <= s) { v.e.remove(); eylemler.delete(p); continue; }
      const n = N.get('d:' + p) || N.get(p) || [...N.values()].find((m) => m.tur === 'grup' && m.l.some((d) => d.yol === p));
      if (!n || dolu.has(n)) { v.e.remove(); continue; }
      dolu.add(n); if (v.e.parentNode !== n.e) n.e.append(v.e);
      const a = N.get('a:' + ([...n.ajanlar][0] || n.yakin)); v.e.classList.toggle('alta', !!a && n.y > a.y);
    }
  }
  // Aynı dosyaya art arda gelen işler birbirini örtmesin diye sırayla görünür
  const sirada = new Map();     // yol -> sıradakinin başlayabileceği an
  function eylemGoster(i) {
    if (!i.ey) return;
    for (const p of i.ustte) {
      const bekle = Math.max(0, (sirada.get(p) || 0) - Date.now()); if (bekle > 9e3) continue;
      sirada.set(p, Date.now() + bekle + (i.ey.ne === 'oku' ? 700 : 2400));
      if (bekle) setTimeout(() => { if (canliMi) eylemKoy(p, i); }, bekle); else eylemKoy(p, i);
    }
  }
  function eylemKoy(p, i) {
    const { ne, arti, eksi } = i.ey, ad = cevir({ oku: 'actReading', yaz: 'actWriting', sil: 'actErasing' }[ne]);
    eylemler.get(p)?.e.remove();
    eylemler.set(p, { i, t0: Date.now(), bitis: Date.now() + 60e3, e: h('div.eylem.' + ne, eylemIkon(ne), h('span', ad), arti > 0 && h('b.arti', '+' + arti), eksi > 0 && h('b.eksi', '-' + eksi)) });
    if (i.bitti) eylemBitir(i); else setTimeout(() => { if (canliMi) eylemCiz(); }, 60.1e3);
    eylemCiz();
  }
  // Çoğu yazma bir anda biter, göz görebilsin diye simge biraz kalır
  function eylemBitir(i) {
    i.bitti = true;
    for (const p of i.ustte) { const v = eylemler.get(p); if (v?.i === i) { v.bitis = Math.max(Date.now() + 900, v.t0 + (i.ey.ne === 'oku' ? 2200 : 4200)); setTimeout(() => { if (canliMi) eylemCiz(); }, v.bitis - Date.now() + 20); } }
  }
  function olay(o) {
    halCiz();
    if (!K.ajan.includes(o.alan)) return;
    if (o.e === 'istek' && o.ilk) akit(o.alan, yurut(o.alan, Object.entries(motorHaritasi(o.alan, o.motor || halAl(o.alan).motor)).filter(([, s]) => s.d === 'bastan').map(([p]) => p), { kendi: true }), false, true);
    const i = isler.get(o.id); if (!i) return;
    if (o.e === 'basla') {
      const yeni = i.yollar.filter((p) => !uclar(o.alan, p));
      if (yeni.length) { for (const p of yeni) gecici.set(`${o.alan}>${p}`, Date.now() + 25e3); guncelle(); setTimeout(guncelle, 25.2e3); }
      akit(o.alan, yurut(o.alan, i.yollar, { ne: i.ey?.ne || (i.yaz ? 'yaz' : 'oku') }), i.yaz, false); eylemGoster(i);
    }
    if (o.e === 'bitir') eylemBitir(i);
    if (o.e === 'bitir') akit(o.alan, i.yollar.filter((p) => !gezen.bitir(o.alan, p)), i.yaz, true, Math.max(0, 650 - (performance.now() - i.t0)));
  }

  // ---- sol tepsi ----
  function tepsiCiz() {
    if (tepsi.matches(':hover') && tepsi.tutuyor) return;
    const simdi = Date.now(), canliSay = ctx.ajanlar().filter((a) => isteMi(halAl(a.id))).length + ayriAjan().filter((m) => m.durum === 'calisiyor').length;
    const toplamAjan = ctx.ajanlar().length + ayriAjan().length;
    const sayiEl = h('span.sayi', String(toplamAjan));
    if (sonTepsiSayi != null && sonTepsiSayi !== toplamAjan) {
      sayiSay(sayiEl, toplamAjan, { baslangic: sonTepsiSayi, sure: 340, animasyon: true });
    }
    sonTepsiSayi = toplamAjan;
    tepsi.classList.toggle('dar', K.tepsiDar); tepsi.classList.toggle('kapali', K.tepsiDar); tepsi.dataset.collapsed = String(K.tepsiDar); tbas.setAttribute('aria-expanded', String(!K.tepsiDar));
    tbas.setAttribute('aria-label', cevir(K.tepsiDar ? 'expandList' : 'collapseList'));
    tbas.title = cevir(K.tepsiDar ? 'expandList' : 'collapseList');
    tliste.hidden = K.tepsiDar;
    if (canliSay > 0) tbasDalga ||= spektrumDalga(); else tbasDalga = null;
    doldur(tbas, h('span.tok' + (K.tepsiDar ? '' : '.acik'), { 'aria-hidden': 'true' }, ikon('ok')), h('span.n', cevir('agents')), tbasDalga, sayiEl, canliSay > 0 && durumNokta('calisiyor'));
    if (K.tepsiDar) { doldur(tliste); return tepsiKoy(); }
    const adsizAd = cevir('untitledChat');
    const adsizMi = (s) => {
      const b = (s.baslik || '').trim();
      return !b || b === adsizAd || ADSIZ_ADLAR.has(b);
    };
    doldur(tliste, ayriAjan().map((m) => h('div.tajan', h('div.tsat', h('button.tad.dis', {
      type: 'button',
      title: cevir('outsideAgent', { name: motorAdi(m.motor) }),
      onpointerenter: () => { const n = N.get(m.k); if (n) dugumVurgula(n, true); },
      onpointerleave: vurguTemizle,
      onfocus: () => { const n = N.get(m.k); if (n) dugumVurgula(n, true); },
      onblur: vurguTemizle,
      onclick: () => odakla(m.k),
    }, motorIkon(m.motor), h('span.n', disAdi(m, ctx)), m.durum === 'calisiyor' && spektrumDalga(), m.durum === 'calisiyor' && durumNokta('calisiyor'))))), ctx.ajanlar().map((a) => {
      const var_ = K.ajan.includes(a.id), x = halAl(a.id), kapali = tepsiKapali.has(a.id), calisiyor = isteMi(x);
      const sat = (sinif, ic, tik, ek = null) => {
        const b = h('button.' + sinif, { type: 'button', title: cevir('dragOrClick'), ...ek }, ic);
        b.addEventListener('pointerdown', (o) => tepsidenCek(o, a.id, tik));
        b.addEventListener('keydown', (o) => { if (o.key === 'Enter' || o.key === ' ') { o.preventDefault(); tik(); } });
        return b;
      };
      const tadEk = var_ ? {
        onpointerenter: () => { if (!tepsi.tutuyor) { const n = N.get('a:' + a.id); if (n) dugumVurgula(n, true); } },
        onpointerleave: vurguTemizle,
        onfocus: () => { const n = N.get('a:' + a.id); if (n) dugumVurgula(n, true); },
        onblur: vurguTemizle,
      } : null;
      return h('div.tajan', h('div.tsat', h('button.tok' + (kapali ? '' : '.acik'), {
        type: 'button',
        'data-ajan-tok': a.id,
        title: cevir(kapali ? 'expandGroup' : 'collapseGroup'),
        'aria-expanded': String(!kapali),
        onclick: () => {
          const odaktaydi = document.activeElement?.dataset?.ajanTok === a.id;
          kapali ? tepsiKapali.delete(a.id) : tepsiKapali.add(a.id);
          sakla(); tepsiCiz();
          if (odaktaydi) [...tliste.querySelectorAll('[data-ajan-tok]')].find((el) => el.dataset.ajanTok === a.id)?.focus({ preventScroll: true });
        },
      }, ikon('ok')), sat('tad' + (var_ ? '.var' : ''), [ctx.rozet(a.id), h('span.n', a.ad), calisiyor && spektrumDalga(), calisiyor && durumNokta('calisiyor')], () => (var_ ? odakla(a.id) : ajanEkle(a.id)), tadEk), var_ && h('button.tx', { type: 'button', title: cevir('removeFromMap'), 'aria-label': cevir('removeAgentFromMap', { agent: a.ad }), onclick: () => { vurguTemizle(); K.ajan = K.ajan.filter((q) => q !== a.id); K.pacik.delete(a.id); pencereler.get(a.id)?.kap.remove(); sakla(); guncelle(); sigdir(true); } }, '×')),
        (() => {
          const canli = (s) => x.oturumlar.has(s.cli) || simdi - s.mtime < 60e3, l = sohbetleri(a.id).filter((s) => !s.terminal || canli(s)), acik = hepsiAcik.has(a.id);
          if (kapali) return [];
          const adsizlar = l.filter(adsizMi);
          const adsizNo = new Map();
          if (adsizlar.length > 1) adsizlar.forEach((s, idx) => adsizNo.set(s, idx + 1));
          const gorunenAd = (s) => (adsizNo.has(s) ? `${adsizAd} ${adsizNo.get(s)}` : adsizMi(s) ? adsizAd : s.baslik);
          const grupUyeleri = adsizlar.filter((s) => !canli(s) && !s.sabit);
          const grupSet = grupUyeleri.length >= 2 ? new Set(grupUyeleri) : null;
          const girdiler = [];
          let grupEklendi = false;
          for (const s of l) {
            if (grupSet?.has(s)) {
              if (!grupEklendi) { grupEklendi = true; girdiler.push({ tur: 'grup', liste: grupUyeleri }); }
            } else {
              girdiler.push({ tur: 'tek', s });
            }
          }
          const sohbetSatiri = (s, girintili = false) => {
            const ad = gorunenAd(s), aktifSohbet = canli(s), zMetin = adsizMi(s) ? sohbetZamani(s.mtime) : '';
            const ipucu = [ad, sohbetZamani(s.mtime)].filter(Boolean).join(' · ');
            const b = sat(
              'tsohbet',
              [
                aktifSohbet && durumNokta('calisiyor'),
                h('span.n', ad),
                zMetin && adsizNo.has(s) && h('span.sayi.rb-sayac', { style: 'color:var(--silik);font-size:11px;flex:none' }, zMetin),
                s.sabit && ikon('igne'),
              ],
              () => { ajanEkle(a.id); sohbetAc(a.id, { id: s.cli, baslik: ad }); },
              { title: ipucu, ...(girintili ? { style: 'padding-left:24px' } : null) },
            );
            if (!s.terminal) b.addEventListener('contextmenu', (e) => ctx.sohbetMenu(e, s));
            return b;
          };
          const gorunen = acik ? girdiler : girdiler.slice(0, 4);
          const gizliSayi = acik ? 0 : girdiler.slice(4).reduce((top, g) => top + (g.tur === 'grup' ? g.liste.length : 1), 0);
          return [
            gorunen.flatMap((g) => {
              if (g.tur === 'tek') return [sohbetSatiri(g.s, false)];
              const gAcik = adsizAcik.has(a.id);
              const grupDugme = h('button.tsohbet', {
                type: 'button',
                'data-adsiz-grup': a.id,
                style: 'cursor:pointer',
                title: cevir(gAcik ? 'collapseGroup' : 'expandGroup'),
                'aria-expanded': String(gAcik),
                onclick: () => {
                  const odaktaydi = document.activeElement?.dataset?.adsizGrup === a.id;
                  gAcik ? adsizAcik.delete(a.id) : adsizAcik.add(a.id);
                  tepsiCiz();
                  if (odaktaydi) [...tliste.querySelectorAll('[data-adsiz-grup]')].find((el) => el.dataset.adsizGrup === a.id)?.focus({ preventScroll: true });
                },
              },
              h('span.tok' + (gAcik ? '.acik' : ''), { 'aria-hidden': 'true', style: 'width:15px;height:15px;margin-left:-3px' }, ikon('ok')),
              h('span.n', adsizAd),
              h('span.sayi.rb-sayac', { style: 'color:var(--silik);font-size:11px;flex:none' }, String(g.liste.length)));
              return gAcik ? [grupDugme, ...g.liste.map((s) => sohbetSatiri(s, true))] : [grupDugme];
            }),
            girdiler.length > 4 && h('button.tdaha', {
              type: 'button',
              'data-tdaha': a.id,
              'aria-expanded': String(acik),
              onclick: () => {
                const odaktaydi = document.activeElement?.dataset?.tdaha === a.id;
                acik ? hepsiAcik.delete(a.id) : hepsiAcik.add(a.id);
                tepsiCiz();
                if (odaktaydi) [...tliste.querySelectorAll('[data-tdaha]')].find((el) => el.dataset.tdaha === a.id)?.focus({ preventScroll: true });
              },
            }, acik ? cevir('showLess') : cevir('moreChats', { n: gizliSayi })),
          ];
        })());
    }));
    if (tepsiStagger) { tepsiStagger = false; kademeVer(tliste, '.tajan', { adim: 30, maks: 220 }); }
    tepsiKoy();
  }
  function ajanEkle(a, x, y) { if (x != null) K.konum['a:' + a] = [Math.round(x), Math.round(y)]; const yeni = !K.ajan.includes(a); if (yeni) { K.ajan.push(a); baglamAl(a); } sakla(); if (yeni || x != null) guncelle(); if (yeni) sigdir(true); }
  function odakla(a) {
    const n = N.get(a) || N.get('a:' + a); if (!n) return;
    kameraGit(kok.clientWidth / 2 - n.x * G.o, kok.clientHeight / 2 - n.y * G.o, G.o, true);
    if (!hareketAz() && n.e) {
      const hedefEl = n.e.querySelector('.top') || n.e;
      hedefEl.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    }
  }
  function tepsidenCek(o, a, tik) {
    if (o.button) return; o.preventDefault(); let g = null; tepsi.tutuyor = true;
    izle((q) => { if (!g && Math.hypot(q.clientX - o.clientX, q.clientY - o.clientY) < 6) return; if (!g) { g = h('div.hayalet', ctx.alan(a).ad); document.body.append(g); } g.style.transform = `translate3d(${q.clientX + 10}px,${q.clientY + 10}px,0)`; },
      (q) => { tepsi.tutuyor = false; if (!g) return tik(); g.remove(); if (!document.elementFromPoint(q.clientX, q.clientY)?.closest('.tepsi') && kok.contains(document.elementFromPoint(q.clientX, q.clientY))) ajanEkle(a, ...dunyada(q)); });
  }
  const dosyaEkle = (p) => { if (!K.serbest.includes(p)) K.serbest.push(p); const r = kok.getBoundingClientRect(); K.konum['d:' + p] ??= dunyada({ clientX: r.left + kok.clientWidth / 2, clientY: r.top + kok.clientHeight / 2 }).map(Math.round); sakla(); guncelle(); N.get('d:' + p)?.e.focus({ preventScroll: true }); };
  kok.append(h('div.lejant', h('i.kalin'), cevir('alwaysReads'), h('i.ince'), cevir('onDemandTitle')));
  doldur(ust,
    h('button.dugme', { type: 'button', tabIndex: 0, onclick: () => ctx.ara({ yer: cevir('addWhichFile'), sec: (d) => dosyaEkle(d.yol) }) }, ikon('dosya'), cevir('addFile')),
    h('button.dugme', { type: 'button', tabIndex: -1, onclick: () => ctx.yeniDosya((p) => dosyaEkle(p)) }, ikon('arti'), cevir('newRule')),
    h('button.dugme', { type: 'button', tabIndex: -1, onclick: () => sigdir(true) }, ikon('sigdir'), cevir('fit')),
    h('button.dugme', {
      type: 'button',
      tabIndex: -1,
      onclick: () => {
        const eskiKonum = K.konum, eskiAjan = [...K.ajan];
        K.konum = {};
        if (!K.ajan.length && ctx.ajanlar().length) {
          K.ajan = ctx.ajanlar().map((a) => a.id);
          for (const a of K.ajan) baglamAl(a);
        }
        sakla(); guncelle(); sigdir(true);
        tost(cevir('rearranged'), cevir('undo'), () => {
          K.konum = eskiKonum;
          K.ajan = eskiAjan;
          sakla(); guncelle(); sigdir(true);
        });
      },
    }, ikon('diz'), cevir('rearrange')));

  const baglamAl = (a) => api('baglam?a=' + encodeURIComponent(a)).then((r) => { const x = halAl(a); if (r.baglam && (!x.baglam || x.baglam.oturum !== r.baglam.oturum)) { x.baglam = r.baglam; if (canliMi) kazanCiz(a); } }).catch(() => {});
  rafCiz(); guncelle(); sigdir();
  for (const a of K.ajan) baglamAl(a);
  for (const p of pencereler.values()) if (!p.kapali) kok.append(p.kap);
  for (const a of [...K.pacik]) if (K.ajan.includes(a) && ctx.alan(a) && !pencereler.has(a)) sohbetAc(a, null, true);
  pencereKoy();
  const listele = () => sohbetYenile().then(() => { if (canliMi) tepsiCiz(); }).catch(() => {});
  listele().then(() => { if (canliMi) sigdir(); });
  const z = setInterval(() => { if (document.hidden) return; listele(); halCiz(); }, 15000), birak = sohbetDinle(() => { if (canliMi) tepsiCiz(); }), birakSinir = devirDinle(() => { if (canliMi) rafCiz(); });
  const gorunurDinle = () => { if (canliMi && !document.hidden) { listele(); halCiz(); } };
  document.addEventListener('visibilitychange', gorunurDinle);
  const escDinle = (o) => {
    if (o.key !== 'Escape' || o.defaultPrevented || document.querySelector('dialog[open]')) return;
    const kp = o.target.closest?.('.kpencere');
    if (kp) {
      for (const [a, p] of pencereler) if (p.kap === kp && !p.kapali && p.kap.isConnected) {
        o.preventDefault();
        p.kapat();
        N.get('a:' + a)?.e?.focus({ preventScroll: true });
        return;
      }
    }
    if (seciliKart) {
      o.preventDefault();
      kartKapat(true);
      return;
    }
    if (!K.rafDar && rafta.isConnected && rafta.contains(o.target)) {
      o.preventDefault();
      rafDaralt(true);
      return;
    }
    if (!K.tepsiDar && tepsi.isConnected && tepsi.contains(o.target)) {
      o.preventDefault();
      tepsiDaralt();
      tbas.focus({ preventScroll: true });
    }
  };
  addEventListener('keydown', escDinle);
  const boyut = new ResizeObserver(() => {
    // Pencere sonradan daralırsa Agents ve Handoff panelleri haritayı kaplamasın; genişlerken kullanıcı tercihini koru.
    let degisti = false;
    if (kok.clientWidth > 0 && kok.clientWidth < 640 && !K.tepsiDar) { K.tepsiDar = true; degisti = true; tepsiCiz(); }
    if (kok.clientWidth > 0 && kok.clientWidth < 640 && !K.rafDar) { K.rafDar = true; degisti = true; rafCiz(); }
    if (degisti) sakla();
    sigdir(); tepsiKoy();
  }); boyut.observe(kok);
  tepsiCiz();
  sahne = { guncelle, olay, halCiz, kazanCiz, devret, devirIste, panelKoy: () => { tepsiKoy(); pencereKoy(); }, kapat: () => { canliMi = false; kameraDur(); if (gorunumRaf) { cancelAnimationFrame(gorunumRaf); gorunumRaf = 0; } isik?.kapat(); gezen.sil(); clearTimeout(gezZ); clearInterval(z); document.removeEventListener('visibilitychange', gorunurDinle); removeEventListener('keydown', escDinle); birak(); birakSinir(); boyut.disconnect(); for (const p of pencereler.values()) p.kap.remove(); sahne = null; } };
  return sahne;
}
