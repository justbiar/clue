import { cevir, LOKAL, DILLER, SECILI, DIL, MAC, dilSec, dilAdi } from './dil.js';
import { $, h, doldur, api, tost, dene, ikon, motorIkon, fark, ANAHTAR, ISTEMCI, isikBagla, kademeVer, sayiSay, sekmeHapKur, durumNokta, bosDurum, hareketAz } from './ortak.js';
import { duzenleyici } from './duzenleyici.js';
import { haritaCiz } from './harita.js';
import { canliHarita, canliOlay, calisanOlay, motorVer, panelYerSifirla } from './canli.js';
import { stil } from './stiller/index.js';
import { ayarlarSayfasi } from './ayarlar.js';
import { hareketHaritasi, hareketOlay } from './hareket.js';
import { detayHaritasi, detayOlay } from './detay.js';
import { suruHaritasi, suruOlay } from './suru.js';
import { sinirGeldi, devirYenile, devirAc } from './devir.js';
import { sohbetYap, sohbetleriKaydet } from './sohbet.js';
import { simgeCiz, simgePenceresi } from './simge.js';
import { kullanimSayfasi } from './kullanim.js';
import { kurallarSayfasi } from './kurallar.js';
import { arkaplanSayfasi } from './arkaplan.js';
import { sohbetListesi, sohbetYenile, sohbetMenu } from './sohbetler.js';
import { terminalYap } from './terminal.js';

