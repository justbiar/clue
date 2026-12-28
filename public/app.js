import { $, h, doldur, api, tost, dene, ikon, fark, ANAHTAR, ISTEMCI } from './ortak.js';
import { duzenleyici } from './duzenleyici.js';
import { haritaCiz } from './harita.js';
import { canliHarita, canliOlay } from './canli.js';
import { sohbetYap } from './sohbet.js';
import { simgeCiz, simgePenceresi } from './simge.js';
import { sohbetListesi, sohbetYenile, sohbetMenu } from './sohbetler.js';

const yerel = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('defter.' + k)); localStorage.setItem('defter.' + k, JSON.stringify(v)); } catch { return null; } };
let D = null;                                  // sunucudan gelen durum
let yer = { sayfa: 'genel' };
const acikDallar = new Set(yerel('dallar') || []);
let acik = null;                               // { yol, ozet, metin, ed, ham }
const dosya = (p) => D.dosyalar.find((d) => d.yol === p);
const alan = (id) => D.alanlar.find((a) => a.id === id);
const ajanlar = () => D.alanlar.filter((a) => a.id !== 'genel');
const kisaAd = (d) => (d.hafiza ? 'Hafıza/' : '') + d.rel;
const RENK = ['#e0793f', '#e5484d', '#7c5cfc', '#0a84d0', '#1f9d6b', '#c2459b', '#b8860b', '#4a6fa5'];
const simge = (k, varsayilan) => simgeCiz(D.simgeler[k], varsayilan);
// Birkaç ajan aynı kelimeyle başlıyorsa ("site ana", "site-blog") o kelime atlanır, harfler ayrışsın.
const basHarf = (ad) => { const [ilk, ...k] = ad.split(/[\s_-]+/), ayni = (x) => x.split(/[\s_-]+/)[0].toLowerCase() === ilk.toLowerCase(); return ((k.length && ajanlar().filter((a) => ayni(a.ad)).length > 1 ? k.join('') : ad) || ad).charAt(0).toLocaleUpperCase('tr'); };
const rozet = (id, boy = '') => (D.simgeler[alan(id).kok] ? h('span.rozet.ozel' + boy, { 'aria-hidden': 'true' }, simge(alan(id).kok)) : id === 'genel' ? h('span.rozet' + boy, { style: '--r:#6e6e78', 'aria-hidden': 'true' }, '∗') : h('span.rozet' + boy, { style: `--r:${RENK[ajanlar().findIndex((a) => a.id === id) % RENK.length]}`, 'aria-hidden': 'true' }, basHarf(alan(id).ad)));
if (new URLSearchParams(location.search).has('mac')) document.documentElement.classList.add('mac');

function simgeSec(k, ad) {
  const eski = D.simgeler[k] || null, koy = async (s) => { await api('simge', { k, s }); await yenile(); };
  simgePenceresi({ pencere, ad, simdiki: eski, hata: tost, ver: dene(async (s) => { await koy(s); tost(s ? `${ad} simgesi değişti.` : `${ad} eski simgesine döndü.`, 'Geri al', dene(() => koy(eski))); }) });
}
const sagTik = (k, ad) => (e) => { e.preventDefault(); e.stopPropagation(); simgeSec(k, ad); };
const simgeDugme = (k, ad, ic) => h('button.simdugme', { title: 'Simgeyi değiştir', 'aria-label': `${ad} simgesini değiştir`, onclick: () => simgeSec(k, ad) }, ic);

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
  yer = y;
  const s = '#' + new URLSearchParams(y);
  if (ekle && location.hash !== s) history.pushState(null, '', s);
  ciz();
  const ana = $('#ana'); ana.scrollTop = 0; ana.classList.remove('gir'); void ana.offsetWidth; if (document.visibilityState === 'visible') { ana.classList.add('gir'); setTimeout(() => ana.classList.remove('gir'), 300); } // zamanlayıcı kaldırır: arka plandaki pencerede sayfa görünmez kalmasın
}
const ac = (p) => (dosya(p) ? git({ sayfa: 'dosya', p }) : tost('Bu dosya artık yok.'));
function adrestenOku() {
  const y = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  if (!y.sayfa || (y.sayfa === 'dosya' && !dosya(y.p)) || (y.a && !alan(y.a))) return { sayfa: 'genel' };
  return y;
}
window.addEventListener('popstate', () => { yer = adrestenOku(); ciz(); });
function ciz() {
  sahne?.kapat(); sahne = null;
  document.body.classList.toggle('canlisayfa', yer.sayfa === 'harita' && yer.g !== 'adim');
  if (yer.sayfa === 'dosya' && !dosya(yer.p)) yer = { sayfa: 'genel' };
  if (yer.sayfa !== 'dosya') acik = null;
  yanCiz(); sohbetUst(); cubukCiz();
  if (yer.sayfa === 'dosya') return dosyaSayfasi(yer.p);
  if (yer.sayfa === 'ajan') return ajanSayfasi(yer.a);
  if (yer.sayfa === 'harita') return haritaSayfasi(yer.a);
  genelSayfasi();
}
const suankiAjan = () => { if (yer.sayfa === 'dosya') { const a = dosya(yer.p)?.alan; if (a && a !== 'genel') return a; } else if (yer.a) return yer.a; return null; };

