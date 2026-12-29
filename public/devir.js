// Devir: bağlam kazanı, hedefler ve devir penceresi. Harita ve sohbet kutusu aynı kodu kullanır.
import { cevir, DIL } from './dil.js';
import { h, doldur, api, dene, motorIkon } from './ortak.js';
const NS = 'http://www.w3.org/2000/svg';
const svg = (t, o = {}, ...c) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.append(...c); return e; };

export const kisa = (n) => new Intl.NumberFormat(DIL, { notation: 'compact', maximumFractionDigits: n < 1e4 ? 1 : 0 }).format(n);
export const motorAdi = (m) => ({ codex: 'ChatGPT', gemini: 'Gemini' }[m] || 'Claude');

// ---------- sınır ve ayar ----------
export const devir = { ayar: { oto: '', esik: 99 }, sinir: null, hedefler: [] };
const dinleyen = new Set();
const haber = () => { for (const f of dinleyen) f(); };
export const devirDinle = (f) => { dinleyen.add(f); return () => dinleyen.delete(f); };
export const devirYenile = async () => { Object.assign(devir, await api('devir')); haber(); };
export const sinirGeldi = (s) => { devir.sinir = s; haber(); };
export const sinirYazi = () => { const s = devir.sinir; return s && (!s.biter || s.biter * 1000 > Date.now()) ? s : null; };

// ---------- kazan: bağlam doldukça dolar ----------
let no = 0;
const GOVDE = 'M-34 -25C-47 -4 -44 40 0 40C44 40 47 -4 34 -25Z';
export function kazan(motor = 'claude') {
  const id = 'kazan' + ++no, sivi = svg('g', { class: 'sivi' }, svg('path', { d: 'M-110 0Q-97.500 -5 -85 0T-60 0T-35 0T-10 0T15 0T40 0T65 0T90 0V90H-110Z' }));
  const kabar = [[-15, 0], [4, .7], [18, 1.3]].map(([x, d]) => svg('circle', { cx: x, cy: 34, r: 3, style: `animation-delay:${d}s` }));
  const yazi = svg('text', { y: 34, 'text-anchor': 'middle' });
  const e = svg('svg', { viewBox: '-50 -50 100 100', class: 'kazan', 'aria-hidden': 'true' },
    svg('clipPath', { id }, svg('path', { d: GOVDE })),
    svg('path', { class: 'ayak', d: 'M-22 34L-27 45M22 34L27 45' }), svg('path', { class: 'kulp', d: 'M-39 -12C-52 -12 -52 6 -42 6M39 -12C52 -12 52 6 42 6' }),
    svg('path', { class: 'govde', d: GOVDE }), svg('g', { 'clip-path': `url(#${id})` }, sivi, svg('g', { class: 'kabar' }, ...kabar)),
    svg('path', { class: 'kenar', d: GOVDE }), svg('rect', { class: 'agiz', x: -39, y: -32, width: 78, height: 9, rx: 4.5 }), yazi);
  const amblem = h('span.amblem'), kok = h('div.kazank', e, amblem);
  kok.motor = (m, hepsi = [m]) => { const k = hepsi.join(); if (kok.dataset.motor === m && amblem.dataset.kim === k) return; kok.dataset.motor = m; amblem.dataset.kim = k; amblem.classList.toggle('cok', hepsi.length > 1); doldur(amblem, hepsi.map((x) => motorIkon(x))); };
  // oran: 0..1, bilinmiyorsa null
  kok.doldur = (oran, metin = '') => { sivi.style.transform = `translateY(${oran == null ? 48 : 38 - Math.min(1, Math.max(.03, oran)) * 60}px)`; yazi.textContent = metin; e.classList.toggle('dolu', oran >= .8); };
  kok.motor(motor); kok.doldur(null); return kok;
}