const yerel = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('defter.' + k)); localStorage.setItem('defter.' + k, JSON.stringify(v)); } catch { return null; } };
let D = null;                                  // sunucudan gelen durum
let yer = { sayfa: 'genel' };
const acikDallar = new Set(yerel('dallar') || []);
let acik = null;                               // { yol, ozet, metin, ed, ham }
const dosya = (p) => D.dosyalar.find((d) => d.yol === p);
const alan = (id) => D.alanlar.find((a) => a.id === id);
const ajanlar = () => D.alanlar.filter((a) => a.id !== 'genel');
const kisaAd = (d) => (d.hafiza ? cevir('memoryPrefix') : '') + d.rel;
const MOTORLAR = ['claude', 'gemini', 'codex'];
let seciliMotor = MOTORLAR.includes(yerel('motor')) ? yerel('motor') : 'claude';
const motorEtiket = (m) => (m === 'gemini' ? cevir('engineGemini') : m === 'codex' ? cevir('engineCodex') : cevir('engineClaude'));
const motorDurumu = (id, m = seciliMotor) => D.motorAjanlar?.[id]?.[m] || D.ajanlar[id] || {};
function motorSec(m, odakla = false) {
  if (!MOTORLAR.includes(m)) return;
  const odakta = odakla || Boolean(document.activeElement?.closest?.('.ajan-motorsec .motorsec'));
  if (seciliMotor === m) {
    if (odakta) $(`.ajan-motorsec .motorsec button[data-motor="${m}"]`, $('#ana'))?.focus({ preventScroll: true });
    return;
  }
  seciliMotor = m;
  yerel('motor', m);
  const k = $('#ana').scrollTop;
  ciz();
  $('#ana').scrollTop = k;
  if (odakta) $(`.ajan-motorsec .motorsec button[data-motor="${m}"]`, $('#ana'))?.focus({ preventScroll: true });
}
function motorSecici() {
  const kutu = h('div.motorsec', {
    role: 'group',
    'aria-label': cevir('engineSelectLabel'),
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dugmeler = [...e.currentTarget.querySelectorAll('button')];
      const aktif = dugmeler.indexOf(document.activeElement);
      const i = aktif >= 0 ? aktif : MOTORLAR.indexOf(seciliMotor);
      const hedef = e.key === 'ArrowRight' ? MOTORLAR[(i + 1) % MOTORLAR.length]
        : e.key === 'ArrowLeft' ? MOTORLAR[(i - 1 + MOTORLAR.length) % MOTORLAR.length]
        : e.key === 'Home' ? MOTORLAR[0]
        : e.key === 'End' ? MOTORLAR.at(-1) : null;
      if (!hedef) return;
      e.preventDefault();
      motorSec(hedef, true);
    },
  },
  MOTORLAR.map((m) => {
    const ad = motorEtiket(m), aktif = seciliMotor === m;
    return h('button', {
      type: 'button',
      'data-motor': m,
      tabIndex: aktif ? 0 : -1,
      'aria-pressed': String(aktif),
      title: cevir('engineRulesFor', { engine: ad }),
      'aria-label': ad,
      onclick: () => motorSec(m),
    }, motorIkon(m), h('span', ad));
  }));
  sayfaHaplar.push(sekmeHapKur(kutu));
  return kutu;
}
function motorRozetleri(id, yol, yalnizBastan = false, ikonYalniz = false) {
  if (!D.motorAjanlar?.[id]) return null;
  const rozetler = [];
  for (const m of MOTORLAR) {
    const st = motorDurumu(id, m)[yol]?.d;
    if (st !== 'bastan' && (yalnizBastan || (st !== 'yol' && st !== 'klasor'))) continue;
    const ad = motorEtiket(m);
    const acikla = st === 'bastan' ? cevir('readsFile', { engine: ad }) : `${ad} · ${cevir('onDemandTitle')}`;
    rozetler.push(h('i.motorrozet.' + (st === 'bastan' ? 'bastan' : 'yol'), {
      'data-motor': m,
      title: acikla,
      'aria-label': acikla,
      style: ikonYalniz ? 'padding:0 5px' : null,
    }, motorIkon(m), !ikonYalniz && ad));
  }
  return rozetler.length ? h('div.motorrozetler', yalnizBastan ? { style: 'margin-top:0' } : null, rozetler) : null;
}
function uyumBilgisi(id) {
  const u = D?.uyum?.[id];
  if (!u || id === 'genel') return { var: false, uyari: false, ortak: false, eksikDosyalar: [], eksikMotorlar: [], kopuk: false };
  const eksikDosyalar = Array.isArray(u.eksikDosyalar) ? u.eksikDosyalar : Array.isArray(u.eksik) ? u.eksik : [];
  const hamMotorlar = Array.isArray(u.eksikMotorlar) ? u.eksikMotorlar : [];
  const mSet = new Set(hamMotorlar.filter((m) => MOTORLAR.includes(m)));
  for (const f of eksikDosyalar) {
    if (/claude/i.test(f)) mSet.add('claude');
    if (/gemini/i.test(f)) mSet.add('gemini');
    if (/agents/i.test(f)) mSet.add('codex');
  }
  const eksikMotorlar = MOTORLAR.filter((m) => mSet.has(m));
  const kopuk = Boolean(
    u.kopuk === true
    || (Array.isArray(u.kopukMotorlar) && u.kopukMotorlar.length > 0)
    || u.durum === 'kopuk'
  );
  const uyari = u.uyari !== undefined ? Boolean(u.uyari) : (u.durum ? u.durum !== 'ortak' : (eksikDosyalar.length > 0 || eksikMotorlar.length > 0 || kopuk));
  const ortak = Boolean(u.durum === 'ortak' || u.ortak || (!uyari && u.ortakBagli && MOTORLAR.every((m) => u.ortakBagli[m])));
  return { var: true, uyari, ortak, eksikDosyalar, eksikMotorlar, kopuk };
}
let hizaliyor = false;
async function kuralHizala(id, kip) {
  if (hizaliyor) return;
  const odakta = Boolean(document.activeElement?.closest?.('.uyumkart'));
  hizaliyor = true;
  document.querySelectorAll('.uyumkart').forEach((el) => { if (el.dataset.alan === id) el.setAttribute('aria-busy', 'true'); });
  document.querySelectorAll('.uyumislem button').forEach((b) => { b.disabled = true; });
  try {
    await acik?.sira;
    await api('kural-hizala', { alan: id, kip });
    hizaliyor = false;
    await yenile();
    const kartEl = [...$('#ana').querySelectorAll('.uyumkart')].find((el) => el.dataset.alan === id);
    if (kartEl && !hareketAz() && typeof kartEl.animate === 'function') {
      kartEl.animate(
        [{ opacity: 0.72, transform: 'translateY(2px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    }
    if (odakta) {
      const hedef = kartEl?.querySelector('button:not(:disabled)') || $('.ajan-motorsec .motorsec button[aria-pressed="true"]', $('#ana'));
      hedef?.focus({ preventScroll: true });
    }
    tost(kip === 'ortak' ? cevir('ruleSyncDoneShared') : cevir('ruleSyncDoneSeparate'));
  } catch (e) {
    hizaliyor = false;
    if (D && yer.sayfa !== 'dosya') { const k = $('#ana').scrollTop; ciz(); $('#ana').scrollTop = k; }
    tost(e?.message || cevir('errRuleSync'));
  }
}
function uyumKarti(id, tamGoster = false) {
  const b = uyumBilgisi(id);
  if (!b.var) return null;
  const durumSeridi = (uyariMi) => h('span.motorrozetler', { style: 'margin:0 0 0 auto' },
    MOTORLAR.map((m) => {
      const eksikMi = uyariMi && b.eksikMotorlar.includes(m);
      const sinif = eksikMi ? 'pasif' : (uyariMi && b.kopuk ? 'yol' : 'bastan');
      return h('i.motorrozet.' + sinif, { 'data-motor': m, 'aria-hidden': 'true' }, motorIkon(m), motorEtiket(m));
    }));
  if (!b.uyari) {
    if (!tamGoster) {
      return b.ortak ? h('div.motorrozetler', { style: 'margin-top:0' },
        h('i.motorrozet.bastan', { title: cevir('ruleSyncAllGood') }, ikon('tik'), cevir('sharedViaAgents'))) : null;
    }
    return h('div.uyumkart.tamam', { role: 'status', 'data-alan': id },
      h('div.uyumbas', ikon('tik'), h('span', cevir('ruleSyncAllGood')), b.ortak && h('span.kayit', '· ' + cevir('sharedViaAgents')), durumSeridi(false)));
  }
  const dosyalar = b.eksikDosyalar.length
    ? b.eksikDosyalar
    : b.eksikMotorlar.map((m) => ({ claude: 'CLAUDE.md', gemini: 'GEMINI.md', codex: 'AGENTS.md' }[m])).filter(Boolean);
  const motorlar = (b.eksikMotorlar.length ? b.eksikMotorlar : MOTORLAR).map(motorEtiket).join(', ');
  // Genel bakışta her ajan için aynı büyük uyarı tekrar etmesin: tek satır ve sessiz düğmeler
  if (!tamGoster) {
    return h('div.uyumkart.ozet', { role: 'region', 'data-alan': id, 'aria-busy': String(hizaliyor), 'aria-label': `${alan(id)?.ad || id}: ${cevir('ruleSyncTitle')}` },
      h('div.uyumbas', ikon('ampul'), h('span', cevir('ruleSyncTitle'))),
      h('p.kayit', dosyalar.length ? cevir('ruleSyncMissing', { engines: motorlar, files: dosyalar.join(', ') }) : cevir('ruleSyncUnlinked')),
      h('div.uyumislem',
        h('button.dugme', { type: 'button', 'data-kip': 'ortak', disabled: hizaliyor, onclick: () => kuralHizala(id, 'ortak') }, ikon('bag'), cevir('ruleSyncConnect')),
        dosyalar.length > 0 && h('button.dugme.duz', { type: 'button', 'data-kip': 'ayri', disabled: hizaliyor, onclick: () => kuralHizala(id, 'ayri') }, cevir('ruleSyncSeparate'))));
  }
  return h('div.uyumkart', { role: 'region', 'data-alan': id, 'aria-busy': String(hizaliyor), 'aria-label': `${alan(id)?.ad || id}: ${cevir('ruleSyncTitle')}` },
    h('div.uyumbas', ikon('ampul'), h('span', cevir('ruleSyncTitle')), durumSeridi(true)),
    h('ul.uyumlist',
      h('li', cevir('ruleSyncDesc')),
      dosyalar.length > 0 && h('li', cevir('ruleSyncMissing', { engines: motorlar, files: dosyalar.join(', ') })),
      b.kopuk && h('li', cevir('ruleSyncUnlinked'))),
    h('div.uyumislem',
      h('button.dugme.ana', { type: 'button', 'data-kip': 'ortak', disabled: hizaliyor, onclick: () => kuralHizala(id, 'ortak') }, ikon('bag'), cevir('ruleSyncConnect')),
      h('button.dugme', { type: 'button', 'data-kip': 'ayri', disabled: hizaliyor || !dosyalar.length, onclick: () => kuralHizala(id, 'ayri') }, ikon('yeni'), cevir('ruleSyncSeparate'))));
}
const RENK = ['#e0793f', '#e5484d', '#7c5cfc', '#0a84d0', '#1f9d6b', '#c2459b', '#b8860b', '#4a6fa5'];
const simge = (k, varsayilan) => simgeCiz(D.simgeler[k], varsayilan);
// Birkaç ajan aynı kelimeyle başlıyorsa ("site ana", "site-blog") o kelime atlanır, harfler ayrışsın.
const basHarf = (ad) => { const [ilk, ...k] = ad.split(/[\s_-]+/), ayni = (x) => x.split(/[\s_-]+/)[0].toLowerCase() === ilk.toLowerCase(); return ((k.length && ajanlar().filter((a) => ayni(a.ad)).length > 1 ? k.join('') : ad) || ad).charAt(0).toLocaleUpperCase(LOKAL); };
const rozet = (id, boy = '') => (D.simgeler[alan(id).kok] ? h('span.rozet.ozel' + boy, { 'aria-hidden': 'true' }, simge(alan(id).kok)) : id === 'genel' ? h('span.rozet' + boy, { style: '--r:#6e6e78', 'aria-hidden': 'true' }, '∗') : h('span.rozet' + boy, { style: `--r:${RENK[ajanlar().findIndex((a) => a.id === id) % RENK.length]}`, 'aria-hidden': 'true' }, basHarf(alan(id).ad)));
if (new URLSearchParams(location.search).has('mac')) document.documentElement.classList.add('mac');

function simgeSec(k, ad) {
  const eski = D.simgeler[k] || null, koy = async (s) => { await api('simge', { k, s }); await yenile(); };
  simgePenceresi({ pencere, ad, simdiki: eski, hata: tost, ver: dene(async (s) => { await koy(s); tost(s ? cevir('iconChanged', { name: ad }) : cevir('iconRestored', { name: ad }), cevir('undo'), dene(() => koy(eski))); }) });
}
const sagTik = (k, ad) => (e) => { e.preventDefault(); e.stopPropagation(); simgeSec(k, ad); };
const simgeDugme = (k, ad, ic) => h('button.simdugme', { title: cevir('changeIcon'), 'aria-label': cevir('changeIconOf', { name: ad }), onclick: () => simgeSec(k, ad) }, ic);

// ---------- sürüm grupları: senaryo, senaryo-v2, senaryo-v3 ----------
function surumAyir(d) {
  const ad = d.rel.replace(/\.md$/, '');
  const m = /^(.*?)[-_](taslak[-_])?v?(\d+)$/i.exec(ad);
  if (!m || (!/[-_]v\d+$/i.test(ad) && !m[2])) return { kok: ad, no: 1 };
  return { kok: m[1], no: Number(m[3]) - (m[2] ? 1000 : 0) };
}
function surumle(liste) {
  const g = new Map();
  for (const d of liste) { const s = surumAyir(d); const k = (d.hafiza ? 'h:' : '') + s.kok; if (!g.has(k)) g.set(k, []); g.get(k).push([s.no, d]); }
  return [...g.values()].map((l) => l.sort((a, b) => b[0] - a[0]).map((x) => x[1]));
}

// ---------- yönlendirme ----------
function git(y, ekle = true) {
  if (y.g !== 'detay') detayDonus = null;
  yer = y;
  const s = '#' + new URLSearchParams(y);
  if (ekle && location.hash !== s) history.pushState(null, '', s);
  cekmece(false); ciz();
  const ana = $('#ana'); ana.scrollTop = 0; ana.classList.remove('gir'); void ana.offsetWidth; if (document.visibilityState === 'visible') { ana.classList.add('gir'); setTimeout(() => ana.classList.remove('gir'), 300); } // zamanlayıcı kaldırır: arka plandaki pencerede sayfa görünmez kalmasın
}
const ac = (p, satir) => (dosya(p) ? git({ sayfa: 'dosya', p, ...(Number.isInteger(satir) ? { satir } : {}) }) : tost(cevir('fileGone')));
function adrestenOku() {
  const y = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  if (!y.sayfa || (y.sayfa === 'dosya' && !dosya(y.p)) || (y.a && !alan(y.a)) || ((y.sayfa === 'kurallar' || y.g === 'detay') && (!y.a || y.a === 'genel'))) return { sayfa: 'genel' };
  return y;
}
window.addEventListener('popstate', () => { yer = adrestenOku(); if (yer.g !== 'detay') detayDonus = null; ciz(); });
let haritaHaplar = [];
let sayfaHaplar = [];
function ciz() {
  sahne?.kapat(); sahne = null;
  haritaHaplar.forEach((hp) => hp?.kapat()); haritaHaplar = [];
  sayfaHaplar.forEach((hp) => hp?.kapat()); sayfaHaplar = [];
  document.body.classList.toggle('canlisayfa', yer.sayfa === 'harita' && (!yer.g || yer.g === 'detay' || yer.g === 'suru'));
  if (yer.sayfa === 'dosya' && !dosya(yer.p)) yer = { sayfa: 'genel' };
  if (yer.sayfa !== 'dosya') acik = null;
  yanCiz(); sohbetUst(); cubukCiz();
  if (yer.sayfa === 'dosya') return dosyaSayfasi(yer.p);
  if (yer.sayfa === 'ajan') return ajanSayfasi(yer.a);
  if (yer.sayfa === 'harita') return haritaSayfasi(yer.a);
  if (yer.sayfa === 'kurallar') return kurallarSayfasi($('#ana'), alan(yer.a), { ac, dosya, rozet, git, yolAdi: (d) => (d.alan === yer.a ? '' : alan(d.alan).ad + ' / ') + kisaAd(d) });
  if (yer.sayfa === 'kullanim') return kullanimSayfasi($('#ana'), pencere, { hapKaydet: (hp) => sayfaHaplar.push(hp) });
  if (yer.sayfa === 'arkaplan') return arkaplanSayfasi($('#ana'), { sohbetAc: KOMUT.sohbet });
  if (yer.sayfa === 'ayarlar') return ayarlarSayfasi($('#ana'), { panelSifirla: panelYerSifirla, temaSecici, dilSecici, kisayolAc: KOMUT.kisayol, temaDegisti: cubukCiz, hapKaydet: (hp) => sayfaHaplar.push(hp) });
  genelSayfasi();
}
const suankiAjan = () => { if (yer.sayfa === 'dosya') { const a = dosya(yer.p)?.alan; if (a && a !== 'genel') return a; } else if (yer.a) return yer.a; return null; };

const modalAcik = () => Boolean($('dialog[open]:not([data-kapaniyor])'));

// ---------- araç çubuğu ve menüler: Mac penceresi window.defter(...) çağırır ----------
// Dar pencerede kenar çubuğu sayfanın üstüne açılan bir çekmecedir, geniş ekrandaki tercihe dokunmaz.
const DAR = matchMedia('(max-width:720px)');
const cekmece = (acik_) => {
  if (!DAR.matches) acik_ = false;
  if (document.body.classList.contains('yanac') === acik_) return;
  document.body.classList.toggle('yanac', acik_);
  const d = $('#cubuk button[aria-controls="yan"]'); d?.setAttribute('aria-expanded', String(acik_ || (!DAR.matches && !document.body.classList.contains('yansiz'))));
  if (acik_) $('#yan button')?.focus({ preventScroll: true }); else if ($('#yan').contains(document.activeElement)) d?.focus({ preventScroll: true });
};
DAR.addEventListener('change', () => { document.body.classList.remove('yanac'); if (D) cubukCiz(); });
addEventListener('pointerdown', (e) => { if (document.body.classList.contains('yanac') && !e.target.closest('#yan,#cubuk,dialog,.menu')) { e.preventDefault(); cekmece(false); } }, true);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('yanac') && !modalAcik()) { e.stopPropagation(); cekmece(false); } }, true);
const KOMUT = {
  yan: () => { if (DAR.matches) return cekmece(!document.body.classList.contains('yanac')); const k = document.body.classList.toggle('yansiz'); yerel('yansiz', k); $('#cubuk button[aria-controls="yan"]')?.setAttribute('aria-expanded', String(!k)); },
  geri: () => history.back(), ileri: () => history.forward(), ara: () => ara(), yeni: () => !modalAcik() && yeniDosya(),
  genel: () => git({ sayfa: 'genel' }), harita: () => { const a = suankiAjan() || ajanlar()[0]?.id; git({ sayfa: 'harita', ...(a ? { a } : {}) }); },
  sohbet: () => { if (document.body.classList.contains('canlisayfa')) return; const kapali = $('#sohbet').classList.contains('kapali'); sohbetAc(kapali); if (kapali) panel.odak(); },
  terminal: () => { terminal?.goster(); $('#cubuk button[aria-controls="terminal"]')?.setAttribute('aria-pressed', String(!$('#terminal').classList.contains('kapali'))); }, kisayol: () => !modalAcik() && kisayollar(),
};
let terminal = null;
window.defter = (ne) => { if (ne.startsWith('dil:')) return dilDegis(ne.slice(4)); if (D && KOMUT[ne]) KOMUT[ne](); };
function cubukCiz() {
  const canli = document.body.classList.contains('canlisayfa'), d = yer.sayfa === 'dosya' && dosya(yer.p);
  const baslik = d ? d.rel.split('/').at(-1).replace(/\.md$/, '') : ['ajan', 'kurallar'].includes(yer.sayfa) ? alan(yer.a).ad : yer.sayfa === 'harita' ? (yer.g === 'detay' ? alan(yer.a).ad : yer.g === 'suru' ? cevir('swarm') : yer.g === 'bilgisayar' ? cevir('computer') : yer.g === 'adim' ? cevir('stepByStep') : cevir('map')) : yer.sayfa === 'kullanim' ? cevir('usage') : yer.sayfa === 'ayarlar' ? cevir('settings') : yer.sayfa === 'arkaplan' ? cevir('background') : cevir('overview');
  const alt = d ? [alan(d.alan).ad, ...d.rel.split('/').slice(0, -1)].join(' / ') : yer.sayfa === 'ajan' ? cevir('whatItSees') : yer.sayfa === 'kurallar' ? cevir('rcCheck') : `${cevir('agentCount', { n: ajanlar().length })}, ${cevir('fileCount', { n: D.dosyalar.length })}`;
  document.title = baslik;
  window.webkit?.messageHandlers?.defter?.postMessage({ baslik, alt, dil: DIL, tema: window.tema.secili, sohbet: !canli });
  const sohbetAcik = !canli && !$('#sohbet').classList.contains('kapali');
  const terminalAcik = !$('#terminal').classList.contains('kapali');
  const b = (ne, ik, t, ek) => h('button' + (ne === 'yeni' ? '.itici' : ''), { type: 'button', title: t, 'aria-label': t, onclick: KOMUT[ne], ...ek }, ikon(ik));
  doldur($('#cubuk'),
    b('yan', 'yan', cevir('sidebar'), { 'aria-expanded': String(DAR.matches ? document.body.classList.contains('yanac') : !document.body.classList.contains('yansiz')), 'aria-controls': 'yan' }),
    b('geri', 'geri', cevir('back')),
    b('ileri', 'ok', cevir('forward')),
    h('b', baslik),
    alt && h('span.kayit.cubukalt', { style: 'margin-left:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, '· ' + alt),
    b('yeni', 'yeni', cevir('newFileShortcut')),
    b('ara', 'ara', cevir('searchShortcut')),
    b('terminal', 'terminal', cevir('terminalShortcut'), { 'aria-controls': 'terminal', 'aria-pressed': String(terminalAcik) }),
    b('sohbet', 'sohbet', cevir('askClaude'), { disabled: canli, 'aria-controls': 'sohbet', 'aria-pressed': String(sohbetAcik) }));
}

// ---------- güncelle düğmesi: Clue'nun kodu değişince yan menüde çıkar ----------
let yeniKod = false;
const surumBak = async () => { if (document.hidden || !D) return; const r = await api('surum').catch(() => null); if (r && r.yeni !== yeniKod) { yeniKod = r.yeni; yanCiz(); } };
// Sunucu yeniden başlayınca sayfa kendini yeniler, bkz. dinle()
const guncelle = dene(async () => { await acik?.sira; await sohbetleriKaydet(); await api('guncelle', {}); tost(cevir('updating')); });
setInterval(surumBak, 5000); addEventListener('focus', surumBak);

// ---------- yan menü ----------
let yanHap = null;
const YAN_TURLER = ['dosya', 'sohbet'];
function yanCiz() {
  yanHap?.kapat(); yanHap = null;
  const yan = $('#yan'), kay = yan.scrollTop;
  yan.setAttribute('aria-label', cevir(yanTur === 'sohbet' ? 'chats' : 'files'));
  const sat = (ik, ad, secili, onclick) => h('button.sat' + (secili ? '.secili' : ''), { type: 'button', title: ad, onclick, 'aria-current': secili ? 'page' : null }, ikon(ik), h('span.ad', ad));
  const dal = (anahtar, etiket, icerik, ek, sinif = '', on = null, yolu = null) => {
    const a = acikDallar.has(anahtar);
    return h('div' + sinif + (a ? '.acik' : ''), h('button.sat', { type: 'button', 'aria-expanded': String(a), title: yolu ? cevir('rightClickIcon') : (typeof etiket === 'string' ? etiket : null), oncontextmenu: yolu && sagTik(yolu, etiket), onclick: () => { a ? acikDallar.delete(anahtar) : acikDallar.add(anahtar); yerel('dallar', [...acikDallar]); yanCiz(); } }, ikon('ok', 'ok'), on, h('span.ad', etiket), ek), a && h('div.cocuk', icerik()));
  };
  const dosyaSat = (d, ajanId) => {
    const s = motorDurumu(ajanId, seciliMotor)?.[d.yol]?.d;
    return h('button.sat' + (yer.p === d.yol ? '.secili' : ''), { type: 'button', 'aria-current': yer.p === d.yol ? 'page' : null, title: `${d.baslik}\n${cevir('rightClickIcon')}`, oncontextmenu: sagTik(d.yol, d.rel.split('/').at(-1).replace(/\.md$/, '')), onclick: () => ac(d.yol) }, simge(d.yol, s === 'gizli' ? 'kapaligoz' : 'dosya'), h('span.ad' + (s === 'bastan' ? '.bastan-ad' : s === 'gizli' ? '.gizli-ad' : ''), d.rel.split('/').at(-1).replace(/\.md$/, '')));
  };
  const agac = (liste, on, ajanId, anahtar) => {
    const klasor = new Map(), burada = [];
    for (const d of liste) { const k = d.rel.slice(on.length).split('/'); if (k.length > 1) { if (!klasor.has(k[0])) klasor.set(k[0], []); klasor.get(k[0]).push(d); } else burada.push(d); }
    return [
      surumle(burada).map((g) => (g.length === 1 ? dosyaSat(g[0], ajanId) : [dosyaSat(g[0], ajanId), dal(`${anahtar}/${on}${g[0].rel}#s`, h('span.kisa', cevir('olderVersions', { n: g.length - 1 })), () => g.slice(1).map((d) => dosyaSat(d, ajanId)))])),
      [...klasor].sort(([a], [b]) => a.localeCompare(b, LOKAL)).map(([k, l]) => {
        let yolu = k; // tek çocuklu klasörleri tek satırda birleştir
        for (;;) { const p = on + yolu + '/'; const s = new Set(l.map((d) => d.rel.slice(p.length).split('/')).map((x) => (x.length > 1 ? x[0] : ''))); if (s.size === 1 && !s.has('')) yolu += '/' + [...s][0]; else break; }
        return dal(`${anahtar}/${on}${yolu}`, yolu, () => agac(l, on + yolu + '/', ajanId, anahtar), h('span.sayi', l.length), '', simge(`${alan(l[0].alan).kok}/${on}${yolu}`, 'klasor'), `${alan(l[0].alan).kok}/${on}${yolu}`);
      }),
    ];
  };
  const yanSekme = h('div.sekme.yansekme', {
    role: 'group',
    'aria-label': `${cevir('files')} / ${cevir('chats')}`,
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dugmeler = [...e.currentTarget.querySelectorAll('button[data-yan-tur]')];
      const aktif = dugmeler.indexOf(document.activeElement);
      const i = aktif >= 0 ? aktif : Math.max(0, YAN_TURLER.indexOf(yanTur));
      const hedef = e.key === 'ArrowRight' ? YAN_TURLER[(i + 1) % YAN_TURLER.length]
        : e.key === 'ArrowLeft' ? YAN_TURLER[(i - 1 + YAN_TURLER.length) % YAN_TURLER.length]
        : e.key === 'Home' ? YAN_TURLER[0]
        : e.key === 'End' ? YAN_TURLER.at(-1) : null;
      if (!hedef) return;
      e.preventDefault();
      turSec(hedef, true);
    },
  }, [['dosya', cevir('files')], ['sohbet', cevir('chats')]].map(([v, t]) => h('button', { type: 'button', 'data-yan-tur': v, tabIndex: yanTur === v ? 0 : -1, 'aria-pressed': String(yanTur === v), onclick: () => turSec(v) }, t)));
  const surudenDetay = yer.sayfa === 'harita' && yer.g === 'detay' && (detayDonus?.g === 'suru' || yer.donusG === 'suru');
  const ustu = h('div.ust',
      yeniKod && h('button.dugme.ana.guncelle', { type: 'button', title: cevir('updateHint'), onclick: guncelle }, ikon('yenile'), cevir('update')),
      sat('ev', cevir('overview'), yer.sayfa === 'genel', () => git({ sayfa: 'genel' })),
      sat('harita', cevir('map'), yer.sayfa === 'harita' && (!yer.g || (yer.g === 'detay' && !surudenDetay)), KOMUT.harita),
      sat('bilgisayar', cevir('computer'), yer.sayfa === 'harita' && yer.g === 'bilgisayar', () => { const a = suankiAjan() || ajanlar()[0]?.id; git({ sayfa: 'harita', ...(a ? { a } : {}), g: 'bilgisayar' }); }),
      sat('adim', cevir('stepByStep'), yer.sayfa === 'harita' && yer.g === 'adim', () => { const a = suankiAjan() || ajanlar()[0]?.id; git({ sayfa: 'harita', ...(a ? { a } : {}), g: 'adim' }); }),
      sat('hedef', cevir('swarm'), yer.sayfa === 'harita' && (yer.g === 'suru' || surudenDetay), () => { const a = suankiAjan() || ajanlar()[0]?.id; git({ sayfa: 'harita', ...(a ? { a } : {}), g: 'suru' }); }),
      h('div.yanayrac', { role: 'separator', style: 'height:.5px;background:var(--cizgi);margin:5px 8px' }),
      sat('grafik', cevir('usage'), yer.sayfa === 'kullanim', () => git({ sayfa: 'kullanim' })),
      sat('terminal', cevir('background'), yer.sayfa === 'arkaplan', () => git({ sayfa: 'arkaplan' })),
      sat('ayar', cevir('settings'), yer.sayfa === 'ayarlar', () => git({ sayfa: 'ayarlar' })),
    yanSekme);
  if (yanTur === 'sohbet') { doldur(yan, ustu, sohbetListesi(ctx)); yanHap = sekmeHapKur(yanSekme); yan.scrollTop = kay; return; }
  const odakli = document.activeElement?.classList.contains('sohara') && yan.contains(document.activeElement) ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
  const agacKutu = h('div.yanagac');
  const agacCiz = () => {
    const q = kucult(yanSuzgec.trim()).split(/\s+/).filter(Boolean);
    if (q.length) {
      const gruplar = D.alanlar.map((a) => {
        const eslesen = D.dosyalar.filter((d) => d.alan === a.id && q.every((w) => kucult(a.ad + ' ' + d.rel + ' ' + d.baslik).includes(w)));
        return eslesen.length ? [h('div.yanbas.suzbas', rozet(a.id), h('span.ad', a.ad), h('span.sayi', eslesen.length)), ...eslesen.map((d) => dosyaSat(d, a.id))] : null;
      }).filter(Boolean);
      doldur(agacKutu, gruplar.length ? gruplar : h('p.bos', { style: 'padding:6px 8px' }, cevir('noFileMatch')));
      return;
    }
    doldur(agacKutu,
      h('button.yanbas.katla', {
        type: 'button',
        id: 'yan-agents-toggle',
        'aria-expanded': String(!yanAjanKapali),
        'aria-controls': 'yan-agents-list',
        onclick: () => { yanAjanKapali = !yanAjanKapali; yerel('yanAjanKapali', yanAjanKapali); agacCiz(); $('#yan-agents-toggle')?.focus({ preventScroll: true }); },
      }, ikon('ok', 'ok'), h('span.ad', cevir('agents')), h('span.sayi', D.alanlar.length)),
      h('div.yanajanlar', { id: 'yan-agents-list', hidden: yanAjanKapali },
        !yanAjanKapali && D.alanlar.map((a) => {
          const l = D.dosyalar.filter((d) => d.alan === a.id && !d.hafiza), hf = D.dosyalar.filter((d) => d.alan === a.id && d.hafiza);
          return dal(a.id, a.ad, () => [
            a.id !== 'genel' && sat('goz', cevir('whatItSees'), yer.sayfa === 'ajan' && yer.a === a.id, () => git({ sayfa: 'ajan', a: a.id })),
            agac(l, '', a.id, a.id),
            hf.length > 0 && dal(a.id + '#hafiza', cevir('claudeMemory'), () => hf.map((d) => dosyaSat(d, a.id)), h('span.sayi', hf.length), '', ikon('beyin')),
          ], h('span.sayi', l.length), '.alan', rozet(a.id), a.kok);
        })));
  };
  const suzGiris = h('input.sohara', { type: 'search', value: yanSuzgec, placeholder: cevir('filterFiles'), 'aria-label': cevir('filterFiles'), oninput: () => { yanSuzgec = suzGiris.value; agacCiz(); }, onkeydown: (e) => { if (e.key === 'Escape' && yanSuzgec) { e.stopPropagation(); yanSuzgec = ''; suzGiris.value = ''; agacCiz(); } } });
  agacCiz();
  doldur(yan, ustu, suzGiris, agacKutu);
  yanHap = sekmeHapKur(yanSekme);
  if (odakli) { suzGiris.focus(); suzGiris.setSelectionRange(odakli[0], odakli[1]); }
  yan.scrollTop = kay;
}
let yanTur = yerel('yanTur') || 'dosya', yanSuzgec = '', yanAjanKapali = !!yerel('yanAjanKapali');
const turSec = (t, odakla = false) => {
  if (!YAN_TURLER.includes(t)) return;
  yanTur = t; yerel('yanTur', t); yanCiz(); $('#yan').scrollTop = 0;
  if (odakla) $(`#yan .yansekme button[data-yan-tur="${t}"]`)?.focus({ preventScroll: true });
};

// ---------- genel bakış ----------
const dilDegis = dene(async (k) => { await acik?.sira; await sohbetleriKaydet(); dilSec(k); location.reload(); });
const dilSecici = () => h('select.dilsec', { 'aria-label': cevir('language'), title: cevir('language'), onchange: (e) => dilDegis(e.target.value) }, ['', ...DILLER].map((k) => h('option', { value: k, selected: k === SECILI }, k ? dilAdi(k) : cevir('systemLanguage'))));
const temaSecici = () => h('select.dilsec', { 'aria-label': cevir('theme'), title: cevir('theme'), onchange: (e) => { window.tema.sec(e.target.value); cubukCiz(); } }, [['', cevir('systemTheme')], ['light', cevir('lightTheme')], ['dark', cevir('darkTheme')]].map(([k, ad]) => h('option', { value: k, selected: k === window.tema.secili }, ad)));
function temaHapi() {
  if (typeof window === 'undefined' || !window.tema) return temaSecici();
  const secenekler = [['', cevir('systemTheme')], ['light', cevir('lightTheme')], ['dark', cevir('darkTheme')]];
  const guncelle = (yeni, odakla = false) => {
    window.tema.sec(yeni);
    for (const b of kutu.querySelectorAll('button[data-tema-sec]')) {
      const aktif = b.dataset.temaSec === yeni;
      b.tabIndex = aktif ? 0 : -1;
      b.setAttribute('aria-pressed', String(aktif));
      if (aktif && odakla) b.focus({ preventScroll: true });
    }
    cubukCiz();
  };
  const kutu = h('div.sekme', {
    role: 'group',
    'aria-label': cevir('theme'),
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dugmeler = [...kutu.querySelectorAll('button[data-tema-sec]')];
      const aktif = dugmeler.indexOf(document.activeElement);
      const mevcut = aktif >= 0 ? aktif : secenekler.findIndex(([k]) => k === window.tema.secili);
      const i = mevcut >= 0 ? mevcut : 0;
      const hedef = e.key === 'ArrowRight' ? secenekler[(i + 1) % secenekler.length][0]
        : e.key === 'ArrowLeft' ? secenekler[(i - 1 + secenekler.length) % secenekler.length][0]
        : e.key === 'Home' ? secenekler[0][0]
        : e.key === 'End' ? secenekler.at(-1)[0] : null;
      if (hedef === null) return;
      e.preventDefault();
      guncelle(hedef, true);
    },
  }, secenekler.map(([k, ad]) => h('button', {
    type: 'button',
    'data-tema-sec': k,
    tabIndex: window.tema.secili === k ? 0 : -1,
    'aria-pressed': String(window.tema.secili === k),
    onclick: () => guncelle(k),
  }, ad)));
  sayfaHaplar.push(sekmeHapKur(kutu));
  return kutu;
}
function kirikBul() { return D.dosyalar.flatMap((d) => (d.hafiza ? [] : [...new Set(d.baglar.filter((l) => l.kirik).map((l) => l.ref))].map((ref) => ({ d, ref })))); }
const claudeaVer = (a, mesaj) => { sohbetAc(); panel.sec(a, 'duzenle'); panel.yaz(mesaj); };
function kalem(d, sag, ek) { return h('button.kalem', { type: 'button', onclick: () => ac(d.yol) }, D.simgeler[d.yol] ? h('span.rozet.ozel', simge(d.yol)) : rozet(d.alan), h('div.ic_', h('span', d.rel.split('/').at(-1).replace(/\.md$/, '')), h('small.kisa', [alan(d.alan).ad, ...(d.hafiza ? [cevir('memory')] : []), ...d.rel.split('/').slice(0, -1)].join(' / '))), sag && h('span.sag', { title: sag }, sag), ek); }
let genelSuz = '';
const genelOncekiSayac = new Map();
function genelSayfasi() {
  const kirik = kirikBul();
  const kuralsiz = ajanlar().filter((a) => !Object.entries(motorDurumu(a.id, seciliMotor)).some(([p, s]) => s.d === 'bastan' && dosya(p)?.alan === a.id && !dosya(p)?.hafiza));
  const sayacGuncelle = (anahtar, el, deger) => {
    const eski = genelOncekiSayac.has(anahtar) ? genelOncekiSayac.get(anahtar) : 0;
    genelOncekiSayac.set(anahtar, deger);
    if (eski === deger) { el.classList.add('rb-sayac'); el.dataset.rbDeger = String(deger); return; }
    sayiSay(el, deger, { baslangic: eski, sure: 420, animasyon: true, bicim: (v) => sayi(Math.round(v)) });
  };
  const sorunSayaclar = [];
  const sorun = (anahtar, baslik, acikla, satirlar, dugme) => {
    if (!satirlar.length) { genelOncekiSayac.delete(anahtar); return false; }
    const adet = h('span.adet.rb-sayac', satirlar.length);
    sorunSayaclar.push([anahtar, adet, satirlar.length]);
    return h('section.sorun', h('h2', baslik, adet, dugme), h('p', acikla), h('div.grupk.rb-spot', satirlar.slice(0, 8)), satirlar.length > 8 && h('details', h('summary', cevir('moreItems', { n: satirlar.length - 8 })), h('div.grupk', satirlar.slice(8))));
  };
  const son = [...D.dosyalar].filter((d) => !d.hafiza).sort((a, b) => b.mtime - a.mtime).slice(0, 6);
  const listeKutu = h('div.ajanlar.rb-stagger');
  const ajanKart = (a) => {
    const s = motorDurumu(a.id, seciliMotor), l = D.dosyalar.filter((d) => d.alan === a.id && !d.hafiza);
    const b = l.filter((d) => s[d.yol]?.d === 'bastan'), say = { bastan: 0, gerekince: 0, habersiz: 0, gizli: 0 };
    for (const d of l) { const x = s[d.yol]?.d; say[x === 'yol' || x === 'klasor' ? 'gerekince' : x ?? 'habersiz']++; }
    const bastanToken = b.reduce((t, d) => t + (d.token || 0), 0);
    const AD = { bastan: [cevir('countAlways'), '--ip'], gerekince: [cevir('countOnDemand'), '--claude'], habersiz: [cevir('countUnknown'), '--silik'], gizli: [cevir('countHidden'), '--kirmizi'] }, dolu = Object.entries(say).filter(([, n]) => n);
    const olcuMetni = `${cevir('fileCount', { n: l.length })}${bastanToken > 0 ? ' · ' + cevir('tokenCount', { n: bastanToken, count: sayi(bastanToken) }) : ''}`;
    const aRenk = RENK[ajanlar().findIndex((x) => x.id === a.id) % RENK.length];
    return h('article.ajan.rb-spot', { 'aria-label': a.ad, style: `--r:${aRenk}` },
      h('div.kimlik', { oncontextmenu: sagTik(a.kok, a.ad) },
        simgeDugme(a.kok, a.ad, rozet(a.id, '.buyuk')),
        h('div', { style: 'min-width:0;flex:1' },
          h('h2', h('button', { type: 'button', onclick: () => git({ sayfa: 'ajan', a: a.id }) }, a.ad)),
          h('p.kayit', olcuMetni))),
      dolu.length > 0 && h('div.oran', { 'aria-hidden': 'true' }, dolu.map(([k, n]) => h('i.' + k, { style: `flex:${n}` }))),
      dolu.length > 0 && h('div.olcek', dolu.map(([k, n]) => h('span', { style: `--n:var(${AD[k][1]})` }, `${n} ${AD[k][0]}`))),
      h('div.dosyalar', b.length ? [
        b.slice(0, 6).map((d) => h('button', {
          type: 'button',
          style: 'display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap',
          title: `${d.rel} · ${cevir('alwaysReadsOpen')}`,
          onclick: () => ac(d.yol),
        }, h('span.bastan-ad', dosyaKisaAd(d.rel)), motorRozetleri(a.id, d.yol, true, true))),
        b.length > 6 && h('button', {
          type: 'button',
          title: cevir('whatItSees'),
          onclick: () => git({ sayfa: 'ajan', a: a.id }),
        }, `+${cevir('moreItems', { n: b.length - 6 })}`),
      ] : h('p.kayit', cevir('noOwnAlways'))),
      uyumKarti(a.id, false),
      h('div.islem',
        h('button.dugme', { type: 'button', onclick: () => git({ sayfa: 'ajan', a: a.id }) }, ikon('goz'), cevir('whatItSees')),
        h('button.dugme', { type: 'button', onclick: () => { sohbetAc(); panel.sec(a.id); panel.odak(); } }, ikon('sohbet'), cevir('talk')),
        h('span.itici'),
        h('button.ikd', { type: 'button', title: cevir('showOnMap'), 'aria-label': `${a.ad}: ${cevir('showOnMap')}`, onclick: () => git({ sayfa: 'harita', a: a.id }) }, ikon('harita')),
        h('button.ikd', { type: 'button', title: cevir('dtOpen'), 'aria-label': cevir('dtOpen'), onclick: () => ctx.detay(a.id) }, ikon('dagit')),
        h('button.ikd', { type: 'button', title: cevir('rcCheck'), 'aria-label': cevir('rcCheck'), onclick: () => git({ sayfa: 'kurallar', a: a.id }) }, ikon('kalkan'))));
  };
  const ajanlariCiz = () => {
    const q = kucult(genelSuz.trim()).split(/\s+/).filter(Boolean);
    const l = q.length ? ajanlar().filter((a) => q.every((w) => kucult(a.ad).includes(w))) : ajanlar();
    if (l.length) doldur(listeKutu, l.map(ajanKart));
    else {
      const bos = q.length
        ? bosDurum({
          ik: 'ara',
          baslik: cevir('noAgentMatch'),
          islem: h('button.dugme', { type: 'button', onclick: () => { genelSuz = ''; const inp = $('.ajansuz', $('#ana')); if (inp) { inp.value = ''; inp.focus(); } ajanlariCiz(); } }, cevir('resetPanelsButton')),
        })
        : bosDurum({
          ik: 'klasor',
          baslik: cevir('overviewTitle'),
          acikla: cevir('overviewIntroStart') + cevir('overviewIntroMark') + cevir('overviewIntroEnd'),
          islem: h('button.dugme.ana', { type: 'button', onclick: () => yeniDosya() }, ikon('yeni'), cevir('newFile')),
        });
      bos.style.gridColumn = '1/-1';
      doldur(listeKutu, bos);
    }
    kademeVer(listeKutu, '.ajan');
  };
  ajanlariCiz();
  const odakli = document.activeElement?.classList.contains('ajansuz') && $('#ana').contains(document.activeElement) ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
  const toplamAjan = ajanlar().length;
  const toplamDosya = D.dosyalar.filter((d) => !d.hafiza).length;
  const uyumSorun = ajanlar().filter((a) => uyumBilgisi(a.id).uyari).length;
  let toplamBastan = 0, toplamToken = 0, toplamSatir = 0;
  for (const a of ajanlar()) {
    const sm = motorDurumu(a.id, seciliMotor);
    for (const d of D.dosyalar) {
      if (d.alan === a.id && !d.hafiza && sm[d.yol]?.d === 'bastan') {
        toplamBastan++;
        toplamToken += d.token || 0;
        toplamSatir += d.satir || 0;
      }
    }
  }
  const sorunlar = [[kirik.length, 'brokenTitle'], [kuralsiz.length, 'noRulesTitle'], [D.sinirlar.length, 'overLimitTitle'], [D.oksuz.length, 'orphanTitle'], [uyumSorun, 'ruleSyncTitle']].filter(([n]) => n);
  const toplamSorun = sorunlar.reduce((t, [n]) => t + n, 0);
  const ozetAjanEl = h('b.rb-sayac', toplamAjan);
  const ozetBastanEl = h('b.rb-sayac', toplamBastan);
  const ozetTokenEl = h('b.rb-sayac', sayi(toplamToken));
  const ozetSorunEl = h('b.rb-sayac', toplamSorun);
  const ozetKutu = h('div.genelozet',
    h('div.ozetkart', h('span.et', cevir('agents')), ozetAjanEl, h('span.kayit', cevir('fileCount', { n: toplamDosya }))),
    h('div.ozetkart', h('span.et', cevir('alwaysTitle')), ozetBastanEl, h('span.kayit', motorEtiket(seciliMotor))),
    h('div.ozetkart', h('span.et', cevir('totalTokens')), ozetTokenEl, h('span.kayit', cevir('lineCount', { n: toplamSatir }))),
    h('div.ozetkart' + (toplamSorun ? '.uyari' : '.saglam'), h('span.et', cevir('needsAttention')), ozetSorunEl, h('span.kayit', toplamSorun ? sorunlar.map(([n, k]) => `${cevir(k)}: ${n}`).join(', ') : cevir('nothingToFix'))));
  if (toplamAjan > 0) sorunSayaclar.push(['ozet:ajan', ozetAjanEl, toplamAjan], ['ozet:bastan', ozetBastanEl, toplamBastan], ['ozet:token', ozetTokenEl, toplamToken], ['ozet:sorun', ozetSorunEl, toplamSorun]);
  const suz = ajanlar().length > 4 && h('input.ajansuz', { type: 'search', value: genelSuz, placeholder: cevir('filterAgents'), 'aria-label': cevir('filterAgents'), style: 'margin:0 0 0 auto;width:min(260px,100%)', oninput: (e) => { genelSuz = e.target.value; ajanlariCiz(); }, onkeydown: (e) => { if (e.key === 'Escape' && genelSuz) { e.stopPropagation(); genelSuz = ''; e.target.value = ''; ajanlariCiz(); } } });
  const sayfaKutu = h('div.sayfa.genis',
    h('div.genelbas', h('h1.bas', cevir('overviewTitle')), h('div.genelsec', temaHapi(), dilSecici())),
    toplamAjan > 0 && h('p.alt', cevir('overviewIntroStart'), h('span.bastan-ad', cevir('overviewIntroMark')), cevir('overviewIntroEnd')),
    toplamAjan > 0 && ozetKutu,
    toplamAjan > 0 && h('div.ajan-motorsec', motorSecici(), h('span.kayit', cevir('engineRulesFor', { engine: motorEtiket(seciliMotor) })), suz),
    listeKutu,
    sorun('kuralsiz', cevir('noRulesTitle'), cevir('noRulesText'), kuralsiz.map((a) => h('button.kalem', { type: 'button', onclick: () => git({ sayfa: 'ajan', a: a.id }) }, rozet(a.id), h('div.ic_', h('span', a.ad)), ikon('ok')))),
    sorun('kirik', cevir('brokenTitle'), cevir('brokenText'), kirik.map(({ d, ref }) => kalem(d, ref)),
      kirik.length > 0 && kirik.every((k) => k.d.alan === kirik[0].d.alan) && h('button.dugme', { type: 'button', onclick: () => claudeaVer(kirik[0].d.alan, cevir('brokenPrompt') + kirik.map((k) => `- ${k.d.rel}: ${k.ref}`).join('\n')) }, ikon('sohbet'), cevir('giveToClaude'))),
    sorun('sinir', cevir('overLimitTitle'), cevir('overLimitText'), D.sinirlar.map((s) => kalem(dosya(s.yol), cevir('linesOverLimit', { n: s.satir, limit: s.sinir }))),
      D.sinirlar.length > 0 && h('button.dugme', { type: 'button', onclick: () => claudeaVer(dosya(D.sinirlar[0].yol).alan, cevir('overLimitPrompt') + D.sinirlar.map((s) => `- ${dosya(s.yol).rel}: ${cevir('linesOverLimit', { n: s.satir, limit: s.sinir })}`).join('\n')) }, ikon('sohbet'), cevir('giveToClaude'))),
    sorun('oksuz', cevir('orphanTitle'), cevir('orphanText'), D.oksuz.map((k) => h('button.kalem', { type: 'button', title: cevir('removeCopy'), onclick: dene(async () => { await api('kopya-sil', k); await yenile(); }) }, rozet(k.alan), h('div.ic_', h('span', k.asil.split('/').at(-1))), h('span.sag', cevir('removeCopy'))))),
    son.length > 0 && h('section.sorun', h('h2', cevir('recentTitle'), h('span.adet.rb-sayac', son.length)), h('div.grupk.rb-spot', son.map((d) => kalem(d, new Date(d.mtime).toLocaleString(LOKAL, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))))),
  );
  doldur($('#ana'), sayfaKutu);
  kademeVer(sayfaKutu, ':scope > section.sorun', { baslangic: 100, adim: 45, maks: 320 });
  sorunSayaclar.forEach(([k, el, n]) => sayacGuncelle(k, el, n));
  if (odakli && suz) { suz.focus(); suz.setSelectionRange(odakli[0], odakli[1]); }
}

// ---------- ajan sayfası ----------
async function durumVer(a, p, durum) {
  const l = [p].flat(), eski = l.map((x) => [x, D.ajanlar[a][x]?.d]), eskiSira = D.siraVar.includes(a) && D.sira[a];
  await api('gorunurluk', { alan: a, yollar: l, durum }); await yenile();
  const ad = l.length > 1 ? cevir('fileCount', { n: l.length }) : dosya(l[0]).rel.split('/').at(-1), A = alan(a).ad;
  tost({ bastan: cevir('nowAlways', { agent: A, file: ad }), gerekince: cevir('nowOnDemand', { agent: A, file: ad }), gizli: cevir('nowHidden', { agent: A, file: ad }) }[durum], cevir('undo'), dene(async () => {
    const g = {};
    for (const [x, s] of eski) (g[s === 'bastan' ? 'bastan' : s === 'gizli' || !s ? 'gizli' : 'gerekince'] ??= []).push(x);
    for (const [d, y] of Object.entries(g)) await api('gorunurluk', { alan: a, yollar: y, durum: d });
    if (eskiSira) await api('sira', { alan: a, yollar: eskiSira });
    await yenile();
  }));
}
// Okuma sırası: yollar boşsa sıra kalkar.
async function siraVer(a, yollar, mesaj) {
  const eski = D.siraVar.includes(a) ? D.sira[a] : [], ilk = yollar.filter((p) => D.ajanlar[a][p]?.d !== 'bastan').map((p) => [p, D.ajanlar[a][p]?.d]);
  for (const [p] of ilk) await api('gorunurluk', { alan: a, p, durum: 'bastan' });
  await api('sira', { alan: a, yollar }); await yenile();
  tost(mesaj, cevir('undo'), dene(async () => {
    for (const [p, s] of ilk) await api('gorunurluk', { alan: a, p, durum: s === 'gizli' || !s ? 'gizli' : 'gerekince' });
    await api('sira', { alan: a, yollar: eski }); await yenile();
  }));
}
const oneAl = (a, p) => siraVer(a, [p, ...D.sira[a].filter((x) => x !== p)], cevir('nowFirst', { agent: alan(a).ad, file: dosya(p).rel.split('/').at(-1) }));
function durumSec(a, d) {
  const s = motorDurumu(a, 'claude')?.[d.yol]?.d, su = s === 'bastan' && D.siraVar.includes(a) && D.sira[a][0] === d.yol ? 'ilk' : ['bastan', 'gizli'].includes(s) ? s : 'gerekince';
  return h('select', { 'aria-label': cevir('visibilityOf', { file: d.rel }), onchange: dene(async (e) => { const v = e.target.value; e.target.value = su; if (v === 'ilk') await oneAl(a, d.yol); else if (su === 'ilk' && v === 'bastan') await siraVer(a, [...D.sira[a].slice(1), d.yol], cevir('movedToEnd')); else await durumVer(a, d.yol, v); }) },
    [['ilk', cevir('setFirst')], ['bastan', cevir('setAlways')], ['gerekince', cevir('setOnDemand')], ['gizli', cevir('setHidden')]].map(([v, t]) => h('option', { value: v, selected: v === su }, t)));
}
const sayi = (n) => n.toLocaleString(LOKAL);
// Skill, hook ve MCP listesi. Sayfa canlı yenilenirken zıplamasın diye son bilinen hâli hemen çizilir.
const aracBellek = new Map();
const aracOncekiSayac = new Map();
function aracCiz(kutu, r, id) {
  const YER = { proje: cevir('scopeProject'), yerel: cevir('scopeLocal'), genel: cevir('scopeGlobal') };
  const sat = (ik) => (x) => h('div.kalem', ikon(ik), h('div.ic_', h('span', x.ad), (x.ek || x.adet > 1) && h('small.kisa', [x.ek, x.adet > 1 && cevir('hookCount', { n: x.adet })].filter(Boolean).join(' · '))), h('span.sag', YER[x.yer]));
  const sayaclar = [];
  const bolum = (tur, baslik, l, ik, bos) => {
    const adet = h('span.adet.rb-sayac', l.length);
    sayaclar.push([`${id}:${tur}`, adet, l.length]);
    return h('section', h('h2', baslik, adet), l.length ? h('div.grupk.rb-spot', l.slice(0, 6).map(sat(ik))) : h('p.bos', bos), l.length > 6 && h('details', h('summary', cevir('moreItems', { n: l.length - 6 })), h('div.grupk', l.slice(6).map(sat(ik)))));
  };
  doldur(kutu, bolum('skill', cevir('skills'), r.skill, 'yildiz', cevir('noSkills')), bolum('hook', cevir('hooks'), r.hook, 'kod', cevir('noHooks')), bolum('mcp', cevir('mcpServers'), r.mcp, 'bag', cevir('noMcp')));
  sayaclar.forEach(([k, el, n]) => {
    const eski = aracOncekiSayac.has(k) ? aracOncekiSayac.get(k) : 0;
    aracOncekiSayac.set(k, n);
    if (eski === n) { el.dataset.rbDeger = String(n); return; }
    sayiSay(el, n, { baslangic: eski, sure: 420, animasyon: true, bicim: (v) => sayi(Math.round(v)) });
  });
}
const dosyaKisaAd = (rel) => {
  const p = rel.split('/');
  return p.at(-1) === 'SKILL.md' && p.length > 1 ? p.at(-2) : p.at(-1).replace(/\.md$/, '');
};
const eklentiSkilliMi = (d) => d.alan === 'genel' && d.rel.startsWith('.gemini/plugins/');
const standaloneSkillMi = (d) => !eklentiSkilliMi(d) && d.rel.endsWith('/SKILL.md') && (d.rel.startsWith('skills/') || /(?:^|\/)(?:\.claude|\.agents|\.agent|_agents|_agent|\.gemini|\.codex)\/skills\/[^/]+\/SKILL\.md$/.test(d.rel));
const dosyaSilinebilir = (d) => Boolean(d && !d.hafiza && !eklentiSkilliMi(d));
const ajanOncekiSayac = new Map();
function ajanSayfasi(id) {
  const aracKutu = h('div.araclar.sorun'); if (aracBellek.has(id)) aracCiz(aracKutu, aracBellek.get(id), id);
  api('araclar?a=' + encodeURIComponent(id)).then((r) => { aracBellek.set(id, r); aracCiz(aracKutu, r, id); }).catch((e) => doldur(aracKutu, h('p.bos', e.message)));
  const a = alan(id), claudeMu = seciliMotor === 'claude', s = motorDurumu(id, seciliMotor);
  const grup = { bastan: [], gerekince: [], habersiz: [], gizli: [] };
  for (const d of D.dosyalar) { const x = s[d.yol]; if (x) (grup[x.d === 'yol' || x.d === 'klasor' ? 'gerekince' : x.d] ?? grup.habersiz).push(d); }
  const satirT = grup.bastan.reduce((t, d) => t + d.satir, 0), tokenT = grup.bastan.reduce((t, d) => t + d.token, 0);
  const bastanYol = new Set(grup.bastan.map((d) => d.yol));
  const sirali = claudeMu && D.siraVar.includes(id);
  const sira = claudeMu ? [...D.sira[id].filter((p) => bastanYol.has(p)), ...grup.bastan.map((d) => d.yol).filter((p) => !D.sira[id].includes(p))] : grup.bastan.map((d) => d.yol);
  const DURUM = { 's-bastan': 'bastan', 's-yol': 'gerekince', 's-gizli': 'gizli' };
  function tut(o, p) {
    if (!claudeMu || o.button || o.target.closest('select,.one')) return;
    let g = null, yeri = null, son = o, kay = 0; const ana = $('#ana');
    const temiz = () => document.querySelectorAll('.sutun.ustunde,.kart.ustte,.kart.altta').forEach((x) => x.classList.remove('ustunde', 'ustte', 'altta'));
    const bak = () => {
      temiz(); yeri = null; const el = document.elementFromPoint(son.clientX, son.clientY), st = el?.closest('.sutun'); if (!st) return;
      const durum = DURUM[[...st.classList].find((x) => DURUM[x])], k = durum === 'bastan' && el.closest('.kart');
      if (k && k.dataset.p !== p) { const r = k.getBoundingClientRect(), alta = son.clientY > r.top + r.height / 2; k.classList.add(alta ? 'altta' : 'ustte'); yeri = { durum, p: k.dataset.p, alta }; }
      else { if (s[p]?.d !== durum) st.classList.add('ustunde'); yeri = { durum }; }
    };
    const oyna = (q) => {
      son = q; if (!g) { if (Math.hypot(q.clientX - o.clientX, q.clientY - o.clientY) < 6) return; g = h('div.hayalet', dosyaKisaAd(dosya(p).rel)); document.body.append(g); document.body.classList.add('suruyor'); kay = setInterval(() => { const r = ana.getBoundingClientRect(), y = son.clientY; const d = y < r.top + 50 ? -14 : y > r.bottom - 50 ? 14 : 0; if (d) { ana.scrollTop += d; bak(); } }, 16); }
      g.style.transform = `translate(${q.clientX + 12}px,${q.clientY + 10}px)`; bak();
    };
    const bitir = dene(async (q) => {
      removeEventListener('pointermove', oyna); removeEventListener('pointerup', bitir); removeEventListener('pointercancel', bitir); removeEventListener('keydown', esc, true); clearInterval(kay);
      if (!g) return; g.remove(); temiz(); document.body.classList.remove('suruyor');
      addEventListener('click', yut, { capture: true, once: true }); setTimeout(() => removeEventListener('click', yut, true), 50);
      if (q.type !== 'pointerup' || !yeri || !dosya(p)) return;
      if (yeri.p) { const l = D.sira[id].filter((x) => x !== p), n = l.indexOf(yeri.p); if (n < 0) return; l.splice(n + (yeri.alta ? 1 : 0), 0, p); return siraVer(id, l, cevir('orderChanged', { agent: alan(id).ad })); }
      if (D.ajanlar[id][p]?.d !== yeri.durum) await durumVer(id, p, yeri.durum);
    });
    const yut = (e) => { e.stopPropagation(); e.preventDefault(); }, esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); bitir(e); } };
    addEventListener('pointermove', oyna); addEventListener('pointerup', bitir); addEventListener('pointercancel', bitir); addEventListener('keydown', esc, true);
  }
  const kart = (d, no) => {
    if (!d) return null;
    const x = s[d.yol] || { d: 'habersiz' }, ayarlanir = claudeMu && !d.hafiza && (d.alan === id || d.alan === 'genel');
    const kim = x.kim && dosya(x.kim);
    const b = Number.isInteger(no), suruklenir = claudeMu && (ayarlanir || b);
    const olcu = b && `${cevir('tokenCount', { n: d.token, count: sayi(d.token) })} · ${cevir('lineCount', { n: d.satir })} · ${d.alan === 'genel' ? cevir('inAllAgents') : d.alan !== id ? alan(d.alan).ad : d.hafiza ? cevir('memory') : cevir('thisFolder')}`;
    const k = h('div.kart.rb-spot' + (suruklenir ? '.tutulur' : ''), { onpointerdown: (e) => suruklenir && tut(e, d.yol) }, b && sirali && h('b.no', no + 1), simge(d.yol, 'dosya'),
      h('button.g', { type: 'button', onclick: () => ac(d.yol), title: d.rel }, h('span', dosyaKisaAd(d.rel)), h('small.kisa', b && { title: olcu }, x.d === 'yol' && kim ? cevir('mentionedIn', { file: kim.rel.split('/').at(-1) }) : b ? olcu : d.baslik), motorRozetleri(id, d.yol, false, true)),
      claudeMu && b && (no > 0 || !sirali) && h('button.one', { type: 'button', title: cevir('setFirst'), 'aria-label': cevir('readFirstLabel', { file: d.rel }), onclick: dene(() => oneAl(id, d.yol)) }, ikon('gonder')), ayarlanir && durumSec(id, d));
    k.dataset.p = d.yol;
    return k;
  };
  const grupla = (l) => { const g = new Map(); for (const d of l) { const k = d.alan === 'genel' ? cevir('validForAll') : d.alan !== id ? alan(d.alan).ad : d.hafiza ? cevir('memory') : d.rel.includes('/') ? d.rel.split('/')[0] + '/' : cevir('rootFolder'); if (!g.has(k)) g.set(k, []); g.get(k).push(d); } return [...g]; };
  const listele = (l, kapali) => {
    const gruplar = grupla(l);
    const tekKok = gruplar.length === 1 && gruplar[0][0] === cevir('rootFolder');
    return gruplar.map(([k, x]) => (kapali && x.length > 5
      ? h('details', h('summary', `${k} (${sayi(x.length)})`), x.map((d) => kart(d)))
      : [(!tekKok) && h('h3', k), x.map((d) => kart(d))]));
  };
  const sutun = (sinif, adetSayi, baslik, acikla, ...ic) => {
    return h('section.sutun.s-' + sinif,
      h('h2', ikon({ bastan: 'simsek', yol: 'dosya', gizli: 'kapaligoz' }[sinif]), baslik,
        h('span.adet.rb-sayac', { style: 'margin-left:auto;font-size:11.5px;font-weight:600;background:var(--dolgu);box-shadow:inset 0 0 0 .5px var(--kenar-ince);color:var(--ikinci);border-radius:var(--r-hap);padding:1px 8px' }, sayi(adetSayi))),
      h('p', acikla), ic);
  };
  const sutunlarEl = h('div.sutunlar.rb-stagger',
      sutun('bastan', grup.bastan.length, cevir('alwaysTitle'), cevir('alwaysText', { files: cevir('fileCount', { n: grup.bastan.length }), lines: cevir('lineCount', { n: satirT }), tokens: cevir('tokenCount', { n: tokenT, count: sayi(tokenT) }) }),
        claudeMu && (sirali || sira.length > 1) && h('div.sirabas', h('span', sirali ? cevir('readingOrder') : cevir('noOrder')), sirali && h('button.dugme', { type: 'button', onclick: dene(() => siraVer(id, [], cevir('orderRemoved'))) }, cevir('removeOrder'))),
        sira.length ? sira.map((p, i) => kart(dosya(p), i)) : h('p.bos', cevir('noOwnAlways'))),
      sutun('yol', grup.gerekince.length + grup.habersiz.length, cevir('onDemandTitle'), cevir('onDemandText'), listele(grup.gerekince, true),
        grup.habersiz.length > 0 && h('details', { open: grup.gerekince.length === 0 && grup.habersiz.length <= 6 ? true : null, style: grup.gerekince.length ? 'margin-top:10px' : null },
          h('summary', `${cevir('unknownTitle')} (${sayi(grup.habersiz.length)})`),
          h('p.bos', { style: 'margin:4px 0 8px;font-size:12px' }, cevir('unknownText')),
          listele(grup.habersiz, true))),
      sutun('gizli', grup.gizli.length, cevir('hiddenTitle'), cevir('hiddenText'), grup.gizli.length ? grup.gizli.map((d) => kart(d)) : h('p.bos', cevir('hiddenEmpty'))));
  const ajanBastanEl = h('b.rb-sayac', grup.bastan.length);
  const ajanTokenEl = h('b.rb-sayac', sayi(tokenT));
  const ajanYolEl = h('b.rb-sayac', grup.gerekince.length);
  const ajanGizliEl = h('b.rb-sayac', grup.gizli.length);
  const ajanOzet = h('div.genelozet',
    h('div.ozetkart', h('span.et', cevir('alwaysTitle')), ajanBastanEl, h('span.kayit', motorEtiket(seciliMotor))),
    h('div.ozetkart', h('span.et', cevir('totalTokens')), ajanTokenEl, h('span.kayit', cevir('lineCount', { n: satirT }))),
    h('div.ozetkart', h('span.et', cevir('onDemandTitle')), ajanYolEl, h('span.kayit', `${sayi(grup.habersiz.length)} ${cevir('countUnknown')}`)),
    h('div.ozetkart', h('span.et', cevir('hiddenTitle')), ajanGizliEl, h('span.kayit', cevir('thisFolder'))));
  doldur($('#ana'), h('div.sayfa.genis',
    h('div.kirinti', h('button', { type: 'button', onclick: () => git({ sayfa: 'genel' }) }, ikon('ev'), cevir('overview')), h('span', '/'), h('span', a.ad)),
    h('div.ajanbas', simgeDugme(a.kok, a.ad, rozet(id, '.buyuk')), h('div', h('h1.bas', cevir('whatAgentSees', { agent: a.ad })),
      h('p.alt', cevir('agentIntro')))),
    h('div.cubuk',
      h('button.dugme', { type: 'button', onclick: () => git({ sayfa: 'harita', a: id }) }, ikon('harita'), cevir('showOnMap')),
      h('button.dugme', { type: 'button', onclick: () => ctx.detay(id) }, ikon('dagit'), cevir('dtOpen')),
      h('button.dugme', { type: 'button', onclick: () => git({ sayfa: 'kurallar', a: id }) }, ikon('kalkan'), cevir('rcCheck')),
      h('span.itici'),
      h('button.dugme.ana', { type: 'button', onclick: () => { sohbetAc(); panel.sec(id); panel.odak(); } }, ikon('sohbet'), cevir('talkToAgent'))),
    ajanOzet,
    h('div.ajan-motorsec', motorSecici(), h('span.kayit', cevir('engineRulesFor', { engine: motorEtiket(seciliMotor) }))),
    uyumKarti(id, true),
    sutunlarEl,
    aracKutu,
    h('div.uyari', { style: 'margin-top:36px' }, cevir('agentNote')),
  ));
  for (const [k, el, deger] of [
    [`${id}:bastan`, ajanBastanEl, grup.bastan.length],
    [`${id}:token`, ajanTokenEl, tokenT],
    [`${id}:yol`, ajanYolEl, grup.gerekince.length],
    [`${id}:gizli`, ajanGizliEl, grup.gizli.length],
  ]) {
    const eski = ajanOncekiSayac.has(k) ? ajanOncekiSayac.get(k) : deger;
    ajanOncekiSayac.set(k, deger);
    if (eski === deger) { el.dataset.rbDeger = String(deger); continue; }
    sayiSay(el, deger, { baslangic: eski, sure: 380, animasyon: true, bicim: (v) => sayi(Math.round(v)) });
  }
  kademeVer(sutunlarEl, ':scope > .sutun', { adim: 50, maks: 200 });
}

