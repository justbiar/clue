// Bilgisayar modu: Claude bilgisayarda ve internette nerede. Solda bilgisayar, sağda internet, ortada ajan.
// Bütün dosyalar gösterilmez. Her yer tek kutudur, tıklanınca son hareketleri açılır.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, ikon, motorIkon } from './ortak.js';
import { stil } from './stiller/index.js';
import { stilKazan, gezginYap } from './stilli.js';
import { logo } from './logo.js';
const NS = 'http://www.w3.org/2000/svg';
const COK = 7, SON = 8;                    // bir yanda görünen kutu, kutuda görünen hareket
const AG = new Set(['site', 'arama', 'baglanti']);
const IKON = { terminal: 'kod', dosya: 'dosya', dosyaara: 'ara', yerel: 'dunya', tarayici: 'dunya', arama: 'ara', uygulama: 'imlec', yardimci: 'dagit', baglanti: 'bag' };
// Yapay zeka siteleri adresle değil adıyla görünür: [ad, işareti olan motor]
const YZ = { 'gemini.google.com': ['Gemini', 'gemini'], 'chatgpt.com': ['ChatGPT', 'codex'], 'claude.ai': ['Claude', 'claude'], 'grok.com': ['Grok'], 'perplexity.ai': ['Perplexity'], 'deepseek.com': ['DeepSeek'], 'copilot.microsoft.com': ['Copilot'] };
const yz = (y) => y.tur === 'site' && Object.hasOwn(YZ, y.ad) ? YZ[y.ad] : null;
const siteIkon = (y) => { const m = yz(y); return m?.[1] ? h('span.logo', motorIkon(m[1])) : logo(m?.[0] || y.ad); };
const adi = (y) => yz(y)?.[0] || y.ad || { terminal: cevir('placeTerminal'), dosya: cevir('files'), dosyaara: cevir('placeFileSearch'), yerel: cevir('placeLocalPage'), tarayici: cevir('placeBrowser'), arama: cevir('placeWebSearch'), uygulama: cevir('placeScreen'), yardimci: cevir('placeHelpers'), baglanti: cevir('placeConnection') }[y.tur] || y.tur;

const A = new Map();        // ajan -> { yerler: Map(anahtar -> { tur, ad, sayi, son }), oturumlar: Map(oturum -> zaman), zaman }
const suren = new Map();    // araç kimliği -> { alan, oturum, l: [anahtar], z }
const gorulen = new Set(), acik = new Set(), hepsi = new Set();
let sahne = null;
const al = (a) => { if (!A.has(a)) A.set(a, { yerler: new Map(), oturumlar: new Map(), zaman: 0 }); return A.get(a); };
function isle(alan, { id, z, yerler, ne, yaz }) {
  if (gorulen.has(id)) return []; gorulen.add(id);
  const a = al(alan); a.zaman = Math.max(a.zaman, z);
  return yerler.map((y) => {
    const k = y.tur + ':' + y.ad; let e = a.yerler.get(k); if (!e) a.yerler.set(k, (e = { ...y, k, sayi: 0, son: [] }));
    e.sayi++; e.son.push({ id, z, ne, yaz }); e.son.sort((p, q) => q.z - p.z); e.son.length = Math.min(e.son.length, SON); return k;
  });
}
// Sitesi sonradan öğrenilen iş "Tarayıcı" kutusundan o sitenin kutusuna geçer
function tasi(o) {
  const a = al(o.alan), e = a.yerler.get('tarayici:'), s = e?.son.find((x) => x.id === o.id); if (!s) return;
  e.son = e.son.filter((x) => x !== s); if (!--e.sayi || !e.son.length) a.yerler.delete(e.k);
  gorulen.delete(o.id); const l = isle(o.alan, { ...s, yerler: o.yerler }), i = suren.get(o.id); if (i) i.l = l; sahne?.ciz();
}
export const yerIkon = (y) => (y.tur === 'site' ? siteIkon(y) : y.tur === 'baglanti' && y.ad ? logo(y.ad) : ikon(IKON[y.tur] || 'dunya'));
export const yerAdi = adi;
export function hareketOlay(o) {
  if (o.e === 'yer') return tasi(o);
  if (!['istek', 'basla', 'bitir', 'cevap'].includes(o.e)) return;
  const a = al(o.alan), simdi = Date.now();
  if (o.e === 'cevap') { a.oturumlar.delete(o.oturum); for (const [id, s] of suren) if (s.oturum === o.oturum) suren.delete(id); } else a.oturumlar.set(o.oturum, simdi);
  if (o.e === 'basla' && o.yerler?.length) suren.set(o.id, { alan: o.alan, oturum: o.oturum, l: isle(o.alan, { ...o, ne: o.yapti, z: simdi }), z: simdi });
  if (o.e === 'bitir') { const s = suren.get(o.id); if (s) setTimeout(() => { suren.delete(o.id); sahne?.ciz(); }, Math.max(0, 1500 - (simdi - s.z))); }   // çok kısa işler de görülsün
  sahne?.ciz();
}

