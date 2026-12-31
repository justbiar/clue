// Blok düzenleyici: sayfa okunur hâlde durur, tıklanan blok kendi ham satırlarına açılır.
// Dokunulmayan bloğun tek karakteri bile değişmez.
import { cevir, LOKAL } from './dil.js';
import { h, ikon, marked, mdUret, tost } from './ortak.js';

const KOMUTLAR = [
  ['blockHeading', '## '], ['blockSubheading', '### '], ['blockBullets', '- '], ['blockNumbers', '1. '], ['blockTodo', '- [ ] '],
  ['blockQuote', '> '], ['blockTable', null], ['blockCode', '```\n\n```'], ['blockLine', '---'],
];

function sar(kutu, isaret) {
  const a = kutu.selectionStart, b = kutu.selectionEnd, v = kutu.value, n = isaret.length;
  if (a !== b && a >= n && v.slice(a - n, a) === isaret && v.slice(b, b + n) === isaret) {
    kutu.setRangeText(v.slice(a, b), a - n, b + n, 'select');
  } else if (a !== b && b - a >= n * 2 && v.slice(a, a + n) === isaret && v.slice(b - n, b) === isaret) {
    kutu.setRangeText(v.slice(a + n, b - n), a, b, 'select');
  } else {
    kutu.setRangeText(isaret + v.slice(a, b) + isaret, a, b, 'end');
    kutu.selectionStart = a + n; kutu.selectionEnd = b + n;
  }
  kutu.dispatchEvent(new Event('input'));
}

function girinti(kutu, geri) {
  const a = kutu.selectionStart, b = kutu.selectionEnd, v = kutu.value;
  const bas = a > 0 ? v.lastIndexOf('\n', a - 1) + 1 : 0;
  const son = v.indexOf('\n', b);
  const bitis = son < 0 ? v.length : son;
  const satirlar = v.slice(bas, bitis).split('\n');
  let ilkFark = 0, topFark = 0;
  const yeni = satirlar.map((s, idx) => {
    if (geri) {
      const m = /^(?:  |\t| )/.exec(s);
      const k = m ? m[0].length : 0;
      if (idx === 0) ilkFark = -k;
      topFark -= k;
      return s.slice(k);
    }
    if (idx === 0) ilkFark = 2;
    topFark += 2;
    return '  ' + s;
  }).join('\n');
  kutu.setRangeText(yeni, bas, bitis, 'end');
  kutu.selectionStart = Math.max(bas, a + ilkFark);
  kutu.selectionEnd = Math.max(kutu.selectionStart, b + topFark);
  kutu.dispatchEvent(new Event('input'));
}