// ---------- harita ----------
let sahne = null;
let detayDonus = null;
const detayDonusUrl = () => {
  if (!yer.donusSayfa) return null;
  const a = yer.donusA && alan(yer.donusA) ? yer.donusA : null;
  if (yer.donusSayfa === 'ajan' && !a) return { sayfa: 'genel' };
  return { sayfa: yer.donusSayfa, ...(a ? { a } : {}), ...(yer.donusG ? { g: yer.donusG } : {}) };
};
function haritaSayfasi(id) {
  const adim = yer.g === 'adim', pc = yer.g === 'bilgisayar', dt = yer.g === 'detay', sr = yer.g === 'suru', tuval = h('div.tuval' + (adim || pc || dt || sr ? '' : '.canlit'));
  const ajanListesi = ajanlar();
  const ajanSekme = adim && h('div.sekme', {
    role: 'group',
    'aria-label': cevir('agents'),
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !ajanListesi.length) return;
      const dugmeler = [...e.currentTarget.querySelectorAll('button[data-ajan-sekme]')];
      const aktif = dugmeler.indexOf(document.activeElement);
      const i = aktif >= 0 ? aktif : Math.max(0, ajanListesi.findIndex((a) => a.id === id));
      const hedef = e.key === 'ArrowRight' ? ajanListesi[(i + 1) % ajanListesi.length]?.id
        : e.key === 'ArrowLeft' ? ajanListesi[(i - 1 + ajanListesi.length) % ajanListesi.length]?.id
        : e.key === 'Home' ? ajanListesi[0]?.id
        : e.key === 'End' ? ajanListesi.at(-1)?.id : null;
      if (!hedef) return;
      e.preventDefault();
      git({ sayfa: 'harita', a: hedef, g: 'adim' });
      $(`.harita .sekme button[data-ajan-sekme="${CSS.escape(hedef)}"]`, $('#ana'))?.focus({ preventScroll: true });
    },
  }, ajanListesi.map((a) => h('button', { type: 'button', 'data-ajan-sekme': a.id, tabIndex: a.id === id ? 0 : -1, 'aria-pressed': String(a.id === id), onclick: () => git({ sayfa: 'harita', a: a.id, g: 'adim' }) }, rozet(a.id), a.ad)));
  const geri = detayDonus || detayDonusUrl() || { sayfa: 'harita', a: id };
  const geriGit = () => { if (detayDonus) { detayDonus = null; return history.back(); } git(geri); };
  const geriEtiket = geri.g === 'suru' ? cevir('swarm') : cevir('dtBack');
  doldur($('#ana'), h('div.harita', { 'data-stil': adim ? '' : stil().id },
    h('header', dt && h('div.dtust', h('button.dugme', { type: 'button', onclick: geriGit }, ikon('geri'), geriEtiket), rozet(id), h('b', alan(id).ad)),
      h('p.alt', adim ? cevir('stepsHint') : dt ? cevir('dtHint') : pc ? cevir('computerHint') : sr ? cevir('swarmHint') : cevir('liveHint')),
      ajanSekme), tuval));
  if (ajanSekme) haritaHaplar.push(sekmeHapKur(ajanSekme));
  if (adim) haritaCiz(tuval, { D, id, dosya, ac, bagla: dene((x, y) => bagla(x, y)) });
  else sahne = dt ? detayHaritasi(tuval, ctx, id) : pc ? hareketHaritasi(tuval, ctx) : sr ? suruHaritasi(tuval, ctx) : canliHarita(tuval, ctx);
}
async function bagla(kimden, kime) {
  const once = await api('dosya?p=' + encodeURIComponent(kimden));
  await api('bagla', { kimden, kime }); await yenile();
  tost(cevir('linked', { from: dosya(kimden).rel.split('/').at(-1), to: dosya(kime).rel.split('/').at(-1) }), cevir('undo'), dene(async () => {
    const s = await api('dosya?p=' + encodeURIComponent(kimden)); await api('dosya', { p: kimden, metin: once.metin, ozet: s.ozet }); await yenile(); if (yer.p === kimden) dosyaSayfasi(kimden, true);
  }));
  if (yer.p === kimden) dosyaSayfasi(kimden, true);
}

