// Kullanım sayfası: plan limitleri, gün gün token, modele ve sohbete göre dağılım, gerçekten çalışan skill ve araçlar.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, ikon, tost, modelAdi, sekmeHapKur, bosDurum, sayiSay, grafikIpucuKonumla } from './ortak.js';

const AILE = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', fable: 'Fable', gemini: 'Gemini', codex: 'ChatGPT', diger: null };
const KAYNAK_AD = { claude: 'Claude', gemini: 'Gemini', codex: 'ChatGPT' };
const secim = { aralik: '30', gun: null, kaynak: '', olcu: 'maliyet', sira: 'maliyet', aile: null };
const oncekiSayac = new Map();
let sefer = 0;

const sayi = (n) => new Intl.NumberFormat(LOKAL, { notation: n >= 1e4 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
const yuzde = (n) => new Intl.NumberFormat(LOKAL, { style: 'percent', maximumFractionDigits: n > 0 && n < 0.01 ? 1 : 0 }).format(n);
const dolar = (n) => (n ? para(n) : '$0');
const para = (n) => new Intl.NumberFormat(LOKAL, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: n >= 100 ? 0 : 2 }).format(n);
const tarih = (g, oz) => new Date(g + 'T12:00:00').toLocaleDateString(LOKAL, oz);
const uzunGun = (g) => tarih(g, { weekday: 'long', day: 'numeric', month: 'long' });
const gunYaz = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const tutar = (x) => (x.fiyatsiz && !x.maliyet ? cevir('noPrice') : dolar(x.maliyet));
const aileAdi = (a) => AILE[a] || cevir('familyOther');
const aileler = (g) => { const o = {}; for (const [a, x] of Object.entries(g.aile)) { const k = a in AILE ? a : 'diger'; o[k] = { maliyet: (o[k]?.maliyet || 0) + x.maliyet, token: (o[k]?.token || 0) + x.token }; } return Object.keys(AILE).filter((a) => o[a]).map((a) => [a, o[a]]); };
const modelAilesi = (x) => {
  if (x?.aile && x.aile in AILE) return x.aile;
  const m = String(x?.model || '');
  const c = /^claude-(opus|sonnet|haiku|fable|mythos)/i.exec(m)?.[1]?.toLowerCase();
  if (c) return c === 'mythos' ? 'fable' : c;
  if (/^gemini/i.test(m)) return 'gemini';
  if (/^(gpt|o[134]\b|o[134]-|codex)/i.test(m)) return 'codex';
  return 'diger';
};
const olcuSec = (r) => (secim.olcu === 'maliyet' && r.toplam.token > 0 && !r.toplam.maliyet ? 'token' : secim.olcu);

function sayacBagla(anahtar, el, hedef, bicim) {
  const eski = oncekiSayac.has(anahtar) ? oncekiSayac.get(anahtar) : 0;
  oncekiSayac.set(anahtar, hedef);
  sayiSay(el, hedef, { baslangic: eski, sure: 380, animasyon: eski !== hedef, bicim });
  return el;
}

function limitler(kutu, r) {
  if (r.okunamadi) return doldur(kutu, h('p.bos', cevir('limitUnread')));
  if (!r.limitler.length) return doldur(kutu, h('p.bos', cevir('limitNone')));
  doldur(kutu, h('div.kullimit', r.limitler.map((l) => {
    const n = Math.round(l.yuzde), doluluk = Math.max(0, Math.min(100, n));
    const ad = cevir(l.tur === 'oturum' ? 'limitSession' : 'limitWeek') + (l.model ? `, ${l.model}` : '');
    const biter = l.biter && new Date(l.biter).toLocaleString(LOKAL, { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    const metin = sayacBagla(`limit:${l.tur}:${l.model || ''}`, h('span', cevir('limitUsed', { n })), n, (v) => cevir('limitUsed', { n: Math.round(v) }));
    return h('div.kulkart', h('span.et', ad), h('b', n >= 75 && ikon('simsek'), metin), h('div.kulcubuk' + (n >= 90 ? '.cok' : n >= 75 ? '.az' : ''), { role: 'meter', 'aria-label': ad, 'aria-valuenow': n, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${doluluk}%` })), biter && h('small', cevir('limitResets', { time: biter })));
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
function grafik(r, git, aktifAile = null) {
  const o = olcuSec(r), yaz = o === 'maliyet' ? dolar : sayi, l = gunDoldur(r);
  const gunAileleri = (g) => aileler(g).filter(([a, x]) => (!aktifAile || a === aktifAile) && x[o] > 0);
  const gunDegeri = (g) => (aktifAile ? gunAileleri(g).reduce((t, [, x]) => t + x[o], 0) : g[o]);
  const enCok = Math.max(0, ...l.map(gunDegeri)), ust = enCok > 0 ? yuvarla(enCok) : 1;
  const kademe = (i) => (l.length <= 14 ? i : Number((i * 13 / Math.max(1, l.length - 1)).toFixed(2)));
  const ipucu = h('div.kulipucu', { id: 'kul-grafik-ipucu', hidden: true, role: 'tooltip' }), hafta = l.length <= 8;
  const goster = (g) => (e) => {
    const b = e.currentTarget, kap = b.closest('.kulgrafik'), deger = gunDegeri(g);
    const tumAileler = aileler(g).filter(([, x]) => x[o] > 0);
    doldur(ipucu,
      h('b', uzunGun(g.gun)),
      h('span', g.mesaj > 0 ? `${yaz(deger)} · ${cevir('replyCount', { n: sayi(g.mesaj) })}` : yaz(deger)),
      tumAileler.map(([a, x]) => h('span.satir', { style: aktifAile && aktifAile !== a ? 'opacity:.42' : null }, h('i.r-' + a), aileAdi(a), h('em', yaz(x[o])))));
    ipucu.hidden = false;
    grafikIpucuKonumla(ipucu, b, kap);
  };
  const sakla = () => { ipucu.hidden = true; };
  const etiket = (g, i) => (hafta ? tarih(g.gun, { weekday: 'short', day: 'numeric' }) : l.length <= 31 ? new Date(g.gun + 'T12:00:00').getDay() === 1 && tarih(g.gun, { month: 'short', day: 'numeric' }) : (g.gun.endsWith('-01') || !i) && tarih(g.gun, { month: 'short' }));
  return h('div.kulgrafik', ipucu,
    h('div.kuleksen', { 'aria-hidden': 'true' }, [1, .5, 0].map((x) => h('span', { style: `bottom:${x * 100}%` }, yaz(ust * x)))),
    h('div.kulgunler' + (l.length > 62 ? '.sik' : ''), {
      onkeydown: (e) => {
        if (e.key === 'Escape' && !ipucu.hidden) { ipucu.hidden = true; return; }
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const aktifler = [...e.currentTarget.querySelectorAll('button.kulgun:not(:disabled)')];
        const idx = aktifler.indexOf(document.activeElement);
        if (idx < 0) return;
        const hedef = e.key === 'ArrowRight' ? aktifler[(idx + 1) % aktifler.length]
          : e.key === 'ArrowLeft' ? aktifler[(idx - 1 + aktifler.length) % aktifler.length]
          : e.key === 'Home' ? aktifler[0]
          : e.key === 'End' ? aktifler.at(-1) : null;
        if (!hedef) return;
        e.preventDefault();
        hedef.focus({ preventScroll: true });
      },
    }, l.map((g, i) => {
      const deger = gunDegeri(g), dilimler = gunAileleri(g);
      return h('button.kulgun' + (secim.gun === g.gun ? '.secili' : ''), {
        type: 'button',
        'data-gun': g.gun,
        'aria-pressed': String(secim.gun === g.gun),
        'aria-describedby': 'kul-grafik-ipucu',
        'aria-label': `${uzunGun(g.gun)}: ${yaz(deger)}`,
        disabled: !(g.token > 0 && (deger > 0 || !aktifAile)),
        onclick: () => git({ gun: secim.gun === g.gun ? null : g.gun }, false, { gun: g.gun }),
        onmouseenter: goster(g),
        onmouseleave: sakla,
        onfocus: goster(g),
        onblur: sakla,
      },
      h('span.yigin', { style: `height:${deger > 0 ? deger / ust * 100 : 0}%;--i:${kademe(i)}` }, dilimler.map(([a, x]) => h('i.r-' + a, { style: `flex:${x[o] / deger}` })).reverse()),
      etiket(g, i) && h('span.gunad', etiket(g, i)));
    })));
}

function modelDagilimi(r, o, yaz) {
  const dolu = r.modeller.filter((x) => x[o] > 0);
  const top = dolu.reduce((s, x) => s + x[o], 0);
  if (dolu.length < 2 || !(top > 0)) return null;
  const bar = h('div.kuldagilim-bar', { 'aria-hidden': 'true' },
    dolu.map((x, idx) => h('i.r-' + modelAilesi(x), { 'data-idx': String(idx), style: `flex:${x[o] / top}` })));
  const vurgula = (aktifIdx) => {
    for (const seg of bar.children) seg.style.opacity = aktifIdx === null || seg.dataset.idx === String(aktifIdx) ? '' : '.22';
  };
  return h('div.kuldagilim',
    bar,
    dolu.slice(0, 6).map((x, idx) => {
      const a = modelAilesi(x), ad = modelAdi(x.model), oran = x[o] / top;
      return h('div.kuldagilim-satir', {
        onmouseenter: () => vurgula(idx),
        onmouseleave: () => vurgula(null),
      },
      h('div.kuldagilim-ad',
        h('i.r-' + a, { 'aria-hidden': 'true', style: 'width:9px;height:9px;border-radius:3px;background:var(--rk);flex:none' }),
        h('span', { title: ad }, ad)),
      h('div.kuldagilim-iz', { 'aria-hidden': 'true' },
        h('i.kuldagilim-dolgu.r-' + a, { style: `width:${Math.max(1.5, oran * 100).toFixed(1)}%` })),
      h('span.kuldagilim-deger', `${yaz(x[o])} · ${yuzde(oran)}`));
    }));
}

// sutunlar: [başlık, değer, sayı mı, sıralama anahtarı]
const tablo = (sutunlar, satirlar, sirala) => h('div.kultablo', h('table', h('thead', h('tr', sutunlar.map(([ad, , s, k]) => h('th' + (s ? '.s' : ''), { scope: 'col', 'aria-sort': k && sirala ? (secim.sira === k ? 'descending' : 'none') : null }, k && sirala ? h('button', { type: 'button', onclick: () => sirala(k) }, ad, secim.sira === k && ' ↓') : ad)))), h('tbody', satirlar.map((x) => h('tr', sutunlar.map(([, f, s]) => h('td' + (s ? '.s' : ''), f(x))))))));
const tokenSutunlari = () => [[cevir('inputTokens'), (x) => sayi(x.girdi), 1], [cevir('cacheWrite'), (x) => sayi(x.yazma), 1], [cevir('cacheReadShort'), (x) => sayi(x.okuma), 1], [cevir('outputShort'), (x) => sayi(x.cikti), 1, 'cikti'], [cevir('cost'), tutar, 1, 'maliyet']];

// Kaldırmadan önce nerede kurulu olduğu ve en son ne zaman çalıştığı gösterilir: seçili dönem kısa olabilir
async function kaldirSor(x, tur, pencere, bitince) {
  let r; try { r = await api(`arac-yeri?tur=${x.tur}&ad=${encodeURIComponent(x.ad)}`); } catch (e) { return tost(e.message); }
  const yer = (y) => ({ genel: cevir('toolPlace_genel'), proje: cevir('toolPlace_proje', { folder: y.klasor }), yerel: cevir('toolPlace_yerel', { folder: y.klasor }) }[y.yer]);
  const ne = { skill: cevir('toolRemove_skill'), eklenti: cevir('toolRemove_eklenti'), mcp: cevir('toolRemove_mcp') }[x.tur];
  const kaldir = h('button.dugme.ana', { type: 'button', onclick: async () => {
    kaldir.disabled = true; kaldir.textContent = cevir('toolRemoving');
    try { await api('arac-kaldir', { tur: x.tur, ad: x.ad }); w.close(); tost(cevir('toolRemoved', { name: x.ad })); bitince(); } catch (e) { kaldir.disabled = false; kaldir.textContent = cevir('toolRemove'); tost(e.message); }
  } }, cevir('toolRemove'));
  const w = pencere('', h('div.ic', h('h2', cevir('toolRemoveQuestion', { name: x.ad })),
    h('p', `${tur}. `, r.son ? cevir('toolLastRun', { day: new Date(r.son * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'long', year: 'numeric' }) }) : cevir('toolNeverRan')),
    h('p', cevir('toolRemoveFrom'), ' ', r.yerler.map(yer).join(', ')), h('p', ne),
    h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('cancel')), kaldir)));
}

function araclar(l, pencere, bitince) {
  const TUR = { eklenti: cevir('toolKind_eklenti'), skill: cevir('toolKind_skill'), mcp: cevir('toolKind_mcp'), hook: cevir('toolKind_hook') };
  const ad = (x) => (/^[0-9a-f]{8}-[0-9a-f-]{27}/.test(x.ad) ? cevir('connectorName', { id: x.ad.slice(0, 8) }) : x.ad), calisan = l.filter((x) => x.skill + x.arac + x.hook), bos = l.filter((x) => !(x.skill + x.arac + x.hook));
  const satir = (x) => h('div.kalem', h('span.kultur', TUR[x.tur]), h('div.ic_', h('span', { title: x.ad }, ad(x)), h('small', [x.skill && cevir('toolSkill', { n: sayi(x.skill) }), x.arac && cevir('toolCalls', { n: sayi(x.arac) }), x.hook && cevir('toolHook', { n: sayi(x.hook) }), cevir('inChats', { n: x.sohbet })].filter(Boolean).join(', ')), h('small', cevir('toolFirst', { day: new Date(x.ilk * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' }) }), ' ', x.etki ? cevir('toolEffect', { a: sayi(x.etki.once.cikti), b: sayi(x.etki.sonra.cikti), c: sayi(x.etki.once.token), d: sayi(x.etki.sonra.token) }) : cevir('toolNoEffect'))), h('span.sag', { title: cevir('lastUsed') }, new Date(x.son * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' })));
  return h('section.sorun', h('h2', cevir('toolsTitle')), h('p', cevir('toolsText')),
    calisan.length > 0 && h('div.grupk', calisan.slice(0, 12).map(satir)), calisan.length > 12 && h('details', h('summary', cevir('moreItems', { n: calisan.length - 12 })), h('div.grupk', calisan.slice(12).map(satir))),
    bos.length > 0 && [h('h3.kulalt', cevir('toolsUnused')), h('div.kulbos', bos.map((x) => h('span', { title: TUR[x.tur] }, x.ad, h('button', { type: 'button', title: cevir('toolRemove'), 'aria-label': cevir('toolRemoveQuestion', { name: x.ad }), onclick: () => kaldirSor(x, TUR[x.tur], pencere, bitince) }, ikon('carpi')))))], h('p.kulnot', cevir('toolsNote')));
}

function icerik(r, git, pencere) {
  const t = r.toplam, sirali = [...r.sohbetler].sort((a, b) => b[secim.sira] - a[secim.sira]);
  if (!r.gunler.length) {
    const suzulu = secim.aralik !== 'hepsi' || Boolean(secim.kaynak || secim.gun);
    return bosDurum({
      ik: 'grafik',
      baslik: cevir('usageEmpty'),
      acikla: cevir('usageEmptyHint'),
      islem: suzulu && h('button.dugme.ana', { type: 'button', onclick: () => git({ aralik: 'hepsi', kaynak: '', gun: null, aile: null }) }, cevir('rangeAll')),
    });
  }
  const o = olcuSec(r), yaz = o === 'maliyet' ? dolar : sayi;
  const kart = (anahtar, et, ham, bicim, not) => h('div.kulkart', h('span.et', et), sayacBagla(anahtar, h('b', bicim(ham)), ham, bicim), h('small', not));
  const gorunen = [...new Set(r.gunler.flatMap((g) => aileler(g).map(([a]) => a)))];
  const siraliAileler = Object.keys(AILE).filter((a) => gorunen.includes(a));
  const aktifAile = secim.aile && siraliAileler.includes(secim.aile) ? secim.aile : null;
  const grafikEl = grafik(r, git, aktifAile);
  const aileVurgula = (hedefAile) => {
    for (const seg of grafikEl.querySelectorAll('.yigin i')) {
      seg.style.opacity = !hedefAile || seg.classList.contains('r-' + hedefAile) ? '' : '.18';
    }
  };
  const anahtarEl = siraliAileler.length > 1 && h('div.kulanahtar', {
    role: 'group',
    'aria-label': cevir('modelName'),
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dugmeler = [...e.currentTarget.querySelectorAll('button[data-aile]')];
      const idx = dugmeler.indexOf(document.activeElement);
      if (idx < 0) return;
      const hedef = e.key === 'ArrowRight' ? dugmeler[(idx + 1) % dugmeler.length]
        : e.key === 'ArrowLeft' ? dugmeler[(idx - 1 + dugmeler.length) % dugmeler.length]
        : e.key === 'Home' ? dugmeler[0]
        : e.key === 'End' ? dugmeler.at(-1) : null;
      if (!hedef) return;
      e.preventDefault();
      hedef.focus({ preventScroll: true });
    },
  }, siraliAileler.map((a, idx) => h('button', {
    type: 'button',
    'data-aile': a,
    tabIndex: (aktifAile ? aktifAile === a : idx === 0) ? 0 : -1,
    'aria-pressed': String(aktifAile === a),
    style: aktifAile && aktifAile !== a ? 'opacity:.45' : aktifAile === a ? 'background:var(--secili);color:var(--murekkep);font-weight:600;box-shadow:inset 0 0 0 .5px var(--kenar-orta)' : null,
    onmouseenter: () => !aktifAile && aileVurgula(a),
    onmouseleave: () => aileVurgula(null),
    onfocus: () => !aktifAile && aileVurgula(a),
    onblur: () => aileVurgula(null),
    onclick: () => git({ aile: aktifAile === a ? null : a }, true, { aile: a }),
  }, h('i.r-' + a), aileAdi(a))));
  const okumaOran = t.token ? t.okuma / t.token : 0;
  const adsizEtiket = cevir('untitledChat');
  const gorunenSohbetler = sirali.slice(0, 25);
  const adsizToplam = gorunenSohbetler.filter((x) => !x.baslik || x.baslik === adsizEtiket).length;
  let adsizNo = 0;
  const sohbetAd = (x) => {
    if (x.baslik && x.baslik !== adsizEtiket) return x.baslik;
    return adsizToplam > 1 ? `${adsizEtiket} #${++adsizNo}` : adsizEtiket;
  };
  return [
    h('div.kulkartlar',
      kart('kart:maliyet', cevir('apiCost'), t.maliyet, dolar, cevir('apiCostHint', { date: tarih(r.fiyatTarihi, { day: 'numeric', month: 'long', year: 'numeric' }) })),
      kart('kart:token', cevir('totalTokens'), t.token, (v) => sayi(Math.round(v)), cevir('outputPart', { n: sayi(t.cikti) })),
      kart('kart:sohbet', cevir('chatCount'), t.sohbet, (v) => sayi(Math.round(v)), cevir('replyCount', { n: sayi(t.mesaj) })),
      kart('kart:okuma', cevir('cacheRead'), okumaOran, yuzde, cevir('cacheReadHint'))),
    t.fiyatsiz > 0 && h('p.kulnot', cevir('noPriceNote', { n: sayi(t.fiyatsiz) })),
    h('section.sorun', h('h2', cevir('perDay'), secim.gun && h('button.dugme', { type: 'button', onclick: () => git({ gun: null }) }, ikon('carpi'), cevir('showAllDays'))),
      h('div.grupk.kulkutu', anahtarEl, grafikEl),
      h('details', h('summary', cevir('dayTable')), tablo([[cevir('day'), (x) => uzunGun(x.gun)], ...tokenSutunlari()], [...r.gunler].reverse()))),
    secim.gun && h('h2.kulgunbas', cevir('dayOnly', { day: uzunGun(secim.gun) })),
    h('section.sorun', h('h2', cevir('usageModels')), modelDagilimi(r, o, yaz), tablo([[cevir('modelName'), (x) => modelAdi(x.model)], [cevir('replies'), (x) => sayi(x.mesaj), 1], ...tokenSutunlari()], r.modeller)),
    h('section.sorun', h('h2', cevir('usageAgents')), tablo([[cevir('agents'), (x) => x.klasor], [cevir('replies'), (x) => sayi(x.mesaj), 1], ...tokenSutunlari()], r.alanlar.slice(0, 20))),
    h('section.sorun', h('h2', cevir('usageChats')), tablo([[cevir('chats'), (x) => { const ad = sohbetAd(x); return h('span.kulsohbet', { title: x.baslik || x.id }, ad, h('small', `${x.klasor}, ${modelAdi(x.model)}`)); }], [cevir('lastUsed'), (x) => new Date(x.son * 1000).toLocaleDateString(LOKAL, { day: 'numeric', month: 'short' }), 1, 'son'], [cevir('totalTokens'), (x) => sayi(x.token), 1, 'token'], [cevir('outputShort'), (x) => sayi(x.cikti), 1, 'cikti'], [cevir('cost'), tutar, 1, 'maliyet']], gorunenSohbetler, (k) => { secim.sira = k; git({}, true); })),
    araclar(r.araclar, pencere, () => git({})),
  ];
}

let kulHaplar = [];

export function kullanimSayfasi(ana, pencere, { hapKaydet } = {}) {
  const no = ++sefer, limit = h('div'), suzgec = h('div.kulsuzgec'), govde = h('div', { 'aria-live': 'polite' }); let son = null;
  const guncel = () => no === sefer && govde.isConnected;
  const hapTemizle = () => { kulHaplar.forEach((hp) => hp?.kapat()); kulHaplar = []; };
  const sekme = (grupAd, ad, liste, simdi, sec) => {
    const kutu = h('div.sekme', {
      role: 'group',
      'data-sekme-grup': grupAd,
      'aria-label': ad,
      onkeydown: (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !liste.length) return;
        const dugmeler = [...kutu.querySelectorAll('button[data-deger]')];
        const aktif = dugmeler.indexOf(document.activeElement);
        const mevcut = aktif >= 0 ? aktif : Math.max(0, liste.findIndex(([v]) => v === simdi));
        const hedef = e.key === 'ArrowRight' ? liste[(mevcut + 1) % liste.length][0]
          : e.key === 'ArrowLeft' ? liste[(mevcut - 1 + liste.length) % liste.length][0]
          : e.key === 'Home' ? liste[0][0]
          : e.key === 'End' ? liste.at(-1)[0] : null;
        if (hedef === null) return;
        e.preventDefault();
        sec(hedef, grupAd);
      },
    }, liste.map(([v, t]) => h('button', { type: 'button', 'data-deger': v, tabIndex: simdi === v ? 0 : -1, 'aria-pressed': String(simdi === v), onclick: () => sec(v) }, t)));
    const hp = sekmeHapKur(kutu);
    if (hp) { kulHaplar.push(hp); hapKaydet?.(hp); }
    return kutu;
  };
  const suzgecCiz = (odakGrup = null) => {
    const aktifEl = suzgec.contains(document.activeElement) ? document.activeElement : null;
    const korunacakGrup = odakGrup || aktifEl?.closest?.('[data-sekme-grup]')?.dataset.sekmeGrup || null;
    hapTemizle();
    const kaynaklar = son?.kaynaklar || [];
    const kaynakGoster = kaynaklar.length > 1 || !!secim.kaynak;
    const secenekler = [['', cevir('usageAll')], ...['claude', 'gemini', 'codex'].filter((k) => kaynaklar.includes(k) || secim.kaynak === k).map((k) => [k, KAYNAK_AD[k]])];
    doldur(suzgec,
      sekme('aralik', cevir('period'), [['7', cevir('range7')], ['30', cevir('range30')], ['ay', cevir('rangeMonth')], ['hepsi', cevir('rangeAll')]], secim.aralik, (v, g) => git({ aralik: v, gun: null }, false, { grup: g })),
      kaynakGoster && sekme('kaynak', cevir('usageProvider'), secenekler, secim.kaynak, (v, g) => git({ kaynak: v, gun: null, aile: null }, false, { grup: g })),
      sekme('olcu', cevir('measure'), [['maliyet', cevir('byCost')], ['token', cevir('byTokens')]], secim.olcu, (v, g) => git({ olcu: v }, true, { grup: g })));
    if (korunacakGrup) {
      suzgec.querySelector(`[data-sekme-grup="${korunacakGrup}"] button[aria-pressed="true"]`)?.focus({ preventScroll: true });
    }
  };
  let bekleyenOdak = null;
  const govdeOdakla = (odak) => {
    if (!odak) return;
    if (odak.aile) govde.querySelector(`.kulanahtar button[data-aile="${odak.aile}"]`)?.focus({ preventScroll: true });
    else if (odak.gun) govde.querySelector(`button.kulgun[data-gun="${odak.gun}"]:not(:disabled)`)?.focus({ preventScroll: true });
  };
  // yerinde: veri aynı, yalnız çizim değişir
  const git = (yeni, yerinde, odak = null) => {
    Object.assign(secim, yeni);
    suzgecCiz(odak?.grup || null);
    if (yerinde && son) { doldur(govde, icerik(son, git, pencere)); govdeOdakla(odak); }
    else { bekleyenOdak = odak; getir(); }
  };
  let istek = 0;
  async function getir() {
    const bu = ++istek;
    try {
      const r = await api(`kullanim?aralik=${secim.aralik}${secim.gun ? '&gun=' + secim.gun : ''}${secim.kaynak ? '&kaynak=' + secim.kaynak : ''}`);
      if (!guncel() || bu !== istek) return;
      if ('bekle' in r) {
        const ilerleme = Math.max(0, Math.min(100, Math.round(r.bekle * 100)));
        doldur(govde, h('div.bos', h('p', cevir('usageReading')), h('div.kulcubuk', { role: 'progressbar', 'aria-label': cevir('usageReading'), 'aria-valuenow': ilerleme, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${ilerleme}%` }))));
        return void setTimeout(() => guncel() && bu === istek && getir(), 300);
      }
      son = r;
      if (secim.olcu === 'maliyet' && r.toplam.token > 0 && !r.toplam.maliyet) secim.olcu = 'token';
      const odak = bekleyenOdak; bekleyenOdak = null;
      suzgecCiz(odak?.grup || null); doldur(govde, icerik(r, git, pencere)); govdeOdakla(odak);
    } catch (e) { if (guncel() && bu === istek) doldur(govde, h('p.bos', e.message)); }
  }
  doldur(ana, h('div.sayfa.genis.kul', h('h1.bas', cevir('usageTitle')), h('p.alt', cevir('usageIntro')), limit, suzgec, govde));
  suzgecCiz(); getir();
  api('limit').then((r) => guncel() && limitler(limit, r)).catch(() => guncel() && limitler(limit, { okunamadi: true }));
}
