// Ajan detay haritası: tek ajan, son 24 saatte dokunduğu her şey. Solda dosyalar, sağda komutlar, siteler ve uygulamalar, en sağda süzgeç ve ayrıntı paneli.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, ikon, eylemIkon, motorIkon } from './ortak.js';
import { stil } from './stiller/index.js';
import { stilKazan, gezginYap } from './stilli.js';
import { yerIkon, yerAdi } from './hareket.js';
import { kazandaki } from './canli.js';
import { motorAdi } from './devir.js';
const NS = 'http://www.w3.org/2000/svg';
const COK = 6, AKIS = 40;              // bir grupta görünen kutu, paneldeki son hareketler
const GRUPLAR = { md: ['dosya', 'dtMd'], kod: ['kod', 'dtCode'], diger: ['klasor', 'dtOther'], terminal: ['terminal', 'dtTerminal'], site: ['dunya', 'dtSites'], uygulama: ['bag', 'dtApps'] };
const SOL = ['md', 'kod', 'diger'], SAG = ['terminal', 'site', 'uygulama'];
const yerel = (v) => { try { if (v) localStorage.setItem('defter.detaySuz', JSON.stringify(v)); else return JSON.parse(localStorage.getItem('defter.detaySuz')); } catch {} return null; };
const gizli = new Set((yerel() || []).filter((x) => GRUPLAR[x]));   // kapatılan gruplar, açılışlar arasında kalır
const baska = [];                      // Clue'nun başlattığı Gemini ve ChatGPT işleri: Claude'un kayıtlarında yoktur, sayfa açıkken burada durur
let sahne = null;
const say = (n) => n.toLocaleString(LOKAL);
const saat = (z) => new Date(z).toLocaleTimeString(LOKAL, { hour: '2-digit', minute: '2-digit' });

export function detayOlay(o) {
  if (o.t === 'calisan') return sahne?.guncelle();   // Gemini veya ChatGPT başladı ya da bitti
  if (o.e === 'basla' && o.motor && o.d?.length) { baska.push({ alan: o.alan, id: o.id, z: Date.now(), d: o.d, ey: o.ey, ne: o.ne || '', motor: o.motor }); if (baska.length > 400) baska.shift(); }
  if (sahne?.alan === o.alan) sahne.olay(o);
}

