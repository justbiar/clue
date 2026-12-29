// Kullanım sayfası: plan limitleri, gün gün token, modele ve sohbete göre dağılım, gerçekten çalışan skill ve araçlar.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, ikon, tost, modelAdi } from './ortak.js';

const AILE = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', fable: 'Fable', diger: null };
const secim = { aralik: '30', gun: null, olcu: 'maliyet', baglamModu: 'ortalama', sira: 'maliyet' };
let sefer = 0;

const sayi = (n) => new Intl.NumberFormat(LOKAL, { notation: n >= 1e4 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
const dolar = (n) => (n ? para(n) : '$0');
const para = (n) => new Intl.NumberFormat(LOKAL, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: n >= 100 ? 0 : 2 }).format(n);
const birimPara = (n) => (n && n < 0.01 ? new Intl.NumberFormat(LOKAL, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 4 }).format(n) : dolar(n));
const yuzde = (n) => new Intl.NumberFormat(LOKAL, { style: 'percent' }).format(n);
const sekme = (ad, liste, simdi, sec) => h('div.sekme', { role: 'group', 'aria-label': ad }, liste.map(([v, t]) => h('button', { 'aria-pressed': String(simdi === v), onclick: () => sec(v) }, t)));
const tarih = (g, oz) => new Date(g + 'T12:00:00').toLocaleDateString(LOKAL, oz);
const uzunGun = (g) => tarih(g, { weekday: 'long', day: 'numeric', month: 'long' });
const gunYaz = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const tutar = (x) => (x.fiyatsiz && !x.maliyet ? cevir('noPrice') : dolar(x.maliyet));
const aileAdi = (a) => AILE[a] || cevir('familyOther');
const aileler = (g) => { const o = {}; for (const [a, x] of Object.entries(g.aile)) { const k = a in AILE ? a : 'diger'; o[k] = { maliyet: (o[k]?.maliyet || 0) + x.maliyet, token: (o[k]?.token || 0) + x.token }; } return Object.keys(AILE).filter((a) => o[a]).map((a) => [a, o[a]]); };