// ---------- araç çubuğu ve menüler: Mac penceresi window.defter(...) çağırır ----------
const KOMUT = {
  yan: () => { document.body.classList.toggle('yansiz'); yerel('yansiz', document.body.classList.contains('yansiz')); },
  geri: () => history.back(), ileri: () => history.forward(), ara: () => ara(), yeni: () => !$('dialog[open]') && yeniDosya(),
  genel: () => git({ sayfa: 'genel' }), harita: () => git({ sayfa: 'harita', a: suankiAjan() || ajanlar()[0].id }),
  sohbet: () => { if (document.body.classList.contains('canlisayfa')) return; const kapali = $('#sohbet').classList.contains('kapali'); sohbetAc(kapali); if (kapali) panel.odak(); },
};
window.defter = (ne) => { if (D && KOMUT[ne]) KOMUT[ne](); };
function cubukCiz() {
  const canli = document.body.classList.contains('canlisayfa'), d = yer.sayfa === 'dosya' && dosya(yer.p);
  const baslik = d ? d.rel.split('/').at(-1).replace(/\.md$/, '') : yer.sayfa === 'ajan' ? alan(yer.a).ad : yer.sayfa === 'harita' ? 'Harita' : 'Genel Bakış';
  const alt = d ? [alan(d.alan).ad, ...d.rel.split('/').slice(0, -1)].join(' / ') : yer.sayfa === 'ajan' ? 'Ne görüyor?' : `${ajanlar().length} ajan, ${D.dosyalar.length} dosya`;
  document.title = baslik;
  window.webkit?.messageHandlers?.defter?.postMessage({ baslik, alt, sohbet: !canli });
  const b = (ne, ik, t, ek) => h('button' + (ne === 'yeni' ? '.itici' : ''), { title: t, 'aria-label': t, onclick: KOMUT[ne], ...ek }, ikon(ik));
  doldur($('#cubuk'), b('yan', 'yan', 'Kenar çubuğu'), b('geri', 'geri', 'Geri'), b('ileri', 'ok', 'İleri'), h('b', baslik), b('yeni', 'yeni', 'Yeni dosya (⌘N)'), b('ara', 'ara', 'Ara veya git (⌘K)'), b('sohbet', 'sohbet', 'Claude\'a sor', { disabled: canli }));
}

// ---------- yan menü ----------
function yanCiz() {
  const yan = $('#yan'), kay = yan.scrollTop;
  const sat = (ik, ad, secili, onclick) => h('button.sat' + (secili ? '.secili' : ''), { onclick, 'aria-current': secili ? 'page' : null }, ikon(ik), h('span.ad', ad));
  const dal = (anahtar, etiket, icerik, ek, sinif = '', on = null, yolu = null) => {
    const a = acikDallar.has(anahtar);
    return h('div' + sinif + (a ? '.acik' : ''), h('button.sat', { 'aria-expanded': String(a), title: yolu && 'Sağ tık: simge seç', oncontextmenu: yolu && sagTik(yolu, etiket), onclick: () => { a ? acikDallar.delete(anahtar) : acikDallar.add(anahtar); yerel('dallar', [...acikDallar]); yanCiz(); } }, ikon('ok', 'ok'), on, h('span.ad', etiket), ek), a && h('div.cocuk', icerik()));
  };
  const dosyaSat = (d, ajanId) => {
    const s = D.ajanlar[ajanId]?.[d.yol]?.d;
    return h('button.sat' + (yer.p === d.yol ? '.secili' : ''), { title: `${d.baslik}\nSağ tık: simge seç`, oncontextmenu: sagTik(d.yol, d.rel.split('/').at(-1).replace(/\.md$/, '')), onclick: () => ac(d.yol) }, simge(d.yol, s === 'gizli' ? 'kapaligoz' : 'dosya'), h('span.ad' + (s === 'bastan' ? '.bastan-ad' : s === 'gizli' ? '.gizli-ad' : ''), d.rel.split('/').at(-1).replace(/\.md$/, '')));
  };
  const agac = (liste, on, ajanId, anahtar) => {
    const klasor = new Map(), burada = [];
    for (const d of liste) { const k = d.rel.slice(on.length).split('/'); if (k.length > 1) { if (!klasor.has(k[0])) klasor.set(k[0], []); klasor.get(k[0]).push(d); } else burada.push(d); }
    return [
      surumle(burada).map((g) => (g.length === 1 ? dosyaSat(g[0], ajanId) : [dosyaSat(g[0], ajanId), dal(`${anahtar}/${on}${g[0].rel}#s`, h('span.kisa', `${g.length - 1} eski sürüm`), () => g.slice(1).map((d) => dosyaSat(d, ajanId)))])),
      [...klasor].sort(([a], [b]) => a.localeCompare(b, 'tr')).map(([k, l]) => {
        let yolu = k; // tek çocuklu klasörleri tek satırda birleştir
        for (;;) { const p = on + yolu + '/'; const s = new Set(l.map((d) => d.rel.slice(p.length).split('/')).map((x) => (x.length > 1 ? x[0] : ''))); if (s.size === 1 && !s.has('')) yolu += '/' + [...s][0]; else break; }
        return dal(`${anahtar}/${on}${yolu}`, yolu, () => agac(l, on + yolu + '/', ajanId, anahtar), h('span.sayi', l.length), '', simge(`${alan(l[0].alan).kok}/${on}${yolu}`, 'klasor'), `${alan(l[0].alan).kok}/${on}${yolu}`);
      }),
    ];
  };
  const ustu = h('div.ust',
      sat('ev', 'Genel bakış', yer.sayfa === 'genel', () => git({ sayfa: 'genel' })),
      sat('harita', 'Harita', yer.sayfa === 'harita', KOMUT.harita),
    h('div.sekme.yansekme', [['dosya', 'Dosyalar'], ['sohbet', 'Sohbetler']].map(([v, t]) => h('button', { 'aria-pressed': String(yanTur === v), onclick: () => turSec(v) }, t))));
  if (yanTur === 'sohbet') { doldur(yan, ustu, sohbetListesi(ctx)); yan.scrollTop = kay; return; }
  doldur(yan, ustu,
    h('div.yanbas', 'Ajanlar'),
    ...D.alanlar.map((a) => {
      const l = D.dosyalar.filter((d) => d.alan === a.id && !d.hafiza), hf = D.dosyalar.filter((d) => d.alan === a.id && d.hafiza);
      return dal(a.id, a.ad, () => [
        a.id !== 'genel' && sat('goz', 'Ne görüyor?', yer.sayfa === 'ajan' && yer.a === a.id, () => git({ sayfa: 'ajan', a: a.id })),
        agac(l, '', a.id, a.id),
        hf.length > 0 && dal(a.id + '#hafiza', 'Claude\'un hafızası', () => hf.map((d) => dosyaSat(d, a.id)), h('span.sayi', hf.length), '', ikon('beyin')),
      ], h('span.sayi', l.length), '.alan', rozet(a.id), a.kok);
    }));
  yan.scrollTop = kay;
}
let yanTur = yerel('yanTur') || 'dosya';
const turSec = (t) => { yanTur = t; yerel('yanTur', t); yanCiz(); $('#yan').scrollTop = 0; };

