// Arka plan sayfası: Claude'un arka planda çalıştırdığı komutlar. Çalışanlar üstte, tıklanınca son çıktı görünür.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, ikon, bosDurum } from './ortak.js';

const YENILE = 3000, ILK = 30, acik = new Set();
let sefer = 0;

function gecen(ms) {
  const s = Math.max(0, Math.round(ms / 1000)), d = Math.floor(s / 60), sa = Math.floor(d / 60);
  return sa ? cevir('bgHours', { h: sa, m: d % 60 }) : d ? cevir('bgMinutes', { m: d, s: s % 60 }) : cevir('bgSeconds', { s });
}
const saat = (z) => { const t = new Date(z), bugun = t.toDateString() === new Date().toDateString(); return t.toLocaleString(LOKAL, { ...(bugun ? {} : { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit' }); };
const DURUM = { calisiyor: ['terminal', 'bgRunning'], bitti: ['tik', 'bgDone'], hata: ['carpi', 'bgFailed'], durduruldu: ['carpi', 'bgStopped'], kayitsiz: ['tik', 'bgNoRecord'], bilinmiyor: ['gecmis', 'bgUnknown'] };
const durumYaz = (k) => (k.durum === 'hata' && k.kod !== null ? cevir('bgFailedCode', { n: k.kod }) : cevir(DURUM[k.durum][1]));

export function arkaplanSayfasi(ana, { sohbetAc } = {}) {
  const no = ++sefer, govde = h('div'), satirlar = new Map(); let hepsi = false, son = null, duzen = '', panelNo = 0;
  const guncel = () => no === sefer && govde.isConnected;

  async function ciktiGetir(s) {
    if (!s.k.ciktiVar) return s.yaz(cevir('bgOutputGone'));
    try { const r = await api('arkaplan-cikti?id=' + s.k.id); s.yaz(r.metin === null ? cevir('bgOutputGone') : r.metin.trim() ? r.metin : cevir('bgOutputEmpty'), r.kesik); } catch (e) { s.yaz(e.message); }
  }
  // Satır bir kez kurulur, sonra yalnız değişen yerleri yazılır: açık çıktı ve kaydırma yeri kaybolmaz
  function satirKur(k) {
    const panelId = `bg-panel-${++panelNo}`;
    const isaret = h('span.apisaret'), durum = h('b'), alt = h('small'), not = h('p.kulnot', { hidden: true }, cevir('bgTail')), pre = h('pre.apcikti', { tabIndex: 0, 'aria-label': cevir('bgOutput') });
    const ic = h('div.apic', { id: panelId, hidden: true }, h('h3', cevir('bgCommand')), h('pre.apkomut', k.komut || cevir('bgNoCommand')), h('h3', cevir('bgOutput')), not, pre);
    const dugme = h('button.kalem', { type: 'button', 'aria-expanded': 'false', 'aria-controls': panelId, onclick: () => ac(ic.hidden) }, isaret, h('div.ic_', h('span', { title: k.ne || k.komut }, k.ne || k.komut.split('\n')[0] || k.id), alt), h('span.sag', durum), ikon('ok', 'ok'));
    const s = { k, e: h('div.apsatir', dugme, ic),
      yaz: (t, kesik) => { if (pre.textContent === t) return; const dipte = pre.scrollHeight - pre.scrollTop - pre.clientHeight < 24; not.hidden = !kesik; pre.textContent = t; if (dipte) pre.scrollTop = pre.scrollHeight; },
      guncelle: (y) => {
        const degisti = s.k.durum !== y.durum; s.k = y; s.e.className = 'apsatir ap-' + y.durum;
        if (degisti || !isaret.firstChild) doldur(isaret, ikon(DURUM[y.durum][0]));
        durum.textContent = durumYaz(y);
        const bit = y.durum === 'calisiyor' ? Date.now() : y.son;
        alt.textContent = [y.baslik, y.klasor, saat(y.z), bit && gecen(bit - y.z)].filter(Boolean).join(' · ');
        if (!ic.hidden && (y.durum === 'calisiyor' || degisti)) ciktiGetir(s);
      } };
    const ac = (a) => { ic.hidden = !a; dugme.setAttribute('aria-expanded', String(a)); acik[a ? 'add' : 'delete'](k.id); if (a) ciktiGetir(s); };
    s.guncelle(k); if (acik.has(k.id)) ac(true);
    return s;
  }
  function ciz(l) {
    for (const k of l) { const s = satirlar.get(k.id); if (s) s.guncelle(k); else satirlar.set(k.id, satirKur(k)); }
    const canli = l.filter((k) => k.durum === 'calisiyor'), biten = l.filter((k) => k.durum !== 'calisiyor'), gorunen = hepsi ? biten : biten.slice(0, ILK);
    const yeni = JSON.stringify([canli.map((k) => k.id), gorunen.map((k) => k.id), biten.length]); if (yeni === duzen) return; duzen = yeni;
    const e = (x) => x.map((k) => satirlar.get(k.id).e), odak = document.activeElement, odakta = govde.contains(odak);
    if (!canli.length && !biten.length) {
      doldur(govde, bosDurum({
        ik: 'terminal',
        baslik: cevir('bgNowEmpty'),
        acikla: cevir('bgPastEmpty'),
        islem: sohbetAc && h('button.dugme.ana', { type: 'button', onclick: sohbetAc }, ikon('sohbet'), cevir('askClaude')),
      }));
    } else {
      doldur(govde,
        h('section.sorun', h('h2', cevir('bgNow'), h('span.adet', canli.length)), canli.length ? h('div.grupk', e(canli)) : h('p.bos', cevir('bgNowEmpty'))),
        h('section.sorun', h('h2', cevir('bgPast'), h('span.adet', biten.length)), biten.length ? h('div.grupk', e(gorunen)) : h('p.bos', cevir('bgPastEmpty')),
          gorunen.length < biten.length && h('button.dugme.aphepsi', { type: 'button', onclick: () => { hepsi = true; ciz(son); } }, cevir('moreItems', { n: biten.length - gorunen.length }))));
    }
    if (odakta && odak.isConnected) odak.focus({ preventScroll: true });
  }
  async function getir() {
    let bekle = YENILE;
    try {
      const r = await api('arkaplan'); if (!guncel()) return;
      if ('bekle' in r) {
        const ilerleme = Math.max(0, Math.min(100, Math.round(r.bekle * 100)));
        if (!son) doldur(govde, h('div.bos', h('p', cevir('usageReading')), h('div.kulcubuk', { role: 'progressbar', 'aria-label': cevir('usageReading'), 'aria-valuenow': ilerleme, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${ilerleme}%` }))));
        bekle = 300;
      } else { son = r.liste; ciz(son); }
    } catch (e) { if (!guncel()) return; if (!son) doldur(govde, h('p.bos', e.message)); }
    setTimeout(() => guncel() && getir(), bekle);
  }
  doldur(ana, h('div.sayfa.genis.kul.ap', h('h1.bas', cevir('bgTitle')), h('p.alt', cevir('bgIntro')), govde));
  getir();
}