// ---------- dosya sayfası ----------
const bagBulucu = (d) => (ref) => d?.baglar.find((l) => l.ref === ref || l.ref.replace(/\\ /g, ' ') === ref);
const evYolu = (p) => p.replace(/^(?:\/Users\/|\/home\/|[A-Za-z]:\/Users\/)[^/]+\//, '~/');
function refYaz(d, hedef) {
  const a = alan(d.alan);
  return hedef.alan === d.alan && !hedef.hafiza && !d.hafiza ? hedef.rel : evYolu(hedef.yol);
}
function dosyaSec(d) {
  return (q) => suz(q).filter((x) => x.yol !== d.yol).map((x) => ({ ad: x.baslik, alt: alan(x.alan).ad + ' / ' + kisaAd(x), ref: refYaz(d, x) }));
}
async function dosyaSayfasi(p, zorla) {
  if (acik?.yol === p && !zorla) { altCiz(); return; }
  let v; try { v = await api('dosya?p=' + encodeURIComponent(p)); } catch (e) { tost(e.message); return git({ sayfa: 'genel' }); }
  if (yer.p !== p) return;
  const d = dosya(p), a = alan(d.alan), kap = h('div'), ham = zorla ? !!acik?.ham : false;
  acik = { yol: p, ozet: v.ozet, metin: v.metin, ham, sira: Promise.resolve() };
  const bu = acik;
  const kayit = h('span.kayit', { role: 'status', 'aria-live': 'polite', style: 'display:inline-flex;align-items:center;gap:6px' });
  const kayitDurum = (hal, metin) => doldur(kayit, durumNokta(hal), h('span', metin));
  const kaydet = (m) => {
    if (m === bu.metin) return;
    bu.metin = m; bu.hata = false; kayitDurum('bekliyor', cevir('saving'));
    bu.sira = bu.sira.then(async () => {
      if (bu.cakisma) return;
      try { const r = await api('dosya', { p, metin: m, ozet: bu.ozet, istemci: ISTEMCI }); bu.ozet = r.ozet; bu.hata = false; if (bu.metin === m) kayitDurum('tamam', cevir('saved')); }
      catch (e) { bu.hata = true; kayitDurum('hata', cevir('notSaved')); if (e.kod === 409) cakis(e.ek); else tost(e.message); }
    });
  };
  const cakis = (disk) => {
    bu.cakisma = true;
    $('#cakisma')?.remove();
    ust.after(h('div.cakisma', { id: 'cakisma', role: 'alert' }, durumNokta('bekliyor'), h('span', cevir('conflict')),
      h('button.dugme', { type: 'button', onclick: () => dosyaSayfasi(p, true) }, cevir('takeTheirs')),
      h('button.dugme', { type: 'button', onclick: () => { bu.cakisma = false; bu.ozet = disk.ozet; const m = bu.metin; bu.metin = null; $('#cakisma').remove(); kaydet(m); } }, cevir('keepMine'))));
  };
  const parca = d.rel.split('/');
  const ust = h('div', { id: 'dosyaUst' }), notKutu = h('div', { hidden: true }), icindekiler = h('div', { id: 'dosyaIc' });
  const govde = h('div.sayfa',
    h('div.kirinti', simgeDugme(p, parca.at(-1).replace(/\.md$/, ''), simge(p, 'dosya')), h('button', { type: 'button', onclick: () => (d.alan === 'genel' ? git({ sayfa: 'genel' }) : git({ sayfa: 'ajan', a: d.alan })) }, rozet(d.alan), a.ad), d.hafiza && [h('span', '/'), h('span', cevir('claudeMemory'))], parca.map((x) => [h('span', '/'), h('span', x)])),
    ust, notKutu, icindekiler, kap, h('div.baglar', { id: 'dosyaAlt' }));
  ust.className = 'cubuk';
  const icCiz = () => {
    const basliklar = bu.ed?.basliklar?.() || [];
    const acikti = icindekiler.querySelector('details')?.open ?? false;
    if (basliklar.length < 2) { icindekiler.replaceChildren(); return; }
    icindekiler.replaceChildren(h('details.icindekiler.rb-spot', { open: acikti || null },
      h('summary', cevir('outline'), h('span.adet', basliklar.length)),
      h('nav', { 'aria-label': cevir('outline') }, basliklar.map((b) => h('button.icoge.d' + b.derinlik, { type: 'button', onclick: () => bu.ed?.satiraGit(b.satir) }, b.metin)))));
  };
  const goster = () => {
    const x = dosya(p);
    bu.ed = duzenleyici({ kap, metin: bu.metin, dosya: p, bagBul: (r) => bagBulucu(dosya(p))(r), dosyaSec: dosyaSec(x), kaydet, ac });
    bu.ed.goster(bu.ham);
    icCiz();
  };
  bu.icCiz = icCiz;
  bu.kaydetSimdi = () => { bu.ed?.kaydetSimdi(); return bu.sira; };
  bu.ustCiz = () => {
    const x = dosya(p) || d, sinir = D.sinirlar.find((s) => s.yol === p);
    const olcu = `${cevir('lineCount', { n: x.satir })} · ${cevir('tokenCount', { n: x.token, count: sayi(x.token) })}`;
    const kimseBilmiyor = d.alan !== 'genel' && MOTORLAR.every((m) => (motorDurumu(d.alan, m)[p]?.d ?? 'habersiz') === 'habersiz');
    const bilgi = h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;min-width:0;flex:1 1 auto' },
      d.alan !== 'genel' && !d.hafiza && Object.assign(durumSec(d.alan, d), { title: cevir('howShouldSee', { agent: a.ad }) }),
      motorRozetleri(d.alan, p, true, true),
      d.alan === 'genel' && h('span.kayit', cevir('validForAll')),
      h('span.kayit' + (sinir ? '.asimi' : ''), { title: sinir ? cevir('linesOverLimit', { n: sinir.satir, limit: sinir.sinir }) : olcu }, olcu),
      kayit);
    const islem = (ik, metin, ek = {}) => h('button.dugme', { type: 'button', title: metin, 'aria-label': metin, ...ek }, ikon(ik), !DAR.matches && metin);
    const islemler = h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex:0 1 auto' },
      islem('kopyala', cevir('copyPath'), { onclick: () => navigator.clipboard?.writeText(evYolu(d.yol)).then(() => tost(cevir('pathCopied'))).catch(() => {}) }),
      islem('bag', cevir('link'), { onclick: () => ara({ yer: cevir('linkWhich'), sec: dene((y) => bagla(p, y.yol)), haric: p }) }),
      islem('gecmis', cevir('history'), { onclick: () => gecmis(p) }),
      islem('kod', cevir('rawText'), { 'aria-pressed': String(bu.ham), onclick: () => { bu.ham = !bu.ham; goster(); bu.ustCiz(); } }),
      dosyaSilinebilir(d) && (standaloneSkillMi(d)
        ? h('button.dugme', { type: 'button', title: cevir('delete'), 'aria-label': cevir('delete'), style: 'color:var(--kirmizi)', onclick: () => sil(p, D.dosyalar.filter((x) => x.yol !== p && x.baglar.some((l) => l.hedef === p)).length) }, ikon('cop'), !DAR.matches && cevir('delete'))
        : h('button.dugme', { type: 'button', title: cevir('moveOrDelete'), 'aria-label': cevir('moveOrDelete'), onclick: () => dosyaIslem(p) }, ikon('tasi'), !DAR.matches && cevir('moveOrDelete'))));
    ust.replaceChildren(bilgi, islemler);
    notKutu.hidden = !kimseBilmiyor;
    notKutu.replaceChildren(...(kimseBilmiyor ? [h('p.kayit', { style: 'margin:-16px 0 18px' }, cevir('notMentionedAnywhere'))] : []));
  };
  doldur($('#ana'), govde);
  bu.ustCiz(); goster(); altCiz();
  if (yer.satir && !zorla) bu.ed.satiraGit(Number(yer.satir));
}
function altCiz() {
  const k = $('#dosyaAlt'); if (!k || !acik) return;
  const d = dosya(acik.yol); if (!d) return;
  acik.ustCiz(); acik.icCiz?.();
  const giden = [...new Set(d.baglar.filter((l) => l.hedef).map((l) => l.hedef))].map(dosya).filter(Boolean);
  const gelen = D.dosyalar.filter((x) => x.yol !== d.yol && x.baglar.some((l) => l.hedef === d.yol));
  const liste = (b, l, bos) => h('section', h('h2', b), l.length ? h('div.grupk.rb-spot', l.map((x) => h('button.kalem', { type: 'button', onclick: () => ac(x.yol) }, simge(x.yol, 'dosya'), h('div.ic_', h('span', x.baslik), h('small.kisa', alan(x.alan).ad + ' / ' + kisaAd(x)))))) : h('p.bos', bos));
  k.replaceChildren(liste(cevir('incoming'), gelen, cevir('incomingEmpty')), liste(cevir('outgoing'), giden, cevir('outgoingEmpty')));
  kademeVer(k, ':scope > section', { adim: 50, maks: 180 });
}

