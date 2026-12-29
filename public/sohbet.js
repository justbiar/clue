// Claude sohbet kutusu. Sağ panel ve haritadaki küçük pencereler aynı kodu kullanır.
import { cevir, DIL } from './dil.js';
import { h, doldur, api, md, ikon, motorIkon, eylemIkon, ANAHTAR } from './ortak.js';
import { devirAc, motorAdi, kisa } from './devir.js';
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

// ctx: { D, dosya, alan, ajanlar, ac, suankiAjan, acikDosya, kayitBekle }
export function sohbetYap(kap, ctx, { sabit = null, oturum = null, baslik = '', kapat }) {
  const S = { alan: sabit, oturum, catalla: !!oturum, mod: 'oku', yer: 'burada', model: tercih().model || '', seviye: tercih().seviye || '', id: null, calisiyor: false, dosyaEkle: true, ekler: new Set(), dal: null, dalKopya: null, dalAdi: '', oturumAlan: sabit, motor: 'claude', claude: null, disarida: '' };   // claude: devredilen Claude sohbeti, disarida: diğer aracın yazdıkları
  const akis = h('div.akis'), dosyaSat = h('p.acikdosya');
  const ajanSec = h('select', { 'aria-label': cevir('whichAgent'), onchange: (e) => { S.alan = e.target.value; ust(); } });
  const sakla = () => { try { localStorage.setItem(TERCIH, JSON.stringify({ model: S.model, seviye: S.seviye })); } catch {} };
  const bulutta = () => S.motor === 'claude' && S.yer === 'bulut';
  // Kutunun içi: ekle, model, mikrofon, gönder. Altındaki satır: nerede çalışıyor, ne yapabilir, hangi dal.
  const kutuD = (sinif, ciz) => h('button.' + sinif, { 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => menuAc(e.currentTarget, ciz) });
  const ekleD = kutuD('ikd', ekleMenu), modelD = kutuD('modeld', modelMenu), yerD = kutuD('altd', yerMenu), modD = kutuD('altd', modMenu), dalYazi = h('span.daly');
  ekleD.append(ikon('arti')); ekleD.title = cevir('attachFile'); ekleD.setAttribute('aria-label', cevir('attachFile'));
  // Ekranda ne yazıyorsa o çalışır: seçilmemişse Claude'un kendi ayarındaki model ve seviye
  function etkin() {
    const l = MODELLER?.modeller.length ? MODELLER.modeller : YEDEK, v = MODELLER?.varsayilan;
    if (MODELLER?.modeller.length && !l.some((m) => m.id === S.model)) S.model = '';
    const m = l.find((x) => (S.model ? x.id === S.model : x.cozum === v?.model)) || null, sv = m?.seviye || [];
    return { l, m, sv, seviye: [S.seviye, v?.seviye, 'medium'].find((x) => sv.includes(x)) || '' };
  }
  const ad_ = (e) => (e.m ? [e.m.ad, e.seviye && seviyeAdi(e.seviye)].filter(Boolean).join(' ') : 'Claude');
  const YERLER = () => ({ burada: ['bilgisayar', cevir('thisComputer'), cevir('thisComputerHint')], ...(S.dal && { dal: ['dal', cevir('newBranch'), cevir('newBranchHint')] }), ...(MODELLER?.bulut && { bulut: ['bulut', cevir('inTheCloud'), cevir('inTheCloudHint')] }) });
  const MODLAR = { oku: ['goz', cevir('readOnly'), cevir('readOnlyHint')], duzenle: ['kalem', cevir('canEdit'), cevir('canEditHint')] };
  function etiket(d, baslik_, l, secili) { const [ik, t] = l[secili]; doldur(d, ikon(ik), secili !== 'burada' && d === yerD && h('span', t), ikon('ok', 'asagi')); d.title = `${baslik_}: ${t}`; d.setAttribute('aria-label', d.title); }
  function modelCiz() {
    const e = etkin(), claude = S.motor === 'claude', yerler_ = YERLER(); if (!yerler_[S.yer]) S.yer = 'burada';
    doldur(modelD, h('b', e.m?.ad || 'Claude'), e.seviye && h('span', seviyeAdi(e.seviye))); modelD.title = cevir('modelAndEffort', { name: ad_(e) }); modelD.setAttribute('aria-label', modelD.title);
    etiket(yerD, cevir('runsOn'), yerler_, S.yer); etiket(modD, cevir('permission'), MODLAR, S.mod);
    modelD.hidden = !claude || bulutta(); yerD.hidden = !claude || Object.keys(yerler_).length < 2; modD.hidden = bulutta(); ekleD.hidden = bulutta();
    const dal = S.dalKopya ? S.dalAdi : S.yer === 'burada' && S.dal; doldur(dalYazi, dal && [ikon('dal'), h('span', dal)]); dalYazi.title = dal || '';
    sesD.hidden = !MODELLER?.ses;
  }
  const oge = ([ik, t, alt], secili, is) => h('button', { role: 'menuitemradio', 'aria-checked': String(secili), onclick: is }, ik && ikon(ik), h('span', t, alt && h('small', alt)), secili && ikon('tik', 'tikli'));
  function secMenu(l, secili, sec) { return Object.entries(l).map(([k, x]) => oge(x, k === secili, () => { menuKapat(true); sec(k); ust(); })); }
  function modMenu(kap_) { doldur(kap_, secMenu(MODLAR, S.mod, (k) => { S.mod = k; })); }
  function yerMenu(kap_) { doldur(kap_, secMenu(YERLER(), S.yer, (k) => { if (k !== S.yer && S.dalKopya) { S.oturum = null; S.dalKopya = null; } S.yer = k; })); }
  function modelMenu(kap_, hepsi = false) {
    const e = etkin(), kisaL = hepsi ? e.l : e.l.filter((m, i) => i < 6 || m === e.m);
    doldur(kap_, kisaL.map((m) => oge([null, m.ad], m === e.m, () => { S.model = m.id; sakla(); modelCiz(); modelMenu(kap_, hepsi); kap_.querySelector('[aria-checked=true]')?.focus(); })),
      kisaL.length < e.l.length && h('button', { role: 'menuitem', onclick: () => { modelMenu(kap_, true); menuYer(); kap_.children[kisaL.length]?.focus(); } }, h('span', cevir('moreModels')), ikon('ok', 'asagi')),
      e.sv.length > 0 && h('div.seviyeler', { role: 'group', 'aria-label': cevir('effort') }, h('small', cevir('effort')), h('div', e.sv.map((x) => h('button', { role: 'menuitemradio', 'aria-checked': String(x === e.seviye), onclick: () => { S.seviye = x; sakla(); modelCiz(); modelMenu(kap_, hepsi); kap_.querySelector('.seviyeler [aria-checked=true]')?.focus(); } }, seviyeAdi(x))))));
  }
  function ekleMenu(kap_) {
    const l = ctx.D().dosyalar.filter((d) => d.alan === S.alan && !d.hafiza && ctx.D().ajanlar[S.alan]?.[d.yol]?.d !== 'gizli'), liste = h('div.eklel');
    const ciz = (q = '') => { doldur(liste, l.filter((d) => d.rel.toLocaleLowerCase().includes(q.toLocaleLowerCase())).slice(0, 60).map((d) => oge(['dosya', d.rel], S.ekler.has(d.yol), () => { S.ekler.has(d.yol) ? S.ekler.delete(d.yol) : S.ekler.add(d.yol); ust(); ciz(q); }))); };
    const ara = h('input', { type: 'search', placeholder: cevir('findFile'), 'aria-label': cevir('findFile'), oninput: (e) => ciz(e.target.value) });
    ciz(); doldur(kap_, ara, liste);
  }
  // Mesajla birlikte gidecek dosyalar
  function ekCiz() {
    const d = !sabit && S.dosyaEkle && ctx.acikDosya(), cip = (yol, ad__, ekranda, is) => h('span.cip', { title: ekranda ? cevir('openNow') + ': ' + ad__ : ad__ }, ikon(ekranda ? 'goz' : 'dosya'), h('span', ad__.split('/').at(-1)), h('button', { title: cevir('removeFile', { file: ad__ }), 'aria-label': cevir('removeFile', { file: ad__ }), onclick: is }, ikon('carpi')));
    if (bulutta()) return doldur(dosyaSat, h('span.bulutnot', cevir('cloudNote')));
    doldur(dosyaSat, d && !S.ekler.has(d.yol) && cip(d.yol, d.rel, true, () => { S.dosyaEkle = false; ust(); }), [...S.ekler].map((p) => ctx.dosya(p)).filter(Boolean).map((x) => cip(x.yol, x.rel, false, () => { S.ekler.delete(x.yol); ust(); })));
  }
  let dalAlan = null;
  function dalSor() { if (dalAlan === S.alan || !S.alan) return; const a = dalAlan = S.alan; S.dal = null; api('dal?a=' + encodeURIComponent(a)).then((r) => { if (a === S.alan) { S.dal = r.dal; modelCiz(); } }).catch(() => {}); }
  // ---------- sesle yazma: Claude Code'un /voice özelliği yazıya çevirir ----------
  const sesD = h('button.ikd.sesd', { onclick: () => (ses.hal === 'dinliyor' ? sesBitir() : ses.hal ? sesIptal() : sesBasla()) }), sesSat = h('p.sessat', { role: 'status' });
  const ses = { hal: null, id: null, no: 0, zaman: null };
  function sesCiz(hal, metin = '') {
    ses.hal = hal; clearInterval(ses.zaman); sesD.dataset.hal = hal || ''; const ad_ = cevir(hal === 'dinliyor' ? 'voiceStop' : hal ? 'cancel' : 'voiceStart');
    sesD.title = ad_; sesD.setAttribute('aria-label', ad_); doldur(sesD, ikon(hal === 'dinliyor' ? 'dur' : 'mikrofon')); sesSat.classList.toggle('hata', !hal && !!metin); sesSat.textContent = metin;
    if (hal === 'dinliyor') { const b = Date.now(), yaz_ = () => { const t = Math.floor((Date.now() - b) / 1000); sesSat.textContent = cevir('voiceListening', { time: `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }); }; yaz_(); ses.zaman = setInterval(yaz_, 500); }
  }
  async function sesBasla() {
    const no = ++ses.no; sesCiz('aciliyor', cevir('voiceStarting'));
    try { const r = await api('ses-basla', { alan: S.alan, dil: DIL }); if (no !== ses.no) return; ses.id = r.id; sesCiz('dinliyor'); } catch (e) { if (no === ses.no) sesCiz(null, e.message); }
  }
  async function sesBitir() {
    const no = ses.no; sesCiz('yaziliyor', cevir('voiceWriting'));
    try { const r = await api('ses-bitir', { id: ses.id }); if (no !== ses.no) return; sesCiz(null); yazi.value = yazi.value.trimEnd() + (yazi.value.trim() ? ' ' : '') + r.metin; yazi.focus(); yazi.dispatchEvent(new Event('input')); } catch (e) { if (no === ses.no) sesCiz(null, e.message); }
  }
  function sesIptal() { if (!ses.hal) return; ses.no++; api('ses-iptal', {}).catch(() => {}); sesCiz(null); }
  // Sayfa kapanırsa mikrofon açık kalmaz
  addEventListener('pagehide', () => { if (ses.hal) fetch('/api/ses-iptal', { method: 'POST', keepalive: true, headers: { 'x-anahtar': ANAHTAR, 'content-type': 'application/json' }, body: '{}' }).catch(() => {}); });
  const gonderD = h('button.gonder', { onclick: () => (S.calisiyor ? dur() : gonder()) });
  const devirD = h('button.ikd', { title: cevir('handOff'), 'aria-label': cevir('handOff'), onclick: () => devirAc(ctx, { alan: S.alan, oturum: S.motor === 'claude' ? S.oturum : S.claude, mod: S.mod, taslak, basla: devret }) }, ikon('devret'));
  const motorSat = h('p.motorsat');
  const gonderCiz = () => { const ne = S.calisiyor ? cevir('stop') : cevir('send'); gonderD.replaceChildren(ikon(S.calisiyor ? 'dur' : 'gonder')); gonderD.title = ne; gonderD.setAttribute('aria-label', ne); };
  gonderCiz();
  const yazi = h('textarea', { placeholder: cevir('writeTo', { name: 'Claude' }), 'aria-label': cevir('message'),
    onkeydown: (e) => { if (e.key === 'Escape' && ses.hal) { e.preventDefault(); e.stopPropagation(); return sesIptal(); } if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!S.calisiyor && !ses.hal) gonder(); } },
    oninput: (e) => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; } });
  const ad = h('h2', motorIkon('claude'), sabit ? ctx.alan(sabit).ad : 'Claude');
  kap.classList.add('sohbet');
  doldur(kap, h('header', ad, !sabit && ajanSec, h('button.ikd.itici', { title: cevir('newChat'), 'aria-label': cevir('newChat'), onclick: () => { if (S.calisiyor) dur(); S.oturum = null; S.catalla = false; baslik = ''; S.dalKopya = null; S.ekler.clear(); claudeOl(); S.disarida = ''; bos(); ust(); } }, ikon('yeni')), devirD, sabit && h('button.ikd', { title: cevir('dtOpen'), 'aria-label': cevir('dtOpen'), onclick: () => ctx.detay(sabit) }, ikon('dagit')), sabit && h('button.ikd', { title: cevir('rcCheck'), 'aria-label': cevir('rcCheck'), onclick: () => ctx.kurallar(sabit) }, ikon('kalkan')), h('button.ikd', { title: cevir('close'), 'aria-label': cevir('closeChat'), onclick: kapat }, ikon('carpi'))),
    akis, h('div.kutu', motorSat, dosyaSat, yazi, sesSat, h('div.alt_', ekleD, h('i.bosl'), modelD, sesD, gonderD)), h('div.nerede', yerD, modD, dalYazi));

  function bos() {
    if (baslik) return doldur(akis, h('p.bos', cevir('copyIntro', { title: baslik })));
    doldur(akis, h('p.bos', cevir('chatIntro')),
      [cevir('ask1'), cevir('ask2'), cevir('ask3')].map((m) => h('button.kalem', { onclick: () => { yazi.value = m; yazi.focus(); } }, m)));
  }
  function ust() {
    if (!sabit) {
      if (!S.oturum && !S.calisiyor && ctx.suankiAjan()) S.alan = ctx.suankiAjan();
      S.alan ??= ctx.ajanlar()[0]?.id;
      doldur(ajanSec, ctx.ajanlar().map((a) => h('option', { value: a.id, selected: a.id === S.alan }, a.ad)));
    }
    doldur(ad, motorIkon(S.motor), sabit ? ctx.alan(sabit).ad : motorAdi(S.motor)); dalSor();
    devirD.disabled = !S.alan;
    kap.dataset.motor = S.motor; yazi.placeholder = bulutta() ? cevir('writeToCloud') : cevir('writeTo', { name: motorAdi(S.motor) }); modelCiz();
    doldur(motorSat, S.motor !== 'claude' && [h('span', cevir('nowWith', { name: motorAdi(S.motor) })), h('button', { onclick: () => { if (S.calisiyor) return; S.oturum = S.claude; S.catalla = false; claudeOl(); ust(); } }, cevir('backToClaude'))]);
    ekCiz();
  }
  function claudeOl() { S.motor = 'claude'; S.claude = null; if (S.alan) ctx.motorVer?.(S.alan, 'claude'); }
  // Claude'un sohbetini başka araca ver, iş orada sürsün
  function devret({ alan, motor, oturum, dosyalar, mod, sohbetsiz, iz }) { if (S.calisiyor) return; S.oturum = oturum; S.mod = mod; ust(); S.alan = S.oturumAlan = alan; return gonder({ devir: motor, kaynak: oturum, dosyalar, sohbetsiz, iz }); }
  // Devirle birlikte gidecek olan: kutudaki yazı ve başka araçla konuşulanlar
  const taslak = () => { const mesaj = yazi.value.trim(); return { mesaj, geri: S.disarida + (mesaj && S.motor !== 'claude' ? `\n[person] ${mesaj}` : '') }; };
  const dur = () => S.id && api('dur', { id: S.id }).catch(() => {});
  async function gonder(ek = null) {
    const mesaj = yazi.value.trim(); if ((!mesaj && !ek) || ses.hal) return;
    const bulut = !ek && bulutta(), dal = !ek && S.motor === 'claude' && S.yer === 'dal'; menuKapat();
    await ctx.kayitBekle();
    if (S.oturum && S.oturumAlan !== S.alan) { S.oturum = null; S.dalKopya = null; claudeOl(); akis.append(h('p.arac', cevir('newChatWith', { agent: ctx.alan(S.alan).ad }))); }
    if (!akis.querySelector('.ben,.devirsat')) akis.replaceChildren();
    yazi.value = ''; yazi.style.height = '';
    if (mesaj) akis.append(h('div.ben', mesaj));
    if (S.motor !== 'claude') S.disarida += `\n[person] ${mesaj}`;
    const bekle = h('p.arac', bulut ? cevir('cloudStarting') : cevir('startingName', { name: motorAdi(ek?.devir || S.motor) })); akis.append(bekle);
    const asagi = (zor) => { if (zor || akis.scrollHeight - akis.scrollTop - akis.clientHeight < 120) akis.scrollTop = akis.scrollHeight; };
    asagi(true);
    S.calisiyor = true; S.oturumAlan = S.alan; gonderCiz();
    const geri = S.motor === 'claude' || ek ? S.disarida : '';
    const bagBul = (ref) => { const l = ctx.D().dosyalar.filter((d) => d.yol === ref || d.yol.endsWith('/' + ref.replace(/^~\/|^\.\//, ''))); const x = l.find((d) => d.alan === S.oturumAlan) || l[0]; return x ? { hedef: x.yol } : null; };
    let kutu = null;
    const ciz = (k) => { if (k.bekliyor) return; k.bekliyor = true; setTimeout(() => { k.bekliyor = false; k.innerHTML = md(k.metin, bagBul); asagi(); }, 60); };
    const yeniKutu = () => { bekle.remove(); kutu = h('div.o.md'); kutu.metin = ''; akis.append(kutu); };
    try {
      const d = !sabit && S.dosyaEkle && ctx.acikDosya();
      const r = await fetch('/api/sohbet', { method: 'POST', headers: { 'x-anahtar': ANAHTAR, 'x-dil': DIL, 'content-type': 'application/json' }, body: JSON.stringify({ alan: S.alan, mesaj, oturum: S.oturum, catalla: S.catalla, mod: S.mod, model: S.model, seviye: S.model || S.seviye ? etkin().seviye : '', yer: bulut ? 'bulut' : dal ? 'dal' : 'burada', dal: dal ? S.dalKopya : null, ekler: [...S.ekler], dosya: d ? d.yol : null, motor: S.motor, geri, ...ek, ...(ek && { oturum: null }) }) });
      if (!r.ok) throw new Error((await r.json()).hata);
      if (geri && !ek?.sohbetsiz) S.disarida = '';
      if (!ek) { S.ekler.clear(); ekCiz(); }
      const o = r.body.getReader(), c = new TextDecoder(); let kalan = '';
      for (;;) {
        const { done, value } = await o.read(); if (done) break;
        kalan += c.decode(value, { stream: true }); const s = kalan.split('\n'); kalan = s.pop();
        for (const x of s.filter(Boolean).map(JSON.parse)) {
          if (x.t === 'id') S.id = x.id;
          else if (x.t === 'oturum') { S.oturum = x.oturum; S.catalla = false; bekle.textContent = cevir('thinkingDots'); }
          else if (x.t === 'dal') { S.dalKopya = x.ad; S.dalAdi = x.dal; akis.append(h('p.devirsat', ikon('dal'), cevir('branchStarted', { name: x.dal })), bekle); modelCiz(); }
          else if (x.t === 'devir') { if (S.motor === 'claude') S.claude = x.kaynak; S.motor = x.motor; S.oturum = null; kutu = null; ctx.motorVer?.(S.alan, x.motor, x.token); if (!akis.querySelector('.ben,.devirsat')) bekle.remove(); akis.append(h('p.devirsat', ikon('devret'), cevir(x.oto ? 'handedOffAuto' : x.sohbetsiz ? 'handedOffNoChat' : 'handedOff', { name: x.ad, files: x.adet, n: kisa(x.token) })), bekle); bekle.textContent = cevir('startingName', { name: x.ad }); ust(); }
          else if (x.t === 'yeni') yeniKutu();
          else if (x.t === 'metin') { if (!kutu) yeniKutu(); kutu.metin += x.s; if (S.motor !== 'claude') S.disarida += x.s; ciz(kutu); }
          else if (x.t === 'arac') { const f = x.yol && ctx.dosya(x.yol); akis.append(h('p.arac.eylemli', x.ey && (x.yol || x.ey.ne !== 'oku') && eylemIkon(x.ey.ne), f ? h('button', { onclick: () => ctx.ac(x.yol) }, f.rel) : x.yol ? x.yol.split('/').at(-1) : x.ne ? `"${x.ne}"` : x.ad, ' ' + (x.ey?.ne === 'sil' ? cevir('toolErase') : ARAC[x.ad] || ''), x.ey?.arti > 0 && h('b.arti', '+' + x.ey.arti), x.ey?.eksi > 0 && h('b.eksi', '-' + x.ey.eksi)), bekle); bekle.textContent = cevir('workingDots'); kutu = null; asagi(); }
          else if (x.t === 'son' && x.hata) akis.append(h('p.hata', x.hata));
        }
      }
    } catch (e) { akis.append(h('p.hata', e.message)); }
    bekle.remove(); S.calisiyor = false; S.id = null; gonderCiz(); setTimeout(() => asagi(), 80);
  }
  kap.addEventListener('click', (e) => { const a = e.target.closest?.('.bag'); if (a) ctx.ac(a.dataset.p); });
  sesCiz(null); bos(); ust(); modelAl().then(modelCiz);
  // başka bir sohbetin kopyasından sürdür
  function devam(s) { if (S.calisiyor) dur(); S.alan = s.alan; S.oturumAlan = s.alan; S.oturum = s.cli; S.catalla = true; S.dalKopya = null; claudeOl(); S.disarida = ''; baslik = s.baslik; bos(); ust(); yazi.focus(); }
  return { ust, devam, devret, taslak, kaynak: () => (S.motor === 'claude' ? S.oturum : S.claude), odak: () => yazi.focus(), kapat: () => { sesIptal(); dur(); }, sec: (a, mod) => { S.alan = a; if (mod) S.mod = mod; ust(); }, yaz: (m) => { yazi.value = m; yazi.focus(); yazi.dispatchEvent(new Event('input')); } };
}
