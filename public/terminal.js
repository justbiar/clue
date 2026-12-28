// Terminal paneli: sunucudaki kabuğa bağlanır, gelen çıktıyı küçük bir VT100/xterm ekranında çizer.
// Bağımlılık yok. Desteklenenler: renkler (16, 256, 24 bit), imleç hareketi, silme, kaydırma bölgesi, ikinci ekran, kalın/eğik/altı çizili.
import { cevir } from './dil.js';
import { h, api, ikon, doldur } from './ortak.js';

// ---------- ekran ----------
const STILLER = new Map();
const stil = (fg = null, bg = null, f = 0) => { const k = `${fg}|${bg}|${f}`; let s = STILLER.get(k); if (!s) { s = { fg, bg, f, html: null }; STILLER.set(k, s); } return s; };
const B = 1, D = 2, I = 4, U = 8, T = 16, S = 32, G = 64;   // kalın, soluk, eğik, altı çizili, ters, üstü çizili, gizli
const DUZ = stil();
const RENK256 = (() => {
  const l = [], s = [0, 95, 135, 175, 215, 255];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) l.push(`rgb(${s[r]},${s[g]},${s[b]})`);
  for (let i = 0; i < 24; i++) { const v = 8 + i * 10; l.push(`rgb(${v},${v},${v})`); }
  return l;
})();
const renk = (c) => (c === 'F' ? 'var(--tfg)' : c === 'B' ? 'var(--tbg)' : typeof c === 'number' ? (c < 16 ? `var(--t${c})` : RENK256[c - 16]) : c);
function acilis(s) {
  if (s.html) return s.html;
  let fg = s.fg, bg = s.bg;
  if (s.f & T) [fg, bg] = [bg ?? 'B', fg ?? 'F'];
  const css = [];
  if (fg != null) css.push('color:' + renk(fg));
  if (bg != null) css.push('background:' + renk(bg));
  if (s.f & B) css.push('font-weight:700'); if (s.f & D) css.push('opacity:.6'); if (s.f & I) css.push('font-style:italic');
  const cizgi = [s.f & U && 'underline', s.f & S && 'line-through'].filter(Boolean); if (cizgi.length) css.push('text-decoration:' + cizgi.join(' '));
  if (s.f & G) css.push('color:transparent');
  return (s.html = css.length ? `<span style="${css.join(';')}">` : '<span>');
}
const kac = (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c);
const GENIS = /[ᄀ-ᅟ⌚⌛〈〉⏩-⏬⏰⏳◽◾☔☕♈-♓♿⚓⚡⚪⚫⚽⚾⛄⛅⛎⛔⛪⛲⛳⛵⛺⛽✅✊✋✨❌❎❓-❕❗➕-➗➰➿⬛⬜⭐⭕⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]|[\u{1F300}-\u{1F64F}\u{1F900}-\u{1F9FF}\u{1F680}-\u{1F6FF}\u{1F1E6}-\u{1F1FF}\u{20000}-\u{3FFFD}]/u;
const BIRLESEN = /^[\p{M}‍️︎]$/u;
const CIZGI = { j: '┘', k: '┐', l: '┌', m: '└', n: '┼', q: '─', t: '├', u: '┤', v: '┴', w: '┬', x: '│', a: '▒', '`': '◆', f: '°', g: '±', y: '≤', z: '≥', '~': '·', o: '⎺', s: '⎽', p: '⎻', r: '⎼', '{': 'π', '|': '≠', '}': '£' };