function bicimTus(kutu, o, yalnizListe) {
  const k = o.key.toLowerCase();
  if ((o.metaKey || o.ctrlKey) && !o.altKey && !o.shiftKey) {
    if (k === 'b') { o.preventDefault(); sar(kutu, '**'); return true; }
    if (k === 'i') { o.preventDefault(); sar(kutu, '*'); return true; }
    if (k === 'e') { o.preventDefault(); sar(kutu, '`'); return true; }
  }
  if (o.key === 'Tab' && !o.metaKey && !o.ctrlKey && !o.altKey) {
    const a = kutu.selectionStart, b = kutu.selectionEnd, v = kutu.value;
    const bas = a > 0 ? v.lastIndexOf('\n', a - 1) + 1 : 0;
    const son = v.indexOf('\n', a);
    const satir = v.slice(bas, son < 0 ? v.length : son);
    if (!yalnizListe || a !== b || /^\s*(?:[-*+]|\d+[.)])\s/.test(satir) || /^(?:```|~~~|\s{2})/.test(v)) {
      o.preventDefault(); girinti(kutu, o.shiftKey); return true;
    }
  }
  return false;
}

export function bol(metin) {
  const bloklar = [];
  const on = /^---\r?\n[\s\S]*?\r?\n---(?:(?:\r?\n)+|$)/.exec(metin);
  if (on) { bloklar.push({ raw: on[0], tur: 'on' }); metin = metin.slice(on[0].length); }
  const lf = metin.replace(/\r\n/g, '\n');
  if (lf.includes('\r')) return null;
  const t = marked.lexer(lf);
  if (t.map((x) => x.raw).join('') !== lf) return null; // ayrıştırıcı metni birebir vermiyorsa ham düzenleme
  let p = 0;
  for (const x of t) {
    let q = p;
    for (let i = 0; i < x.raw.length; i++) q += x.raw[i] === '\n' && metin[q] === '\r' ? 2 : 1;
    const raw = metin.slice(p, q); p = q;
    if (x.type === 'space' && bloklar.length) bloklar.at(-1).raw += raw;
    else bloklar.push({ raw, tur: x.type, token: x, links: t.links });
  }
  return bloklar;
}

export function duzenleyici({ kap, metin, dosya, bagBul, dosyaSec, kaydet, ac }) {
  let B = bol(metin), acikKutu = null, zaman, kaydetTetik = null;
  const topla = () => B.map((b) => b.raw).join('');

  function blokCiz(b, i) {
    const e = h('div.blok', { tabIndex: 0 });
    e.dataset.tur = b.tur;
    if (b.tur === 'on') {
      const s = b.raw.trim().split(/\r?\n/).slice(1, -1).map((x) => /^\s*([\w-]+):\s*(.*)$/.exec(x)).filter(Boolean);
      e.append(h('div.on', s.map((m) => [h('b', m[1]), h('span', m[2])])));
    } else {
      const l = [b.token]; l.links = b.links;
      e.append(h('div.md', { html: mdUret(l, bagBul, dosya) }));
    }
    e.append(h('button.arti', { title: cevir('addBlockBelow'), 'aria-label': cevir('addBlockBelow'), onclick: (o) => { o.stopPropagation(); yeni(i); } }, '+'));
    if (b.tur === 'code') {
      let kopyaZaman = 0;
      const kopyaDugme = h('button.kodkopya', { title: cevir('copyCode'), 'aria-label': cevir('copyCode'), onclick: (o) => { o.stopPropagation(); navigator.clipboard?.writeText(b.token.text || '').then(() => { clearTimeout(kopyaZaman); kopyaDugme.dataset.kopyalandi = '1'; kopyaDugme.replaceChildren(ikon('tik')); kopyaZaman = setTimeout(() => { delete kopyaDugme.dataset.kopyalandi; kopyaDugme.replaceChildren(ikon('kopyala')); }, 1400); tost(cevir('codeCopied')); }).catch(() => {}); } }, ikon('kopyala'));
      e.append(kopyaDugme);
    }
    e.addEventListener('click', (o) => {
      const a = o.target.closest('.bag');
      if (a) return ac(a.dataset.p);
      if (o.target.closest('a,button')) return;
      if (o.target.type === 'checkbox') return isaretle(i, [...e.querySelectorAll('input[type=checkbox]')].indexOf(o.target));
      if (!getSelection().isCollapsed) return;
      duzenle(i);
    });
    e.addEventListener('keydown', (o) => {
      if (o.key !== 'Enter' || o.target.closest('button,input')) return;
      o.preventDefault(); const a = o.target.closest('.bag'); a ? ac(a.dataset.p) : duzenle(i);
    });
    return e;
  }
  function ciz() {
    acikKutu = null; kaydetTetik = null;
    kap.replaceChildren(...B.map(blokCiz), h('div.bosluk', { onclick: () => yeni(B.length - 1) }, B.length ? '' : cevir('clickToWrite')));
  }
  function isaretle(i, n) {
    let k = -1;
    B[i].raw = B[i].raw.replace(/^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\])/gm, (m, a, x, c) => (++k === n ? a + (x === ' ' ? 'x' : ' ') + c : m));
    B = bol(topla()); ciz(); kaydet(topla());
  }
  function yeni(i) {
    if (B[i]) { const s = B[i].raw.includes('\r\n') ? '\r\n' : '\n'; B[i].raw = B[i].raw.replace(/(?:\r?\n)*$/, s + s); }
    B.splice(i + 1, 0, { raw: '', tur: 'yeni' });
    duzenle(i + 1);
  }
  function duzenle(i, imlec) {
    ciz();
    const b = B[i], kuyruk = /(?:\r?\n)*$/.exec(b.raw)[0];
    const kutu = h('textarea.yazi', { value: b.raw.slice(0, b.raw.length - kuyruk.length), spellcheck: false, 'aria-label': cevir('blockText') });
    const sar = h('div.rb-duzenle', { style: 'position:relative' }, kutu);
    kap.children[i].replaceWith(sar);
    acikKutu = kutu;
    const boy = () => { kutu.style.height = 'auto'; kutu.style.height = kutu.scrollHeight + 'px'; };
    let bitti = false, liste = null;
    const isle = () => { b.raw = kutu.value ? kutu.value + (kuyruk || (i < B.length - 1 ? '\n\n' : '\n')) : ''; };
    kaydetTetik = () => { clearTimeout(zaman); isle(); kaydet(topla()); };
    const bitir = (sonra) => {
      if (bitti) return; bitti = true; clearTimeout(zaman); kaydetTetik = null; isle();
      const m = topla(); B = bol(m); ciz(); kaydet(m); sonra?.();
    };
    const kapat = () => { liste?.remove(); liste = null; };
    const goster = (ogeler, secildi) => {
      kapat(); if (!ogeler.length) return;
      liste = h('div.acilir.rb-in', { role: 'listbox', style: `top:${kutu.offsetHeight + 6}px;left:0;--rb-gecikme:0ms` }, ogeler.map(([ad, alt], n) => h('button' + (n ? '' : '.on_'), { role: 'option', 'aria-selected': String(n === 0), onmousedown: (o) => { o.preventDefault(); secildi(n); } }, ad, alt && h('small', alt))));
      liste.sec = secildi; sar.append(liste);
    };
    const araya = (bas, metin, geri = 0) => { const s = kutu.selectionStart; kapat(); kutu.setRangeText(metin, bas, s, 'end'); kutu.selectionStart = kutu.selectionEnd -= geri; boy(); };
    kutu.addEventListener('input', () => {
      boy();
      const s = kutu.selectionStart, once = kutu.value.slice(0, s);
      const bagla = /\[\[([^\]\n]*)$/.exec(once), kom = /^\/(\S*)$/.exec(once);
      if (bagla) { const d = dosyaSec(bagla[1]).slice(0, 8); goster(d.map((x) => [x.ad, x.alt]), (n) => araya(s - bagla[0].length, '`' + d[n].ref + '`')); }
      else if (kom && once === kutu.value) {
        const q = kom[1].toLocaleLowerCase(LOKAL);
        const k = KOMUTLAR.map(([id, m]) => ({ id, ad: cevir(id), metin: m ?? cevir('blockTableText') })).filter((x) => x.ad.toLocaleLowerCase(LOKAL).includes(q));
        goster(k.map((x) => [x.ad]), (n) => araya(0, k[n].metin, k[n].id === 'blockCode' ? 4 : 0));
      }
      else kapat();
      clearTimeout(zaman); zaman = setTimeout(() => { isle(); kaydet(topla()); }, 900);
    });
    kutu.addEventListener('keydown', (o) => {
      if (liste) {
        const l = [...liste.children], n = l.findIndex((x) => x.classList.contains('on_'));
        if (o.key === 'ArrowDown' || o.key === 'ArrowUp') { o.preventDefault(); l[n].classList.remove('on_'); l[n].setAttribute('aria-selected', 'false'); const y = l[(n + (o.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]; y.classList.add('on_'); y.setAttribute('aria-selected', 'true'); y.scrollIntoView({ block: 'nearest' }); return; }
        if (o.key === 'Enter' || o.key === 'Tab') { o.preventDefault(); liste.sec(n); return; }
        if (o.key === 'Escape') { o.stopPropagation(); kapat(); return; }
      }
      if (bicimTus(kutu, o, true)) return;
      const s = kutu.selectionStart, bos = s === kutu.selectionEnd, v = kutu.value;
      if (o.key === 'Escape') { o.preventDefault(); bitir(); }
      else if (o.key === 'Enter' && (o.metaKey || o.ctrlKey)) { o.preventDefault(); bitir(() => yeni(Math.min(i, B.length - 1))); }
      else if (o.key === 'Enter' && !o.shiftKey && bos) {
        const satir = v.slice(v.lastIndexOf('\n', s - 1) + 1, s);
        const m = /^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s+)?/.exec(satir);
        if (m && satir === m[0] && s === v.length) { o.preventDefault(); kutu.value = v.slice(0, s - satir.length).replace(/\n$/, ''); bitir(() => yeni(Math.min(i, B.length - 1))); }
        else if (m) { o.preventDefault(); const no = /\d+/.exec(m[2]); kutu.setRangeText('\n' + m[1] + (no ? Number(no[0]) + 1 + m[2].slice(no[0].length) : m[2]) + m[3] + (m[4] ? '[ ] ' : ''), s, s, 'end'); boy(); kutu.dispatchEvent(new Event('input')); }
        else if (!/^(\||```|~~~|>|\s{4})/.test(v) && b.tur !== 'on' && s === v.length && v) { o.preventDefault(); bitir(() => yeni(Math.min(i, B.length - 1))); }
      }
      else if (o.key === 'Backspace' && !v && i > 0) { o.preventDefault(); bitir(() => duzenle(Math.min(i - 1, B.length - 1))); }
      else if (o.key === 'ArrowUp' && bos && !v.slice(0, s).includes('\n') && i > 0) { o.preventDefault(); bitir(() => duzenle(i - 1)); }
      else if (o.key === 'ArrowDown' && bos && !v.slice(s).includes('\n') && i < B.length - 1) { o.preventDefault(); bitir(() => duzenle(Math.min(i + 1, B.length - 1), 0)); }
    });
    kutu.addEventListener('blur', () => { kapat(); if (document.hasFocus()) bitir(); });
    kutu.focus(); boy();
    kutu.selectionStart = kutu.selectionEnd = imlec ?? kutu.value.length;
  }
  function hamCiz() {
    const kutu = h('textarea.yazi.tam', { value: metin, spellcheck: false, 'aria-label': cevir('fileRawText') });
    const boy = () => { kutu.style.height = 'auto'; kutu.style.height = kutu.scrollHeight + 'px'; };
    kaydetTetik = () => { clearTimeout(zaman); kaydet(kutu.value); };
    kutu.addEventListener('keydown', (o) => { bicimTus(kutu, o, false); });
    kutu.addEventListener('input', () => { boy(); clearTimeout(zaman); zaman = setTimeout(() => kaydet(kutu.value), 700); });
    kutu.addEventListener('blur', () => { clearTimeout(zaman); kaydet(kutu.value); });
    kap.replaceChildren(kutu); acikKutu = kutu; boy();
  }
  return {
    bloklu: !!B,
    goster(ham) { if (B) { metin = topla(); B = bol(metin); } ham || !B ? hamCiz() : ciz(); },
    kaydetSimdi() { kaydetTetik?.(); },
    basliklar() {
      const l = acikKutu?.classList.contains('tam') ? (bol(acikKutu.value) || []) : (B || bol(metin) || []);
      let n = 1;
      const out = [];
      for (const b of l) {
        if (b.tur === 'heading' && b.token.depth <= 3) out.push({ derinlik: b.token.depth, metin: b.token.text, satir: n });
        n += b.raw.split('\n').length - 1;
      }
      return out;
    },
    // Verilen satırın bulunduğu paragrafı gösterir
    satiraGit(satir) {
      if (acikKutu && acikKutu.classList.contains('tam')) {
        const satirlar = acikKutu.value.split('\n');
        const idx = Math.max(0, Math.min(satir - 1, satirlar.length - 1));
        const pos = satirlar.slice(0, idx).reduce((t, s) => t + s.length + 1, 0);
        acikKutu.focus(); acikKutu.setSelectionRange(pos, pos + satirlar[idx].length);
        acikKutu.scrollIntoView({ block: 'center' });
        return;
      }
      let n = 1; const i = B ? B.findIndex((b) => (n += b.raw.split('\n').length - 1) > satir) : -1, e = kap.children[i < 0 && B ? B.length - 1 : i];
      if (e && !acikKutu) { e.scrollIntoView({ block: 'center' }); e.classList.add('bulundu', 'rb-glow'); setTimeout(() => e.classList.remove('bulundu', 'rb-glow'), 2500); }
    },
    yazilyor: () => !!acikKutu && document.activeElement === acikKutu,
  };
}
