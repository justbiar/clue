// Kural kontrolü sayfası: bir ajanın birlikte okuduğu kurallarda tekrarlar (hemen, model olmadan) ve çelişkiler (düğmeyle, Claude bulur).
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, ikon, dene, tost, bosDurum } from './ortak.js';

const bellek = new Map();   // ajan -> son bilinen hâl: sayfa canlı yenilenirken zıplamasın
let sefer = 0;
const sayi = (n) => n.toLocaleString(LOKAL);
const gun = (z) => new Date(z).toLocaleString(LOKAL, { day: 'numeric', month: 'short', year: 'numeric' });
const an = (z) => new Date(z).toLocaleString(LOKAL, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function kurallarSayfasi(ana, a, { ac, dosya, rozet, yolAdi, git }) {
  const no = ++sefer, govde = h('div'), guncel = () => no === sefer && govde.isConnected;
  const koy = (r) => { bellek.set(a.id, r); if (guncel()) ciz(r); };

  const bilerek = (b, v) => dene(async () => {
    koy(await api('kural-bilerek', { alan: a.id, iz: b.iz, bilerek: v }));
    if (v) tost(cevir('rcMarked'), cevir('undo'), bilerek(b, false));
  });
  const yer = (y, metinli) => h('button.kkyer', { type: 'button', onclick: () => ac(y.yol, y.satir), title: cevir('rcOpen') },
    h('span.kkdosya', ikon('dosya'), h('b', dosya(y.yol) ? yolAdi(dosya(y.yol)) : y.yol.split('/').at(-1)), h('span', cevir('rcLine', { n: y.satir }))),
    metinli && h('span.kkmetin', y.metin), h('small', cevir('rcFileChanged', { date: gun(y.mtime) })));
  const kart = (b) => {
    const c = b.tur === 'celiski';
    return h('article.kkkart.' + b.tur, h('div.kkbas', ikon(c ? 'simsek' : 'dosya'), h('p' + (c ? '' : '.kkmetin'), c ? b.neden || cevir('rcConflict') : b.yerler[0].metin),
      h('button.dugme', { type: 'button', title: cevir('rcOnPurposeHint'), onclick: bilerek(b, !b.bilerek) }, b.bilerek ? cevir('rcShowAgain') : [ikon('tik'), cevir('rcOnPurpose')])),
    h('div.kkyerler', b.yerler.map((y) => yer(y, c))));
  };
  const sorDugme = (r) => r.kosuyor
    ? h('button.dugme', { type: 'button', onclick: dene(() => api('kural-dur', { alan: a.id })) }, ikon('carpi'), cevir('rcStop'))
    : h('button.dugme.ana', { type: 'button', disabled: r.token === null || r.kural < 2, onclick: sor }, ikon('simsek'), cevir(r.kontrol ? 'rcAskAgain' : 'rcAsk'));
  async function sor() {
    const r = bellek.get(a.id); koy({ ...r, kosuyor: true });
    try { koy(await api('kural-celiski', { alan: a.id })); } catch (e) { tost(e.message); await getir(); }
  }
  function ciz(r) {
    if (r.kural < 2 && !r.kosuyor && !r.bulgular.length) {
      doldur(govde, bosDurum({
        ik: 'kalkan',
        baslik: cevir('errRulesNone'),
        acikla: cevir('rcScope', { rules: cevir('rcRules', { n: r.kural, count: sayi(r.kural) }), files: cevir('fileCount', { n: r.dosya }) }),
        islem: h('button.dugme.ana', { type: 'button', onclick: () => git({ sayfa: 'ajan', a: a.id }) }, ikon('goz'), cevir('whatItSees')),
      }));
      return;
    }
    const acik = r.bulgular.filter((b) => !b.bilerek), c = acik.filter((b) => b.tur === 'celiski'), t = acik.filter((b) => b.tur === 'tekrar'), susan = r.bulgular.filter((b) => b.bilerek);
    const durum = r.kosuyor ? cevir('rcRunning') : r.token === null ? cevir('errRulesTooLong') : !r.kontrol ? cevir('rcNotAsked') : cevir('rcLast', { date: an(r.kontrol.an) }) + ' ' + (r.kontrol.eski ? cevir('rcStale') : c.length ? '' : cevir('rcNoneFound'));
    const susanAcik = !!govde.querySelector('.kksusan')?.open;
    doldur(govde,
      h('p.kkozet', cevir('rcScope', { rules: cevir('rcRules', { n: r.kural, count: sayi(r.kural) }), files: cevir('fileCount', { n: r.dosya }) })),
      h('section.sorun', h('h2', cevir('rcConflicts'), h('span.adet', c.length)), h('p', cevir('rcConflictsText')),
        h('div.kksor', sorDugme(r), h('span', { role: 'status' }, durum, !r.kosuyor && r.token !== null && h('small', cevir('rcCost', { count: sayi(r.token) })))), c.map(kart)),
      h('section.sorun', h('h2', cevir('rcRepeats'), h('span.adet', t.length)), h('p', t.length ? cevir('rcRepeatsText') : cevir('rcRepeatsNone')), t.map(kart)),
      susan.length > 0 && h('details.kksusan', { open: susanAcik }, h('summary', cevir('rcSilenced', { n: susan.length })), h('p', cevir('rcSilencedText')), susan.map(kart)),
      h('div.uyari', cevir('rcLimits')));
  }
  async function getir() {
    let r; try { r = await api('kurallar?a=' + encodeURIComponent(a.id)); } catch (e) { if (guncel() && !bellek.has(a.id)) doldur(govde, h('p.bos', e.message)); return; }
    koy(r); if (r.kosuyor) setTimeout(() => guncel() && getir(), 1500);   // başka sekmede veya önceki açılışta başlamış olabilir
  }
  doldur(ana, h('div.sayfa.genis.kk', h('div.ajanbas', rozet(a.id, '.buyuk'), h('div', h('h1.bas', cevir('rcTitle', { agent: a.ad })), h('p.alt', cevir('rcIntro')))),
    h('div.cubuk', h('button.dugme', { type: 'button', onclick: () => git({ sayfa: 'ajan', a: a.id }) }, ikon('goz'), cevir('whatItSees')), h('button.dugme', { type: 'button', onclick: () => git({ sayfa: 'harita', a: a.id }) }, ikon('harita'), cevir('showOnMap'))), govde));
  if (bellek.has(a.id)) ciz(bellek.get(a.id));
  getir();
}