function limitler(kutu, r) {
  if (r.okunamadi) return doldur(kutu, h('p.bos', cevir('limitUnread')));
  if (!r.limitler.length) return doldur(kutu, h('p.bos', cevir('limitNone')));
  doldur(kutu, h('div.kullimit', r.limitler.map((l) => {
    const n = Math.round(l.yuzde), ad = cevir(l.tur === 'oturum' ? 'limitSession' : 'limitWeek') + (l.model ? `, ${l.model}` : '');
    const biter = l.biter && new Date(l.biter).toLocaleString(LOKAL, { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    return h('div.kulkart', h('span.et', ad), h('b', n >= 75 && ikon('simsek'), cevir('limitUsed', { n })), h('div.kulcubuk' + (n >= 90 ? '.cok' : n >= 75 ? '.az' : ''), { role: 'meter', 'aria-label': ad, 'aria-valuenow': n, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${n}%` })), biter && h('small', cevir('limitResets', { time: biter })));
  })));
}

// Boş günler de yer tutar: aradaki boşluk görünsün
function gunDoldur(r) {
  if (!r.gunler.length) return [];
  const var_ = new Map(r.gunler.map((g) => [g.gun, g])), bugun = new Date(), t = new Date(r.gunler[0].gun + 'T12:00:00'), l = [];
  if (secim.aralik === '7' || secim.aralik === '30') { t.setTime(new Date(gunYaz(bugun) + 'T12:00:00').getTime()); t.setDate(t.getDate() - (secim.aralik === '7' ? 6 : 29)); } else if (secim.aralik === 'ay') t.setDate(1);
  for (const son = gunYaz(bugun); gunYaz(t) <= son; t.setDate(t.getDate() + 1)) { const g = gunYaz(t); l.push(var_.get(g) || { gun: g, token: 0, maliyet: 0, mesaj: 0, aile: {} }); }
  return l;
}
function yuvarla(n) { const u = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 5, 10].map((x) => x * u).find((x) => x >= n); }
function grafik(r, git) {
  const o = secim.olcu, yaz = o === 'maliyet' ? dolar : sayi, l = gunDoldur(r), enCok = Math.max(...l.map((g) => g[o])), ust = enCok > 0 ? yuvarla(enCok) : 1;
  const ipucu = h('div.kulipucu', { hidden: true }), hafta = l.length <= 8;
  const goster = (g) => (e) => {
    const b = e.currentTarget, k = b.closest('.kulgrafik').getBoundingClientRect(), y = b.getBoundingClientRect();
    doldur(ipucu, h('b', uzunGun(g.gun)), h('span', yaz(g[o])), aileler(g).map(([a, x]) => h('span.satir', h('i.r-' + a), aileAdi(a), h('em', yaz(x[o])))));
    ipucu.hidden = false; const x = y.left + y.width / 2 - k.left; ipucu.style.left = Math.max(0, Math.min(k.width - ipucu.offsetWidth, x - ipucu.offsetWidth / 2)) + 'px';
  };
  const sakla = () => { ipucu.hidden = true; };
  const etiket = (g, i) => (hafta ? tarih(g.gun, { weekday: 'short', day: 'numeric' }) : l.length <= 31 ? new Date(g.gun + 'T12:00:00').getDay() === 1 && tarih(g.gun, { weekday: 'short', day: 'numeric' }) : (g.gun.endsWith('-01') || !i) && tarih(g.gun, { month: 'short' }));
  return h('div.kulgrafik', ipucu,
    h('div.kuleksen', { 'aria-hidden': 'true' }, [1, .5, 0].map((x) => h('span', { style: `bottom:${x * 100}%` }, yaz(ust * x)))),
    h('div.kulgunler' + (l.length > 62 ? '.sik' : ''), l.map((g, i) => h('button.kulgun' + (secim.gun === g.gun ? '.secili' : ''), { 'aria-pressed': String(secim.gun === g.gun), 'aria-label': `${uzunGun(g.gun)}: ${yaz(g[o])}`, disabled: !g.token, onclick: () => git({ gun: secim.gun === g.gun ? null : g.gun }), onmouseenter: goster(g), onmouseleave: sakla, onfocus: goster(g), onblur: sakla },
      h('span.yigin', { style: `height:${g[o] / ust * 100}%` }, aileler(g).filter(([, x]) => x[o] > 0).map(([a, x]) => h('i.r-' + a, { style: `flex:${x[o] / g[o]}` })).reverse()), etiket(g, i) && h('span.gunad', etiket(g, i))))));
}

// sutunlar: [başlık, değer, sayı mı, sıralama anahtarı]
const tablo = (sutunlar, satirlar, sirala) => h('div.kultablo', h('table', h('thead', h('tr', sutunlar.map(([ad, , s, k]) => h('th' + (s ? '.s' : ''), { scope: 'col', 'aria-sort': k && sirala ? (secim.sira === k ? 'descending' : 'none') : null }, k && sirala ? h('button', { onclick: () => sirala(k) }, ad, secim.sira === k && ' ↓') : ad)))), h('tbody', satirlar.map((x) => h('tr', sutunlar.map(([, f, s]) => h('td' + (s ? '.s' : ''), f(x))))))));
const tokenSutunlari = () => [[cevir('inputTokens'), (x) => sayi(x.girdi), 1], [cevir('cacheWrite'), (x) => sayi(x.yazma), 1], [cevir('cacheReadShort'), (x) => sayi(x.okuma), 1], [cevir('outputShort'), (x) => sayi(x.cikti), 1, 'cikti'], [cevir('cost'), tutar, 1, 'maliyet']];

// Kaldırmadan önce nerede kurulu olduğu ve en son ne zaman çalıştığı gösterilir: seçili dönem kısa olabilir
async function kaldirSor(x, tur, pencere, bitince) {
  let r; try { r = await api(`arac-yeri?tur=${x.tur}&ad=${encodeURIComponent(x.ad)}`); } catch (e) { return tost(e.message); }
  const yer = (y) => ({ genel: cevir('toolPlace_genel'), proje: cevir('toolPlace_proje', { folder: y.klasor }), yerel: cevir('toolPlace_yerel', { folder: y.klasor }) }[y.yer]);
  const ne = { skill: cevir('toolRemove_skill'), eklenti: cevir('toolRemove_eklenti'), mcp: cevir('toolRemove_mcp') }[x.tur];
  const kaldir = h('button.dugme.ana', { onclick: async () => {
    kaldir.disabled = true; kaldir.textContent = cevir('toolRemoving');
    try { await api('arac-kaldir', { tur: x.tur, ad: x.ad }); w.close(); tost(cevir('toolRemoved', { name: x.ad })); bitince(); } catch (e) { kaldir.disabled = false; kaldir.textContent = cevir('toolRemove'); tost(e.message); }
  } }, cevir('toolRemove'));
  const w = pencere('', h('div.ic', h('h2', cevir('toolRemoveQuestion', { name: x.ad })),
    h('p', `${tur}. `, r.son ? cevir('toolLastRun', { day: new Date(r.son * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'long', year: 'numeric' }) }) : cevir('toolNeverRan')),
    h('p', cevir('toolRemoveFrom'), ' ', r.yerler.map(yer).join(', ')), h('p', ne),
    h('div.alt_', h('button.dugme', { onclick: () => w.close() }, cevir('cancel')), kaldir)));
}

function araclar(l, pencere, bitince) {
  const TUR = { eklenti: cevir('toolKind_eklenti'), skill: cevir('toolKind_skill'), mcp: cevir('toolKind_mcp'), hook: cevir('toolKind_hook') };
  const ad = (x) => (/^[0-9a-f]{8}-[0-9a-f-]{27}/.test(x.ad) ? cevir('connectorName', { id: x.ad.slice(0, 8) }) : x.ad), calisan = l.filter((x) => x.skill + x.arac + x.hook), bos = l.filter((x) => !(x.skill + x.arac + x.hook));
  const satir = (x) => h('div.kalem', h('span.kultur', TUR[x.tur]), h('div.ic_', h('span', { title: x.ad }, ad(x)), h('small', [x.skill && cevir('toolSkill', { n: sayi(x.skill) }), x.arac && cevir('toolCalls', { n: sayi(x.arac) }), x.hook && cevir('toolHook', { n: sayi(x.hook) }), cevir('inChats', { n: x.sohbet })].filter(Boolean).join(', ')), h('small', cevir('toolFirst', { day: new Date(x.ilk * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' }) }), ' ', x.etki ? cevir('toolEffect', { a: sayi(x.etki.once.cikti), b: sayi(x.etki.sonra.cikti), c: sayi(x.etki.once.token), d: sayi(x.etki.sonra.token) }) : cevir('toolNoEffect'))), h('span.sag', { title: cevir('lastUsed') }, new Date(x.son * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' })));
  return h('section.sorun', h('h2', cevir('toolsTitle')), h('p', cevir('toolsText')),
    calisan.length > 0 && h('div.grupk', calisan.slice(0, 12).map(satir)), calisan.length > 12 && h('details', h('summary', cevir('moreItems', { n: calisan.length - 12 })), h('div.grupk', calisan.slice(12).map(satir))),
    bos.length > 0 && [h('h3.kulalt', cevir('toolsUnused')), h('div.kulbos', bos.map((x) => h('span', { title: TUR[x.tur] }, x.ad, h('button', { title: cevir('toolRemove'), 'aria-label': cevir('toolRemoveQuestion', { name: x.ad }), onclick: () => kaldirSor(x, TUR[x.tur], pencere, bitince) }, ikon('carpi')))))], h('p.kulnot', cevir('toolsNote')));
}

function baglamAnalizi(baglamlar, git) {
  if (!baglamlar?.length) return null;
  const AD = {
    '0-25k': cevir('contextBucket_0_25k'),
    '25-50k': cevir('contextBucket_25_50k'),
    '50-100k': cevir('contextBucket_50_100k'),
    '100-200k': cevir('contextBucket_100_200k'),
    '200k+': cevir('contextBucket_200k'),
  };
  const maliyetMi = secim.olcu === 'maliyet', ort = secim.baglamModu === 'ortalama';
  const deger = (x) => (maliyetMi ? (ort ? (x.fiyatli ? x.maliyet / x.fiyatli : 0) : x.maliyet) : (ort ? (x.mesaj ? Math.round(x.token / x.mesaj) : 0) : x.token));
  const yaz = (x) => {
    if (!x.mesaj) return '–';
    if (maliyetMi && !x.fiyatli) return x.fiyatsiz ? cevir('noPrice') : '–';
    return maliyetMi ? (ort ? birimPara(deger(x)) : dolar(deger(x))) : sayi(deger(x));
  };
  const enCok = Math.max(...baglamlar.map(deger)), ust = enCok > 0 ? enCok : 1;
  const topMaliyet = baglamlar.reduce((t, x) => t + x.maliyet, 0);
  const fiyatli = baglamlar.filter((x) => x.fiyatli > 0 && x.maliyet > 0);
  let ozet = null;
  if (maliyetMi && fiyatli.length >= 2) {
    const ilk = fiyatli[0], son = fiyatli.at(-1), a = ilk.maliyet / ilk.fiyatli, b = son.maliyet / son.fiyatli, oran = b / a;
    if (a > 0 && Number.isFinite(oran) && oran >= 1.1) {
      const r = new Intl.NumberFormat(LOKAL, { maximumFractionDigits: 1 }).format(oran);
      ozet = cevir('contextRatio', { high: AD[son.aralik], low: AD[ilk.aralik], ratio: r, a: birimPara(b), b: birimPara(a) });
    }
  }
  return h('section.sorun',
    h('div.kulbas',
      h('h2', cevir('contextTitle')),
      sekme(cevir('contextMode'), [['ortalama', cevir('contextPerReply')], ['toplam', cevir('contextTotal')]], secim.baglamModu, (v) => git({ baglamModu: v }, true))),
    h('p', cevir('contextIntro')),
    h('div.grupk.kulkutu',
      ozet && h('p.kulozet', ozet),
      h('div.kulbaglam', baglamlar.map((x) => {
        const v = deger(x), ad = AD[x.aralik] || x.aralik, yuksek = x.aralik === '100-200k' || x.aralik === '200k+', d = yaz(x);
        const pay = x.mesaj && !(maliyetMi && !x.fiyatli) ? Math.max(v > 0 ? 1 : 0, Math.round(v / ust * 100)) : 0;
        return h('div.kulbg-satir' + (yuksek ? '.yuksek' : '') + (!x.mesaj ? '.bos' : ''),
          h('span.kulbg-et', ad),
          h('div.kulbg-yol', { role: 'img', 'aria-label': `${ad}: ${d}, ${cevir('replyCount', { n: sayi(x.mesaj) })}` }, h('i', { style: `width:${pay}%` })),
          h('span.kulbg-deger', h('b', d), h('small', cevir('replyCount', { n: sayi(x.mesaj) }))));
      }))),
    h('details', h('summary', cevir('dayTable')), tablo([
      [cevir('contextRange'), (x) => AD[x.aralik] || x.aralik],
      [cevir('replies'), (x) => sayi(x.mesaj), 1],
      [cevir('contextAvg'), (x) => (x.mesaj ? sayi(Math.round(x.baglam / x.mesaj)) : '–'), 1],
      [cevir('cacheReadShort'), (x) => (x.baglam ? yuzde(x.okuma / x.baglam) : '–'), 1],
      [cevir('contextAvgCost'), (x) => (x.fiyatli ? birimPara(x.maliyet / x.fiyatli) : x.fiyatsiz ? cevir('noPrice') : '–'), 1],
      [cevir('contextCostShare'), (x) => (topMaliyet ? yuzde(x.maliyet / topMaliyet) : '–'), 1],
      [cevir('cost'), (x) => (x.mesaj ? tutar(x) : '–'), 1],
    ], baglamlar)),
    h('p.kulnot', cevir('contextNote')));
}

function icerik(r, git, pencere) {
  const t = r.toplam, sirali = [...r.sohbetler].sort((a, b) => b[secim.sira] - a[secim.sira]);
  if (!r.gunler.length) return h('div.bos', h('p', cevir('usageEmpty')), h('p', cevir('usageEmptyHint')));
  const kart = (et, deger, not) => h('div.kulkart', h('span.et', et), h('b', deger), h('small', not)), gorunen = [...new Set(r.gunler.flatMap((g) => aileler(g).map(([a]) => a)))];
  return [
    h('div.kulkartlar',
      kart(cevir('apiCost'), dolar(t.maliyet), cevir('apiCostHint', { date: tarih(r.fiyatTarihi, { day: 'numeric', month: 'long', year: 'numeric' }) })), kart(cevir('totalTokens'), sayi(t.token), cevir('outputPart', { n: sayi(t.cikti) })),
      kart(cevir('chatCount'), sayi(t.sohbet), cevir('replyCount', { n: sayi(t.mesaj) })), kart(cevir('cacheRead'), yuzde(t.token ? t.okuma / t.token : 0), cevir('cacheReadHint'))),
    t.fiyatsiz > 0 && h('p.kulnot', cevir('noPriceNote', { n: sayi(t.fiyatsiz) })),
    h('section.sorun', h('h2', cevir('perDay'), secim.gun && h('button.dugme', { onclick: () => git({ gun: null }) }, ikon('carpi'), cevir('showAllDays'))),
      h('div.grupk.kulkutu', gorunen.length > 1 && h('div.kulanahtar', Object.keys(AILE).filter((a) => gorunen.includes(a)).map((a) => h('span', h('i.r-' + a), aileAdi(a)))), grafik(r, git)),
      h('details', h('summary', cevir('dayTable')), tablo([[cevir('day'), (x) => uzunGun(x.gun)], ...tokenSutunlari()], [...r.gunler].reverse()))),
    secim.gun && h('h2.kulgunbas', cevir('dayOnly', { day: uzunGun(secim.gun) })),
    baglamAnalizi(r.baglamlar, git),
    h('section.sorun', h('h2', cevir('usageModels')), tablo([[cevir('modelName'), (x) => modelAdi(x.model)], [cevir('replies'), (x) => sayi(x.mesaj), 1], ...tokenSutunlari()], r.modeller)),
    h('section.sorun', h('h2', cevir('usageAgents')), tablo([[cevir('agents'), (x) => x.klasor], [cevir('replies'), (x) => sayi(x.mesaj), 1], ...tokenSutunlari()], r.alanlar.slice(0, 20))),
    h('section.sorun', h('h2', cevir('usageChats')), tablo([[cevir('chats'), (x) => h('span.kulsohbet', { title: x.baslik || x.id }, x.baslik || x.id.slice(0, 8), h('small', `${x.klasor}, ${modelAdi(x.model)}`))], [cevir('lastUsed'), (x) => new Date(x.son * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' }), 1, 'son'], [cevir('totalTokens'), (x) => sayi(x.token), 1, 'token'], [cevir('outputShort'), (x) => sayi(x.cikti), 1, 'cikti'], [cevir('cost'), tutar, 1, 'maliyet']], sirali.slice(0, 25), (k) => { secim.sira = k; git({}, true); })),
    araclar(r.araclar, pencere, () => git({})),
  ];
}

export function kullanimSayfasi(ana, pencere) {
  const no = ++sefer, limit = h('div'), suzgec = h('div.kulsuzgec'), govde = h('div', { 'aria-live': 'polite' }); let son = null;
  const guncel = () => no === sefer && govde.isConnected;
  const suzgecCiz = () => doldur(suzgec,
    sekme(cevir('period'), [['7', cevir('range7')], ['30', cevir('range30')], ['ay', cevir('rangeMonth')], ['hepsi', cevir('rangeAll')]], secim.aralik, (v) => git({ aralik: v, gun: null })),
    sekme(cevir('measure'), [['maliyet', cevir('byCost')], ['token', cevir('byTokens')]], secim.olcu, (v) => git({ olcu: v }, true)));
  // yerinde: veri aynı, yalnız çizim değişir
  const git = (yeni, yerinde) => { Object.assign(secim, yeni); suzgecCiz(); if (yerinde && son) doldur(govde, icerik(son, git, pencere)); else getir(); };
  let istek = 0;
  async function getir() {
    const bu = ++istek;
    try {
      const r = await api(`kullanim?aralik=${secim.aralik}${secim.gun ? '&gun=' + secim.gun : ''}`);
      if (!guncel() || bu !== istek) return;
      if ('bekle' in r) { doldur(govde, h('div.bos', h('p', cevir('usageReading')), h('div.kulcubuk', h('i', { style: `width:${Math.round(r.bekle * 100)}%` })))); return void setTimeout(() => guncel() && bu === istek && getir(), 300); }
      son = r; doldur(govde, icerik(r, git, pencere));
    } catch (e) { if (guncel() && bu === istek) doldur(govde, h('p.bos', e.message)); }
  }
  doldur(ana, h('div.sayfa.genis.kul', h('h1.bas', cevir('usageTitle')), h('p.alt', cevir('usageIntro')), limit, suzgec, govde));
  suzgecCiz(); getir();
  api('limit').then((r) => guncel() && limitler(limit, r)).catch(() => guncel() && limitler(limit, { okunamadi: true }));
}
