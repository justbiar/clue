import { cevir, DIL } from './dil.js';
import { marked, Renderer } from './vendor/marked.esm.js';
export const ANAHTAR = document.querySelector('meta[name=anahtar]').content;
export const ISTEMCI = Math.random().toString(36).slice(2);
export const $ = (s, k = document) => k.querySelector(s);
export const kac = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// h('div.sinif', {olaylar ve nitelikler}, ...çocuklar)
export function h(t, oz, ...c) {
  const [ad, ...s] = t.split('.');
  const e = document.createElement(ad || 'div');
  if (s.length) e.className = s.join(' ');
  if (oz != null && (typeof oz !== 'object' || oz.nodeType || Array.isArray(oz))) { c.unshift(oz); oz = null; }
  for (const [k, v] of Object.entries(oz || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...c.flat(Infinity).filter((x) => x != null && x !== false));
  return e;
}
export const doldur = (e, ...c) => e.replaceChildren(...c.flat(Infinity).filter((x) => x != null && x !== false));
// çizgi simgeler, 24'lük ızgara
const CIZ = {
  ev: 'M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5H15V14H9v6.5H5.5A1.5 1.5 0 0 1 4 19z', harita: 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM5 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 18.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6.6 7l3.5 3.4M17.4 7l-3.5 3.4M12 14.500v4',
  dosya: 'M6.500 3H14l5 5v11.500a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19.500v-15A1.500 1.500 0 0 1 6.500 3zM14 3v5h5M8.500 13h7M8.500 16.500h5', klasor: 'M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  devret: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', ok: 'M9 5l7 7-7 7', geri: 'M15 5l-7 7 7 7', ara: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.200 16.200L21 21', yeni: 'M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M18.500 3.500l2 2L12 14l-3 1 1-3z', arti: 'M12 5v14M5 12h14',
  yan: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 4v16', sohbet: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8M8 12.500h5', goz: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', kapaligoz: 'M4 4l16 16M9.500 6A9.800 9.800 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.600M6 8a17 17 0 0 0-3.500 4S6 18.500 12 18.500c1.500 0 2.800-.4 4-1',
  bag: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700L12 17', gecmis: 'M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2', kod: 'M8 7l-5 5 5 5M16 7l5 5-5 5', tasi: 'M12 3v18M3 12h18M12 3L9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500',
  igne: 'M9 3.500h6l-1 6 3.500 3.500v1.500h-11V13L10 9.500zM12 14.500V21', arsiv: 'M4 4.500h16v4.500H4zM5.500 9v9A1.500 1.500 0 0 0 7 19.500h10a1.500 1.500 0 0 0 1.500-1.500V9M10 12.500h4', disari: 'M13.500 4.500H19.500V10.500M19 5l-8.500 8.500M10 5H6a1.500 1.500 0 0 0-1.500 1.500V18A1.500 1.500 0 0 0 6 19.500h11.500A1.500 1.500 0 0 0 19 18v-4',
  yildiz: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.900l-5.300 2.800 1.100-5.900L3.500 9.700l5.900-.8z', kalp: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500z', bayrak: 'M5 21V4M5 4.500h13l-3 4.250 3 4.250H5',
  hedef: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 11.900v.2', kalkan: 'M12 3l8 3v6c0 4.500-3.300 7.700-8 9-4.700-1.300-8-4.500-8-9V6z', ampul: 'M9 17.500c0-2.500-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5-3 7.500zM10 21h4', kitap: 'M12 6.500C10 5 7 4.500 3 4.500v14c4 0 7 .5 9 2 2-1.500 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.500v14',
  kalem: 'M16.500 4l3.500 3.500L8.500 19 4 20l1-4.500zM14 6.500l3.500 3.500', kamera: 'M4.500 6h9A1.500 1.500 0 0 1 15 7.500v9a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 3 16.500v-9A1.500 1.500 0 0 1 4.500 6zM15 10.500l6-3v9l-6-3', oynat: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 9l5 3-5 3z', mikrofon: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21',
  nota: 'M9 18V5.500l10-2V16M6.500 15.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM16.500 13.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', makas: 'M6 4a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM6 15a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM8 8l12 10M8 16L20 6', resim: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3.500 17l5-5 4 4 3-3 5 5M15.500 8.500v.1',
  takvim: 'M5 5h14a1.500 1.500 0 0 1 1.500 1.500v12A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500v-12A1.500 1.500 0 0 1 5 5zM3.500 10h17M8 3v4M16 3v4', grafik: 'M4 20h16M7 16v-4M12 16V6M17 16V9', para: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM14.800 9c-.5-1-1.500-1.500-2.800-1.500-1.600 0-2.800.8-2.800 2.200 0 3 5.700 1.600 5.700 4.500 0 1.500-1.300 2.300-2.900 2.300-1.400 0-2.500-.6-3-1.700M12 6v12', kilit: 'M6.500 11h11a1.500 1.500 0 0 1 1.500 1.500v6a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 18.500v-6A1.500 1.500 0 0 1 6.500 11zM8 11V7.500a4 4 0 0 1 8 0V11', dunya: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
  yenile: 'M20 12a8 8 0 1 1-2.500-5.800L20 8.500M20 4v4.500h-4.500', tik: 'M5 12.500l4.500 4.500L19 7.500', bilgisayar: 'M5.500 5h13A1.500 1.500 0 0 1 20 6.500V16H4V6.500A1.500 1.500 0 0 1 5.500 5zM2.500 19h19', bulut: 'M7 18.500a4.500 4.500 0 0 1-.500-8.970 6 6 0 0 1 11.600 1.500A3.800 3.800 0 0 1 17.500 18.500z', dal: 'M7 3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 16.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17 5.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 7.500v9M17 9.500c0 4-10 2-10 7',
  adim: 'M4 19.500h5.500V14H15V8.500h5V4',
  imlec: 'M5.500 4l13 6.500-5.500 2-2 5.500z', dagit: 'M12 4a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM6 15a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM18 15a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM10.800 8.800L7.200 15.200M13.200 8.800l3.600 6.400',
  terminal: 'M4.500 4.500h15A1.500 1.500 0 0 1 21 6v12a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18V6a1.500 1.500 0 0 1 1.500-1.500zM7 9l3 3-3 3M12.500 15.500h4.500',
  ayar: 'M4 7h9M17 7h3M15 4.500v5M4 17h3M11 17h9M9 14.500v5', simsek: 'M13 3L5 13.500h6L10 21l9-11h-6.500z', sigdir: 'M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4', diz: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', gonder: 'M12 20V5M5.500 11.500L12 5l6.500 6.500', dur: 'M8 8h8v8H8z', carpi: 'M6 6l12 12M18 6L6 18', beyin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.500v5l3 2', cop: 'M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7M10 11v6M14 11v6', kopyala: 'M9 9h9a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 18 21H9a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 9 9zM6 15H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 3h9a1.5 1.5 0 0 1 1.5 1.5V6.5',
};
const SVG = 'http://www.w3.org/2000/svg';
export function ikon(ad, sinif = '') {
  const e = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('class', 'ik ' + sinif); e.setAttribute('aria-hidden', 'true'); p.setAttribute('d', CIZ[ad]); e.append(p); return e;
}
// Claude'un dosyaya ne yaptığını gösteren hareketli simge: kalem yazar, silgi siler, büyüteç okur
export function eylemIkon(ne) {
  const s = document.createElementNS(SVG, 'svg'), ek = (ad, oz, ust = s) => { const e = document.createElementNS(SVG, ad); for (const [k, v] of Object.entries(oz)) e.setAttribute(k, v); ust.append(e); return e; };
  s.setAttribute('viewBox', '0 0 40 30'); s.setAttribute('class', 'eyl ' + ne); s.setAttribute('aria-hidden', 'true');
  [['M5 8H31', 1], ['M5 16H31', 2], ['M5 24H31', 3]].forEach(([d, i]) => ek('path', { d, class: 'satir s' + i, pathLength: 1 }));
  const g = ek('g', { class: 'alet' });
  if (ne === 'yaz') { ek('path', { d: 'M0 0l1.800-5.600L10-13.800l3.800 3.800L5.600-1.800z', class: 'govde' }, g); ek('path', { d: 'M0 0l1.800-5.600 3.800 3.800z', class: 'uc' }, g); }
  else if (ne === 'sil') { ek('rect', { x: -5, y: -7, width: 13, height: 10, rx: 2.5, transform: 'rotate(-28)', class: 'govde' }, g); ek('rect', { x: -5, y: -7, width: 5, height: 10, rx: 2.5, transform: 'rotate(-28)', class: 'uc' }, g); }
  else { ek('circle', { cx: 0, cy: 0, r: 6, class: 'govde' }, g); ek('path', { d: 'M4.300 4.300L9 9', class: 'uc' }, g); }
  return s;
}
// Claude ışını ve diğer motorların simgeleri
export function isin(sinif = 'isin') {
  const s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '-50 -50 100 100'); s.setAttribute('class', sinif); s.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6 + (i % 2 ? .06 : -.04), u = i % 2 ? 31 : 36, l = document.createElementNS(SVG, 'line'); for (const [k, v] of Object.entries({ x1: Math.cos(t) * 5, y1: Math.sin(t) * 5, x2: Math.cos(t) * u, y2: Math.sin(t) * u })) l.setAttribute(k, v); s.append(l); }
  return s;
}
export function motorIkon(motor = 'claude') {
  if (motor === 'claude') return isin();
  const s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '-50 -50 100 100'); s.setAttribute('class', `motorik ${motor}`); s.setAttribute('aria-hidden', 'true');
  if (motor === 'gemini') { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', 'M0 -40C4 -16 16 -4 40 0C16 4 4 16 0 40C-4 16 -16 4 -40 0C-16 -4 -4 -16 0 -40Z'); s.append(p); }
  else for (let i = 0; i < 6; i++) { const c = document.createElementNS(SVG, 'circle'); c.setAttribute('cx', '0'); c.setAttribute('cy', '-16'); c.setAttribute('r', '14'); c.setAttribute('transform', `rotate(${i * 60})`); s.append(c); }
  return s;
}
const bas = (s) => s[0].toUpperCase() + s.slice(1);
export function modelAdi(m) {
  const x = /^claude-([a-z]+)-(\d+)(?:-(\d+))?$/.exec(m); if (x) return `${bas(x[1])} ${x[2]}${x[3] ? '.' + x[3] : ''}`;
  if (/^gemini-/.test(m)) return m.replace(/-(low|medium|high|xhigh)$/, '').split('-').map(bas).join(' ');
  return m.replace(/^gpt-/, 'GPT-');
}
export async function api(yol, g) {
  let r;
  try {
    r = await fetch('/api/' + yol, g ? { method: 'POST', headers: { 'x-anahtar': ANAHTAR, 'x-dil': DIL, 'content-type': 'application/json' }, body: JSON.stringify(g) } : { headers: { 'x-anahtar': ANAHTAR, 'x-dil': DIL } });
  } catch { throw new Error(cevir('serverDown')); }
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.hata || cevir('requestFailed')), { kod: r.status, ek: j });
  return j;
}
let tz, tkalan = 0, tbas = 0, tfare = false, tdinle;
const tkapat = (t) => { clearTimeout(tz); tz = null; tkalan = 0; tfare = false; t.className = ''; };
const tbaslat = (t) => {
  if (tz || !tkalan || !t.classList.contains('gor')) return;
  tbas = Date.now();
  tz = setTimeout(() => tkapat(t), tkalan);
};
const tduraklat = () => {
  if (!tz) return;
  clearTimeout(tz); tz = null;
  tkalan = Math.max(1, tkalan - (Date.now() - tbas));
};
export function tost(m, dugme, is) {
  const t = $('#tost');
  if (tdinle !== t) {
    tdinle = t;
    t.addEventListener('mouseenter', () => { tfare = true; tduraklat(); });
    t.addEventListener('mouseleave', () => { tfare = false; if (!t.contains(document.activeElement)) tbaslat(t); });
    t.addEventListener('focusin', tduraklat);
    t.addEventListener('focusout', (e) => { if (!tfare && !(e.relatedTarget && t.contains(e.relatedTarget))) tbaslat(t); });
  }
  clearTimeout(tz); tz = null;
  t.replaceChildren(h('span', m), dugme ? h('button', { onclick: () => { tkapat(t); is(); } }, dugme) : '');
  t.className = 'gor';
  tfare = tfare || Boolean(t.matches?.(':hover'));
  tkalan = dugme ? 7000 : 3500;
  if (!tfare && !t.contains(document.activeElement)) tbaslat(t);
}
export const dene = (f) => async (...a) => { try { return await f(...a); } catch (e) { tost(e.message); } };

