// Harita stillerinin ortak kısmı: stilli kazan, yürüyenler, zemindeki süsler ve stil seçme kutusu. Çizimler stiller/ içinde.
import { cevir } from './dil.js';
import { h, doldur, motorIkon, ikon } from './ortak.js';
import { kazan } from './devir.js';
import { STILLER, stil, stilSec, stilYukle } from './stiller/index.js';
const az = matchMedia('(prefers-reduced-motion:reduce)').matches;
const REHBER = 'https://github.com/justbiar/clue/blob/main/CONTRIBUTING.md#add-a-map-style';

let no = 0;
export function stilKazan(motor = 'claude', s = stil()) {
  if (!s.kazan) return kazan(motor);
  const kok = h('div.kazank', { html: s.kazan.replaceAll('{id}', 'stilkazan' + ++no) }), e = kok.firstElementChild, sivi = e.querySelector('.sivi'), yazi = e.querySelector('.yuzde'), amblem = h('span.amblem');
  e.classList.add('kazan'); kok.append(amblem);
  kok.motor = (m, hepsi = [m]) => { const k = hepsi.join(); if (kok.dataset.motor === m && amblem.dataset.kim === k) return; kok.dataset.motor = m; amblem.dataset.kim = k; amblem.classList.toggle('cok', hepsi.length > 1); doldur(amblem, hepsi.map((x) => motorIkon(x))); };
  kok.doldur = (oran, metin = '') => { const [bos, dolu] = s.dolum; sivi.style.transform = `translateY(${oran == null ? bos + 8 : bos + (dolu - bos) * Math.min(1, Math.max(.06, oran))}px)`; yazi.textContent = metin; e.classList.toggle('dolu', oran >= .8); e.classList.toggle('bosk', oran == null); };
  kok.motor(motor); kok.doldur(null); return kok;
}
export function gezginYap(durum, motor = 'claude', s = stil()) { const e = h('div.gezgin', { 'aria-hidden': 'true' }, h('div.yon', { html: s.gezgin })); e.dataset.motor = motor; e.classList.add(durum); return e; }

// ---- süsler: her açılışta aynı yere, düğümlerin dışına ----
export function suslerCiz(dugumler) {
  const s = stil(); if (!s.susler || !dugumler.length) return [];
  let t = 7; const rast = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
  const torba = s.susler.flatMap((x) => Array(x.pay || 1).fill(x)), kutu = dugumler.map((n) => (n.tur === 'ajan' || n.tur === 'dis' ? [n.x, n.y + 14, 120, 105] : [n.x, n.y, 96, 30]));
  const x0 = Math.min(...dugumler.map((n) => n.x)) - 420, x1 = Math.max(...dugumler.map((n) => n.x)) + 420, y0 = Math.min(...dugumler.map((n) => n.y)) - 300, y1 = Math.max(...dugumler.map((n) => n.y)) + 330;
  const adet = Math.min(110, Math.round(((x1 - x0) * (y1 - y0)) / 21000)), l = [];
  for (let i = 0; i < adet * 4 && l.length < adet; i++) {
    const z = torba[Math.floor(rast() * torba.length)], x = Math.round(x0 + rast() * (x1 - x0)), y = Math.round(y0 + rast() * (y1 - y0)), g = z.en / 2 + 8;
    if (kutu.some(([a, b, w, u]) => Math.abs(a - x) < w + g && Math.abs(b - (y - z.en / 2)) < u + g)) continue;
    kutu.push([x, y - z.en / 2, z.en / 2 + 12, z.en / 2 + 12]);
    const e = z.ciz ? h('div.sus', { html: z.ciz }) : h('div.sus', gezginYap(z.gezgin)); e.style.cssText = `left:${x}px;top:${y}px;width:${z.en}px;--g:${(rast() * -6).toFixed(1)}s`; if (rast() < .5) e.classList.add('ters'); l.push([y, e]);
  }
  return l.sort((a, b) => a[0] - b[0]).map(([, e]) => e);
}