// ---------- pencereler ----------
function pencere(sinif, ...ic) {
  const eskiOdak = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const d = h('dialog' + sinif, ic);
  const baslik = d.querySelector('h2');
  if (baslik && !d.getAttribute('aria-label') && !d.getAttribute('aria-labelledby')) {
    baslik.id ||= 'pencere-bas-' + Math.random().toString(36).slice(2, 8);
    d.setAttribute('aria-labelledby', baslik.id);
  }
  const asilKapat = d.close.bind(d);
  let kapaniyor = false;
  d.close = (deger) => {
    if (kapaniyor || !d.open) return;
    if (hareketAz() || typeof d.animate !== 'function') { asilKapat(deger); return; }
    kapaniyor = true;
    d.dataset.kapaniyor = '1';
    d.style.pointerEvents = 'none';
    const anim = d.animate(
      [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(4px) scale(0.984)' }],
      { duration: 130, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' },
    );
    const bitir = () => { if (d.open) asilKapat(deger); };
    anim.onfinish = bitir;
    anim.oncancel = bitir;
    setTimeout(bitir, 160);
  };
  d.addEventListener('cancel', (e) => {
    if (hareketAz() || typeof d.animate !== 'function') return;
    e.preventDefault();
    d.close();
  });
  d.addEventListener('close', () => {
    const odakta = !document.activeElement || document.activeElement === document.body || document.activeElement === document.documentElement || d.contains(document.activeElement);
    d.remove();
    if (odakta && eskiOdak?.isConnected) eskiOdak.focus({ preventScroll: true });
  });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
// Yalnız burada çalışanlar listelenir: terminal Windows'ta yok
function kisayollar() {
  const k = MAC ? '⌘' : 'Ctrl', ctrl = MAC ? '⌃' : 'Ctrl', alt = MAC ? '⌥' : 'Alt';
  const l = [[cevir('macSearch'), [k, 'K']], [cevir('newFile'), [k, 'N']], [cevir('save'), [k, 'S']], [cevir('overview'), [k, '1']], [cevir('map'), [k, '2']], [cevir('usage'), [k, '3']], [cevir('background'), [k, '4']], [cevir('settings'), [k, '5']], [cevir('back'), [k, '[']], [cevir('forward'), [k, ']']],
    [cevir('sidebar'), MAC ? [ctrl, k, 'S'] : [k, 'Shift', 'S']], [cevir('askClaude'), [alt, k, 'C']], !/Win/.test(navigator.platform) && [cevir('macTerminal'), [ctrl, '`']], [cevir('shortcuts'), ['?']]].filter(Boolean);
  const ed = [[cevir('fmtBold'), [k, 'B']], [cevir('fmtItalic'), [k, 'I']], [cevir('fmtCode'), [k, 'E']], [cevir('fmtIndent'), ['Tab', '⇧Tab']]];
  const satir = ([ad, tus]) => h('div', h('dt', ad), h('dd', tus.map((t) => h('kbd', t))));
  const w = pencere('.kisayol', h('div.ic', h('h2', cevir('shortcuts')), h('dl', l.map(satir)), h('h3', cevir('shortcutsEditor')), h('dl', ed.map(satir)), h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('close')))));
  w.setAttribute('aria-label', cevir('shortcuts'));
}
const kucult = (s) => s.toLocaleLowerCase(LOKAL);
function suz(q) {
  const s = kucult(q).split(/\s+/).filter(Boolean), burada = suankiAjan();
  return D.dosyalar.map((d) => {
    const ad = kucult(d.rel.split('/').at(-1) + ' ' + d.baslik), tam = kucult(alan(d.alan).ad + ' ' + d.rel) + ' ' + ad;
    if (!s.every((x) => tam.includes(x))) return null;
    return [s.filter((x) => ad.includes(x)).length * 4 + (d.alan === burada ? 2 : 0) + (motorDurumu(d.alan, seciliMotor)?.[d.yol]?.d === 'bastan' ? 1 : 0) - (d.hafiza ? 3 : 0), d];
  }).filter(Boolean).sort((a, b) => b[0] - a[0] || b[1].mtime - a[1].mtime).map((x) => x[1]);
}
function ara({ yer: yt, sec, haric } = {}) {
  if ($('dialog.ara:not([data-kapaniyor])')) return;
  const genel = !sec, tut = sec || ((d) => ac(d.yol)), yerMetni = yt || cevir(genel ? 'searchEverything' : 'searchPlaceholder');
  const liste = h('div.liste', { id: 'araListe', role: 'listbox', 'aria-label': yerMetni });
  const giris = h('input.giris', { role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'true', 'aria-controls': 'araListe', placeholder: yerMetni, 'aria-label': yerMetni });
  const w = pencere('.ara', h('div.girisk', ikon('ara'), giris), liste);
  w.setAttribute('aria-label', yerMetni);
  const k = MAC ? '⌘' : 'Ctrl', ctrl = MAC ? '⌃' : 'Ctrl', alt = MAC ? '⌥' : 'Alt';
  const eylemler = genel ? [
    { ad: cevir('overview'), alt: cevir('palettePage'), ik: () => ikon('ev'), tus: [k, '1'], calis: KOMUT.genel },
    { ad: cevir('map'), alt: cevir('palettePage'), ik: () => ikon('harita'), tus: [k, '2'], calis: KOMUT.harita },
    { ad: cevir('swarm'), alt: `${cevir('map')} · ${cevir('palettePage')}`, ik: () => ikon('hedef'), calis: () => { const a = suankiAjan() || ajanlar()[0]?.id; git({ sayfa: 'harita', ...(a ? { a } : {}), g: 'suru' }); } },
    { ad: cevir('computer'), alt: `${cevir('map')} · ${cevir('palettePage')}`, ik: () => ikon('bilgisayar'), calis: () => { const a = suankiAjan() || ajanlar()[0]?.id; git({ sayfa: 'harita', ...(a ? { a } : {}), g: 'bilgisayar' }); } },
    { ad: cevir('usage'), alt: cevir('palettePage'), ik: () => ikon('grafik'), tus: [k, '3'], calis: () => git({ sayfa: 'kullanim' }) },
    { ad: cevir('background'), alt: cevir('palettePage'), ik: () => ikon('terminal'), tus: [k, '4'], calis: () => git({ sayfa: 'arkaplan' }) },
    { ad: cevir('settings'), alt: cevir('palettePage'), ik: () => ikon('ayar'), tus: [k, '5'], calis: () => git({ sayfa: 'ayarlar' }) },
    ...ajanlar().map((a) => ({ ad: a.ad, alt: cevir('whatItSees'), ik: () => rozet(a.id), calis: () => git({ sayfa: 'ajan', a: a.id }) })),
    { ad: cevir('newFile'), alt: cevir('paletteAction'), ik: () => ikon('yeni'), tus: [k, 'N'], calis: () => yeniDosya() },
    yer.sayfa === 'dosya' && acik && { ad: cevir('copyPath'), alt: cevir('paletteAction'), ik: () => ikon('kopyala'), calis: () => navigator.clipboard?.writeText(evYolu(acik.yol)).then(() => tost(cevir('pathCopied'))).catch(() => {}) },
    yer.sayfa === 'dosya' && acik && { ad: cevir('history'), alt: cevir('paletteAction'), ik: () => ikon('gecmis'), calis: () => gecmis(acik.yol) },
    { ad: cevir('sidebar'), alt: cevir('paletteAction'), ik: () => ikon('yan'), tus: MAC ? [ctrl, k, 'S'] : [k, 'Shift', 'S'], calis: KOMUT.yan },
    { ad: cevir('askClaude'), alt: cevir('paletteAction'), ik: () => ikon('sohbet'), tus: [alt, k, 'C'], calis: KOMUT.sohbet },
    !/Win/.test(navigator.platform) && { ad: cevir('macTerminal'), alt: cevir('paletteAction'), ik: () => ikon('terminal'), tus: [ctrl, '`'], calis: KOMUT.terminal },
    { ad: cevir('shortcuts'), alt: cevir('paletteAction'), ik: () => ikon('kod'), tus: ['?'], calis: () => kisayollar() },
  ].filter(Boolean) : [];
  let ogeler = [], n = 0, tur = 0;
  const yak = () => {
    if (!ogeler.length) { giris.removeAttribute('aria-activedescendant'); return; }
    n = Math.max(0, Math.min(n, ogeler.length - 1));
    [...liste.children].forEach((x, i) => { const s = i === n; x.setAttribute('aria-selected', String(s)); if (s) x.scrollIntoView({ block: 'nearest' }); });
    giris.setAttribute('aria-activedescendant', 'araSec-' + n);
  };
  const bas = (i) => { const o = ogeler[i]; if (!o) return; w.close(); o.calis ? o.calis() : tut(o.d); };
  const goster = () => {
    liste.replaceChildren(...(ogeler.length ? ogeler.map((o, i) => h('button', { type: 'button', id: 'araSec-' + i, role: 'option', 'aria-selected': String(i === n), onclick: () => bas(i) },
      ...(o.calis
        ? [h('span.araik', o.ik()), h('div.ic_', h('span', o.ad), h('small.kisa', o.alt)), o.tus && h('span.aratus', o.tus.map((t) => h('kbd', t)))]
        : [D.simgeler[o.d.yol] ? h('span.rozet.ozel', simge(o.d.yol)) : rozet(o.d.alan), h('div.ic_', h('span', o.d.baslik), h('small.kisa', alan(o.d.alan).ad + ' / ' + kisaAd(o.d) + (o.satir ? ': ' + o.satir : '')))])))
      : [h('p.bos', { style: 'padding:8px 12px' }, cevir('noFileMatch'))]));
    yak();
  };
  const calis = async () => {
    const q = giris.value.trim(), t = ++tur, s = kucult(q).split(/\s+/).filter(Boolean); n = 0;
    const komut = genel ? (s.length
      ? eylemler.filter((x) => { const tam = kucult(x.ad + ' ' + x.alt); return s.every((w) => tam.includes(w)); }).slice(0, 6)
      : eylemler.slice(0, 6)) : [];
    const dosyalar = suz(q).filter((d) => d.yol !== haric).slice(0, genel && !q ? 8 : 12).map((d) => ({ d }));
    ogeler = q ? [...komut, ...dosyalar] : [...dosyalar, ...komut];
    goster();
    if (q.length < 2) return;
    const r = await api('ara?q=' + encodeURIComponent(q)).catch(() => []);
    if (t !== tur) return;
    const v = new Set(ogeler.filter((o) => o.d).map((o) => o.d.yol));
    ogeler.push(...r.filter((x) => !v.has(x.yol) && x.yol !== haric && dosya(x.yol)).map((x) => ({ d: dosya(x.yol), satir: x.satir })));
    goster();
  };
  giris.addEventListener('input', calis);
  giris.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { if (ogeler.length) { n = (n + 1) % ogeler.length; yak(); } e.preventDefault(); } else if (e.key === 'ArrowUp') { if (ogeler.length) { n = (n - 1 + ogeler.length) % ogeler.length; yak(); } e.preventDefault(); } else if (e.key === 'Enter') { e.preventDefault(); bas(n); } });
  calis();
}
function yeniDosya(sonra) {
  const d = acik && dosya(acik.yol), burada = suankiAjan() || ajanlar()[0]?.id || 'genel';
  const sec = h('select', { 'aria-label': cevir('folder') }, D.alanlar.map((a) => h('option', { value: a.id, selected: a.id === burada }, a.ad)));
  const ad = h('input', { type: 'text', required: true, autocomplete: 'off', spellcheck: false, value: d && !d.hafiza && d.alan === burada && d.rel.includes('/') ? d.rel.replace(/[^/]+$/, '') : '', placeholder: cevir('rulePathExample') });
  const w = pencere('', h('form.ic', { onsubmit: dene(async (e) => { e.preventDefault(); const r = await api('yeni', { alan: sec.value, rel: ad.value.trim() }); w.close(); await yenile(); sonra ? sonra(r.yol) : ac(r.yol); }) },
    h('h2', sonra ? cevir('newRule') : cevir('newFile')), h('label', cevir('folder'), sec), h('label', cevir('pathAndName'), ad), h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('cancel')), h('button.dugme.ana', { type: 'submit' }, cevir('create')))));
  ad.focus(); ad.selectionStart = ad.value.length;
}
function dosyaIslem(p) {
  const d = dosya(p), ad = h('input', { type: 'text', required: true, autocomplete: 'off', spellcheck: false, value: d.rel });
  const gelen = D.dosyalar.filter((x) => x.yol !== p && x.baglar.some((l) => l.hedef === p)).length;
  const w = pencere('', h('form.ic', { onsubmit: dene(async (e) => { e.preventDefault(); if (ad.value.trim() === d.rel) return w.close(); await acik?.sira; const r = await api('tasi', { p, rel: ad.value.trim() }); w.close(); await yenile(true); ac(r.yol); tost(r.guncellenen ? cevir('movedUpdated', { n: r.guncellenen }) : cevir('moved')); }) },
    h('h2', cevir('moveOrRename')), h('p', gelen ? cevir('willUpdatePaths', { n: gelen }) : cevir('noIncomingPaths')), h('label', cevir('newPath'), ad),
    h('div.alt_', h('button.dugme', { type: 'button', style: 'margin-right:auto;color:var(--kirmizi)', onclick: () => { w.close(); sil(p, gelen); } }, cevir('delete')), h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('cancel')), h('button.dugme.ana', { type: 'submit' }, cevir('move')))));
}
function sil(p, gelen, secenek = {}) {
  const d = dosya(p);
  if (!dosyaSilinebilir(d)) return;
  const etiket = standaloneSkillMi(d) ? dosyaKisaAd(d.rel) : d.rel;
  const w = pencere('', h('div.ic', h('h2', cevir('deleteQuestion', { file: etiket })), h('p', cevir('deleteText') + (gelen ? ' ' + cevir('deleteBreaks', { n: gelen }) : '')),
    h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('cancel')), h('button.dugme.ana', { type: 'button', onclick: dene(async () => { await api('cop', { p }); w.close(); secenek.sonra?.(); if (!secenek.kal) git({ sayfa: 'genel' }); await yenile(); tost(cevir('trashed')); }) }, cevir('toTrash')))));
}
const gecmis = dene(async (p) => {
  await acik?.sira;
  const [l, su] = await Promise.all([api('gecmis?p=' + encodeURIComponent(p)), api('dosya?p=' + encodeURIComponent(p))]);
  if (!l.length) return tost(cevir('noHistory'));
  const sag = h('div');
  let seciliIdx = 0;
  const goster = (i, odakla = false) => {
    seciliIdx = i;
    [...sol.children].forEach((x, n) => {
      const aktif = n === i;
      x.classList.toggle('on_', aktif);
      x.setAttribute('aria-current', aktif ? 'true' : 'false');
      if (aktif && odakla) { x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); }
    });
    const v = l[i], sonraki = i ? l[i - 1].metin : su.metin;
    doldur(sag, h('p', cevir('historyDiff')), h('div.fark', fark(v.metin, sonraki).map(([t, s]) => (t === '+' ? h('ins', s || ' ') : t === '-' ? h('del', s || ' ') : h('span', s + '\n')))),
      h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('close')), h('button.dugme.ana', { type: 'button', onclick: dene(async () => { await api('dosya', { p, metin: v.metin, ozet: su.ozet }); w.close(); await yenile(); dosyaSayfasi(p, true); tost(cevir('restored')); }) }, cevir('restoreBefore'))));
  };
  const sol = h('div.liste', {
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !l.length) return;
      const hedef = e.key === 'ArrowDown' ? (seciliIdx + 1) % l.length
        : e.key === 'ArrowUp' ? (seciliIdx - 1 + l.length) % l.length
        : e.key === 'Home' ? 0
        : e.key === 'End' ? l.length - 1 : null;
      if (hedef === null) return;
      e.preventDefault();
      goster(hedef, true);
    },
  }, l.map((v, i) => h('button', { type: 'button', onclick: () => goster(i) }, new Date(v.zaman).toLocaleString(LOKAL, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), h('small', v.kim === 'sen' ? cevir('fromClue') : cevir('fromOutside')))));
  const w = pencere('.gec', h('div.ic', h('h2', cevir('history')), h('div.gecizgara', sol, sag)));
  goster(0);
});

