// Claude sohbet kutusu. Sağ panel ve haritadaki küçük pencereler aynı kodu kullanır.
import { cevir, DIL } from './dil.js';
import { h, doldur, api, md, ikon, isin, ANAHTAR } from './ortak.js';
import { devirAc, motorAdi, kisa } from './devir.js';
const ARAC = { Read: cevir('toolRead'), Edit: cevir('toolEdit'), Write: cevir('toolWrite'), Grep: cevir('toolGrep'), Glob: cevir('toolGlob') };

// ctx: { D, dosya, alan, ajanlar, ac, suankiAjan, acikDosya, kayitBekle }
export function sohbetYap(kap, ctx, { sabit = null, oturum = null, baslik = '', kapat }) {
  const S = { alan: sabit, oturum, catalla: !!oturum, mod: 'oku', model: '', id: null, calisiyor: false, dosyaEkle: true, oturumAlan: sabit, motor: 'claude', claude: null, disarida: '' };   // claude: devredilen Claude sohbeti, disarida: diğer aracın yazdıkları
  const secim = (ad, l, is) => h('select', { 'aria-label': ad, onchange: (e) => is(e.target.value) }, l.map(([v, t]) => h('option', { value: v }, t)));
  const akis = h('div.akis'), dosyaSat = h('p.acikdosya');
  const ajanSec = h('select', { 'aria-label': cevir('whichAgent'), onchange: (e) => { S.alan = e.target.value; ust(); } });
  const modSec = secim(cevir('permission'), [['oku', cevir('readOnly')], ['duzenle', cevir('canEdit')]], (v) => { S.mod = v; });
  const modelSec = secim(cevir('model'), [['', cevir('defaultModel')], ['opus', 'Opus'], ['sonnet', 'Sonnet'], ['haiku', 'Haiku']], (v) => { S.model = v; });
  const gonderD = h('button.gonder', { onclick: () => (S.calisiyor ? dur() : gonder()) });
  const devirD = h('button.ikd', { title: cevir('handOff'), 'aria-label': cevir('handOff'), onclick: () => devirAc(ctx, { alan: S.alan, oturum: S.motor === 'claude' ? S.oturum : S.claude, mod: S.mod, taslak, basla: devret }) }, ikon('devret'));
  const motorSat = h('p.motorsat');
  const gonderCiz = () => { const ne = S.calisiyor ? cevir('stop') : cevir('send'); gonderD.replaceChildren(ikon(S.calisiyor ? 'dur' : 'gonder')); gonderD.title = ne; gonderD.setAttribute('aria-label', ne); };
  gonderCiz();
  const yazi = h('textarea', { placeholder: cevir('writeTo', { name: 'Claude' }), 'aria-label': cevir('message'),
    onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!S.calisiyor) gonder(); } },
    oninput: (e) => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; } });
  const ad = h('h2', isin(), sabit ? ctx.alan(sabit).ad : 'Claude');
  kap.classList.add('sohbet');
  doldur(kap, h('header', ad, !sabit && ajanSec, h('button.ikd.itici', { title: cevir('newChat'), 'aria-label': cevir('newChat'), onclick: () => { if (S.calisiyor) dur(); S.oturum = null; S.catalla = false; baslik = ''; claudeOl(); S.disarida = ''; bos(); } }, ikon('yeni')), devirD, h('button.ikd', { title: cevir('close'), 'aria-label': cevir('closeChat'), onclick: kapat }, ikon('carpi'))),
    akis, h('div.kutu', motorSat, dosyaSat, yazi, h('div.alt_', modSec, modelSec, gonderD)));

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
    modSec.value = S.mod; devirD.disabled = !S.alan; modelSec.hidden = S.motor !== 'claude';
    kap.dataset.motor = S.motor; yazi.placeholder = cevir('writeTo', { name: motorAdi(S.motor) });
    doldur(motorSat, S.motor !== 'claude' && [h('span', cevir('nowWith', { name: motorAdi(S.motor) })), h('button', { onclick: () => { if (S.calisiyor) return; S.oturum = S.claude; S.catalla = false; claudeOl(); ust(); } }, cevir('backToClaude'))]);
    const d = !sabit && ctx.acikDosya();
    doldur(dosyaSat, d && [h('span', S.dosyaEkle ? cevir('seesOpenFile') + d.rel : cevir('ignoresOpenFile')), h('button', { style: 'text-decoration:underline', onclick: () => { S.dosyaEkle = !S.dosyaEkle; ust(); } }, S.dosyaEkle ? cevir('exclude') : cevir('include'))]);
  }
  function claudeOl() { S.motor = 'claude'; S.claude = null; }
  // Claude'un sohbetini başka araca ver, iş orada sürsün
  function devret({ alan, motor, oturum, dosyalar, mod, sohbetsiz, iz }) { if (S.calisiyor) return; S.oturum = oturum; S.mod = mod; ust(); S.alan = S.oturumAlan = alan; return gonder({ devir: motor, kaynak: oturum, dosyalar, sohbetsiz, iz }); }
  // Devirle birlikte gidecek olan: kutudaki yazı ve başka araçla konuşulanlar
  const taslak = () => { const mesaj = yazi.value.trim(); return { mesaj, geri: S.disarida + (mesaj && S.motor !== 'claude' ? `\n[person] ${mesaj}` : '') }; };
  const dur = () => S.id && api('dur', { id: S.id }).catch(() => {});
  async function gonder(ek = null) {
    const mesaj = yazi.value.trim(); if (!mesaj && !ek) return;
    await ctx.kayitBekle();
    if (S.oturum && S.oturumAlan !== S.alan) { S.oturum = null; claudeOl(); akis.append(h('p.arac', cevir('newChatWith', { agent: ctx.alan(S.alan).ad }))); }
    if (!akis.querySelector('.ben,.devirsat')) akis.replaceChildren();
    yazi.value = ''; yazi.style.height = '';
    if (mesaj) akis.append(h('div.ben', mesaj));
    if (S.motor !== 'claude') S.disarida += `\n[person] ${mesaj}`;
    const bekle = h('p.arac', cevir('startingName', { name: motorAdi(ek?.devir || S.motor) })); akis.append(bekle);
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
      const r = await fetch('/api/sohbet', { method: 'POST', headers: { 'x-anahtar': ANAHTAR, 'x-dil': DIL, 'content-type': 'application/json' }, body: JSON.stringify({ alan: S.alan, mesaj, oturum: S.oturum, catalla: S.catalla, mod: S.mod, model: S.model, dosya: d ? d.yol : null, motor: S.motor, geri, ...ek, ...(ek && { oturum: null }) }) });
      if (!r.ok) throw new Error((await r.json()).hata);
      if (geri && !ek?.sohbetsiz) S.disarida = '';
      const o = r.body.getReader(), c = new TextDecoder(); let kalan = '';
      for (;;) {
        const { done, value } = await o.read(); if (done) break;
        kalan += c.decode(value, { stream: true }); const s = kalan.split('\n'); kalan = s.pop();
        for (const x of s.filter(Boolean).map(JSON.parse)) {
          if (x.t === 'id') S.id = x.id;
          else if (x.t === 'oturum') { S.oturum = x.oturum; S.catalla = false; bekle.textContent = cevir('thinkingDots'); }
          else if (x.t === 'devir') { if (S.motor === 'claude') S.claude = x.kaynak; S.motor = x.motor; S.oturum = null; kutu = null; if (!akis.querySelector('.ben,.devirsat')) bekle.remove(); akis.append(h('p.devirsat', ikon('devret'), cevir(x.oto ? 'handedOffAuto' : x.sohbetsiz ? 'handedOffNoChat' : 'handedOff', { name: x.ad, files: x.adet, n: kisa(x.token) })), bekle); bekle.textContent = cevir('startingName', { name: x.ad }); ust(); }
          else if (x.t === 'yeni') yeniKutu();
          else if (x.t === 'metin') { if (!kutu) yeniKutu(); kutu.metin += x.s; if (S.motor !== 'claude') S.disarida += x.s; ciz(kutu); }
          else if (x.t === 'arac') { const f = x.yol && ctx.dosya(x.yol); akis.append(h('p.arac', f ? h('button', { onclick: () => ctx.ac(x.yol) }, f.rel) : x.yol ? x.yol.split('/').at(-1) : x.ne ? `"${x.ne}"` : x.ad, ' ' + (ARAC[x.ad] || '')), bekle); bekle.textContent = cevir('workingDots'); kutu = null; asagi(); }
          else if (x.t === 'son' && x.hata) akis.append(h('p.hata', x.hata));
        }
      }
    } catch (e) { akis.append(h('p.hata', e.message)); }
    bekle.remove(); S.calisiyor = false; S.id = null; gonderCiz(); setTimeout(() => asagi(), 80);
  }
  kap.addEventListener('click', (e) => { const a = e.target.closest?.('.bag'); if (a) ctx.ac(a.dataset.p); });
  bos(); ust();
  // başka bir sohbetin kopyasından sürdür
  function devam(s) { if (S.calisiyor) dur(); S.alan = s.alan; S.oturumAlan = s.alan; S.oturum = s.cli; S.catalla = true; claudeOl(); S.disarida = ''; baslik = s.baslik; bos(); ust(); yazi.focus(); }
  return { ust, devam, devret, taslak, kaynak: () => (S.motor === 'claude' ? S.oturum : S.claude), odak: () => yazi.focus(), kapat: dur, sec: (a, mod) => { S.alan = a; if (mod) S.mod = mod; ust(); }, yaz: (m) => { yazi.value = m; yazi.focus(); yazi.dispatchEvent(new Event('input')); } };
}