// ---- yürüyenler: ajandan çıkar, ipin üstünden dosyaya gider, okur, elinde kâğıtla döner ----
// zincir(ajan, yol): o yolun ipleri. dugum(anahtar): düğüm. yak(zincir, v): ipi ışıklandır.
const HIZ = 210, EN_COK = 14, OKU = 1300;
export function gezginler({ katman, zincir, dugum, yak }) {
  const l = new Set();
  const nokta = (z, u) => { for (const e of z) { const b = e.cizgi.getTotalLength(); if (u <= b) return e.cizgi.getPointAtLength(u); u -= b; } const s = z.at(-1).cizgi; return s.getPointAtLength(s.getTotalLength()); };
  function yol(v, z) {     // görünen kısım: kazanın kenarından dosyanın kenarına
    const k = z.map((e) => e.cizgi.getAttribute('d')).join('|'); if (v.k === k) return v.y; v.k = k;
    const u = z.reduce((t, e) => t + e.cizgi.getTotalLength(), 0), n = dugum(z.at(-1).b); let son = u;
    while (son > 60) { const p = nokta(z, son); if (Math.abs(p.x - n.x) > 88 || Math.abs(p.y - n.y) > 22) break; son -= 5; }
    return (v.y = { bas: Math.min(58, son), son, n });
  }
  const kaldir = (v) => { v.e.remove(); l.delete(v); };
  const gec = (v, d, s) => { v.durum = d; v.t0 = s; v.e.classList.remove('yuruyor', 'oku', 'yaz', 'sil', 'tasiyor'); v.e.classList.add(d === 'dur' ? v.ne : 'yuruyor'); if (d === 'don' ? v.ne === 'oku' : v.ne === 'yaz') v.e.classList.add('tasiyor'); };
  return {
    // Yer varsa true döner. Yoksa haritanın kendi ışığı akar.
    yolla(a, p, { ne = 'oku', motor = 'claude', kendi = false } = {}) {
      const eski = [...l].find((v) => v.a === a && v.p === p && v.durum !== 'don'); if (eski) { eski.bekleyen += kendi ? 0 : 1; if (ne !== 'oku') eski.ne = ne; if (eski.durum === 'dur') gec(eski, 'dur', performance.now()); return true; }
      if (l.size >= EN_COK || !zincir(a, p)) return false;
      const v = { a, p, ne, bekleyen: kendi ? 0 : 1, e: gezginYap('yuruyor', motor) }; gec(v, az ? 'dur' : 'git', performance.now() + l.size * 60); l.add(v); return true;
    },
    bitir(a, p) { const v = [...l].find((x) => x.a === a && x.p === p && x.durum !== 'don'); if (v) v.bekleyen = Math.max(0, v.bekleyen - 1); return !!v; },
    don(s) {
      const sira = new Map();
      for (const v of l) {
        const z = zincir(v.a, v.p); if (!z || !z.every((e) => e.cizgi?.isConnected)) { kaldir(v); continue; }
        if (v.e.parentNode !== katman) katman.append(v.e);
        const y = yol(v, z), sure = Math.min(3200, Math.max(700, ((y.son - y.bas) / HIZ) * 1000)); let t = (s - v.t0) / sure;
        yak(z, v);
        if (v.durum === 'git' && t >= 1) gec(v, 'dur', s);
        if (v.durum === 'dur') {
          const gecen = s - v.t0;
          if ((!v.bekleyen && gecen > (v.ne === 'oku' ? OKU : OKU * 2)) || gecen > 60e3) { if (az) { kaldir(v); continue; } gec(v, 'don', s); t = 0; }
          else {   // kartın üstüne zıpla, art arda gelenler yan yana dursun
            const i = sira.get(y.n) || 0; sira.set(y.n, i + 1); const p = nokta(z, y.son), k = az ? 1 : Math.min(1, gecen / 320), hx = y.n.x + (i % 2 ? 1 : -1) * (64 - (i >> 1) * 30), hy = y.n.y - 17;
            koy(v, p.x + (hx - p.x) * k, p.y + (hy - p.y) * k - Math.sin(k * Math.PI) * 26, i % 2 ? -1 : 1); continue;
          }
        }
        if (v.durum === 'don' && t >= 1) { kaldir(v); continue; }
        t = Math.max(0, Math.min(1, t)); const u = y.bas + (y.son - y.bas) * (v.durum === 'don' ? 1 - t : t), p = nokta(z, u), q = nokta(z, Math.max(0, u + (v.durum === 'don' ? -8 : 8)));
        koy(v, p.x, p.y + 6, Math.abs(q.x - p.x) < 1.5 ? v.yon || 1 : q.x < p.x ? -1 : 1);
      }
    },
    get var() { return l.size > 0; },
    sil() { for (const v of l) kaldir(v); },
  };
  function koy(v, x, y, yon) { v.e.style.transform = `translate(${x}px,${y}px)`; if (v.yon !== yon) { v.yon = yon; v.e.style.setProperty('--yon', yon); } }
}

// ---- ayar ----
export const stilSecici = (degisti) => h('select.dilsec', { 'aria-label': cevir('mapStyle'), onchange: (e) => { stilSec(e.target.value); degisti?.(); } }, STILLER.map((s) => h('option', { value: s.id, selected: s === stil() }, `${cevir('mapStyle')}: ${cevir(s.ad)}`)));
export function stilDugmesi(degisti) {
  let kutu = null;
  const kapat = () => { kutu?.remove(); kutu = null; b.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', dis, true); };
  const dis = (o) => { if (!kok.isConnected || !kok.contains(o.target)) kapat(); };
  const b = h('button.dugme', { 'aria-expanded': 'false', 'aria-haspopup': 'true', onclick: () => {
    if (kutu) return kapat();
    STILLER.forEach(stilYukle); addEventListener('pointerdown', dis, true); b.setAttribute('aria-expanded', 'true');
    kutu = h('div.acilir.stilkutu', { role: 'group', 'aria-label': cevir('mapStyle') }, h('div.stiller', STILLER.map((s) => {
      const k = stilKazan('claude', s); k.doldur(.45);
      const o = h('div.stilornek', { 'data-motor': 'claude' }, k, s.gezgin && gezginYap('bekliyor', 'claude', s)); o.dataset.stil = s.id;
      return h('button', { 'aria-pressed': String(s === stil()), onclick: () => { stilSec(s.id); kapat(); degisti(); } }, o, h('b', cevir(s.ad)));
    })), h('a.stilyap', { href: REHBER, target: '_blank', rel: 'noopener noreferrer' }, ikon('arti'), cevir('mapStyleOwn')));
    kok.append(kutu); kutu.querySelector('[aria-pressed=true]')?.focus();
  } }, ikon('yildiz'), cevir('mapStyle'));
  const kok = h('div.stilsec', { onkeydown: (o) => { if (o.key === 'Escape' && kutu) { o.stopPropagation(); kapat(); b.focus(); } } }, b);
  return kok;
}