export function ekranYap(sutun, satir, { yanit, baslik } = {}) {
  const e = { sutun, satir };
  const bos = (st = DUZ) => [' ', st];
  const bosSatir = (st) => Array.from({ length: e.sutun }, () => bos(st));
  let ana = Array.from({ length: satir }, () => bosSatir()), ikinci = null, buf = ana;
  let x = 0, y = 0, st = DUZ, sar = false, ust = 0, alt = satir - 1, kayit = null, g0 = 'B', g1 = 'B', gl = 0;
  const kip = { imlec: true, uygImlec: false, kaydir: true, yapistir: false, ekle: false };
  const kirli = new Set(); let gecmis = [];      // kaydırılıp ekrandan çıkan satırlar, çizilmeyi bekliyor
  const kir = (a, b = a) => { for (let i = a; i <= b; i++) kirli.add(i); };
  const silStil = () => (st.bg == null ? DUZ : stil(null, st.bg, 0));
  const sinirla = () => { x = Math.max(0, Math.min(e.sutun - 1, x)); y = Math.max(0, Math.min(e.satir - 1, y)); };
  function yukari(n = 1, a = ust, b = alt, sakla = true) {
    for (let i = 0; i < n; i++) { const s = buf.splice(a, 1)[0]; if (sakla && a === 0 && buf === ana) gecmis.push(s); buf.splice(b, 0, bosSatir(silStil())); }
    kir(a, b);
  }
  function asagi(n = 1, a = ust, b = alt) { for (let i = 0; i < n; i++) { buf.splice(b, 1); buf.splice(a, 0, bosSatir(silStil())); } kir(a, b); }
  const altSatir = () => { if (y === alt) yukari(); else if (y < e.satir - 1) { y++; } };
  function koy(ch) {
    if (BIRLESEN.test(ch)) { const px = sar ? x : x - 1; if (px >= 0) { const c = buf[y][px][0] === '' && px > 0 ? buf[y][px - 1] : buf[y][px]; c[0] += ch; kir(y); } return; }
    if ((gl ? g1 : g0) === '0' && CIZGI[ch]) ch = CIZGI[ch];
    const w = GENIS.test(ch) ? 2 : 1;
    if (sar) { sar = false; if (kip.kaydir) { x = 0; altSatir(); } }
    if (w === 2 && x === e.sutun - 1) { buf[y][x] = bos(st); if (kip.kaydir) { x = 0; altSatir(); } }
    const r = buf[y];
    if (kip.ekle) { r.splice(x, 0, ...Array.from({ length: w }, () => bos(st))); r.length = e.sutun; }
    r[x] = [ch, st]; if (w === 2 && x + 1 < e.sutun) r[x + 1] = ['', st];
    kir(y); x += w;
    if (x >= e.sutun) { x = e.sutun - 1; sar = true; }
  }
  function satirSil(r, a, b) { const s = silStil(); for (let i = Math.max(0, a); i < Math.min(e.sutun, b); i++) buf[r][i] = bos(s); kir(r); }
  function ekranSil(n) {
    if (n === 0) { satirSil(y, x, e.sutun); for (let i = y + 1; i < e.satir; i++) satirSil(i, 0, e.sutun); }
    else if (n === 1) { satirSil(y, 0, x + 1); for (let i = 0; i < y; i++) satirSil(i, 0, e.sutun); }
    else { for (let i = 0; i < e.satir; i++) satirSil(i, 0, e.sutun); if (n === 3) e.gecmisSil = true; }
  }
  function ikinciEkran(ac) {
    if (ac === (buf !== ana)) return;
    if (ac) { kayit = { x, y, st }; ikinci = Array.from({ length: e.satir }, () => bosSatir()); buf = ikinci; }
    else { buf = ana; ikinci = null; if (kayit) ({ x, y, st } = kayit); }
    ust = 0; alt = e.satir - 1; sar = false; kir(0, e.satir - 1); e.ikinci = buf !== ana;
  }
  function sgr(p) {
    if (!p.length) p = ['0'];
    let { fg, bg, f } = st;
    for (let i = 0; i < p.length; i++) {
      const parca = p[i].split(':').map((v) => (v === '' ? 0 : Number(v))), n = parca[0];
      const genisRenk = () => {   // 38;5;n  38;2;r;g;b  38:2::r:g:b
        let k, d;
        if (parca.length > 1) { k = parca[1]; d = k === 5 ? [parca[2]] : parca.length >= 6 ? parca.slice(3, 6) : parca.slice(2, 5); }
        else { k = Number(p[i + 1]); d = k === 5 ? [Number(p[i + 2])] : [p[i + 2], p[i + 3], p[i + 4]].map(Number); i += k === 5 ? 2 : 4; }
        return k === 5 ? (d[0] >= 0 && d[0] < 256 ? d[0] : null) : d.every((v) => v >= 0 && v < 256) ? `rgb(${d.join(',')})` : null;
      };
      if (n === 0) { fg = bg = null; f = 0; }
      else if (n === 1) f |= B; else if (n === 2) f |= D; else if (n === 3) f |= I;
      else if (n === 4) f = parca.length > 1 && parca[1] === 0 ? f & ~U : f | U;
      else if (n === 7) f |= T; else if (n === 8) f |= G; else if (n === 9) f |= S;
      else if (n === 21) f |= U; else if (n === 22) f &= ~(B | D); else if (n === 23) f &= ~I; else if (n === 24) f &= ~U;
      else if (n === 27) f &= ~T; else if (n === 28) f &= ~G; else if (n === 29) f &= ~S;
      else if (n >= 30 && n <= 37) fg = n - 30; else if (n === 38) fg = genisRenk(); else if (n === 39) fg = null;
      else if (n >= 40 && n <= 47) bg = n - 40; else if (n === 48) bg = genisRenk(); else if (n === 49) bg = null;
      else if (n >= 90 && n <= 97) fg = n - 82; else if (n >= 100 && n <= 107) bg = n - 92;
      else if (n === 58) genisRenk();
    }
    st = stil(fg, bg, f);
  }
  function csi(on, p, son) {
    const s = p.length ? p.split(';') : [], n = (i, v = 1) => { const k = parseInt(s[i], 10); return Number.isNaN(k) || k === 0 ? v : k; };
    if (son !== 'm' && on !== '?') sar = false;
    if (on === '?') {
      if (son !== 'h' && son !== 'l') return;
      const a = son === 'h';
      for (const k of s.map(Number)) {
        if (k === 1) kip.uygImlec = a; else if (k === 7) kip.kaydir = a; else if (k === 25) kip.imlec = a, kir(y);
        else if (k === 2004) kip.yapistir = a; else if (k === 1049 || k === 1047 || k === 47) ikinciEkran(a);
      }
      return;
    }
    if (on === '>') { if (son === 'c') yanit?.('\x1b[>0;10;0c'); return; }
    if (on) return;
    const eski = y;
    switch (son) {
      case '@': { const r = buf[y]; r.splice(x, 0, ...Array.from({ length: Math.min(n(0), e.sutun - x) }, () => bos(silStil()))); r.length = e.sutun; kir(y); break; }
      case 'A': y = Math.max(y >= ust ? ust : 0, y - n(0)); break;
      case 'B': case 'e': y = Math.min(y <= alt ? alt : e.satir - 1, y + n(0)); break;
      case 'C': case 'a': x = Math.min(e.sutun - 1, x + n(0)); break;
      case 'D': x = Math.max(0, x - n(0)); break;
      case 'E': y = Math.min(alt, y + n(0)); x = 0; break;
      case 'F': y = Math.max(ust, y - n(0)); x = 0; break;
      case 'G': case '`': x = n(0) - 1; break;
      case 'd': y = n(0) - 1; break;
      case 'H': case 'f': y = n(0) - 1; x = n(1) - 1; break;
      case 'J': ekranSil(parseInt(s[0], 10) || 0); break;
      case 'K': { const k = parseInt(s[0], 10) || 0; satirSil(y, k === 0 ? x : 0, k === 1 ? x + 1 : e.sutun); break; }
      case 'L': if (y >= ust && y <= alt) asagi(n(0), y, alt); break;
      case 'M': if (y >= ust && y <= alt) yukari(n(0), y, alt, false); break;
      case 'P': { const r = buf[y]; r.splice(x, Math.min(n(0), e.sutun - x)); while (r.length < e.sutun) r.push(bos(silStil())); kir(y); break; }
      case 'X': satirSil(y, x, x + n(0)); break;
      case 'S': yukari(n(0)); break;
      case 'T': if (s.length <= 1) asagi(n(0)); break;
      case 'm': sgr(s); break;
      case 'r': ust = n(0) - 1; alt = Math.min(e.satir - 1, n(1, e.satir) - 1); if (ust >= alt) { ust = 0; alt = e.satir - 1; } x = 0; y = 0; break;
      case 's': kayit = { x, y, st }; break;
      case 'u': if (kayit) ({ x, y } = kayit); break;
      case 'h': case 'l': if (s.includes('4')) kip.ekle = son === 'h'; break;
      case 'n': if (s[0] === '6') yanit?.(`\x1b[${y + 1};${x + 1}R`); else if (s[0] === '5') yanit?.('\x1b[0n'); break;
      case 'c': yanit?.('\x1b[?62;22c'); break;
    }
    sinirla(); if (eski !== y) kir(eski); kir(y);
  }
  // ayrıştırıcı: dizi parçalara bölünüp gelebilir, hal korunur
  let hal = 0, on = '', prm = '', osc = '';   // 0 düz, 1 ESC, 2 CSI, 3 OSC, 4 OSC içinde ESC, 5 karakter kümesi, 6 DCS
  let kume = '';
  e.yaz = (metin) => {
    const eskiY = y;
    for (const ch of metin) {
      const k = ch.codePointAt(0);
      if (hal === 0) {
        if (k >= 32 && k !== 127) koy(ch);
        else if (k === 27) hal = 1;
        else if (k === 13) { x = 0; sar = false; }
        else if (k === 10 || k === 11 || k === 12) { sar = false; altSatir(); }
        else if (k === 8) { if (x > 0) x--; sar = false; }
        else if (k === 9) { x = Math.min(e.sutun - 1, (Math.floor(x / 8) + 1) * 8); }
        else if (k === 14) gl = 1; else if (k === 15) gl = 0;
      } else if (hal === 1) {
        hal = 0;
        if (ch === '[') { hal = 2; on = ''; prm = ''; }
        else if (ch === ']') { hal = 3; osc = ''; }
        else if (ch === 'P' || ch === '_' || ch === '^' || ch === 'X') hal = 6;
        else if ('()*+'.includes(ch)) { hal = 5; kume = ch; }
        else if (ch === '7') kayit = { x, y, st };
        else if (ch === '8') { if (kayit) ({ x, y, st } = kayit); sar = false; }
        else if (ch === 'M') { if (y === ust) asagi(); else if (y > 0) y--; }
        else if (ch === 'D') altSatir();
        else if (ch === 'E') { x = 0; altSatir(); }
        else if (ch === 'c') { ikinciEkran(false); st = DUZ; x = y = 0; ust = 0; alt = e.satir - 1; ekranSil(2); }
      } else if (hal === 2) {
        if (k >= 0x40 && k <= 0x7e) { hal = 0; csi(on, prm, ch); }
        else if ('?>=<!'.includes(ch) && !prm && !on) on = ch;
        else if (k >= 0x20 && k < 0x40) prm += ch;
        else if (k === 27) hal = 1;
        if (prm.length > 64) hal = 0;
      } else if (hal === 3) {
        if (k === 7) { hal = 0; oscBitti(); } else if (k === 27) hal = 4; else if (osc.length < 4096) osc += ch;
      } else if (hal === 4) { hal = 0; oscBitti(); if (ch !== '\\') e.yaz(ch); }
      else if (hal === 5) { hal = 0; if (kume === '(') g0 = ch; else if (kume === ')') g1 = ch; }
      else if (hal === 6) { if (k === 27) hal = 4, (osc = ''); else if (k === 7) hal = 0; }
    }
    if (eskiY !== y) kir(eskiY);
    kir(y);
  };
  function oscBitti() { const m = /^([02]);(.*)$/s.exec(osc); if (m) baslik?.(m[2]); osc = ''; }
  e.boyut = (c, r) => {
    if (c === e.sutun && r === e.satir) return;
    for (const b of [ana, ikinci]) {
      if (!b) continue;
      for (const s of b) { if (s.length > c) s.length = c; while (s.length < c) s.push(bos()); }
      e.sutun = c;
      while (b.length > r) { if (b === buf && y >= r) { const s = b.shift(); if (b === ana) gecmis.push(s); y--; } else b.pop(); }
      while (b.length < r) b.push(bosSatir());
    }
    e.sutun = c; e.satir = r; ust = 0; alt = r - 1; sar = false; sinirla(); kirli.clear(); kir(0, r - 1);
  };
  e.kip = kip;
  e.imlec = () => ({ x, y });
  e.satirlar = () => buf;
  e.kirli = kirli;
  e.gecmisAl = () => { const l = gecmis; gecmis = []; return l; };
  e.ikinci = false;
  return e;
}