// ---------- Claude sohbeti ----------
const ctx = { devret: (alan_, oturum) => devirAc(ctx, { alan: alan_, oturum, taslak: () => panel?.taslak(), basla: (g) => { sohbetAc(true); panel.devret(g); } }), motorVer, sohbetMenu: (...a) => sohbetMenu(ctx, ...a), devamEt: (s) => { sohbetAc(); panel.devam(s); }, D: () => D, rozet, simge, dosya, alan, ajanlar, ac, sil: (p, secenek) => sil(p, D.dosyalar.filter((x) => x.yol !== p && x.baglar.some((l) => l.hedef === p)).length, secenek), suankiAjan: () => suankiAjan(), acikDosya: () => (yer.sayfa === 'dosya' ? dosya(yer.p) : null), kayitBekle: async () => acik?.sira,
  bagla: (a, b) => dene(bagla)(a, b), durumVer: (...a) => durumVer(...a), ara: (...a) => ara(...a), yeniDosya: (...a) => yeniDosya(...a), pencere, yenile: () => yenile(), kurallar: (a) => git({ sayfa: 'kurallar', a }), detay: (a, secenek = {}) => {
    // Detaydan geri dönüş, özellikle Swarm içindeki seçili görevi koruyacak
    // şekilde mevcut bağlamı saklar.
    const swarmDonus = secenek.kaynak === 'suru' ? { sayfa: 'harita', ...(yer.a ? { a: yer.a } : {}), g: 'suru' } : null;
    detayDonus = swarmDonus || (yer.g !== 'detay' ? { ...yer } : null);
    const donus = detayDonus;
    git({ sayfa: 'harita', a, g: 'detay', ...(donus ? { donusSayfa: donus.sayfa, ...(donus.a ? { donusA: donus.a } : {}), ...(donus.g ? { donusG: donus.g } : {}) } : {}) });
  } };
