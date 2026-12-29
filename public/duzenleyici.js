// Blok düzenleyici: sayfa okunur hâlde durur, tıklanan blok kendi ham satırlarına açılır.
// Dokunulmayan bloğun tek karakteri bile değişmez.
import { cevir, LOKAL } from './dil.js';
import { h, marked, mdUret } from './ortak.js';

const KOMUTLAR = [
  [cevir('blockHeading'), '## '], [cevir('blockSubheading'), '### '], [cevir('blockBullets'), '- '], [cevir('blockNumbers'), '1. '], [cevir('blockTodo'), '- [ ] '],
  [cevir('blockQuote'), '> '], [cevir('blockTable'), cevir('blockTableText')], [cevir('blockCode'), '```\n\n```'], [cevir('blockLine'), '---'],
];

export function bol(metin) {
  const bloklar = [];
  const on = /^---\n[\s\S]*?\n---(?:\n+|$)/.exec(metin);
  if (on) { bloklar.push({ raw: on[0], tur: 'on' }); metin = metin.slice(on[0].length); }
  const t = marked.lexer(metin);
  if (t.map((x) => x.raw).join('') !== metin) return null; // ayrıştırıcı metni birebir vermiyorsa ham düzenleme
  for (const x of t) {
    if (x.type === 'space' && bloklar.length) bloklar.at(-1).raw += x.raw;
    else bloklar.push({ raw: x.raw, tur: x.type, token: x, links: t.links });
  }
  return bloklar;
}