export function detayHaritasi(tuval, ctx, alan) {
  const N = new Map(), olaylar = new Map(), suren = new Map(), oturumlar = new Set(), hepsi = new Set(), a = ctx.alan(alan);
  let acik = true, secili = null, bekle = false, kesik = false, hazir = false, sayac = 0;
  const kok = h('div.dtharita', { tabIndex: -1 }), panel = h('aside.dtpanel', { 'aria-label': cevir('dtPanel') });
  doldur(tuval, h('div.dt', kok, panel));

  function isle(o) {
    if (olaylar.has(o.id)) return; const e = { id: o.id, z: o.z, ne: o.ne || '', ey: o.ey || { ne: 'oku', arti: 0, eksi: 0 }, h: !!o.h, motor: o.motor || null };
    olaylar.set(o.id, e); e.k = o.d.map((d) => { const k = `${d.g}:${d.tur}:${d.ad}`; if (!N.has(k)) N.set(k, { ...d, k, no: ++sayac, olay: [] }); N.get(k).olay.push(e); return k; });
  }
  const son = (n) => n.olay.at(-1);
  const kisa = (n) => (n.tur === 'dosya' ? n.ad.split('/').at(-1) : yerAdi(n));
  const klasor = (n) => n.ad.split('/').slice(0, -1).join('/');
  const simge = (n) => (n.tur === 'dosya' ? (n.yol && ctx.dosya(n.yol) ? ctx.simge(n.yol, 'dosya') : ikon(GRUPLAR[n.g][0])) : n.tur === 'terminal' ? ikon('terminal') : yerIkon(n));
  const topla = (n) => n.olay.reduce((t, e) => { if (e.h) t.hata++; else { t[e.ey.ne]++; t.arti += e.ey.arti || 0; t.eksi += e.ey.eksi || 0; } return t; }, { oku: 0, yaz: 0, sil: 0, arti: 0, eksi: 0, hata: 0 });
  const fark = (t) => (t.arti || t.eksi) > 0 && h('span.dtfark', t.arti > 0 && h('span.arti', '+' + say(t.arti)), t.eksi > 0 && h('span.eksi', '−' + say(t.eksi)));
  // Dosyada ne yapıldığı, diğerlerinde Claude'un kendi kısa açıklaması yazar
  const yapilan = (e, n) => (e.h ? cevir('dtFailed') + (n.tur === 'dosya' || !e.ne ? '' : ': ' + e.ne) : n.tur === 'dosya' ? cevir({ oku: 'dtRead', yaz: 'dtWrote', sil: e.ey.eksi ? 'dtErasedLines' : 'dtErased' }[e.ey.ne]) : e.ne || cevir('dtUsed'));
  const yanan = () => new Set([...suren.values()].flatMap((s) => s.k));

  function kutu(n, y) {
    const t = topla(n), dosya = n.tur === 'dosya';
    const e = h('div.yer' + (y ? '.yanik' : '') + (n.k === secili ? '.secili' : ''), h('button', { 'aria-pressed': String(n.k === secili), title: dosya ? n.ad : '', onclick: () => sec(n.k) }, simge(n),
      h('span.t', h('b', kisa(n)), h('small', (dosya ? klasor(n) : son(n).ne) || saat(son(n).z))), dosya && fark(t), h('span.sy', say(n.olay.length))));
    if (y) { const ne = son(n).ey.ne; if (stil().gezgin) e.append(gezginYap(ne)); else if (dosya) e.append(h('span.dteylem', eylemIkon(ne))); }
    e.dataset.k = n.k; return e;
  }
  function grup(g, y) {
    const l = [...N.values()].filter((n) => n.g === g).sort((p, q) => q.no - p.no); if (!l.length || gizli.has(g)) return null;   // sıra sabit: çalışırken kutular yer değiştirmez
    const ac = hepsi.has(g), gor = l.filter((n, i) => ac || i < COK || y.has(n.k) || n.k === secili);
    return h('section.dtgrup', h('h3', ikon(GRUPLAR[g][0]), cevir(GRUPLAR[g][1]), h('span.adet', l.length)), gor.map((n) => kutu(n, y.has(n.k))),
      (ac ? l.length > COK : gor.length < l.length) && h('button.tdaha', { onclick: () => { ac ? hepsi.delete(g) : hepsi.add(g); ciz(); } }, ac ? cevir('showLess') : cevir('moreItems', { n: l.length - gor.length })));
  }
  function haritaCiz() {
    const kim = kazandaki(alan), kz = stilKazan(kim.m); kz.motor(kim.m, kim.l);
    const y = yanan(), calisiyor = oturumlar.size > 0 || y.size > 0 || kim.is.length > 0, simdi = y.size && N.get([...y].at(-1)), odak = kok.contains(document.activeElement) && document.activeElement.closest('.yer')?.dataset.k;
    if (!N.size) { doldur(kok, h('p.bos', cevir(hazir ? 'noActivity' : 'dtLoading'))); return; }
    const sol = SOL.map((g) => grup(g, y)), sag = SAG.map((g) => grup(g, y)), ajan = h('div.hub' + (calisiyor ? '.calisiyor' : ''), h('div.top', kz), stil().gezgin && gezginYap('bekliyor', kim.m), h('b', a.ad), h('div.huby', simdi ? kisa(simdi) : kim.is.length && !oturumlar.size ? cevir('nameWorking', { name: kim.is.map(motorAdi).join(' + ') }) : calisiyor ? cevir('thinking') : cevir('lastAt', { time: saat(Math.max(...[...olaylar.values()].map((e) => e.z))) })));
    ajan.dataset.motor = kim.m;
    doldur(kok, h('div.dtizgara', h('div.dtyan', sol), ajan, h('div.dtyan', sag), ![...sol, ...sag].some(Boolean) && h('p.bos.dthic', cevir('dtAllHidden'))));
    ipler(); if (odak) [...kok.querySelectorAll('.yer')].find((e) => e.dataset.k === odak)?.firstChild.focus({ preventScroll: true });
  }
  function ipler() {
    const s = kok.querySelector('.dtizgara'); if (!s) return; s.querySelector(':scope>svg')?.remove();
    const r = s.getBoundingClientRect(), t = s.querySelector('.top').getBoundingClientRect(), g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'hip'); g.setAttribute('aria-hidden', 'true');
    for (const y of s.querySelectorAll('.yer')) {
      const b = y.firstChild.getBoundingClientRect(), sag = b.left > t.left, x1 = (sag ? t.right - 14 : t.left + 14) - r.left, y1 = t.top + t.height / 2 - r.top, x2 = (sag ? b.left : b.right) - r.left, y2 = b.top + b.height / 2 - r.top, o = (x1 + x2) / 2;
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x1} ${y1}C${o} ${y1} ${o} ${y2} ${x2} ${y2}`); p.setAttribute('class', y.classList.contains('yanik') ? 'yanik' : y.classList.contains('secili') ? 'secili' : ''); g.append(p);
    }
    s.prepend(g);
  }

  const sayilar = (l) => h('dl.dtsayi', l.filter(([, n]) => n).map(([t, n]) => h('div', h('dt', cevir(t)), h('dd', typeof n === 'number' ? say(n) : n))));
  const satir = (e, n, kutulu) => h('li' + (e.h ? '.dthata' : ''), h('time', saat(e.z)), n.tur === 'dosya' && !e.h ? eylemIkon(e.ey.ne) : ikon(e.h ? 'carpi' : GRUPLAR[n.g][0]),
    h('span', e.motor && motorIkon(e.motor), kutulu ? h('button', { onclick: () => sec(n.k), title: n.ad }, h('b', kisa(n)), ' ') : null, h('span', yapilan(e, n))), !e.h && n.tur === 'dosya' && fark(e.ey));
  const toplam = () => {
    const l = [...N.values()], d = l.filter((n) => n.tur === 'dosya').map((n) => [n, topla(n)]), t = d.reduce((x, [, y]) => ({ arti: x.arti + y.arti, eksi: x.eksi + y.eksi }), { arti: 0, eksi: 0 }), komut = new Set(l.filter((n) => n.tur === 'terminal').flatMap((n) => n.olay)).size;
    return sayilar([['dtFilesRead', d.filter(([, x]) => x.oku).length], ['dtFilesChanged', d.filter(([, x]) => x.yaz + x.sil).length], ['dtLines', fark(t)], ['dtCommands', komut]]);
  };
  function panelCiz() {
    const kay = panel.scrollTop, n = secili && N.get(secili), odak = panel.contains(document.activeElement) && document.activeElement.dataset.g;
    const suz = h('div.dtsuz', { role: 'group', 'aria-label': cevir('dtShow') }, Object.entries(GRUPLAR).map(([g, [i, t]]) => {
      const b = h('button', { 'aria-pressed': String(!gizli.has(g)), onclick: () => { gizli.has(g) ? gizli.delete(g) : gizli.add(g); if (n && gizli.has(n.g)) secili = null; yerel([...gizli]); ciz(); } }, ikon(i), h('span', cevir(t)), h('span.sy', say([...N.values()].filter((x) => x.g === g).length)), ikon('tik', 'tk'));
      b.dataset.g = g; return b;
    }));
    const tek = h('div.dttek', h('button', { onclick: () => { gizli.clear(); yerel([]); ciz(); } }, cevir('dtAll')), h('button', { onclick: () => yalniz('md') }, cevir('dtOnlyMd')), h('button', { onclick: () => yalniz('kod') }, cevir('dtOnlyCode')));
    let ic;
    if (n) {
      const t = topla(n), l = [...n.olay].reverse();
      ic = [h('div.dtbas', simge(n), h('h3', kisa(n)), h('button.ikd', { title: cevir('close'), 'aria-label': cevir('close'), onclick: () => sec(n.k) }, ikon('carpi'))), n.tur === 'dosya' && h('p.dtyol', n.ad),
        n.yol && ctx.dosya(n.yol) && h('button.dugme', { onclick: () => ctx.ac(n.yol) }, ikon('dosya'), cevir('rcOpenFile')),
        n.tur === 'dosya' ? sayilar([['dtTimesRead', t.oku], ['dtTimesWritten', t.yaz + t.sil], ['dtLines', fark(t)], ['dtTimesFailed', t.hata]]) : sayilar([['dtTimesUsed', n.olay.length], ['dtTimesFailed', t.hata]]),
        n.tur === 'terminal' && h('p.dtnot', cevir('dtCommandNote')), h('ol.dtakis', l.slice(0, 100).map((e) => satir(e, n))), l.length > 100 && h('p.dtnot', cevir('moreItems', { n: l.length - 100 }))];
    } else {
      const l = [...olaylar.values()].sort((p, q) => q.z - p.z).flatMap((e) => e.k.map((k) => [e, N.get(k)])).filter(([, x]) => !gizli.has(x.g)).slice(0, AKIS);
      ic = [h('h3', cevir('dtSummary')), toplam(), h('h3', cevir('dtRecent')), l.length ? h('ol.dtakis', l.map(([e, x]) => satir(e, x, true))) : h('p.dtnot', cevir('dtNothing'))];
    }
    doldur(panel, h('h3', cevir('dtShow')), suz, tek, h('div.dtayrinti', ic), kesik && h('p.dtnot', cevir('dtCut')));
    panel.scrollTop = kay; if (odak) panel.querySelector(`[data-g=${odak}]`)?.focus({ preventScroll: true });
  }
  const yalniz = (g) => { gizli.clear(); for (const x of Object.keys(GRUPLAR)) if (x !== g) gizli.add(x); if (secili && N.get(secili).g !== g) secili = null; yerel([...gizli]); ciz(); };
  const sec = (k) => { secili = secili === k ? null : k; if (secili) gizli.delete(N.get(k).g); panel.scrollTop = 0; ciz(); };
  function simdiCiz() { if (!acik) return; const k = kok.scrollTop; haritaCiz(); kok.scrollTop = k; ipler(); panelCiz(); }
  function ciz() { if (bekle) return; bekle = true; setTimeout(() => { bekle = false; simdiCiz(); }, 40); }

  function olay(o) {
    if (o.e === 'istek') oturumlar.add(o.oturum);
    else if (o.e === 'cevap') { oturumlar.delete(o.oturum); for (const [id, s] of suren) if (s.oturum === o.oturum) suren.delete(id); }
    else if (o.e === 'basla' && o.d?.length) { oturumlar.add(o.oturum); isle({ ...o, ne: o.motor ? o.ne : o.ac, z: Date.now() }); suren.set(o.id, { oturum: o.oturum, k: olaylar.get(o.id).k, z: Date.now() }); }
    else if (o.e === 'bitir') { const e = olaylar.get(o.id), s = suren.get(o.id); if (e && o.h) e.h = true; if (s) setTimeout(() => { suren.delete(o.id); ciz(); }, Math.max(0, 1500 - (Date.now() - s.z))); }
    else if (o.e === 'yer' && olaylar.has(o.id)) {   // sitesi sonradan öğrenildi
      const e = olaylar.get(o.id); for (const k of e.k) { const n = N.get(k); n.olay = n.olay.filter((x) => x !== e); if (!n.olay.length) { N.delete(k); if (secili === k) secili = null; } }
      olaylar.delete(o.id); isle({ ...e, d: o.d }); const s = suren.get(o.id); if (s) s.k = olaylar.get(o.id).k;
    } else return;
    ciz();
  }
  const boyut = new ResizeObserver(ipler); boyut.observe(kok);
  let kare = 0; kok.addEventListener('scroll', () => { kare ||= requestAnimationFrame(() => { kare = 0; ipler(); }); }, { passive: true });   // ajan ekranda kalır, ipler ona uzanır
  const z = setInterval(() => { const t = Date.now(); for (const [id, s] of suren) if (t - s.z > 6e5) { suren.delete(id); oturumlar.delete(s.oturum); } ciz(); }, 30000);
  sahne = { alan, olay, guncelle: ciz }; simdiCiz();
  api('detay?a=' + encodeURIComponent(alan)).then((r) => {
    if (!acik) return; const canli = [...olaylar.values()].map((e) => ({ ...e, d: e.k.map((k) => N.get(k)) })); N.clear(); olaylar.clear(); sayac = 0;   // yüklenirken gelenler geçmişin arkasına eklenir
    kesik = r.kesik; for (const e of [...r.liste, ...baska.filter((x) => x.alan === alan)].sort((p, q) => p.z - q.z)) isle(e);
    [...N.values()].sort((p, q) => son(p).z - son(q).z).forEach((n, i) => { n.no = i; }); sayac = N.size;   // en son dokunulan üstte açılır
    for (const e of canli) isle({ ...e, d: e.d.map(({ g, tur, ad, yol }) => ({ g, tur, ad, yol })) });
    for (const [id, s] of suren) if (olaylar.has(id)) s.k = olaylar.get(id).k;
    hazir = true; simdiCiz();
  }).catch((e) => { if (acik) doldur(kok, h('p.hata', e.message)); });
  return { guncelle: ciz, kapat: () => { acik = false; clearInterval(z); boyut.disconnect(); if (sahne?.alan === alan) sahne = null; } };
}