let panel = null;
function sohbetAc(v = true) {
  $('#sohbet').classList.toggle('kapali', !v);
  yerel('sohbet', v);
  const canli = document.body.classList.contains('canlisayfa');
  $('#cubuk button[aria-controls="sohbet"]')?.setAttribute('aria-pressed', String(Boolean(v && !canli)));
}
function sohbetKur() { document.body.classList.toggle('yansiz', !!yerel('yansiz')); panel = sohbetYap($('#sohbet'), ctx, { kapat: () => sohbetAc(false) }); sohbetAc(yerel('sohbet') !== false); }
const sohbetUst = () => panel?.ust();

// ---------- canlı güncelleme ----------
async function yenile(sessiz) { D = await api('durum'); if (sahne && !sessiz) { yanCiz(); sahne.guncelle(); } else if (!sessiz) { if (yer.sayfa === 'dosya' && dosya(yer.p)) { yanCiz(); sohbetUst(); altCiz(); } else { const k = $('#ana').scrollTop; ciz(); $('#ana').scrollTop = k; } } }
function dinle() {
  const e = new EventSource('/api/olay?k=' + ANAHTAR);
  e.onmessage = dene(async (m) => {
    const o = JSON.parse(m.data);
    if (o.t === 'canli') { hareketOlay(o); detayOlay(o); return canliOlay(o, ctx); }
    if (o.t === 'suru') return suruOlay(o);
    if (o.t === 'calisan') { calisanOlay(o); return detayOlay(o); }
    if (o.t === 'terminal') return terminal?.olay(o);
    if (o.t === 'sohbetler') return sohbetYenile();
    if (o.t === 'sinir') { sinirGeldi(o.sinir); return devirYenile(); }
    await yenile();
    if (!acik || !o.yollar.includes(acik.yol)) return;
    if (o.kaynak === ISTEMCI) { if (!acik.ed.yazilyor() && !acik.ham) acik.ed.goster(false); return; } // yeni bağlantılar tıklanır olsun
    const v = await api('dosya?p=' + encodeURIComponent(acik.yol)).catch(() => null);
    if (!v || v.ozet === acik.ozet || acik.ed.yazilyor()) return; // yazarken gelirse kayıtta çakışma sorulur
    const k = $('#ana').scrollTop; await dosyaSayfasi(acik.yol, true); $('#ana').scrollTop = k;
  });
  // sunucu yeniden başladıysa anahtar değişmiştir: ayağa kalkınca sayfayı yenile
  e.onerror = () => {
    e.close();
    const bak = async () => {
      if (acik?.ed.yazilyor()) return setTimeout(bak, 1500);
      try { if ((await fetch('/')).ok) return location.reload(); } catch {}
      setTimeout(bak, 1000);
    };
    setTimeout(bak, 500);
  };
}
document.addEventListener('keydown', (e) => {
  if (!D) return;
  if (e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'Backquote') { e.preventDefault(); return KOMUT.terminal(); }
  if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input,textarea,select,[contenteditable],#terminal')) { e.preventDefault(); return KOMUT.kisayol(); }
  const k = e.key.toLowerCase(), modal = modalAcik();
  if (!modal && ((MAC && e.metaKey && e.ctrlKey && !e.altKey && !e.shiftKey) || (!MAC && e.ctrlKey && e.shiftKey && !e.metaKey && !e.altKey)) && e.code === 'KeyS') { e.preventDefault(); return KOMUT.yan(); }
  if (!modal && ((MAC && e.metaKey && e.altKey && !e.ctrlKey) || (!MAC && e.ctrlKey && e.altKey && !e.metaKey)) && !e.shiftKey && e.code === 'KeyC') { e.preventDefault(); return KOMUT.sohbet(); }
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
  if (!MAC && e.target.closest?.('#terminal')) return;
  if (k === 'k') { e.preventDefault(); ara(); } else if (k === 'n') { e.preventDefault(); KOMUT.yeni(); }
  else if (modal) return;
  else if (k === 's' && yer.sayfa === 'dosya' && acik) { e.preventDefault(); Promise.resolve(acik.kaydetSimdi?.()).then(() => { if (!acik?.cakisma && !acik?.hata) tost(cevir('saved')); }); }
  else if (k === '[') { e.preventDefault(); history.back(); } else if (k === ']') { e.preventDefault(); history.forward(); }
  else if (k === '1') { e.preventDefault(); KOMUT.genel(); } else if (k === '2') { e.preventDefault(); KOMUT.harita(); }
  else if (k === '3') { e.preventDefault(); git({ sayfa: 'kullanim' }); } else if (k === '4') { e.preventDefault(); git({ sayfa: 'arkaplan' }); }
  else if (k === '5') { e.preventDefault(); git({ sayfa: 'ayarlar' }); }
});

try {
  D = await api('durum');
  if (!acikDallar.size) for (const a of ajanlar()) if (Object.entries(motorDurumu(a.id, seciliMotor)).some(([p, s]) => s.d === 'bastan' && dosya(p)?.alan === a.id && !dosya(p)?.hafiza)) acikDallar.add(a.id);
  sohbetKur(); isikBagla($('#ana'), '.rb-spot'); terminal = terminalYap($('#terminal'), { klasor: () => suankiAjan() }); sohbetYenile(); devirYenile().catch(() => {}); yer = adrestenOku(); ciz(); dinle();
} catch (e) { doldur($('#ana'), h('div.sayfa', h('h1.bas', cevir('couldNotOpen')), h('p.alt', e.message))); }