export function hareketHaritasi(tuval, ctx) {
  let canli = true, sira = [], bekle = false;
  const saat = (z) => new Date(z).toLocaleTimeString(LOKAL, { hour: '2-digit', minute: '2-digit' });
  const yazi = (s) => (s.ne ? (s.yaz ? cevir('writingFile', { file: s.ne }) : s.ne) : '');
  function kutu(alan, y, yanik) {
    const k = alan + '>' + y.k, ac = acik.has(k), i = yerIkon(y);
    const e = h('div.yer' + (yanik ? '.yanik' : ''), h('button', { 'aria-expanded': String(ac), onclick: () => { ac ? acik.delete(k) : acik.add(k); ciz(); } }, i, h('span.t', h('b', adi(y)), h('small', yazi(y.son[0]) || saat(y.son[0].z))), h('span.sy', { title: cevir('actionCount', { n: y.sayi }) }, y.sayi)),
      ac && h('ol', y.son.map((s) => h('li', h('time', saat(s.z)), h('span', yazi(s) || adi(y))))));
    if (yanik && stil().gezgin) e.append(gezginYap(y.son[0].yaz ? 'yaz' : 'oku'));
    e.dataset.k = k; e.dataset.y = y.k; return e;
  }
  function yan(alan, l, yanan, ag) {
    const k = alan + (ag ? '>ag' : '>pc'), s = [...l].sort((p, q) => yanan.has(q.k) - yanan.has(p.k) || q.son[0].z - p.son[0].z), kalan = s.length - COK;
    const g = new Set((hepsi.has(k) ? s : s.slice(0, COK)).map((y) => y.k));
    return h('div.yerler' + (ag ? '.ag' : ''), l.filter((y) => g.has(y.k)).map((y) => kutu(alan, y, yanan.has(y.k))),   // sıra sabit: çalışırken kutular yer değiştirmez
      !l.length && h('p.bos', cevir(ag ? 'nothingOnline' : 'nothingHere')),
      kalan > 0 && h('button.tdaha', { onclick: () => { hepsi.has(k) ? hepsi.delete(k) : hepsi.add(k); ciz(); } }, hepsi.has(k) ? cevir('showLess') : cevir('morePlaces', { n: kalan })));
  }
  function satir(alan) {
    const a = al(alan), yanan = new Set([...suren.values()].filter((s) => s.alan === alan).flatMap((s) => s.l)), calisiyor = a.oturumlar.size > 0, son = [...suren.values()].filter((s) => s.alan === alan).at(-1);
    const l = [...a.yerler.values()], sonYer = son && a.yerler.get(son.l.at(-1)), top = h('div.top', stilKazan('claude'));
    const e = h('section.hsat', { 'aria-label': ctx.alan(alan).ad }, yan(alan, l.filter((y) => !AG.has(y.tur)), yanan, false),
      h('div.hub' + (calisiyor ? '.calisiyor' : ''), top, stil().gezgin && gezginYap('bekliyor'), h('b', ctx.alan(alan).ad), h('div.huby', sonYer ? adi(sonYer) : calisiyor ? cevir('thinking') : a.zaman ? cevir('lastAt', { time: saat(a.zaman) }) : '')),
      yan(alan, l.filter((y) => AG.has(y.tur)), yanan, true));
    e.firstChild.nextSibling.dataset.motor = 'claude'; return e;
  }
  function ipler() {
    for (const s of tuval.querySelectorAll('.hsat')) {
      s.querySelector(':scope>svg')?.remove();
      const r = s.getBoundingClientRect(), t = s.querySelector('.top').getBoundingClientRect(), g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'hip'); g.setAttribute('aria-hidden', 'true');
      for (const y of s.querySelectorAll('.yer')) {
        const b = y.firstChild.getBoundingClientRect(), sag = b.left > t.left, x1 = (sag ? t.right - 14 : t.left + 14) - r.left, y1 = t.top + t.height / 2 - r.top, x2 = (sag ? b.left : b.right) - r.left, y2 = b.top + b.height / 2 - r.top, o = (x1 + x2) / 2;
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x1} ${y1}C${o} ${y1} ${o} ${y2} ${x2} ${y2}`); p.setAttribute('class', y.classList.contains('yanik') ? 'yanik' : ''); g.append(p);
      }
      s.prepend(g);
    }
  }
  function simdiCiz() {
    if (!canli) return;
    const simdi = Date.now(); for (const [id, s] of suren) if (simdi - s.z > 6e5) suren.delete(id);
    for (const a of A.values()) for (const [o, z] of a.oturumlar) if (simdi - z > 6e5) a.oturumlar.delete(o);
    const var_ = [...A].filter(([k, a]) => (a.yerler.size || a.oturumlar.size) && ctx.alan(k)).sort((p, q) => q[1].zaman - p[1].zaman).map(([k]) => k);
    sira = [...var_.filter((k) => !sira.includes(k)), ...sira.filter((k) => var_.includes(k))];
    const odak = document.activeElement?.closest?.('.yer')?.dataset.k;
    doldur(tuval, h('div.hareket', sira.length ? [h('div.hbas', h('b', cevir('onThisComputer')), h('b', cevir('onTheInternet'))), sira.map(satir)] : h('p.bos', cevir('noActivity'))));
    ipler(); if (odak) [...tuval.querySelectorAll('.yer')].find((e) => e.dataset.k === odak)?.firstChild.focus({ preventScroll: true });
  }
  function ciz() { if (bekle) return; bekle = true; setTimeout(() => { bekle = false; const k = tuval.scrollTop; simdiCiz(); tuval.scrollTop = k; }, 40); }
  const boyut = new ResizeObserver(ipler); boyut.observe(tuval);
  const z = setInterval(ciz, 30000);
  api('hareket').then((r) => { for (const [a, l] of Object.entries(r)) for (const o of l) isle(a, o); simdiCiz(); }).catch((e) => { if (canli) doldur(tuval, h('p.hata', e.message)); });
  sahne = { ciz };
  return { guncelle: ciz, kapat: () => { canli = false; clearInterval(z); boyut.disconnect(); sahne = null; } };
}