// bir satırı HTML'e çevirir, sondaki boşluklar atılır
export function satirHtml(r, imlec = -1) {
  let son = r.length; while (son > 0 && son - 1 !== imlec && r[son - 1][0] === ' ' && r[son - 1][1] === DUZ) son--;
  let out = '', acik = null;
  for (let i = 0; i < son; i++) {
    const [ch, s] = r[i];
    if (i === imlec) { if (acik) out += '</span>'; acik = null; out += acilis(s).replace('<span', '<span class="imlec"') + (ch === '' || ch === ' ' ? ' ' : kac(ch)) + '</span>'; continue; }
    if (s !== acik) { if (acik) out += '</span>'; out += acilis(s); acik = s; }
    out += ch.length === 1 ? kac(ch) : ch.replace(/[&<>]/g, kac);
  }
  return out + (acik ? '</span>' : '');
}

// ---------- panel ----------
const SAKLA = 'clue.terminal';
const oku = () => { try { return JSON.parse(localStorage.getItem(SAKLA)) || {}; } catch { return {}; } };
const yaz = (o) => localStorage.setItem(SAKLA, JSON.stringify({ ...oku(), ...o }));
const ONCE = 'clue.terminal.id';   // sayfa yenilenince aynı kabuğa bağlanılır

export function terminalYap(kok, { klasor }) {
  let ekran = null, id = sessionStorage.getItem(ONCE), bitti = false, acik = false, cw = 7.5, lh = 16, cizIstek = 0, sutun = 80, satir = 24;
  const baslikYazi = h('span.tbaslik', 'Terminal');
  const gecmisEl = h('div.tgecmis'), satirEl = h('div.tsatirlar'), olc = h('span.tolc', 'MMMMMMMMMM');
  const govde = h('div.tgovde', { tabindex: '-1' }, gecmisEl, satirEl, olc);
  const giris = h('textarea.tgiris', { 'aria-label': 'Terminal', autocapitalize: 'off', autocomplete: 'off', spellcheck: false });
  const tutamac = h('div.ttutamac', { title: cevir('terminalResize') });
  doldur(kok, tutamac, h('div.tust', ikon('terminal'), baslikYazi, h('span.titici'),
    h('button', { title: cevir('terminalNew'), 'aria-label': cevir('terminalNew'), onclick: () => yeniden() }, ikon('arti')),
    h('button', { title: cevir('terminalHide'), 'aria-label': cevir('terminalHide'), onclick: () => goster(false) }, ikon('carpi'))), govde, giris);
  kok.style.height = (oku().boy || 260) + 'px';

  // ---------- sunucuya yazma: sıra korunur, bekleyenler birleştirilir ----------
  let giden = '', yolda = false;
  async function gonder(s) {
    if (bitti) { if (s.includes('\r')) yeniden(); return; }
    if (!id || !s) return;
    giden += s; if (yolda) return; yolda = true;
    while (giden) { const p = giden; giden = ''; try { const r = await api('terminal-yaz', { id, s: p }); if (!r.var) kapandi(null); } catch { break; } }
    yolda = false;
  }

  // ---------- çizim ----------
  const altta = () => govde.scrollHeight - govde.scrollTop - govde.clientHeight < lh;
  function ciz() {
    cizIstek = 0; if (!ekran) return;
    const dipte = altta();
    if (ekran.gecmisSil) { gecmisEl.textContent = ''; ekran.gecmisSil = false; }
    const yeni = ekran.gecmisAl();
    if (yeni.length) {
      const f = document.createDocumentFragment();
      for (const r of yeni) f.append(h('div', { html: satirHtml(r) || ' ' }));
      gecmisEl.append(f);
      while (gecmisEl.childElementCount > 5000) gecmisEl.firstChild.remove();
    }
    gecmisEl.hidden = ekran.ikinci;
    const l = ekran.satirlar(), { x, y } = ekran.imlec();
    while (satirEl.childElementCount < l.length) satirEl.append(h('div'));
    while (satirEl.childElementCount > l.length) satirEl.lastChild.remove();
    for (const i of ekran.kirli) if (l[i]) satirEl.children[i].innerHTML = satirHtml(l[i], i === y && ekran.kip.imlec && !bitti ? x : -1) || ' ';
    ekran.kirli.clear();
    if (dipte) govde.scrollTop = govde.scrollHeight;
  }
  const cizdir = () => { cizIstek ||= requestAnimationFrame(ciz); };
  function olcul() {
    const r = olc.getBoundingClientRect(); if (r.width) { cw = r.width / 10; lh = r.height; }
    const c = Math.max(20, Math.floor((govde.clientWidth - 16) / cw)), s = Math.max(4, Math.floor((govde.clientHeight - 8) / lh));
    return [c, s];
  }
  let boyZaman;
  function boyutla() {
    if (!acik || !govde.clientWidth) return;
    [sutun, satir] = olcul();
    if (ekran && (ekran.sutun !== sutun || ekran.satir !== satir)) {
      ekran.boyut(sutun, satir); cizdir();
      clearTimeout(boyZaman); boyZaman = setTimeout(() => id && !bitti && api('terminal-boyut', { id, sutun, satir }).catch(() => {}), 120);
    }
  }
  new ResizeObserver(boyutla).observe(govde);

  // ---------- oturum ----------
  // Sunucu yanıt verene kadar gelen parçalar bekletilir. Yanıttaki geçmiş n. parçaya kadarını içerir, sonrakiler yazılır.
  let bekleyen = null, sonN = 0;
  async function baglan(eski) {
    [sutun, satir] = olcul();
    ekran = ekranYap(sutun, satir, { yanit: (s) => gonder(s), baslik: (t) => { baslikYazi.textContent = t || 'Terminal'; } });
    gecmisEl.textContent = ''; satirEl.textContent = ''; bitti = false; id = null; bekleyen = [];
    try {
      const r = await api('terminal', { id: eski, alan: klasor(), sutun, satir });
      id = r.id; sonN = r.n; sessionStorage.setItem(ONCE, id); baslikYazi.textContent = r.kok || 'Terminal';
      if (r.gecmis) ekran.yaz(r.gecmis);
      const l = bekleyen; bekleyen = null;
      for (const o of l) isle(o);
    } catch (e) { bekleyen = null; bitti = true; ekran.yaz(`\x1b[31m${e.message}\x1b[0m\r\n`); }
    cizdir();
  }
  function isle(o) {
    if (o.id !== id) return;
    if (o.s && o.n > sonN) { sonN = o.n; ekran.yaz(o.s); cizdir(); }
    if (o.son != null) kapandi(o.son);
  }
  function kapandi(kod) {
    if (bitti) return; bitti = true; sessionStorage.removeItem(ONCE); id = null;
    ekran?.yaz(`\r\n\x1b[2m${cevir('terminalEnded', { code: kod ?? '-' })}\x1b[0m\r\n`); cizdir();
  }
  function yeniden() { if (id && !bitti) api('terminal-kapat', { id }).catch(() => {}); id = null; sessionStorage.removeItem(ONCE); baglan(null); giris.focus(); }

  // ---------- klavye ----------
  const TUS = { Enter: '\r', Backspace: '\x7f', Tab: '\t', Escape: '\x1b', Home: '\x1b[H', End: '\x1b[F', PageUp: '\x1b[5~', PageDown: '\x1b[6~', Delete: '\x1b[3~', Insert: '\x1b[2~',
    F1: '\x1bOP', F2: '\x1bOQ', F3: '\x1bOR', F4: '\x1bOS', F5: '\x1b[15~', F6: '\x1b[17~', F7: '\x1b[18~', F8: '\x1b[19~', F9: '\x1b[20~', F10: '\x1b[21~', F11: '\x1b[23~', F12: '\x1b[24~' };
  const OK = { ArrowUp: 'A', ArrowDown: 'B', ArrowRight: 'C', ArrowLeft: 'D' };
  // Seçim yapınca odak gövdede kalır. Basılan tuş giriş kutusuna aktarılır, harf de oraya düşer.
  govde.addEventListener('keydown', (e) => { if (!e.metaKey) { giris.focus({ preventScroll: true }); tus(e); } });
  giris.addEventListener('keydown', tus);
  function tus(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.metaKey) return;   // Cmd+C, Cmd+V ve menüler sistemde kalır
    let s = null;
    if (OK[e.key]) { const m = (e.shiftKey ? 1 : 0) + (e.altKey ? 2 : 0) + (e.ctrlKey ? 4 : 0); s = m ? (e.altKey && !e.shiftKey && !e.ctrlKey && 'CD'.includes(OK[e.key]) ? (OK[e.key] === 'C' ? '\x1bf' : '\x1bb') : `\x1b[1;${m + 1}${OK[e.key]}`) : (ekran?.kip.uygImlec ? '\x1bO' : '\x1b[') + OK[e.key]; }
    else if (e.key === 'Tab' && e.shiftKey) s = '\x1b[Z';
    else if (e.key === 'Backspace' && e.altKey) s = '\x17';
    else if (e.key === 'Enter' && e.shiftKey) s = '\x1b\r';
    else if (TUS[e.key]) s = TUS[e.key];
    else if (e.ctrlKey && !e.altKey && e.key.length === 1) {
      const c = e.key.toLowerCase().charCodeAt(0);
      if (c >= 97 && c <= 122) s = String.fromCharCode(c - 96);
      else s = { ' ': '\0', '@': '\0', '[': '\x1b', '\\': '\x1c', ']': '\x1d', '^': '\x1e', '_': '\x1f', '/': '\x1f', '?': '\x7f' }[e.key] ?? null;
    }
    if (s == null) return;   // yazılan harfler textarea'dan gelir: Türkçe klavye, ölü tuşlar ve IME böylece çalışır
    e.preventDefault(); e.stopPropagation();
    govde.scrollTop = govde.scrollHeight; gonder(s);
  }
  const harfler = () => { const v = giris.value; giris.value = ''; if (v) { govde.scrollTop = govde.scrollHeight; gonder(v.replace(/\n/g, '\r')); } };
  giris.addEventListener('input', (e) => { if (!e.isComposing) harfler(); });
  giris.addEventListener('compositionend', harfler);
  giris.addEventListener('paste', (e) => {
    e.preventDefault(); const t = e.clipboardData.getData('text/plain').replace(/\r?\n/g, '\r'); if (!t) return;
    gonder(ekran?.kip.yapistir ? `\x1b[200~${t.replace(/\x1b\[20[01]~/g, '')}\x1b[201~` : t);
  });
  govde.addEventListener('mouseup', () => { if (getSelection().isCollapsed) giris.focus({ preventScroll: true }); });
  giris.addEventListener('focus', () => kok.classList.add('odakta')); giris.addEventListener('blur', () => kok.classList.remove('odakta'));

  // ---------- boy ayarı ----------
  tutamac.addEventListener('pointerdown', (e) => {
    e.preventDefault(); tutamac.setPointerCapture(e.pointerId);
    const y0 = e.clientY, b0 = kok.offsetHeight;
    const oyna = (m) => { kok.style.height = Math.max(120, Math.min(innerHeight * .75, b0 + y0 - m.clientY)) + 'px'; };
    const birak = () => { tutamac.removeEventListener('pointermove', oyna); yaz({ boy: kok.offsetHeight }); };
    tutamac.addEventListener('pointermove', oyna); tutamac.addEventListener('pointerup', birak, { once: true });
  });

  function goster(v = !acik) {
    acik = v; kok.classList.toggle('kapali', !v); yaz({ acik: v });
    if (!v) return;
    requestAnimationFrame(() => { if (!ekran) baglan(id); else boyutla(); giris.focus({ preventScroll: true }); });
  }
  goster(!!oku().acik);
  return {
    goster, acikMi: () => acik,
    // sunucudan gelen { t: 'terminal', id, s | son }
    olay(o) { if (!ekran) return; if (bekleyen) bekleyen.push(o); else isle(o); },
  };
}