// Dosyalardaki ham HTML asla çalıştırılmaz, metin olarak gösterilir.
export function mdUret(tokenlar, bagBul = () => null, dosya = null) {
  const r = new Renderer();
  const bag = (ref, ic) => {
    const b = bagBul(ref);
    if (b?.hedef) return `<a class="bag" tabindex="0" role="link" data-p="${kac(b.hedef)}">${ic}</a>`;
    if (b?.kirik) return `<span class="kirik" title="${kac(cevir('fileGone'))}">${ic}</span>`;
    return null;
  };
  r.html = ({ text }) => `<span class="ham">${kac(text)}</span>`;
  r.codespan = ({ text }) => bag(text, kac(text)) ?? `<code>${kac(text)}</code>`;
  r.link = function ({ href, tokens }) {
    const ic = this.parser.parseInline(tokens), b = bag(decode(href).replace(/#.*$/, ''), ic);
    if (b) return b;
    return /^(https?:|mailto:)/i.test(href) ? `<a href="${kac(href)}" target="_blank" rel="noopener noreferrer">${ic}</a>` : ic;
  };
  r.image = ({ href, text }) => (dosya && !/^[a-z]+:/i.test(href) ? `<img alt="${kac(text)}" src="/resim?k=${ANAHTAR}&amp;d=${encodeURIComponent(dosya)}&amp;p=${encodeURIComponent(decode(href))}">` : `<span class="ham">[${cevir('imageLabel')}: ${kac(text || href)}]</span>`);
  r.text = function (t) {
    const s = t.tokens ? this.parser.parseInline(t.tokens) : kac(t.text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
    return s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => bag(a, b || a) ?? m)
      .replace(/(^|[\s(])@?((?:~\/|\.\.?\/)?(?:[\p{L}\d_.-]+\/)*[\p{L}\d_.-]+\.md)(?![\w"<])/gu, (m, o, y) => { const x = bag(y, m.slice(o.length)); return x ? o + x : m; });
  };
  const tablo = Renderer.prototype.table;
  r.table = function (t) { return `<div class="tablo">${tablo.call(this, t)}</div>`; };
  r.checkbox = ({ checked }) => `<input type="checkbox"${checked ? ' checked' : ''}>`;
  return marked.parser(tokenlar, { ...marked.defaults, renderer: r });
}
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
export const md = (metin, bagBul) => mdUret(marked.lexer(metin), bagBul);
export { marked };

// Satır satır fark (LCS). Çok büyük dosyada yalnız ortak baş ve son ayıklanır.
export function fark(a, b) {
  const x = a.split('\n'), y = b.split('\n'), out = [];
  let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
  let p = x.length, q = y.length; while (p > i && q > i && x[p - 1] === y[q - 1]) { p--; q--; }
  const X = x.slice(i, p), Y = y.slice(i, q);
  if (i) out.push([' ', x.slice(Math.max(0, i - 2), i).join('\n')]);
  if (X.length * Y.length > 4e6) { out.push(['-', X.join('\n')], ['+', Y.join('\n')]); }
  else {
    const T = Array.from({ length: X.length + 1 }, () => new Uint32Array(Y.length + 1));
    for (let m = X.length - 1; m >= 0; m--) for (let n = Y.length - 1; n >= 0; n--) T[m][n] = X[m] === Y[n] ? T[m + 1][n + 1] + 1 : Math.max(T[m + 1][n], T[m][n + 1]);
    let m = 0, n = 0;
    while (m < X.length || n < Y.length) {
      if (m < X.length && n < Y.length && X[m] === Y[n]) { out.push([' ', X[m]]); m++; n++; }
      else if (n >= Y.length || (m < X.length && T[m + 1][n] >= T[m][n + 1])) out.push(['-', X[m++]]);
      else out.push(['+', Y[n++]]);
    }
  }
  if (p < x.length) out.push([' ', x.slice(p, p + 2).join('\n')]);
  return out;
}

// ---------- Sakin, net mikro-etkileşim yardımcıları (saf JS, sıfır bağımlılık) ----------
const _azHareket = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export const hareketAz = () => Boolean(_azHareket?.matches);

// İmleç takipli parıltı (spotlight) sadeleştirildi: görsel gürültü ve pointermove yükü yok.
export function isikBagla() {
  return { kapat() {} };
}

// Kademeli (stagger) giriş gecikmesi sadeleştirildi: içerik anında ve net görünür.
export function kademeVer() {}

// Sayı / token değeri güncelleme (tabular-nums). Varsayılan anlık; animasyon:true ile akıcı sayaç.
const _sayacRaf = new WeakMap();
export function sayiSay(el, hedef, { baslangic, sure = 360, animasyon = false, bicim = (n) => Math.round(n).toLocaleString() } = {}) {
  if (!el) return;
  const son = Number(hedef);
  if (!Number.isFinite(son)) return;
  const oncekiRaf = _sayacRaf.get(el);
  if (oncekiRaf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(oncekiRaf); _sayacRaf.delete(el); }
  const ilk = baslangic !== undefined ? Number(baslangic) : Number(el.dataset.rbDeger);
  el.dataset.rbDeger = String(son);
  el.classList.add('rb-sayac');
  if (!animasyon || hareketAz() || sure <= 0 || !Number.isFinite(ilk) || ilk === son || typeof requestAnimationFrame !== 'function') {
    el.textContent = bicim(son);
    return;
  }
  const bas = performance.now();
  const adim = (t) => {
    if (!el.isConnected) { _sayacRaf.delete(el); return; }
    const p = Math.min(1, (t - bas) / sure);
    const e = 1 - Math.pow(1 - p, 4);
    el.textContent = bicim(ilk + (son - ilk) * e);
    if (p < 1) _sayacRaf.set(el, requestAnimationFrame(adim));
    else { _sayacRaf.delete(el); el.textContent = bicim(son); }
  };
  _sayacRaf.set(el, requestAnimationFrame(adim));
}

// Dokunsal durum noktası primitif (calisiyor | bekliyor | tamam | hata | bosta).
export function durumNokta(hal = 'bosta', etiket = '') {
  const sinif = ['calisiyor', 'bekliyor', 'tamam', 'hata', 'bosta'].includes(hal) ? hal : 'bosta';
  return h(`span.ui-nokta.ui-nokta-${sinif}`, etiket ? { role: 'img', 'aria-label': etiket, title: etiket } : { 'aria-hidden': 'true' });
}

// Sade, odaklanmış boş durum kartı primitif.
export function bosDurum({ ik = 'dosya', baslik = '', acikla = '', islem = null } = {}) {
  return h('div.ui-bos',
    ik && h('span.ui-bos-ik', { 'aria-hidden': 'true' }, typeof ik === 'string' ? ikon(ik) : ik),
    baslik && h('strong.ui-bos-bas', baslik),
    acikla && h('p.ui-bos-acikla', acikla),
    islem && h('div.ui-bos-islem', islem));
}

// Grafik ipucu (tooltip) konumlama yardımcısı: kap sınırlarında yumuşak hizalama ve ok izleme.
export function grafikIpucuKonumla(ipucu, hedef, kap, bosluk = 4) {
  if (!ipucu || !hedef || !kap) return;
  const kr = kap.getBoundingClientRect(), hr = hedef.getBoundingClientRect();
  const merkez = hr.left + hr.width / 2 - kr.left;
  const en = ipucu.offsetWidth || 162;
  const sol = Math.max(bosluk, Math.min(Math.max(bosluk, kr.width - en - bosluk), merkez - en / 2));
  const ok = Math.max(12, Math.min(en - 12, merkez - sol));
  ipucu.style.left = sol.toFixed(1) + 'px';
  ipucu.style.setProperty('--ipucu-ok', ok.toFixed(1) + 'px');
}

// .sekme veya .motorsec konteynerine sakin kayan sekme göstergesi (.rb-hap) ekler; ARIA durumunu bozmaz.
export function sekmeHapKur(kap) {
  if (!kap || kap.dataset.rbHapKurulu === '1') return;
  kap.dataset.rbHapKurulu = '1';
  kap.classList.add('rb-sekme');
  const hap = h('span.rb-hap', { 'aria-hidden': 'true' });
  kap.prepend(hap);
  let gecisRaf = 0;
  const guncelle = (hizli = false) => {
    if (!kap.isConnected) return;
    const secili = kap.querySelector('button[aria-pressed="true"],button[aria-selected="true"]');
    if (!secili) { hap.style.opacity = '0'; return; }
    const kr = kap.getBoundingClientRect(), sr = secili.getBoundingClientRect();
    if (!sr.width || !sr.height) { hap.style.opacity = '0'; return; }
    const x = sr.left - kr.left - (kap.clientLeft || 0) + (kap.scrollLeft || 0);
    const y = sr.top - kr.top - (kap.clientTop || 0) + (kap.scrollTop || 0);
    const anlik = hizli || hareketAz();
    if (gecisRaf) { cancelAnimationFrame(gecisRaf); gecisRaf = 0; }
    if (anlik) hap.style.transition = 'none';
    hap.style.opacity = '1';
    hap.style.width = sr.width.toFixed(1) + 'px';
    hap.style.height = sr.height.toFixed(1) + 'px';
    hap.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    if (anlik) gecisRaf = requestAnimationFrame(() => { gecisRaf = 0; hap.style.transition = ''; });
  };
  const mo = new MutationObserver(() => guncelle(false));
  mo.observe(kap, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'] });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => guncelle(true)) : null;
  ro?.observe(kap);
  document.fonts?.ready?.then(() => { if (kap.isConnected) guncelle(true); });
  gecisRaf = requestAnimationFrame(() => { gecisRaf = 0; guncelle(true); });
  return {
    guncelle,
    kapat() { if (gecisRaf) cancelAnimationFrame(gecisRaf); mo.disconnect(); ro?.disconnect(); hap.remove(); delete kap.dataset.rbHapKurulu; },
  };
}