export function duzenleyici({ kap, metin, dosya, bagBul, dosyaSec, kaydet, ac }) {
  let B = bol(metin), acikKutu = null, zaman;
  const topla = () => B.map((b) => b.raw).join('');

  function blokCiz(b, i) {
    const e = h('div.blok', { tabIndex: 0 });
    if (b.tur === 'on') {
      const s = b.raw.trim().split('\n').slice(1, -1).map((x) => /^\s*([\w-]+):\s*(.*)$/.exec(x)).filter(Boolean);
      e.append(h('div.on', s.map((m) => [h('b', m[1]), h('span', m[2])])));
    } else {
      const l = [b.token]; l.links = b.links;
      e.append(h('div.md', { html: mdUret(l, bagBul, dosya) }));
    }
    e.append(h('button.arti', { title: cevir('addBlockBelow'), 'aria-label': cevir('addBlockBelow'), onclick: (o) => { o.stopPropagation(); yeni(i); } }, '+'));
    e.addEventListener('click', (o) => {
      const a = o.target.closest('.bag');
      if (a) return ac(a.dataset.p);
      if (o.target.closest('a')) return;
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
    acikKutu = null;
    kap.replaceChildren(...B.map(blokCiz), h('div.bosluk', { onclick: () => yeni(B.length - 1) }, B.length ? '' : cevir('clickToWrite')));
  }
  function isaretle(i, n) {
    let k = -1;
    B[i].raw = B[i].raw.replace(/^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\])/gm, (m, a, x, c) => (++k === n ? a + (x === ' ' ? 'x' : ' ') + c : m));
    B = bol(topla()); ciz(); kaydet(topla());
  }
  function yeni(i) {
    if (B[i]) B[i].raw = B[i].raw.replace(/\n*$/, '\n\n');
    B.splice(i + 1, 0, { raw: '', tur: 'yeni' });
    duzenle(i + 1);
  }
  function duzenle(i, imlec) {
    ciz();
    const b = B[i], kuyruk = /\n*$/.exec(b.raw)[0];
    const kutu = h('textarea.yazi', { value: b.raw.slice(0, b.raw.length - kuyruk.length), spellcheck: false, 'aria-label': cevir('blockText') });
    const sar = h('div', { style: 'position:relative' }, kutu);
    kap.children[i].replaceWith(sar);
    acikKutu = kutu;
    const boy = () => { kutu.style.height = 'auto'; kutu.style.height = kutu.scrollHeight + 'px'; };
    let bitti = false, liste = null;
    const isle = () => { b.raw = kutu.value ? kutu.value + (kuyruk || (i < B.length - 1 ? '\n\n' : '\n')) : ''; };
    const bitir = (sonra) => {
      if (bitti) return; bitti = true; clearTimeout(zaman); isle();
      const m = topla(); B = bol(m); ciz(); kaydet(m); sonra?.();
    };
    const kapat = () => { liste?.remove(); liste = null; };
    const goster = (ogeler, secildi) => {
      kapat(); if (!ogeler.length) return;
      liste = h('div.acilir', { style: `top:${kutu.offsetHeight + 6}px;left:0` }, ogeler.map(([ad, alt], n) => h('button' + (n ? '' : '.on_'), { onmousedown: (o) => { o.preventDefault(); secildi(n); } }, ad, alt && h('small', alt))));
      liste.sec = secildi; sar.append(liste);
    };
    const araya = (bas, metin, geri = 0) => { const s = kutu.selectionStart; kapat(); kutu.setRangeText(metin, bas, s, 'end'); kutu.selectionStart = kutu.selectionEnd -= geri; boy(); };
    kutu.addEventListener('input', () => {
      boy();
      const s = kutu.selectionStart, once = kutu.value.slice(0, s);
      const bagla = /\[\[([^\]\n]*)$/.exec(once), kom = /^\/(\S*)$/.exec(once);
      if (bagla) { const d = dosyaSec(bagla[1]).slice(0, 8); goster(d.map((x) => [x.ad, x.alt]), (n) => araya(s - bagla[0].length, '`' + d[n].ref + '`')); }
      else if (kom && once === kutu.value) { const k = KOMUTLAR.filter((x) => x[0].toLocaleLowerCase(LOKAL).includes(kom[1].toLocaleLowerCase(LOKAL))); goster(k, (n) => araya(0, k[n][1], k[n][0] === cevir('blockCode') ? 4 : 0)); liste?.querySelectorAll('small').forEach((x) => x.remove()); }
      else kapat();
      clearTimeout(zaman); zaman = setTimeout(() => { isle(); kaydet(topla()); }, 900);
    });
    kutu.addEventListener('keydown', (o) => {
      if (liste) {
        const l = [...liste.children], n = l.findIndex((x) => x.classList.contains('on_'));
        if (o.key === 'ArrowDown' || o.key === 'ArrowUp') { o.preventDefault(); l[n].classList.remove('on_'); const y = l[(n + (o.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]; y.classList.add('on_'); y.scrollIntoView({ block: 'nearest' }); return; }
        if (o.key === 'Enter' || o.key === 'Tab') { o.preventDefault(); liste.sec(n); return; }
        if (o.key === 'Escape') { o.stopPropagation(); kapat(); return; }
      }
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
    kutu.addEventListener('input', () => { boy(); clearTimeout(zaman); zaman = setTimeout(() => kaydet(kutu.value), 700); });
    kutu.addEventListener('blur', () => { clearTimeout(zaman); kaydet(kutu.value); });
    kap.replaceChildren(kutu); acikKutu = kutu; boy();
  }
  return {
    bloklu: !!B,
    goster(ham) { if (B) { metin = topla(); B = bol(metin); } ham || !B ? hamCiz() : ciz(); },
    // Verilen satırın bulunduğu paragrafı gösterir
    satiraGit(satir) {
      let n = 1; const i = B ? B.findIndex((b) => (n += b.raw.split('\n').length - 1) > satir) : -1, e = kap.children[i < 0 && B ? B.length - 1 : i];
      if (e && !acikKutu) { e.scrollIntoView({ block: 'center' }); e.classList.add('bulundu'); setTimeout(() => e.classList.remove('bulundu'), 2500); }
    },
    yazilyor: () => !!acikKutu && document.activeElement === acikKutu,
  };
}
