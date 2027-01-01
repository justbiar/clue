// Claude sohbet kutusu. Sağ panel ve haritadaki küçük pencereler aynı kodu kullanır.
import { cevir, DIL, LOKAL } from './dil.js';
import { h, doldur, api, md, ikon, motorIkon, tost, ANAHTAR, durumNokta, hareketAz } from './ortak.js';
import { devirAc, motorAdi, kisa } from './devir.js';
// Kayıtlı sohbet dizini ve bekleyen kayıtları topluca diske yazma (Güncelle / yenileme öncesi)
let KAYITLAR = null, kayitSoz = null;
const kayitAl = (zorla = false) => {
  if (zorla || !kayitSoz) kayitSoz = api('kayitli-sohbetler').then((r) => (KAYITLAR = r)).catch(() => { kayitSoz = null; return KAYITLAR || { acik: {}, liste: [] }; });
  return kayitSoz;
};
const acikKutular = new Set();
export async function sohbetleriKaydet() { await Promise.all([...acikKutular].map((x) => x.flush())); }
const gorselUrl = (id) => '/gorsel?k=' + encodeURIComponent(ANAHTAR) + '&id=' + encodeURIComponent(id);
const yeniUuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : ((r & 3) | 8)).toString(16); }));
const zamanYaz = (t) => { const d = new Date(t), g = new Date().setHours(0, 0, 0, 0); return t >= g ? d.toLocaleTimeString(LOKAL, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(LOKAL, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); };
// Model listesi Claude Code'dan gelir, bütün sohbet kutuları aynı listeyi kullanır
let MODELLER = null, modelSoz = null;
const modelAl = () => (modelSoz ??= api('modeller').then((r) => { MODELLER = r; if (!r.modeller.length) modelSoz = null; }).catch(() => { modelSoz = null; }));
const YEDEK = [['opus', 'Opus'], ['sonnet', 'Sonnet'], ['haiku', 'Haiku']].map(([id, ad]) => ({ id, ad, seviye: [] }));
const TERCIH = 'clue.sohbet', tercih = () => { try { return JSON.parse(localStorage.getItem(TERCIH)) || {}; } catch { return {}; } };
const seviyeAdi = (s) => cevir({ low: 'effortLow', medium: 'effortMedium', high: 'effortHigh', xhigh: 'effortXhigh', max: 'effortMax' }[s]);
const ARAC = { Read: cevir('toolRead'), Edit: cevir('toolEdit'), Write: cevir('toolWrite'), Grep: cevir('toolGrep'), Glob: cevir('toolGlob') };

// ---------- kutunun açılır menüleri ----------
let menu = null;
function menuKapat(odak) { if (!menu) return; const m = menu; menu = null; m.kap.remove(); m.d.setAttribute('aria-expanded', 'false'); if (odak) m.d.focus(); }
function menuYer() {
  if (!menu) return; const r = menu.d.getBoundingClientRect(), k = menu.kap;
  k.style.left = Math.max(8, Math.min(innerWidth - k.offsetWidth - 8, r.left)) + 'px';
  k.style.top = (r.top - k.offsetHeight - 6 >= 8 ? r.top - k.offsetHeight - 6 : Math.max(8, Math.min(innerHeight - k.offsetHeight - 8, r.bottom + 6))) + 'px';
}
function menuAc(d, ciz) {
  const ayni = menu?.d === d; menuKapat(); if (ayni) return;
  const kap = h('div.menu.smenu', { role: 'menu', 'aria-label': d.title }); menu = { d, kap }; d.setAttribute('aria-expanded', 'true');
  ciz(kap); document.body.append(kap); menuYer(); (kap.querySelector('input,[aria-checked=true]') || kap.querySelector('button'))?.focus();
}
addEventListener('pointerdown', (e) => { if (menu && !menu.kap.contains(e.target) && !menu.d.contains(e.target)) menuKapat(); }, true);
addEventListener('resize', () => menuKapat());
addEventListener('keydown', (e) => {
  if (!menu) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return menuKapat(true); }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const l = [...menu.kap.querySelectorAll('input,button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]?.focus();
}, true);

// Görseli gönderilecek hâle getirir: büyükse küçültür, Claude'un açamadığı türü JPEG yapar
async function gorselHazirla(f) {
  let b; try { b = await createImageBitmap(f); } catch { throw new Error(cevir('errImageType')); }
  const oran = Math.min(1, 2000 / Math.max(b.width, b.height));
  if (oran === 1 && f.size < 3e6 && /^image\/(png|jpeg|gif|webp)$/.test(f.type)) return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error(cevir('errImageType'))); r.readAsDataURL(f); });
  const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(b.width * oran)); t.height = Math.max(1, Math.round(b.height * oran));
  const c = t.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.drawImage(b, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', .88);
}