// ---------- genel bakış ----------
function kirikBul() { return D.dosyalar.flatMap((d) => (d.hafiza ? [] : [...new Set(d.baglar.filter((l) => l.kirik).map((l) => l.ref))].map((ref) => ({ d, ref })))); }
const claudeaVer = (a, mesaj) => { sohbetAc(); panel.sec(a, 'duzenle'); panel.yaz(mesaj); };
function kalem(d, sag, ek) { return h('button.kalem', { onclick: () => ac(d.yol) }, D.simgeler[d.yol] ? h('span.rozet.ozel', simge(d.yol)) : rozet(d.alan), h('div.ic_', h('span', d.rel.split('/').at(-1).replace(/\.md$/, '')), h('small.kisa', [alan(d.alan).ad, ...(d.hafiza ? ['Hafıza'] : []), ...d.rel.split('/').slice(0, -1)].join(' / '))), sag && h('span.sag', { title: sag }, sag), ek); }
function genelSayfasi() {
  const kirik = kirikBul();
  const kuralsiz = ajanlar().filter((a) => !Object.entries(D.ajanlar[a.id]).some(([p, s]) => s.d === 'bastan' && dosya(p).alan === a.id && !dosya(p).hafiza));
  const sorun = (baslik, acikla, satirlar, dugme) => satirlar.length > 0 && h('section.sorun', h('h2', baslik, h('span.adet', satirlar.length), dugme), h('p', acikla), h('div.grupk', satirlar.slice(0, 8)), satirlar.length > 8 && h('details', h('summary', `${satirlar.length - 8} tane daha`), h('div.grupk', satirlar.slice(8))));
  const son = [...D.dosyalar].filter((d) => !d.hafiza).sort((a, b) => b.mtime - a.mtime).slice(0, 6);
  doldur($('#ana'), h('div.sayfa.genis',
    h('h1.bas', 'Neyin nerede?'),
    h('p.alt', 'Her klasör bir ajan. ', h('span.bastan-ad', 'Sarı işaretli'), ' dosyaları Claude o klasörde açılır açılmaz okur, diğerlerine gerekince bakar.'),
    h('div.ajanlar', ajanlar().map((a) => {
      const s = D.ajanlar[a.id], l = D.dosyalar.filter((d) => d.alan === a.id && !d.hafiza);
      const b = l.filter((d) => s[d.yol]?.d === 'bastan'), say = { bastan: 0, gerekince: 0, habersiz: 0, gizli: 0 };
      for (const d of l) { const x = s[d.yol]?.d; say[x === 'yol' || x === 'klasor' ? 'gerekince' : x ?? 'habersiz']++; }
      const AD = { bastan: ['baştan', '--ip'], gerekince: ['gerekince', '--claude'], habersiz: ['haberi yok', '--silik'], gizli: ['göremez', '--kirmizi'] }, dolu = Object.entries(say).filter(([, n]) => n);
      return h('div.ajan', h('div.kimlik', rozet(a.id, '.buyuk'), h('div', h('h2', h('button', { onclick: () => git({ sayfa: 'ajan', a: a.id }) }, a.ad)), h('p', `${l.length} dosya`))),
        h('div.oran', { 'aria-hidden': 'true' }, dolu.map(([k, n]) => h('i.' + k, { style: `flex:${n}` }))),
        h('div.olcek', dolu.map(([k, n]) => h('span', { style: `--n:var(${AD[k][1]})` }, `${n} ${AD[k][0]}`))),
        h('div.dosyalar', b.length ? b.map((d) => h('button', { title: 'Baştan okuyor, aç', onclick: () => ac(d.yol) }, h('span.bastan-ad', d.rel.replace(/\.md$/, '')))) : h('p', 'Baştan okuduğu kendi dosyası yok.')),
        h('div.islem', h('button.dugme', { onclick: () => git({ sayfa: 'ajan', a: a.id }) }, ikon('goz'), 'Ne görüyor?'), h('button.dugme', { onclick: () => { sohbetAc(); panel.sec(a.id); panel.odak(); } }, ikon('sohbet'), 'Konuş')));
    })),
    sorun('Kuralsız başlayan ajanlar', 'Claude bu klasörlerde açılınca klasöre ait hiçbir kural okumuyor. Bir dosyayı baştan okutmak için ajanın sayfasına gir.', kuralsiz.map((a) => h('button.kalem', { onclick: () => git({ sayfa: 'ajan', a: a.id }) }, rozet(a.id), h('div.ic_', h('span', a.ad)), ikon('ok')))),
    sorun('Kopuk bağlantılar', 'Bu dosyalar artık olmayan bir dosyayı gösteriyor.', kirik.map(({ d, ref }) => kalem(d, ref)),
      kirik.length > 0 && kirik.every((k) => k.d.alan === kirik[0].d.alan) && h('button.dugme', { onclick: () => claudeaVer(kirik[0].d.alan, 'Şu kopuk bağlantıları düzelt. Doğru dosyayı bul, bulamazsan silme, bana sor:\n' + kirik.map((k) => `- ${k.d.rel}: ${k.ref}`).join('\n')) }, ikon('sohbet'), 'Claude\'a ver')),
    sorun('Sınırını aşan kurallar', 'Kendi koyduğun satır sınırını geçmiş dosyalar.', D.sinirlar.map((s) => kalem(dosya(s.yol), `${s.satir} satır, sınır ${s.sinir}`)),
      D.sinirlar.length > 0 && h('button.dugme', { onclick: () => claudeaVer(dosya(D.sinirlar[0].yol).alan, 'Şu dosyalar satır sınırını aştı. Kural bakımı dosyasındaki adımlara uyarak kısalt, çelişki varsa bana sor:\n' + D.sinirlar.map((s) => `- ${dosya(s.yol).rel}: ${s.satir} satır, sınır ${s.sinir}`).join('\n')) }, ikon('sohbet'), 'Claude\'a ver')),
    sorun('Aslı kaybolan ortak kurallar', 'Ajan eski kopyayı okumaya devam ediyor. Aslı geri gelirse kendiliğinden bağlanır.', D.oksuz.map((k) => h('button.kalem', { title: 'Kopyayı kaldır', onclick: dene(async () => { await api('kopya-sil', k); await yenile(); }) }, rozet(k.alan), h('div.ic_', h('span', k.asil.split('/').at(-1))), h('span.sag', 'Kopyayı kaldır')))),
    h('section.sorun', h('h2', 'Son değişenler'), h('div.grupk', son.map((d) => kalem(d, new Date(d.mtime).toLocaleString('tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))))),
  ));
}

// ---------- ajan sayfası ----------
async function durumVer(a, p, durum) {
  const l = [p].flat(), eski = l.map((x) => [x, D.ajanlar[a][x]?.d]), eskiSira = D.siraVar.includes(a) && D.sira[a];
  await api('gorunurluk', { alan: a, yollar: l, durum }); await yenile();
  const ad = l.length > 1 ? `${l.length} dosya` : dosya(l[0]).rel.split('/').at(-1), A = alan(a).ad;
  tost({ bastan: `${A} artık baştan okuyacak: ${ad}`, gerekince: `${A} gerekince okuyacak: ${ad}`, gizli: `${A} artık okumayacak: ${ad}` }[durum], 'Geri al', dene(async () => {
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
  tost(mesaj, 'Geri al', dene(async () => {
    for (const [p, s] of ilk) await api('gorunurluk', { alan: a, p, durum: s === 'gizli' || !s ? 'gizli' : 'gerekince' });
    await api('sira', { alan: a, yollar: eski }); await yenile();
  }));
}
const oneAl = (a, p) => siraVer(a, [p, ...D.sira[a].filter((x) => x !== p)], `${alan(a).ad} ilk önce bunu okuyacak: ${dosya(p).rel.split('/').at(-1)}`);
function durumSec(a, d) {
  const s = D.ajanlar[a]?.[d.yol]?.d, su = s === 'bastan' && D.siraVar.includes(a) && D.sira[a][0] === d.yol ? 'ilk' : ['bastan', 'gizli'].includes(s) ? s : 'gerekince';
  return h('select', { 'aria-label': `${d.rel} görünürlüğü`, onchange: dene(async (e) => { const v = e.target.value; e.target.value = su; if (v === 'ilk') await oneAl(a, d.yol); else if (su === 'ilk' && v === 'bastan') await siraVer(a, [...D.sira[a].slice(1), d.yol], 'Sıranın sonuna alındı.'); else await durumVer(a, d.yol, v); }) },
    [['ilk', 'İlk önce okusun'], ['bastan', 'Baştan bilsin'], ['gerekince', 'Gerekince okusun'], ['gizli', 'Göremesin']].map(([v, t]) => h('option', { value: v, selected: v === su }, t)));
}
const sayi = (n) => n.toLocaleString('tr-TR');
function ajanSayfasi(id) {
  const a = alan(id), s = D.ajanlar[id];
  const grup = { bastan: [], gerekince: [], habersiz: [], gizli: [] };
  for (const d of D.dosyalar) { const x = s[d.yol]; if (x) (grup[x.d === 'yol' || x.d === 'klasor' ? 'gerekince' : x.d]).push(d); }
  const satirT = grup.bastan.reduce((t, d) => t + d.satir, 0), tokenT = grup.bastan.reduce((t, d) => t + d.token, 0);
  const sirali = D.siraVar.includes(id), sira = D.sira[id];
  const DURUM = { 's-bastan': 'bastan', 's-yol': 'gerekince', 's-gizli': 'gizli' };
  function tut(o, p) {
    if (o.button || o.target.closest('select,.one')) return;
    let g = null, yeri = null, son = o, kay = 0; const ana = $('#ana');
    const temiz = () => document.querySelectorAll('.sutun.ustunde,.kart.ustte,.kart.altta').forEach((x) => x.classList.remove('ustunde', 'ustte', 'altta'));
    const bak = () => {
      temiz(); yeri = null; const el = document.elementFromPoint(son.clientX, son.clientY), st = el?.closest('.sutun'); if (!st) return;
      const durum = DURUM[[...st.classList].find((x) => DURUM[x])], k = durum === 'bastan' && el.closest('.kart');
      if (k && k.dataset.p !== p) { const r = k.getBoundingClientRect(), alta = son.clientY > r.top + r.height / 2; k.classList.add(alta ? 'altta' : 'ustte'); yeri = { durum, p: k.dataset.p, alta }; }
      else { if (s[p]?.d !== durum) st.classList.add('ustunde'); yeri = { durum }; }
    };
    const oyna = (q) => {
      son = q; if (!g) { if (Math.hypot(q.clientX - o.clientX, q.clientY - o.clientY) < 6) return; g = h('div.hayalet', dosya(p).rel.split('/').at(-1).replace(/\.md$/, '')); document.body.append(g); document.body.classList.add('suruyor'); kay = setInterval(() => { const r = ana.getBoundingClientRect(), y = son.clientY; const d = y < r.top + 50 ? -14 : y > r.bottom - 50 ? 14 : 0; if (d) { ana.scrollTop += d; bak(); } }, 16); }
      g.style.transform = `translate(${q.clientX + 12}px,${q.clientY + 10}px)`; bak();
    };
    const bitir = dene(async (q) => {
      removeEventListener('pointermove', oyna); removeEventListener('pointerup', bitir); removeEventListener('pointercancel', bitir); removeEventListener('keydown', esc, true); clearInterval(kay);
      if (!g) return; g.remove(); temiz(); document.body.classList.remove('suruyor');
      addEventListener('click', yut, { capture: true, once: true }); setTimeout(() => removeEventListener('click', yut, true), 50);
      if (q.type !== 'pointerup' || !yeri || !dosya(p)) return;
      if (yeri.p) { const l = D.sira[id].filter((x) => x !== p), n = l.indexOf(yeri.p); if (n < 0) return; l.splice(n + (yeri.alta ? 1 : 0), 0, p); return siraVer(id, l, `${alan(id).ad} okuma sırası değişti.`); }
      if (D.ajanlar[id][p]?.d !== yeri.durum) await durumVer(id, p, yeri.durum);
    });
    const yut = (e) => { e.stopPropagation(); e.preventDefault(); }, esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); bitir(e); } };
    addEventListener('pointermove', oyna); addEventListener('pointerup', bitir); addEventListener('pointercancel', bitir); addEventListener('keydown', esc, true);
  }
  const kart = (d, no) => {
    const x = s[d.yol], ayarlanir = !d.hafiza && (d.alan === id || d.alan === 'genel');
    const kim = x.kim && dosya(x.kim);
    const b = Number.isInteger(no);
    const olcu = b && `~${sayi(d.token)} token · ${d.satir} satır · ${d.alan === 'genel' ? 'Bütün ajanlarda' : d.alan !== id ? alan(d.alan).ad : d.hafiza ? 'Hafıza' : 'Bu klasör'}`;
    const k = h('div.kart' + (ayarlanir || b ? '.tutulur' : ''), { onpointerdown: (e) => (ayarlanir || b) && tut(e, d.yol) }, b && sirali && h('b.no', no + 1), simge(d.yol, 'dosya'),
      h('button.g', { onclick: () => ac(d.yol), title: d.rel }, h('span', d.rel.split('/').at(-1).replace(/\.md$/, '')), h('small.kisa', b && { title: olcu }, x.d === 'yol' && kim ? `${kim.rel.split('/').at(-1)} söylüyor` : b ? olcu : d.baslik)),
      b && (no > 0 || !sirali) && h('button.one', { title: 'İlk önce okusun', 'aria-label': `${d.rel} ilk önce okunsun`, onclick: dene(() => oneAl(id, d.yol)) }, ikon('gonder')), ayarlanir && durumSec(id, d));
    k.dataset.p = d.yol;
    return k;
  };
  const grupla = (l) => { const g = new Map(); for (const d of l) { const k = d.alan === 'genel' ? 'Bütün ajanlarda geçerli' : d.alan !== id ? alan(d.alan).ad : d.hafiza ? 'Hafıza' : d.rel.includes('/') ? d.rel.split('/')[0] + '/' : 'Ana klasör'; if (!g.has(k)) g.set(k, []); g.get(k).push(d); } return [...g]; };
  const listele = (l, kapali) => grupla(l).map(([k, x]) => (kapali && x.length > 8 ? h('details', h('summary', `${k} (${x.length})`), x.map((d) => kart(d))) : [h('h3', k), x.map((d) => kart(d))]));
  const sutun = (sinif, durum, baslik, acikla, ...ic) => {
    return h('section.sutun.s-' + sinif, h('h2', ikon({ bastan: 'simsek', yol: 'dosya', gizli: 'kapaligoz' }[sinif]), baslik), h('p', acikla), ic);
  };
  doldur($('#ana'), h('div.sayfa.genis',
    h('div.ajanbas', simgeDugme(a.kok, a.ad, rozet(id, '.buyuk')), h('div', h('h1.bas', `${a.ad} ne görüyor?`),
      h('p.alt', 'Dosyayı sütundan sütuna sürükle. Baştan bilinenleri kendi içinde de sıralayabilirsin. Bir sonraki Claude oturumunda geçerli olur.'))),
    h('div.cubuk', h('button.dugme', { onclick: () => git({ sayfa: 'harita', a: id }) }, ikon('harita'), 'Haritada gör'), h('button.dugme', { onclick: () => { sohbetAc(); panel.sec(id); panel.odak(); } }, ikon('sohbet'), 'Bu ajanla konuş')),
    h('div.sutunlar',
      sutun('bastan', 'bastan', 'Baştan bilir', `Oturum açılınca okunur. Şu an ${grup.bastan.length} dosya, ${satirT} satır, tahminen ~${sayi(tokenT)} token. Ne kadar kısaysa o kadar iyi uyar.`, h('div.sirabas', h('span', sirali ? 'Okuma sırası' : 'Sıra verilmedi. Sürükle veya oka bas.'), sirali && h('button.dugme', { onclick: dene(() => siraVer(id, [], 'Okuma sırası kalktı.')) }, 'Sırayı kaldır')), sira.map((p, i) => kart(dosya(p), i))),
      sutun('yol', 'gerekince', 'Gerekince okur', 'Yolu bir kuralda veya klasör listesinde yazıyor. İşi oraya gelince açıp okur.', listele(grup.gerekince, true),
        grup.habersiz.length > 0 && [h('h3', 'Haberi yok'), h('p.bos', 'Okuyabilir ama hiçbir kural bu dosyalardan söz etmiyor.'), listele(grup.habersiz, true)]),
      sutun('gizli', 'gizli', 'Göremez', 'Dosya araçlarıyla açamaz ve baştan yüklenmez.', grup.gizli.length ? grup.gizli.map((d) => kart(d)) : h('p.bos', 'Saklamak istediğin dosyayı buraya sürükle.'))),
    h('div.uyari', { style: 'margin-top:36px' }, 'Baştan bilinen dosyaların hepsi oturum açılırken birlikte yüklenir. Verdiğin sıra Claude\'a hangisine önce bakacağını söyler. Bu ayarlar yalnız Claude Code için geçerli. Gemini ve GPT bunları tanımaz, onlar AGENTS.md dosyasını okur. "Göremez" bir kasa değil: Claude terminal komutuyla klasörün tamamını ararsa içerikten parçalar görebilir. Şifre gibi şeyleri MD dosyasına yazma. Skill ve eklentiler burada görünmez.'),
  ));
}

// ---------- harita ----------
let sahne = null;
function haritaSayfasi(id) {
  const adim = yer.g === 'adim', tuval = h('div.tuval' + (adim ? '' : '.canlit'));
  const tur = (g, t) => h('button', { 'aria-pressed': String(adim === (g === 'adim')), onclick: () => git({ sayfa: 'harita', a: id, ...(g ? { g } : {}) }) }, t);
  doldur($('#ana'), h('div.harita',
    h('header', h('div.sekme', tur('', 'Canlı'), tur('adim', 'Adım adım')),
      h('p.alt', adim ? 'Soldan sağa: Claude nereden başlıyor, hangi dosyadan hangisine ulaşıyor.' : 'Claude\'a tıkla, konuş. Dosyanın kenarındaki noktayı Claude\'a çek, okusun. İpin üstüne gel, kes.'),
      adim && h('div.sekme', ajanlar().map((a) => h('button', { 'aria-pressed': String(a.id === id), onclick: () => git({ sayfa: 'harita', a: a.id, g: 'adim' }) }, rozet(a.id), a.ad)))), tuval));
  if (adim) haritaCiz(tuval, { D, id, dosya, ac, bagla: dene((x, y) => bagla(x, y)) });
  else sahne = canliHarita(tuval, ctx);
}
async function bagla(kimden, kime) {
  const once = await api('dosya?p=' + encodeURIComponent(kimden));
  await api('bagla', { kimden, kime }); await yenile();
  tost(`${dosya(kimden).rel.split('/').at(-1)} artık ${dosya(kime).rel.split('/').at(-1)} dosyasını gösteriyor.`, 'Geri al', dene(async () => {
    const s = await api('dosya?p=' + encodeURIComponent(kimden)); await api('dosya', { p: kimden, metin: once.metin, ozet: s.ozet }); await yenile(); if (yer.p === kimden) dosyaSayfasi(kimden, true);
  }));
  if (yer.p === kimden) dosyaSayfasi(kimden, true);
}

// ---------- dosya sayfası ----------
const bagBulucu = (d) => (ref) => d?.baglar.find((l) => l.ref === ref || l.ref.replace(/\\ /g, ' ') === ref);
function refYaz(d, hedef) {
  const a = alan(d.alan);
  return hedef.alan === d.alan && !hedef.hafiza && !d.hafiza ? hedef.rel : hedef.yol.replace(/^\/Users\/[^/]+\//, '~/');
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
  const kayit = h('span.kayit');
  const kaydet = (m) => {
    if (m === bu.metin) return;
    bu.metin = m; kayit.textContent = 'Kaydediliyor';
    bu.sira = bu.sira.then(async () => {
      if (bu.cakisma) return;
      try { const r = await api('dosya', { p, metin: m, ozet: bu.ozet, istemci: ISTEMCI }); bu.ozet = r.ozet; if (bu.metin === m) kayit.textContent = 'Kaydedildi'; }
      catch (e) { kayit.textContent = 'Kaydedilmedi'; if (e.kod === 409) cakis(e.ek); else tost(e.message); }
    });
  };
  const cakis = (disk) => {
    bu.cakisma = true;
    ust.after(h('div.cakisma', { id: 'cakisma' }, h('span', 'Sen yazarken bu dosyayı bir ajan da değiştirdi.'),
      h('button.dugme', { onclick: () => dosyaSayfasi(p, true) }, 'Onunkini al'),
      h('button.dugme', { onclick: () => { bu.cakisma = false; bu.ozet = disk.ozet; const m = bu.metin; bu.metin = null; $('#cakisma').remove(); kaydet(m); } }, 'Benimkini kaydet')));
  };
  const parca = d.rel.split('/');
  const ust = h('div', { id: 'dosyaUst' });
  const govde = h('div.sayfa',
    h('div.kirinti', simgeDugme(p, parca.at(-1).replace(/\.md$/, ''), simge(p, 'dosya')), h('button', { onclick: () => (d.alan === 'genel' ? git({ sayfa: 'genel' }) : git({ sayfa: 'ajan', a: d.alan })) }, rozet(d.alan), a.ad), d.hafiza && [h('span', '/'), h('span', 'Claude\'un hafızası')], parca.map((x) => [h('span', '/'), h('span', x)])),
    ust, kap, h('div.baglar', { id: 'dosyaAlt' }));
  ust.className = 'cubuk';
  const goster = () => {
    const x = dosya(p);
    bu.ed = duzenleyici({ kap, metin: bu.metin, dosya: p, bagBul: (r) => bagBulucu(dosya(p))(r), dosyaSec: dosyaSec(x), kaydet, ac });
    bu.ed.goster(bu.ham);
  };
  bu.ustCiz = () => ust.replaceChildren(...[
    d.alan !== 'genel' && !d.hafiza && Object.assign(durumSec(d.alan, d), { title: `${a.ad} ajanı bu dosyayı nasıl görsün?` }),
    D.ajanlar[d.alan]?.[p]?.d === 'habersiz' && d.alan !== 'genel' && h('span.kayit', 'Hiçbir kural bu dosyadan söz etmiyor'),
    d.alan === 'genel' && h('span.kayit', 'Bütün ajanlarda geçerli'),
    h('span.itici'), kayit,
    h('button.dugme', { onclick: () => ara({ yer: 'Hangi dosyaya bağlansın?', sec: dene((x) => bagla(p, x.yol)), haric: p }) }, ikon('bag'), 'Bağla'),
    h('button.dugme', { onclick: () => gecmis(p) }, ikon('gecmis'), 'Geçmiş'),
    h('button.dugme', { 'aria-pressed': String(bu.ham), onclick: () => { bu.ham = !bu.ham; goster(); bu.ustCiz(); } }, ikon('kod'), 'Ham metin'),
    !d.hafiza && h('button.dugme', { onclick: () => dosyaIslem(p) }, ikon('tasi'), 'Taşı veya sil')].filter(Boolean));
  doldur($('#ana'), govde);
  bu.ustCiz(); goster(); altCiz();
}
function altCiz() {
  const k = $('#dosyaAlt'); if (!k || !acik) return;
  const d = dosya(acik.yol); if (!d) return;
  acik.ustCiz();
  const giden = [...new Set(d.baglar.filter((l) => l.hedef).map((l) => l.hedef))].map(dosya).filter(Boolean);
  const gelen = D.dosyalar.filter((x) => x.yol !== d.yol && x.baglar.some((l) => l.hedef === d.yol));
  const liste = (b, l, bos) => h('section', h('h2', b), l.length ? h('div.grupk', l.map((x) => h('button.kalem', { onclick: () => ac(x.yol) }, simge(x.yol, 'dosya'), h('div.ic_', h('span', x.baslik), h('small.kisa', alan(x.alan).ad + ' / ' + kisaAd(x)))))) : h('p.bos', bos));
  k.replaceChildren(liste('Bu dosyayı gösterenler', gelen, 'Hiçbir dosya buraya göndermiyor.'), liste('Bu dosyanın gösterdikleri', giden, 'Başka dosyaya bağlantı yok. Yazarken [[ ile ekleyebilirsin.'));
}

// ---------- pencereler ----------
function pencere(sinif, ...ic) {
  const d = h('dialog' + sinif, ic);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
const kucult = (s) => s.toLocaleLowerCase('tr');
function suz(q) {
  const s = kucult(q).split(/\s+/).filter(Boolean), burada = suankiAjan();
  return D.dosyalar.map((d) => {
    const ad = kucult(d.rel.split('/').at(-1) + ' ' + d.baslik), tam = kucult(alan(d.alan).ad + ' ' + d.rel) + ' ' + ad;
    if (!s.every((x) => tam.includes(x))) return null;
    return [s.filter((x) => ad.includes(x)).length * 4 + (d.alan === burada ? 2 : 0) + (D.ajanlar[d.alan]?.[d.yol]?.d === 'bastan' ? 1 : 0) - (d.hafiza ? 3 : 0), d];
  }).filter(Boolean).sort((a, b) => b[0] - a[0] || b[1].mtime - a[1].mtime).map((x) => x[1]);
}
function ara({ yer: yt = 'Dosya adı veya içinde geçen söz', sec = (d) => ac(d.yol), haric } = {}) {
  if ($('dialog.ara')) return;
  const liste = h('div.liste'), giris = h('input.giris', { placeholder: yt, 'aria-label': yt });
  const w = pencere('.ara', h('div.girisk', ikon('ara'), giris), liste);
  let ogeler = [], n = 0, tur = 0;
  const yak = () => [...liste.children].forEach((x, i) => { x.classList.toggle('on_', i === n); if (i === n) x.scrollIntoView({ block: 'nearest' }); });
  const bas = (i) => { const o = ogeler[i]; if (!o) return; w.close(); sec(o.d); };
  const goster = () => { liste.replaceChildren(...(ogeler.length ? ogeler.map((o, i) => h('button', { onclick: () => bas(i) }, D.simgeler[o.d.yol] ? h('span.rozet.ozel', simge(o.d.yol)) : rozet(o.d.alan), h('div.ic_', h('span', o.d.baslik), h('small.kisa', alan(o.d.alan).ad + ' / ' + kisaAd(o.d) + (o.satir ? ': ' + o.satir : ''))))) : [h('p.bos', { style: 'padding:8px 12px' }, 'Eşleşen dosya yok.')])); yak(); };
  const calis = async () => {
    const q = giris.value.trim(), t = ++tur; n = 0;
    ogeler = suz(q).filter((d) => d.yol !== haric).slice(0, 12).map((d) => ({ d })); goster();
    if (q.length < 2) return;
    const s = await api('ara?q=' + encodeURIComponent(q)).catch(() => []);
    if (t !== tur) return;
    const v = new Set(ogeler.map((o) => o.d.yol)); ogeler.push(...s.filter((x) => !v.has(x.yol) && x.yol !== haric && dosya(x.yol)).map((x) => ({ d: dosya(x.yol), satir: x.satir }))); goster();
  };
  giris.addEventListener('input', calis);
  giris.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { n = Math.min(n + 1, ogeler.length - 1); yak(); e.preventDefault(); } else if (e.key === 'ArrowUp') { n = Math.max(n - 1, 0); yak(); e.preventDefault(); } else if (e.key === 'Enter') { e.preventDefault(); bas(n); } });
  calis();
}
function yeniDosya(sonra) {
  const d = acik && dosya(acik.yol), burada = suankiAjan() || ajanlar()[0].id;
  const sec = h('select', { 'aria-label': 'Klasör' }, D.alanlar.map((a) => h('option', { value: a.id, selected: a.id === burada }, a.ad)));
  const ad = h('input', { type: 'text', value: d && !d.hafiza && d.alan === burada && d.rel.includes('/') ? d.rel.replace(/[^/]+$/, '') : '', placeholder: 'kurallar/yeni-kural' });
  const w = pencere('', h('form.ic', { onsubmit: dene(async (e) => { e.preventDefault(); const r = await api('yeni', { alan: sec.value, rel: ad.value.trim() }); w.close(); await yenile(); sonra ? sonra(r.yol) : ac(r.yol); }) },
    h('h2', sonra ? 'Yeni kural' : 'Yeni dosya'), h('label', 'Klasör', sec), h('label', 'Yol ve ad', ad), h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, 'Vazgeç'), h('button.dugme.ana', 'Oluştur'))));
  ad.focus(); ad.selectionStart = ad.value.length;
}
function dosyaIslem(p) {
  const d = dosya(p), ad = h('input', { type: 'text', value: d.rel });
  const gelen = D.dosyalar.filter((x) => x.yol !== p && x.baglar.some((l) => l.hedef === p)).length;
  const w = pencere('', h('form.ic', { onsubmit: dene(async (e) => { e.preventDefault(); if (ad.value.trim() === d.rel) return w.close(); await acik?.sira; const r = await api('tasi', { p, rel: ad.value.trim() }); w.close(); await yenile(true); ac(r.yol); tost(r.guncellenen ? `Taşındı. ${r.guncellenen} dosyadaki bağlantı güncellendi.` : 'Taşındı.'); }) },
    h('h2', 'Taşı veya yeniden adlandır'), h('p', gelen ? `Bu dosyayı gösteren ${gelen} dosyadaki yol da güncellenir.` : 'Bu dosyayı gösteren başka dosya yok.'), h('label', 'Yeni yol', ad),
    h('div.alt_', h('button.dugme', { type: 'button', style: 'margin-right:auto;color:var(--kirmizi)', onclick: () => { w.close(); sil(p, gelen); } }, 'Sil'), h('button.dugme', { type: 'button', onclick: () => w.close() }, 'Vazgeç'), h('button.dugme.ana', 'Taşı'))));
}
function sil(p, gelen) {
  const w = pencere('', h('div.ic', h('h2', `${dosya(p).rel} silinsin mi?`), h('p', 'Dosya Mac\'in Çöp Sepeti\'ne gider, oradan geri alabilirsin.' + (gelen ? ` Onu gösteren ${gelen} dosyadaki bağlantı kopar.` : '')),
    h('div.alt_', h('button.dugme', { onclick: () => w.close() }, 'Vazgeç'), h('button.dugme.ana', { onclick: dene(async () => { await api('cop', { p }); w.close(); git({ sayfa: 'genel' }); await yenile(); tost('Çöp Sepeti\'ne taşındı.'); }) }, 'Çöpe at'))));
}
const gecmis = dene(async (p) => {
  await acik?.sira;
  const [l, su] = await Promise.all([api('gecmis?p=' + encodeURIComponent(p)), api('dosya?p=' + encodeURIComponent(p))]);
  if (!l.length) return tost('Bu dosya Clue açıkken henüz değişmedi, eski hâli yok.');
  const sag = h('div');
  const goster = (i) => {
    [...sol.children].forEach((x, n) => x.classList.toggle('on_', n === i));
    const v = l[i], sonraki = i ? l[i - 1].metin : su.metin;
    doldur(sag, h('p', 'Bu değişiklikte olanlar. Yeşil eklendi, kırmızı çıktı.'), h('div.fark', fark(v.metin, sonraki).map(([t, s]) => (t === '+' ? h('ins', s || ' ') : t === '-' ? h('del', s || ' ') : h('span', s + '\n')))),
      h('div.alt_', h('button.dugme', { onclick: () => w.close() }, 'Kapat'), h('button.dugme.ana', { onclick: dene(async () => { await api('dosya', { p, metin: v.metin, ozet: su.ozet }); w.close(); await yenile(); dosyaSayfasi(p, true); tost('Bu değişiklikten önceki hâline döndü.'); }) }, 'Bu değişiklikten önceye dön')));
  };
  const sol = h('div.liste', l.map((v, i) => h('button', { onclick: () => goster(i) }, new Date(v.zaman).toLocaleString('tr', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), h('small', v.kim === 'sen' ? 'Clue\'dan' : 'Dışarıdan (ajan veya başka program)'))));
  const w = pencere('.gec', h('div.ic', h('h2', 'Geçmiş'), h('div.gecizgara', sol, sag)));
  goster(0);
});

// ---------- Claude sohbeti ----------
const ctx = { sohbetMenu: (...a) => sohbetMenu(ctx, ...a), devamEt: (s) => { sohbetAc(); panel.devam(s); }, D: () => D, rozet, simge, dosya, alan, ajanlar, ac, suankiAjan: () => suankiAjan(), acikDosya: () => (yer.sayfa === 'dosya' ? dosya(yer.p) : null), kayitBekle: async () => acik?.sira,
  bagla: (a, b) => dene(bagla)(a, b), durumVer: (...a) => durumVer(...a), ara: (...a) => ara(...a), yeniDosya: (...a) => yeniDosya(...a), pencere, yenile: () => yenile() };
let panel = null;
function sohbetAc(v = true) { $('#sohbet').classList.toggle('kapali', !v); yerel('sohbet', v); }
function sohbetKur() { document.body.classList.toggle('yansiz', !!yerel('yansiz')); panel = sohbetYap($('#sohbet'), ctx, { kapat: () => sohbetAc(false) }); sohbetAc(yerel('sohbet') !== false); }
const sohbetUst = () => panel?.ust();

// ---------- canlı güncelleme ----------
async function yenile(sessiz) { D = await api('durum'); if (sahne && !sessiz) { yanCiz(); sahne.guncelle(); } else if (!sessiz) { if (yer.sayfa === 'dosya' && dosya(yer.p)) { yanCiz(); sohbetUst(); altCiz(); } else { const k = $('#ana').scrollTop; ciz(); $('#ana').scrollTop = k; } } }
function dinle() {
  const e = new EventSource('/api/olay?k=' + ANAHTAR);
  e.onmessage = dene(async (m) => {
    const o = JSON.parse(m.data);
    if (o.t === 'canli') return canliOlay(o, ctx);
    if (o.t === 'sohbetler') return sohbetYenile();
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
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || !D) return;
  const k = e.key.toLowerCase();
  if (k === 'k') { e.preventDefault(); ara(); } else if (k === 'n') { e.preventDefault(); KOMUT.yeni(); }
  else if (k === '[') { e.preventDefault(); history.back(); } else if (k === ']') { e.preventDefault(); history.forward(); }
});

try {
  D = await api('durum');
  if (!acikDallar.size) for (const a of ajanlar()) if (Object.entries(D.ajanlar[a.id]).some(([p, s]) => s.d === 'bastan' && dosya(p).alan === a.id && !dosya(p).hafiza)) acikDallar.add(a.id);
  sohbetKur(); sohbetYenile(); yer = adrestenOku(); ciz(); dinle();
} catch (e) { doldur($('#ana'), h('div.sayfa', h('h1.bas', 'Clue açılamadı'), h('p.alt', e.message))); }