// ---------- devir penceresi ----------
// basla({ alan, motor, oturum, dosyalar, mod, sohbetsiz, iz }), taslak(alan): sohbet kutusunda bekleyen { mesaj, geri }
export const devirAc = dene(async (ctx, { alan, oturum = null, motor = null, mod = 'oku', ajanlar = null, taslak = () => null, basla }) => {
  await devirYenile();
  const S = { alan, oturum, mod, motor: motor || devir.hedefler.find((x) => x.var)?.id || 'codex', bilgi: null, atla: new Set(), sohbetsiz: false, iz: null };
  const d = h('dialog.devir', { 'aria-label': cevir('handOff') }), ic = h('div.deviric'); d.append(ic);
  const kapat = () => d.close(); d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) kapat(); });
  const getir = async () => { S.bilgi = await api(`baglam?tam=1&a=${encodeURIComponent(S.alan)}${S.oturum ? '&o=' + S.oturum : ''}`); S.atla.clear(); };
  const kaydet = dene(async (oto, esik) => { try { Object.assign(devir, await api('devir', { oto, esik })); haber(); } finally { ciz(); } });
  const secenek = (deger, l, is, ad) => h('select', { 'aria-label': ad, onchange: (e) => is(e.target.value) }, l.map(([v, t, kapali]) => h('option', { value: v, selected: v === deger, disabled: !!kapali }, t)));
  // Gidecek metnin kendisi. Seçim değişince yenilenir, kapalıyken istenmez.
  const metin = h('pre', { tabindex: 0, 'aria-label': cevir('exactText') }), onizleme = h('details.devironizle', { ontoggle: () => onizle() }, h('summary', cevir('exactText')), metin);
  const secim = () => ({ alan: S.alan, dosyalar: S.bilgi.dosyalar.map((x) => x.yol).filter((x) => !S.atla.has(x)), sohbetsiz: S.sohbetsiz });
  let sira = 0;
  const onizle = dene(async () => {
    const no = ++sira; S.iz = null; if (!onizleme.open) return;
    try {
      const r = await api('devir-onizle', { ...secim(), devir: S.motor, kaynak: S.bilgi.baglam?.oturum || null, ...taslak(S.alan) });
      if (no === sira) { metin.textContent = r.metin; S.iz = r.iz; }
    } catch (e) { if (no === sira) metin.textContent = ''; throw e; }
  });
  function ciz() {
    const b = S.bilgi, hedef = devir.hedefler.find((x) => x.id === S.motor), dosyalar = b.dosyalar.filter((x) => !S.atla.has(x.yol)), top = (S.sohbetsiz ? 0 : b.konusma) + dosyalar.reduce((t, x) => t + x.token, 0);
    const ad = (p) => { const f = ctx.dosya(p); return f ? (f.alan === S.alan ? f.rel : `${ctx.alan(f.alan).ad} / ${f.rel}`) : p; };
    doldur(ic, h('h2', cevir('handOff')),
      ajanlar?.length > 1 && h('label.satir', h('span', cevir('whichAgent')), secenek(S.alan, ajanlar.map((a) => [a.id, a.ad]), dene(async (v) => { S.alan = v; S.oturum = null; await getir(); ciz(); }), cevir('whichAgent'))),
      h('div.devirhedef', devir.hedefler.map((x) => h('button', { 'aria-pressed': String(x.id === S.motor), disabled: !x.var, onclick: () => { S.motor = x.id; ciz(); } }, kazan(x.id), h('b', x.ad), h('small', x.var ? cevir('ready') : cevir('notInstalled'))))),
      h('h3', cevir('whatGoes'), h('small', cevir('tokensAbout', { n: kisa(top) }))),
      h('div.devirliste', h('label', h('input', { type: 'checkbox', checked: !!b.baglam && !S.sohbetsiz, disabled: !b.baglam, onchange: (e) => { S.sohbetsiz = !e.target.checked; ciz(); } }), h('span', b.baglam ? cevir('conversationSoFar') : cevir('noConversation')), h('small', kisa(b.konusma))),
        b.dosyalar.map((x) => h('label', h('input', { type: 'checkbox', checked: !S.atla.has(x.yol), onchange: (e) => { e.target.checked ? S.atla.delete(x.yol) : S.atla.add(x.yol); ciz(); } }), h('span', ad(x.yol)), h('small', kisa(x.token))))),
      onizleme,
      h('label.satir', h('span', cevir('permission')), secenek(S.mod, [['oku', cevir('readOnly')], ['duzenle', cevir('canEdit')]], (v) => { S.mod = v; }, cevir('permission'))),
      h('p.uyari', cevir('handOffWarning', { name: motorAdi(S.motor), company: S.motor === 'gemini' ? 'Google' : 'OpenAI' })),
      h('div.alt_', h('button.dugme', { onclick: kapat }, cevir('cancel')), h('button.dugme.ana', { disabled: !hedef?.var, onclick: () => { kapat(); basla({ ...secim(), motor: S.motor, oturum: b.baglam?.oturum || null, mod: S.mod, iz: S.iz }); } }, cevir('handOffTo', { name: motorAdi(S.motor) }))),
      h('div.deviroto', h('h3', cevir('automatic')), h('label.satir', h('span', cevir('whenLimitReaches')),
        h('input', { type: 'number', min: 50, max: 100, value: devir.ayar.esik, 'aria-label': cevir('whenLimitReaches'), onchange: (e) => kaydet(devir.ayar.oto, Number(e.target.value)) }), h('span', '%'),
        secenek(devir.ayar.oto, [['', cevir('doNothing')], ...devir.hedefler.map((x) => [x.id, cevir('handOffTo', { name: x.ad }), !x.var])], (v) => kaydet(v, devir.ayar.esik), cevir('automatic'))),
        h('p.uyari', cevir('automaticNote'))));
    onizle();
  }
  await getir(); ciz(); document.body.append(d); d.showModal(); d.querySelector('.devirhedef [aria-pressed=true]')?.focus();
});