// Canlı uyarılar sohbet geçmişine veya devir metnine eklenmez.
export function turUyarisi(x, secilen) {
  const acikSecim = secilen && !/^(default|best|unknown|opusplan)$/i.test(secilen);
  const modelBasligi = acikSecim || x.kaynak === 'secim' ? 'selectedModelMismatch' : 'reportedModelChange';
  const kaynak = { secim: 'modelSelected', oturum: 'modelSession', yanit: 'modelReply', onceki: 'modelPreviousReply' };
  const bilgi = (k, ad) => h('div', h('span', cevir(kaynak[k])), h('code', ad));
  const model = x.neden === 'model';
  let kapaniyor = false;
  const kapat = () => {
    if (kapaniyor) return;
    kapaniyor = true;
    if (hareketAz() || !kutu.animate) { kutu.remove(); return; }
    kutu.animate([
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(-4px)' },
    ], { duration: 150, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished.then(() => kutu.remove(), () => kutu.remove());
  };
  const kutu = h('aside.turuyari', { role: 'status', 'aria-live': 'polite' },
    h('strong', { style: 'display:inline-flex;align-items:center;gap:6px' },
      durumNokta(model ? 'hata' : 'bekliyor'),
      cevir(model ? modelBasligi : 'possibleRetryLoop')),
    model && bilgi(x.kaynak === 'yanit' ? 'onceki' : x.kaynak, x.once),
    model && bilgi(x.yeniKaynak, x.sonra),
    h('p', cevir(model ? 'modelEvidence' : 'retryEvidence')),
    h('button', { type: 'button', onclick: kapat }, cevir('dismissTurnNotice')));
  return kutu;
}

// ctx: { D, dosya, alan, ajanlar, ac, suankiAjan, acikDosya, kayitBekle }
export function sohbetYap(kap, ctx, { sabit = null, oturum = null, baslik = '', kapat }) {
  const t = tercih();
  const yerAnahtar = sabit ? 'ajan:' + sabit : 'panel';
  let sohbetId = null, kayit = [], kaynakBaslik = baslik || '', olusturma = 0, yuklemeNo = 0;
  let kayitZaman = null, kayitKirli = false, kayitSira = Promise.resolve();
  const S = { alan: sabit, oturum, catalla: !!oturum, mod: 'oku', yer: 'burada', model: t.model || '', seviye: t.seviye || '', geminiModel: t.geminiModel || '', geminiSeviye: t.geminiSeviye || '', id: null, calisiyor: false, kisa: t.kisa === true, dosyaEkle: true, ekler: new Set(), gorseller: [], dal: null, dalKopya: null, dalAdi: '', oturumAlan: sabit, motor: !oturum && t.motor === 'gemini' ? 'gemini' : 'claude', claude: null, disarida: '' };   // claude: devredilen Claude sohbeti, disarida: diğer aracın yazdıkları
  const doluMu = () => kayit.length > 0 || !!S.oturum || !!S.claude || !!kaynakBaslik || !!yazi.value.trim() || S.gorseller.length > 0;
  const paket = () => {
    sohbetId ??= yeniUuid();
    olusturma ||= Date.now();
    return {
      id: sohbetId, yer: yerAnahtar, alan: S.alan, oturumAlan: S.oturumAlan,
      motor: S.motor, oturum: S.oturum, catalla: S.catalla, claude: S.claude,
      disarida: S.disarida, mod: S.mod, yerMod: S.yer, dalKopya: S.dalKopya,
      dalAdi: S.dalAdi, kaynakBaslik, taslak: yazi.value,
      bekleyenGorseller: S.gorseller.map(({ id, ad }) => ({ id, ad })),
      olusturma, kayit,
    };
  };
  function kaydetSimdi() {
    clearTimeout(kayitZaman); kayitZaman = null;
    if (!doluMu()) return kayitSira;
    kayitKirli = false;
    const p = paket();
    kayitSira = kayitSira.then(() => api('kayitli-sohbet', p).then((ozet) => {
      if (KAYITLAR) {
        KAYITLAR.acik[yerAnahtar] = ozet.id;
        KAYITLAR.liste = [ozet, ...KAYITLAR.liste.filter((x) => x.id !== ozet.id)];
      }
    }).catch(() => {}));
    return kayitSira;
  }
  function kaydetBekle(ms = 400) {
    if (!doluMu()) return;
    kayitKirli = true;
    clearTimeout(kayitZaman);
    kayitZaman = setTimeout(() => kaydetSimdi(), ms);
  }
  const flush = () => (kayitZaman || kayitKirli ? kaydetSimdi() : kayitSira);
  const kutuKayit = { flush };
  acikKutular.add(kutuKayit);
  const akis = h('div.akis'), dosyaSat = h('p.acikdosya');
  const ajanSec = h('select', { 'aria-label': cevir('whichAgent'), onchange: (e) => { S.alan = e.target.value; ust(); } });
  const sakla = () => { try { localStorage.setItem(TERCIH, JSON.stringify({ model: S.model, seviye: S.seviye, geminiModel: S.geminiModel, geminiSeviye: S.geminiSeviye, kisa: S.kisa, motor: S.motor === 'gemini' ? 'gemini' : 'claude' })); } catch {} };
  const bulutta = () => S.motor === 'claude' && S.yer === 'bulut';
  const motorSec = h('div.motorsec' + (sabit ? '.dar' : ''), { role: 'group', 'aria-label': cevir('chooseEngine') });
  function motorDegis(m) {
    if (S.calisiyor || S.motor === m) return;
    if (m === 'gemini' && MODELLER && !MODELLER.gemini?.var) return tost(cevir('errHandoffMissing', { name: 'Gemini' }));
    menuKapat();
    if (m === 'gemini') {
      if (S.motor === 'claude' && S.oturum) S.claude = S.oturum;
      S.motor = 'gemini'; S.oturum = null; S.catalla = false; S.dalKopya = null; S.dalAdi = '';
    } else {
      S.oturum = S.claude; S.catalla = false; S.dalKopya = null; S.dalAdi = ''; claudeOl();
    }
    sakla();
    if (S.alan) ctx.motorVer?.(S.alan, S.motor);
    if (!akis.querySelector('.ben,.bengorsel,.devirsat')) bos();
    if (sohbetId) kaydetBekle(400);
    ust();
  }
  function motorSecCiz() {
    const gemYok = MODELLER && !MODELLER.gemini?.var;
    doldur(motorSec, [['claude', 'Claude'], ['gemini', 'Gemini']].map(([m, isim]) => h('button', {
      type: 'button',
      'aria-pressed': String(S.motor === m),
      disabled: S.calisiyor || (m === 'gemini' && gemYok),
      title: m === 'gemini' && gemYok ? cevir('errHandoffMissing', { name: 'Gemini' }) : isim,
      'aria-label': isim,
      onclick: () => motorDegis(m),
    }, motorIkon(m), !sabit && h('span', isim))));
  }
  // Kutunun içi: ekle, model, mikrofon, gönder. Altındaki satır: nerede çalışıyor, ne yapabilir, hangi dal.
  const kutuD = (sinif, ciz) => h('button.' + sinif, { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => menuAc(e.currentTarget, ciz) });
  const ekleD = kutuD('ikd', ekleMenu), modelD = kutuD('modeld', modelMenu), yerD = kutuD('altd', yerMenu), modD = kutuD('altd', modMenu), dalYazi = h('span.daly');
  ekleD.append(ikon('arti')); ekleD.title = cevir('attachFile'); ekleD.setAttribute('aria-label', cevir('attachFile'));
  const kisaD = h('button.altd', { type: 'button', title: cevir('shortModeHint'), onclick: () => { S.kisa = !S.kisa; sakla(); modelCiz(); } }, ikon('simsek'), h('span', cevir('shortMode')));
  // Ekranda ne yazıyorsa o çalışır: seçilmemişse motorun kendi varsayılan modeli ve seviyesi
  function etkin() {
    if (S.motor === 'gemini') {
      const g = MODELLER?.gemini, l = g?.modeller || [], v = g?.varsayilan;
      if (l.length && S.geminiModel && !l.some((m) => m.id === S.geminiModel)) S.geminiModel = '';
      const m = l.find((x) => (S.geminiModel ? x.id === S.geminiModel : x.id === v?.model)) || l[0] || null, sv = m?.seviye || [];
      return { l, m, sv, seviye: [S.geminiSeviye, v?.seviye, 'medium'].find((x) => sv.includes(x)) || '' };
    }
    const l = MODELLER?.modeller.length ? MODELLER.modeller : YEDEK, v = MODELLER?.varsayilan;
    if (MODELLER?.modeller.length && !l.some((m) => m.id === S.model)) S.model = '';
    const m = l.find((x) => (S.model ? x.id === S.model : x.cozum === v?.model)) || null, sv = m?.seviye || [];
    return { l, m, sv, seviye: [S.seviye, v?.seviye, 'medium'].find((x) => sv.includes(x)) || '' };
  }
  const ad_ = (e) => (e.m ? [e.m.ad, e.seviye && seviyeAdi(e.seviye)].filter(Boolean).join(' ') : motorAdi(S.motor));
  const YERLER = () => ({ burada: ['bilgisayar', cevir('thisComputer'), cevir('thisComputerHint')], ...(S.dal && (S.motor === 'claude' || S.motor === 'gemini') && { dal: ['dal', cevir('newBranch'), cevir('newBranchHint')] }), ...(S.motor === 'claude' && MODELLER?.bulut && { bulut: ['bulut', cevir('inTheCloud'), cevir('inTheCloudHint')] }) });
  const MODLAR = { oku: ['goz', cevir('readOnly'), cevir('readOnlyHint')], duzenle: ['kalem', cevir('canEdit'), cevir('canEditHint')] };
  function etiket(d, baslik_, l, secili) { const [ik, t] = l[secili]; doldur(d, ikon(ik), secili !== 'burada' && d === yerD && h('span', t), ikon('ok', 'asagi')); d.title = `${baslik_}: ${t}`; d.setAttribute('aria-label', d.title); }
  function modelCiz() {
    const e = etkin(), claude = S.motor === 'claude', gemini = S.motor === 'gemini', destek = claude || gemini, yerler_ = YERLER(); if (!yerler_[S.yer]) S.yer = 'burada';
    doldur(modelD, h('b', e.m?.ad || motorAdi(S.motor)), e.seviye && h('span', seviyeAdi(e.seviye))); modelD.title = cevir('modelAndEffort', { name: ad_(e) }); modelD.setAttribute('aria-label', modelD.title);
    etiket(yerD, cevir('runsOn'), yerler_, S.yer); etiket(modD, cevir('permission'), MODLAR, S.mod);
    modelD.hidden = !destek || bulutta() || (gemini && !e.l.length); yerD.hidden = !destek || Object.keys(yerler_).length < 2; modD.hidden = bulutta(); ekleD.hidden = bulutta(); kisaD.hidden = !destek || bulutta(); kisaD.setAttribute('aria-pressed', String(S.kisa));
    const dal = S.dalKopya ? S.dalAdi : S.yer === 'burada' && S.dal; doldur(dalYazi, dal && [ikon('dal'), h('span', dal)]); dalYazi.title = dal || '';
    sesD.hidden = !MODELLER?.ses;
    motorSecCiz();
  }
  const oge = ([ik, t, alt], secili, is) => h('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(secili), onclick: is }, ik && ikon(ik), h('span', t, alt && h('small', alt)), secili && ikon('tik', 'tikli'));
  function secMenu(l, secili, sec) { return Object.entries(l).map(([k, x]) => oge(x, k === secili, () => { menuKapat(true); sec(k); ust(); })); }
  function modMenu(kap_) { doldur(kap_, secMenu(MODLAR, S.mod, (k) => { S.mod = k; })); }
  function yerMenu(kap_) { doldur(kap_, secMenu(YERLER(), S.yer, (k) => { if (k !== S.yer && S.dalKopya) { S.oturum = null; S.dalKopya = null; } S.yer = k; })); }
  function modelMenu(kap_, hepsi = false) {
    const e = etkin(), kisaL = hepsi ? e.l : e.l.filter((m, i) => i < 6 || m === e.m);
    doldur(kap_, kisaL.map((m) => oge([null, m.ad], m === e.m, () => { if (S.motor === 'gemini') S.geminiModel = m.id; else S.model = m.id; sakla(); modelCiz(); modelMenu(kap_, hepsi); kap_.querySelector('[aria-checked=true]')?.focus(); })),
      kisaL.length < e.l.length && h('button', { type: 'button', role: 'menuitem', onclick: () => { modelMenu(kap_, true); menuYer(); kap_.children[kisaL.length]?.focus(); } }, h('span', cevir('moreModels')), ikon('ok', 'asagi')),
      e.sv.length > 0 && h('div.seviyeler', { role: 'group', 'aria-label': cevir('effort') }, h('small', cevir('effort')), h('div', e.sv.map((x) => h('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(x === e.seviye), onclick: () => { if (S.motor === 'gemini') S.geminiSeviye = x; else S.seviye = x; sakla(); modelCiz(); modelMenu(kap_, hepsi); kap_.querySelector('.seviyeler [aria-checked=true]')?.focus(); } }, seviyeAdi(x))))));
  }
  function ekleMenu(kap_) {
    const l = ctx.D().dosyalar.filter((d) => d.alan === S.alan && !d.hafiza && ctx.D().ajanlar[S.alan]?.[d.yol]?.d !== 'gizli'), liste = h('div.eklel');
    const ciz = (q = '') => { doldur(liste, l.filter((d) => d.rel.toLocaleLowerCase().includes(q.toLocaleLowerCase())).slice(0, 60).map((d) => oge(['dosya', d.rel], S.ekler.has(d.yol), () => { S.ekler.has(d.yol) ? S.ekler.delete(d.yol) : S.ekler.add(d.yol); ust(); ciz(q); }))); };
    const ara = h('input', { type: 'search', placeholder: cevir('findFile'), 'aria-label': cevir('findFile'), oninput: (e) => ciz(e.target.value) });
    ciz(); doldur(kap_, h('button', { type: 'button', role: 'menuitem', onclick: () => { menuKapat(); secici.click(); } }, ikon('resim'), h('span', cevir('addImage'))), ara, liste);
  }
  // ---------- görsel: bırakılır, yapıştırılır veya + menüsünden seçilir ----------
  let yukleme = Promise.resolve();
  const secici = h('input', { type: 'file', accept: 'image/*', multiple: true, onchange: () => { gorselEkle([...secici.files]); secici.value = ''; } });
  function gorselEkle(l) {
    const g = l.filter((f) => f.type.startsWith('image/')); if (!g.length) return tost(cevir('onlyImages'));
    if ((S.motor !== 'claude' && S.motor !== 'gemini') || bulutta()) return tost(cevir('imagesClaudeOnly'));
    yukleme = yukleme.then(async () => {
      for (const f of g.slice(0, 10 - S.gorseller.length)) try { const veri = await gorselHazirla(f), { id } = await api('gorsel', { veri }); S.gorseller.push({ id, veri, ad: f.name || cevir('pastedImage') }); ekCiz(); kaydetBekle(400); } catch (e) { tost(e.message); }
    });
    yazi.focus();
  }
  const dosyaMi = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  kap.addEventListener('dragover', (e) => { if (!dosyaMi(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; kap.classList.add('birak'); });
  kap.addEventListener('dragleave', (e) => { if (!kap.contains(e.relatedTarget)) kap.classList.remove('birak'); });
  kap.addEventListener('drop', (e) => { kap.classList.remove('birak'); if (!dosyaMi(e)) return; e.preventDefault(); gorselEkle([...e.dataTransfer.files]); });
  // Mesajla birlikte gidecek dosyalar
  function ekCiz() {
    const d = !sabit && S.dosyaEkle && ctx.acikDosya(), cip = (yol, ad__, ekranda, is) => h('span.cip', { title: ekranda ? cevir('openNow') + ': ' + ad__ : ad__ }, ikon(ekranda ? 'goz' : 'dosya'), h('span', ad__.split('/').at(-1)), h('button', { type: 'button', title: cevir('removeFile', { file: ad__ }), 'aria-label': cevir('removeFile', { file: ad__ }), onclick: is }, ikon('carpi')));
    const gorsel = S.gorseller.map((g) => h('span.cip.gorselcip', { title: g.ad }, h('img', { src: g.veri, alt: '' }), h('span', g.ad), h('button', { type: 'button', title: cevir('removeFile', { file: g.ad }), 'aria-label': cevir('removeFile', { file: g.ad }), onclick: () => { S.gorseller = S.gorseller.filter((x) => x !== g); ekCiz(); kaydetBekle(400); } }, ikon('carpi'))));
    if (bulutta()) return doldur(dosyaSat, gorsel, h('span.bulutnot', cevir('cloudNote')));
    doldur(dosyaSat, gorsel, d && !S.ekler.has(d.yol) && cip(d.yol, d.rel, true, () => { S.dosyaEkle = false; ust(); }), [...S.ekler].map((p) => ctx.dosya(p)).filter(Boolean).map((x) => cip(x.yol, x.rel, false, () => { S.ekler.delete(x.yol); ust(); })));
  }
  let dalAlan = null, dalKopyaBak = null;
  function dalSor() {
    if (!S.alan || (dalAlan === S.alan && dalKopyaBak === S.dalKopya)) return;
    const a = dalAlan = S.alan, k = dalKopyaBak = S.dalKopya;
    if (!k) S.dal = null;
    api('dal?a=' + encodeURIComponent(a) + (k ? '&kopya=' + encodeURIComponent(k) : '')).then((r) => {
      if (a !== S.alan) return;
      S.dal = r.dal;
      if (k && k === S.dalKopya && r.kopyaVar === false) {
        S.dalKopya = null; S.dalAdi = '';
        if (S.yer === 'dal') S.yer = 'burada';
        dalKopyaBak = null;
        kaydetBekle(400);
      }
      modelCiz();
    }).catch(() => {});
  }
  // ---------- sesle yazma: Claude Code'un /voice özelliği yazıya çevirir ----------
  const sesD = h('button.ikd.sesd', { type: 'button', onclick: () => (ses.hal === 'dinliyor' ? sesBitir() : ses.hal ? sesIptal() : sesBasla()) }), sesSat = h('p.sessat', { role: 'status' });
  const ses = { hal: null, id: null, no: 0, zaman: null, is: null };   // is: yazıya çevirme sözü, başarılıysa true
  function sesCiz(hal, metin = '') {
    ses.hal = hal; clearInterval(ses.zaman); sesD.dataset.hal = hal || ''; const ad_ = cevir(hal === 'dinliyor' ? 'voiceStop' : hal ? 'cancel' : 'voiceStart');
    sesD.title = ad_; sesD.setAttribute('aria-label', ad_); doldur(sesD, ikon(hal === 'dinliyor' ? 'dur' : 'mikrofon')); sesSat.classList.toggle('hata', !hal && !!metin); sesSat.textContent = metin;
    if (hal === 'dinliyor') { const b = Date.now(), yaz_ = () => { const t = Math.floor((Date.now() - b) / 1000); sesSat.textContent = cevir('voiceListening', { time: `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }); }; yaz_(); ses.zaman = setInterval(yaz_, 500); }
  }
  async function sesBasla() {
    const no = ++ses.no; sesCiz('aciliyor', cevir('voiceStarting'));
    try { const r = await api('ses-basla', { alan: S.alan, dil: DIL }); if (no !== ses.no) return; ses.id = r.id; sesCiz('dinliyor'); } catch (e) { if (no === ses.no) sesCiz(null, e.message); }
  }
  function sesBitir() {
    const no = ses.no; sesCiz('yaziliyor', cevir('voiceWriting'));
    return ses.is = (async () => {
      try { const r = await api('ses-bitir', { id: ses.id }); if (no !== ses.no) return false; sesCiz(null); yazi.value = yazi.value.trimEnd() + (yazi.value.trim() ? ' ' : '') + r.metin; yazi.focus(); yazi.dispatchEvent(new Event('input')); return true; } catch (e) { if (no === ses.no) sesCiz(null, e.message); return false; }
    })();
  }
  function sesIptal() { if (!ses.hal) return; ses.no++; api('ses-iptal', {}).catch(() => {}); sesCiz(null); }
  // Sayfa kapanırsa mikrofon açık kalmaz; küçük bekleyen değişiklikler de kaydedilir
  const sayfaKapan = () => {
    if (ses.hal) fetch('/api/ses-iptal', { method: 'POST', keepalive: true, headers: { 'x-anahtar': ANAHTAR, 'content-type': 'application/json' }, body: '{}' }).catch(() => {});
    if (kayitKirli && doluMu()) {
      const body = JSON.stringify(paket());
      if (body.length < 60000) fetch('/api/kayitli-sohbet', { method: 'POST', keepalive: true, headers: { 'x-anahtar': ANAHTAR, 'x-dil': DIL, 'content-type': 'application/json' }, body }).catch(() => {});
    }
  };
  addEventListener('pagehide', sayfaKapan);
  const bagBul = (ref) => { const l = ctx.D().dosyalar.filter((d) => d.yol === ref || d.yol.endsWith('/' + ref.replace(/^~\/|^\.\//, ''))); const x = l.find((d) => d.alan === S.oturumAlan) || l[0]; return x ? { hedef: x.yol } : null; };
  const asagi = (zor) => { if (zor || akis.scrollHeight - akis.scrollTop - akis.clientHeight < 120) akis.scrollTop = akis.scrollHeight; };
  const aracSatiri = (x) => { const f = x.yol && ctx.dosya(x.yol); return h('p.arac.eylemli', f ? h('button', { type: 'button', onclick: () => ctx.ac(x.yol) }, f.rel) : x.yol ? x.yol.split('/').at(-1) : x.ne ? `"${x.ne}"` : x.ad, ' ' + (x.ey?.ne === 'sil' ? cevir('toolErase') : ARAC[x.ad] || ''), x.ey?.arti > 0 && h('b.arti', '+' + x.ey.arti), x.ey?.eksi > 0 && h('b.eksi', '-' + x.ey.eksi)); };
  const devirSatiri = (x) => h('p.devirsat', ikon('devret'), cevir(x.oto ? 'handedOffAuto' : x.sohbetsiz ? 'handedOffNoChat' : 'handedOff', { name: x.ad, files: x.adet, n: kisa(x.token) }));
  function izinKutusu(x, canliId = null, no = null, bekle = null) {
    const dugmeler = h('p.izindugme');
    if (canliId && x.yanit === null) {
      const yanit = (evet) => {
        x.yanit = evet;
        dugmeler.replaceChildren(cevir(evet ? 'commandAllowed' : 'commandDenied'));
        if (bekle) bekle.textContent = cevir('workingDots');
        kaydetSimdi();
        fetch('/api/izin', { method: 'POST', headers: { 'x-anahtar': ANAHTAR, 'content-type': 'application/json' }, body: JSON.stringify({ id: canliId, no, evet }) }).catch(() => {});
      };
      dugmeler.append(h('button.evet', { type: 'button', onclick: () => yanit(true) }, cevir('allowCommand')), h('button', { type: 'button', onclick: () => yanit(false) }, cevir('denyCommand')));
    } else if (x.yanit !== null) {
      dugmeler.textContent = cevir(x.yanit ? 'commandAllowed' : 'commandDenied');
    }
    return h('div.izin', { role: 'alert', 'aria-live': 'assertive' }, h('p', cevir('askCommand', { name: x.ad })), x.not && h('p.arac', x.not), h('pre', h('code', x.komut)), (dugmeler.childNodes.length > 0 || x.yanit !== null) && dugmeler);
  }
  function ogeCiz(x) {
    if (x.t === 'ben') return [x.gorseller?.length && h('div.bengorsel', x.gorseller.map((g) => h('img', { src: g.veri || gorselUrl(g.id), alt: g.ad }))), x.metin && h('div.ben', x.metin)];
    if (x.t === 'o') { const k = h('div.o.md'); k.innerHTML = md(x.metin, bagBul); return k; }
    if (x.t === 'arac') return aracSatiri(x);
    if (x.t === 'dal') return h('p.devirsat', ikon('dal'), cevir('branchStarted', { name: x.ad }));
    if (x.t === 'devir') return devirSatiri(x);
    if (x.t === 'izin') return izinKutusu(x);
    if (x.t === 'yeniAjan') return h('p.arac', cevir('newChatWith', { agent: x.ad }));
    if (x.t === 'hata') return h('p.hata', x.metin);
    if (x.t === 'token' && x.n > 0) return h('p.arac', cevir('outputTokens', { n: x.n.toLocaleString(DIL) }));
    return null;
  }
  function akisCiz() {
    if (!kayit.length) return bos();
    doldur(akis, kayit.flatMap((x) => [ogeCiz(x)].flat()).filter(Boolean));
    akis.scrollTop = akis.scrollHeight;
  }
  async function sohbetYukle(id) {
    if (S.calisiyor) return;
    const no = ++yuklemeNo;
    const veri = await api('kayitli-sohbet?id=' + encodeURIComponent(id));
    if (no !== yuklemeNo || S.calisiyor) return;
    clearTimeout(kayitZaman); kayitZaman = null; kayitKirli = false;
    sohbetId = veri.id; olusturma = veri.olusturma || Date.now();
    kayit = Array.isArray(veri.kayit) ? veri.kayit : [];
    kaynakBaslik = veri.kaynakBaslik || '';
    S.alan = sabit || (veri.alan && ctx.alan(veri.alan) ? veri.alan : ctx.ajanlar()[0]?.id || null);
    S.oturumAlan = veri.oturumAlan || S.alan;
    S.motor = veri.motor || 'claude';
    S.oturum = veri.oturum || null;
    S.catalla = !!veri.catalla;
    S.claude = veri.claude || null;
    S.disarida = veri.disarida || '';
    S.mod = veri.mod === 'duzenle' ? 'duzenle' : 'oku';
    S.yer = veri.yerMod || 'burada';
    S.dalKopya = veri.dalKopya || null;
    S.dalAdi = veri.dalAdi || '';
    S.ekler.clear();
    S.gorseller = (veri.bekleyenGorseller || []).map((g) => ({ id: g.id, ad: g.ad, veri: gorselUrl(g.id) }));
    yazi.value = veri.taslak || ''; yazi.style.height = '';
    if (yazi.value) yazi.style.height = yazi.scrollHeight + 2 + 'px';
    dalAlan = null; dalKopyaBak = null;
    akisCiz(); ust();
    if (KAYITLAR) KAYITLAR.acik[yerAnahtar] = veri.id;
    api('kayitli-sohbet-aktif', { yer: yerAnahtar, id: veri.id }).catch(() => {});
  }
  function yeniSohbet({ aktifBosalt = true } = {}) {
    if (kayitKirli && sohbetId && doluMu()) kaydetSimdi();
    clearTimeout(kayitZaman); kayitZaman = null; kayitKirli = false;
    if (S.calisiyor) dur();
    yuklemeNo++; sohbetId = null; olusturma = 0; kayit = []; kaynakBaslik = '';
    S.oturum = null; S.catalla = false; S.dalKopya = null; S.dalAdi = ''; S.ekler.clear(); S.gorseller = [];
    if (S.motor === 'codex') claudeOl(); else S.claude = null;
    S.disarida = '';
    yazi.value = ''; yazi.style.height = '';
    dalAlan = null; dalKopyaBak = null;
    bos(); ust();
    if (aktifBosalt) {
      if (KAYITLAR) delete KAYITLAR.acik[yerAnahtar];
      api('kayitli-sohbet-aktif', { yer: yerAnahtar, id: null }).catch(() => {});
    }
  }
  async function sohbetSil(id) {
    if (S.calisiyor && id === sohbetId) return;
    const yedek = await api('kayitli-sohbet?id=' + encodeURIComponent(id)).catch(() => null);
    const aktifti = id === sohbetId;
    await api('kayitli-sohbet-sil', { id });
    if (KAYITLAR) {
      KAYITLAR.liste = KAYITLAR.liste.filter((x) => x.id !== id);
      for (const [k, v] of Object.entries(KAYITLAR.acik)) if (v === id) delete KAYITLAR.acik[k];
    }
    if (aktifti) yeniSohbet({ aktifBosalt: false });
    tost(cevir('chatDeleted'), yedek ? cevir('undo') : null, yedek ? async () => {
      await api('kayitli-sohbet', { ...yedek, aktif: aktifti }).catch(() => {});
      await kayitAl(true);
      if (aktifti && !S.calisiyor) sohbetYukle(yedek.id).catch(() => {});
    } : null);
  }
  const gecmisD = kutuD('ikd.itici', gecmisMenu);
  gecmisD.append(ikon('gecmis')); gecmisD.title = cevir('savedChats'); gecmisD.setAttribute('aria-label', cevir('savedChats'));
  function gecmisMenu(kap_) {
    const ciz = () => {
      const l = (KAYITLAR?.liste || []).filter((x) => x.yer === yerAnahtar);
      if (!l.length) return doldur(kap_, h('p.bos.sgecbos', cevir('noSavedChats')));
      doldur(kap_, l.map((x) => h('div.sgecsat',
        h('button.sgecsec', {
          type: 'button',
          role: 'menuitemradio',
          'aria-checked': String(x.id === sohbetId),
          disabled: S.calisiyor,
          onclick: () => { menuKapat(); if (x.id !== sohbetId) sohbetYukle(x.id).catch((e) => tost(e.message)); },
        }, motorIkon(x.motor), h('span', x.baslik || cevir('untitledChat'), h('small', [!sabit && x.alan && (ctx.alan(x.alan)?.ad || x.alan), zamanYaz(x.guncelleme)].filter(Boolean).join(' · '))), x.id === sohbetId && ikon('tik', 'tikli')),
        h('button.sgecsil', {
          type: 'button',
          title: cevir('deleteChat'),
          'aria-label': cevir('deleteChat'),
          disabled: S.calisiyor && x.id === sohbetId,
          onclick: (e) => { e.stopPropagation(); menuKapat(); sohbetSil(x.id).catch((err) => tost(err.message)); },
        }, ikon('cop')))));
    };
    ciz();
    kayitAl(true).then(() => { if (menu?.kap === kap_) { ciz(); menuYer(); } });
  }
  const gonderD = h('button.gonder', { type: 'button', onclick: () => (S.calisiyor ? dur() : gonder()) });
  const devirD = h('button.ikd', { type: 'button', title: cevir('handOff'), 'aria-label': cevir('handOff'), onclick: () => devirAc(ctx, { alan: S.alan, oturum: S.motor === 'claude' ? S.oturum : S.claude, mod: S.mod, taslak, basla: devret }) }, ikon('devret'));
  const motorSat = h('p.motorsat');
  const gonderCiz = () => { const ne = S.calisiyor ? cevir('stop') : cevir('send'); gonderD.replaceChildren(ikon(S.calisiyor ? 'dur' : 'gonder')); gonderD.title = ne; gonderD.setAttribute('aria-label', ne); motorSecCiz(); };
  gonderCiz();
  const yazi = h('textarea', { placeholder: cevir('writeTo', { name: 'Claude' }), 'aria-label': cevir('message'),
    onkeydown: (e) => { if (e.key === 'Escape' && ses.hal) { e.preventDefault(); e.stopPropagation(); return sesIptal(); } if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!S.calisiyor) gonder(); } },
    onpaste: (e) => { const l = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/')); if (l.length && !e.clipboardData.getData('text/plain')) { e.preventDefault(); gorselEkle(l); } },
    oninput: (e) => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; kaydetBekle(400); } });
  const ad = h('h2', motorIkon('claude'), sabit ? ctx.alan(sabit).ad : 'Claude');
  kap.classList.add('sohbet');
  doldur(kap, h('header', sabit ? ad : motorSec, sabit ? motorSec : ajanSec, gecmisD, h('button.ikd', { type: 'button', title: cevir('newChat'), 'aria-label': cevir('newChat'), onclick: () => yeniSohbet() }, ikon('yeni')), devirD, sabit && h('button.ikd', { type: 'button', title: cevir('dtOpen'), 'aria-label': cevir('dtOpen'), onclick: () => ctx.detay(sabit) }, ikon('dagit')), sabit && h('button.ikd', { type: 'button', title: cevir('rcCheck'), 'aria-label': cevir('rcCheck'), onclick: () => ctx.kurallar(sabit) }, ikon('kalkan')), h('button.ikd', { type: 'button', title: cevir('close'), 'aria-label': cevir('closeChat'), onclick: kapat }, ikon('carpi'))),
    akis, h('div.kutu', { 'data-birak': cevir('dropImage') }, motorSat, dosyaSat, yazi, sesSat, h('div.alt_', ekleD, h('i.bosl'), modelD, sesD, gonderD)), h('div.nerede', yerD, modD, kisaD, dalYazi));

  function bos() {
    if (kaynakBaslik) return doldur(akis, h('p.bos', cevir('copyIntro', { title: kaynakBaslik })));
    doldur(akis, h('p.bos', cevir(S.motor === 'gemini' ? 'chatIntroGemini' : 'chatIntro')),
      [cevir('ask1'), cevir('ask2'), cevir('ask3')].map((m) => h('button.kalem', { type: 'button', onclick: () => { yazi.value = m; yazi.focus(); yazi.dispatchEvent(new Event('input')); } }, m)));
  }
  function ust() {
    if (!sabit) {
      if (!S.oturum && !S.calisiyor && !kayit.length && !kaynakBaslik && ctx.suankiAjan()) S.alan = ctx.suankiAjan();
      S.alan ??= ctx.ajanlar()[0]?.id;
      doldur(ajanSec, ctx.ajanlar().map((a) => h('option', { value: a.id, selected: a.id === S.alan }, a.ad)));
    }
    doldur(ad, motorIkon(S.motor), sabit ? ctx.alan(sabit).ad : motorAdi(S.motor)); dalSor();
    devirD.disabled = !S.alan;
    kap.dataset.motor = S.motor; yazi.placeholder = bulutta() ? cevir('writeToCloud') : cevir('writeTo', { name: motorAdi(S.motor) }); modelCiz();
    doldur(motorSat, (S.motor === 'codex' || (S.motor === 'gemini' && S.claude)) && [h('span', cevir('nowWith', { name: motorAdi(S.motor) })), h('button', { type: 'button', onclick: () => { if (S.calisiyor) return; S.oturum = S.claude; S.catalla = false; claudeOl(); sakla(); if (sohbetId) kaydetBekle(400); ust(); } }, cevir('backToClaude'))]);
    ekCiz();
  }
  function claudeOl() { S.motor = 'claude'; S.claude = null; if (S.alan) ctx.motorVer?.(S.alan, 'claude'); }
  // Claude'un sohbetini başka araca ver, iş orada sürsün
  function devret({ alan, motor, oturum, dosyalar, mod, sohbetsiz, iz }) { if (S.calisiyor) return; S.oturum = oturum; S.mod = mod; ust(); S.alan = S.oturumAlan = alan; return gonder({ devir: motor, kaynak: oturum, dosyalar, sohbetsiz, iz }); }
  // Devirle birlikte gidecek olan: kutudaki yazı ve başka araçla konuşulanlar
  const taslak = () => { const mesaj = yazi.value.trim(); return { mesaj, geri: S.disarida + (mesaj && S.motor !== 'claude' ? `\n[person] ${mesaj}` : '') }; };
  const dur = () => S.id && api('dur', { id: S.id }).catch(() => {});
  let gidiyor = false;
  async function gonder(ek = null) {
    if (gidiyor || S.calisiyor) return;
    gidiyor = true; menuKapat();
    try {
      // Mikrofon açıksa önce konuşma yazıya çevrilir, sonra mesaj gider
      if (ses.hal === 'aciliyor') { if (!ek && !yazi.value.trim() && !S.gorseller.length) return; sesIptal(); }
      else if (ses.hal && !(await (ses.hal === 'dinliyor' ? sesBitir() : ses.is))) return;
      await yukleme; await ctx.kayitBekle();
    } finally { gidiyor = false; }
    const mesaj = yazi.value.trim(), gorseller = ek ? [] : S.gorseller; if (!mesaj && !ek && !gorseller.length) return;
    const bulut = !ek && bulutta(), dal = !ek && (S.motor === 'claude' || S.motor === 'gemini') && S.yer === 'dal';
    let yeniAjanAd = null;
    if (S.oturum && S.oturumAlan !== S.alan) { S.oturum = null; S.dalKopya = null; S.dalAdi = ''; if (S.motor === 'codex') claudeOl(); yeniAjanAd = ctx.alan(S.alan).ad; akis.append(h('p.arac', cevir('newChatWith', { agent: yeniAjanAd }))); }
    if (gorseller.length && (bulut || (S.motor !== 'claude' && S.motor !== 'gemini'))) return tost(cevir('imagesClaudeOnly'));
    yuklemeNo++;
    if (!akis.querySelector('.ben,.bengorsel,.devirsat')) akis.replaceChildren();
    yazi.value = ''; yazi.style.height = '';
    const benim = [gorseller.length && h('div.bengorsel', gorseller.map((g) => h('img', { src: g.veri, alt: g.ad }))), mesaj && h('div.ben', mesaj)].filter(Boolean), oncekiDisarida = S.disarida; let gitti = false;
    akis.append(...benim); if (gorseller.length) { S.gorseller = []; ekCiz(); }
    if (S.motor !== 'claude') { S.disarida += `\n[person] ${mesaj}`; if (S.alan) ctx.motorVer?.(S.alan, S.motor); }
    const bekle = h('p.arac', bulut ? cevir('cloudStarting') : cevir('startingName', { name: motorAdi(ek?.devir || S.motor) })); akis.append(bekle);
    asagi(true);
    S.calisiyor = true; S.oturumAlan = S.alan; gonderCiz();
    const buKayit = kayit;
    const geri = S.motor === 'claude' || ek ? S.disarida : '';
    let kutu = null, kutuKayit = null;
    const ciz = (k) => { if (k.bekliyor) return; k.bekliyor = true; setTimeout(() => { k.bekliyor = false; k.innerHTML = md(k.metin, bagBul); asagi(); }, 60); };
    const yeniKutu = () => { bekle.remove(); kutu = h('div.o.md'); kutu.metin = ''; kutuKayit = { t: 'o', metin: '' }; buKayit.push(kutuKayit); akis.append(kutu); };
    try {
      const d = !sabit && S.dosyaEkle && ctx.acikDosya();
      const e_ = etkin();
      const gModel = S.motor === 'gemini' ? (S.geminiModel || S.geminiSeviye ? (e_.m?.id || S.geminiModel) : '') : S.model;
      const gSeviye = S.motor === 'gemini' ? (S.geminiModel || S.geminiSeviye ? e_.seviye : '') : (S.model || S.seviye ? e_.seviye : '');
      const r = await fetch('/api/sohbet', { method: 'POST', headers: { 'x-anahtar': ANAHTAR, 'x-dil': DIL, 'content-type': 'application/json' }, body: JSON.stringify({ alan: S.alan, mesaj, oturum: S.oturum, catalla: S.catalla, mod: S.mod, model: gModel, seviye: gSeviye, yer: bulut ? 'bulut' : dal ? 'dal' : 'burada', dal: dal ? S.dalKopya : null, ekler: [...S.ekler], gorseller: gorseller.map((g) => g.id), kisa: S.kisa, dosya: d ? d.yol : null, motor: S.motor, geri, ...ek, ...(ek && { oturum: null }) }) });
      if (!r.ok) throw new Error((await r.json()).hata);
      gitti = true;
      if (geri && !ek?.sohbetsiz) S.disarida = '';
      if (!ek) { S.ekler.clear(); ekCiz(); }
      if (kayit === buKayit) {
        if (yeniAjanAd) buKayit.push({ t: 'yeniAjan', ad: yeniAjanAd });
        if (mesaj || gorseller.length) buKayit.push({ t: 'ben', metin: mesaj, ...(gorseller.length ? { gorseller: gorseller.map(({ id, ad }) => ({ id, ad })) } : {}) });
        kaydetSimdi();
      }
      const o = r.body.getReader(), c = new TextDecoder(); let kalan = '';
      dis: for (;;) {
        const { done, value } = await o.read(); if (done) break;
        if (kayit !== buKayit) break;
        kalan += c.decode(value, { stream: true }); const s = kalan.split('\n'); kalan = s.pop();
        for (const x of s.filter(Boolean).map(JSON.parse)) {
          if (kayit !== buKayit) break dis;
          if (x.t === 'id') S.id = x.id;
          else if (x.t === 'uyari') {
            const uyari = turUyarisi(x, gModel);
            if (bekle.parentNode === akis) bekle.before(uyari); else akis.append(uyari);
            asagi();
          }
          else if (x.t === 'oturum') { S.oturum = x.oturum; S.catalla = false; bekle.textContent = cevir('thinkingDots'); kaydetBekle(800); }
          else if (x.t === 'dal') { S.dalKopya = x.ad; S.dalAdi = x.dal; buKayit.push({ t: 'dal', ad: x.dal }); akis.append(h('p.devirsat', ikon('dal'), cevir('branchStarted', { name: x.dal })), bekle); modelCiz(); kaydetBekle(800); }
          else if (x.t === 'devir') { if (S.motor === 'claude') S.claude = x.kaynak; S.motor = x.motor; S.oturum = null; kutu = null; kutuKayit = null; ctx.motorVer?.(S.alan, x.motor, x.token); const dv = { t: 'devir', ad: x.ad, oto: !!x.oto, sohbetsiz: !!x.sohbetsiz, adet: x.adet, token: x.token }; buKayit.push(dv); if (!akis.querySelector('.ben,.devirsat')) bekle.remove(); akis.append(devirSatiri(dv), bekle); bekle.textContent = cevir('startingName', { name: x.ad }); ust(); kaydetBekle(800); }
          else if (x.t === 'yeni') yeniKutu();
          else if (x.t === 'metin') { if (!kutu) yeniKutu(); kutu.metin += x.s; kutuKayit.metin += x.s; if (S.motor !== 'claude') S.disarida += x.s; ciz(kutu); kaydetBekle(800); }
          else if (x.t === 'arac') { const ar = { t: 'arac', ad: x.ad, yol: x.yol || null, ne: x.ne || null, ey: x.ey || null }; buKayit.push(ar); akis.append(aracSatiri(ar), bekle); bekle.textContent = cevir('workingDots'); kutu = null; kutuKayit = null; asagi(); kaydetBekle(800); }
          else if (x.t === 'izin') {
            // Claude bir komut çalıştırmak istiyor: kişi onaylamadan çalışmaz
            const iz = { t: 'izin', ad: x.ad, komut: x.komut, not: x.not || '', yanit: null };
            buKayit.push(iz); kaydetSimdi();
            akis.append(izinKutusu(iz, S.id, x.no, bekle), bekle);
            bekle.textContent = cevir('waitingApproval'); kutu = null; kutuKayit = null; asagi();
          }
          else if (x.t === 'son') { akis.querySelectorAll('.izindugme button').forEach((b) => { b.disabled = true; }); if (x.hata) { buKayit.push({ t: 'hata', metin: x.hata }); akis.append(h('p.hata', x.hata)); } if (x.token > 0) { buKayit.push({ t: 'token', n: x.token }); akis.append(h('p.arac', cevir('outputTokens', { n: x.token.toLocaleString(DIL) }))); } }
        }
      }
    } catch (e) {
      if (kayit === buKayit) {
        if (gitti) buKayit.push({ t: 'hata', metin: e.message });
        akis.append(h('p.hata', e.message));
        // Mesaj hiç gitmediyse yazı ve görseller kutuya döner
        if (!gitti) { benim.forEach((x) => x.remove()); S.disarida = oncekiDisarida; S.gorseller = [...gorseller, ...S.gorseller]; ekCiz(); if (mesaj) { yazi.value = mesaj + (yazi.value ? '\n' + yazi.value : ''); yazi.dispatchEvent(new Event('input')); } }
      }
    }
    bekle.remove(); S.calisiyor = false; S.id = null; gonderCiz();
    if (kayit === buKayit && doluMu()) kaydetSimdi();
    setTimeout(() => asagi(), 80);
  }
  kap.addEventListener('click', (e) => { const a = e.target.closest?.('.bag'); if (a) ctx.ac(a.dataset.p); });
  sesCiz(null); bos(); ust(); modelAl().then(() => { if (S.motor === 'gemini' && MODELLER?.gemini && !MODELLER.gemini.var) { S.motor = 'claude'; sakla(); bos(); ust(); } else modelCiz(); });
  if (oturum) kaydetSimdi();
  else {
    const ilkNo = ++yuklemeNo;
    kayitAl().then((r) => {
      const id = r?.acik?.[yerAnahtar];
      if (id && ilkNo === yuklemeNo && !S.calisiyor && !doluMu()) sohbetYukle(id).catch(() => {});
    });
  }
  // başka bir sohbetin kopyasından sürdür
  function devam(s) { yeniSohbet({ aktifBosalt: false }); S.alan = s.alan; S.oturumAlan = s.alan; S.oturum = s.cli; S.catalla = true; kaynakBaslik = s.baslik || ''; bos(); ust(); kaydetSimdi(); yazi.focus(); }
  return { ust, devam, devret, taslak, flush, kaynak: () => (S.motor === 'claude' ? S.oturum : S.claude), odak: () => yazi.focus(), kapat: () => { acikKutular.delete(kutuKayit); removeEventListener('pagehide', sayfaKapan); sesIptal(); flush(); dur(); }, sec: (a, mod) => { S.alan = a; if (mod) S.mod = mod; ust(); }, yaz: (m) => { yazi.value = m; yazi.focus(); yazi.dispatchEvent(new Event('input')); } };
}
