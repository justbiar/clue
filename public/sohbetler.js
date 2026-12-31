// Claude'daki bütün sohbetler: sabitlenen, tarihe göre, arşiv.
import { cevir, LOKAL } from './dil.js';
import { h, api, ikon, tost, dene } from './ortak.js';

let L = [], suzgec = '', menu = null, bolumu = localStorage.getItem('sohbetTuru') === 'chat' ? 'chat' : 'code'; // Claude'daki gibi: Sohbet ve Code ayrı
const acik = new Set(), dinleyen = new Set();
const TUR = (s) => (s.arsiv ? 'arsiv' : s.baskaHesap ? 'hesap' : s.terminal ? 'terminal' : 'acik');
export const sohbetleri = (alan) => L.filter((s) => s.alan === alan && ['acik', 'terminal'].includes(TUR(s))).sort((a, b) => (b.sabit || 0) - (a.sabit || 0) || b.mtime - a.mtime);
export function sohbetDinle(f) { dinleyen.add(f); return () => dinleyen.delete(f); }
let son = null, tekrar = false;
export function sohbetYenile() {
  if (son) { tekrar = true; return son; }
  son = api('sohbetler').then((l) => { L = l; for (const f of dinleyen) f(); }).catch(() => {}).finally(() => { son = null; if (tekrar) { tekrar = false; sohbetYenile(); } });
  return son;
}

function menuKapat() { menu?.remove(); menu = null; removeEventListener('pointerdown', disari, true); removeEventListener('keydown', tus, true); }
const disari = (e) => { if (!menu?.contains(e.target)) menuKapat(); };
const tus = (e) => {
  if (!menu) return; const l = [...menu.children], i = l.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); menuKapat(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); }
};
function menuAc(e, ogeler) {
  e.preventDefault(); e.stopPropagation(); menuKapat();
  const r = e.type === 'contextmenu' && e.clientX ? { left: e.clientX, bottom: e.clientY, top: e.clientY } : e.currentTarget.getBoundingClientRect();
  menu = h('div.menu', { role: 'menu' }, ogeler.filter(Boolean).map(([ik, ad, alt, is]) => h('button', { role: 'menuitem', onclick: () => { menuKapat(); is(); } }, ikon(ik), h('span', ad, alt && h('small', alt)))));
  document.body.append(menu);
  menu.style.left = Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.left)) + 'px';
  menu.style.top = (r.bottom + menu.offsetHeight + 12 > innerHeight ? Math.max(8, r.top - menu.offsetHeight - 4) : r.bottom + 4) + 'px';
  menu.firstChild.focus(); addEventListener('pointerdown', disari, true); addEventListener('keydown', tus, true);
}

const claudedaAc = dene((s) => api('claude-ac', { id: s.id }));
const bul = (id) => L.find((x) => x.id === id);
// Claude uygulaması işareti kendi zamanında okur: uyguladığı görülmeden "oldu" denmez.
async function claudeyiBekle(id, arsivli) {
  for (const bitis = Date.now() + 20e3; Date.now() < bitis;) { await sohbetYenile(); if ((bul(id)?.arsiv === 'claude') === arsivli) return true; await new Promise((r) => setTimeout(r, 1000)); }
  return false;
}
const arsivle = dene(async (s, nerede) => {
  const claudede = nerede === 'claude' || ['claude', 'bekliyor'].includes(s.arsiv);
  await api('arsiv', { id: s.id, nerede }); await sohbetYenile();
  const geri = () => arsivle(bul(s.id), s.arsiv === null ? 'cikar' : s.arsiv === 'defter' ? 'defter' : 'claude');
  if (nerede === 'defter') return tost(cevir('archivedHere', { title: s.baslik }), cevir('undo'), geri);
  if (!claudede) return tost(cevir('unarchived', { title: s.baslik }), cevir('undo'), geri);
  tost(nerede === 'claude' ? cevir('archiving') : cevir('unarchiving'));
  if (await claudeyiBekle(s.id, nerede === 'claude')) tost(nerede === 'claude' ? cevir('archivedBoth', { title: s.baslik }) : cevir('unarchivedBoth', { title: s.baslik }), cevir('undo'), geri);
  else tost(cevir('archivePending'), cevir('undo'), geri);
});
const arsivOgeleri = (s) => (s.arsiv ? [['arsiv', cevir('unarchive'), s.arsiv === 'defter' ? cevir('stillOpenInClaude') : cevir('unarchiveInClaude'), () => arsivle(s, 'cikar')], s.arsiv === 'defter' && ['arsiv', cevir('archiveInClaude'), null, () => arsivle(s, 'claude')]]
  : [['arsiv', cevir('archiveHere'), cevir('staysInClaude'), () => arsivle(s, 'defter')], ['arsiv', cevir('archiveInClaude'), cevir('leavesBoth'), () => arsivle(s, 'claude')]]);
// Taşı: sohbet seçilen ajanın altına geçer, burada sürdürülünce o klasörde çalışır. Claude'un kaydı değişmez.
const tasi = dene(async (ctx, s, alan) => {
  const once = s.tasindi ? s.alan : null;
  await api('sohbet-tasi', { id: s.id, alan }); await sohbetYenile();
  tost(alan ? cevir('movedToFolder', { title: s.baslik, folder: ctx.alan(alan).ad }) : cevir('returnedToFolder', { title: s.baslik }), cevir('undo'), () => tasi(ctx, bul(s.id), once));
});
const yeniKlasor = dene(async (ctx, s) => {
  const sablon = h('select', [{ id: '', ad: cevir('templateEmpty') }, ...await api('sablonlar')].map((x) => h('option', { value: x.id }, x.ad)));
  const ad = h('input', { type: 'text', value: s.alan ? '' : (s.klasor || '').trim(), placeholder: cevir('folderExample') });
  const w = ctx.pencere('', h('form.ic', { onsubmit: dene(async (e) => { e.preventDefault(); const r = await api('yeni-klasor', { ad: ad.value, sablon: sablon.value }); w.close(); await ctx.yenile(); await tasi(ctx, s, r.alan); }) },
    h('h2', cevir('newFolder')), h('p', cevir('newFolderText', { folder: ctx.D().sistem.kok })), h('label', cevir('name'), ad), h('label', cevir('startWith'), sablon),
    h('div.alt_', h('button.dugme', { type: 'button', onclick: () => w.close() }, cevir('cancel')), h('button.dugme.ana', cevir('createAndMove')))));
  ad.focus(); ad.select();
});
const tasiAc = (ctx, e, s) => menuAc(e, [s.tasindi && ['gecmis', cevir('backToOwnFolder'), s.tasindi, () => tasi(ctx, s, null)],
  ...ctx.ajanlar().filter((a) => a.id !== s.alan).map((a) => ['klasor', a.ad, null, () => tasi(ctx, s, a.id)]), !ctx.D().sistem.tek && ['yeni', cevir('newFolderDots'), cevir('createsInFolder', { folder: ctx.D().sistem.kok }), () => yeniKlasor(ctx, s)]]);
export function sohbetMenu(ctx, e, s) {
  const yer = { type: 'contextmenu', clientX: e.clientX || 80, clientY: e.clientY || 120, preventDefault() {}, stopPropagation() {} };
  const uygulama = ctx.D().sistem.claude;
  if (s.chat) return uygulama && menuAc(e, [['disari', cevir('openInClaude'), null, () => claudedaAc(s)]]);
  menuAc(e, [uygulama && !s.terminal && !s.baskaHesap && ['disari', cevir('openInClaude'), null, () => claudedaAc(s)], s.alan && s.cli && ['sohbet', cevir('continueCopy'), cevir('originalUntouched'), () => ctx.devamEt(s)], !s.baskaHesap && ['tasi', cevir('moveToFolder'), null, () => tasiAc(ctx, yer, s)], ...(s.terminal || s.baskaHesap ? [] : arsivOgeleri(s))]);
}

const GUN = 864e5;
const zamanYaz = (t) => { const d = new Date(t), g = new Date().setHours(0, 0, 0, 0); return t >= g ? d.toLocaleTimeString(LOKAL, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(LOKAL, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); };
export function sohbetListesi(ctx) {
  const kutu = h('div'), ara = h('input.sohara', { type: 'search', value: suzgec, placeholder: cevir('searchChats'), 'aria-label': cevir('searchChats'), oninput: () => { suzgec = ara.value; ciz(); } });
  const satir = (s) => {
    const dogrudan = !s.terminal && !s.baskaHesap, ek = s.arsiv === 'defter' ? cevir('onlyHere') : s.arsiv === 'bekliyor' ? cevir('waitingClaude') : '';
    return h('div.sohsat', { oncontextmenu: (e) => sohbetMenu(ctx, e, s) },
      h('button.g', { title: `${s.baslik}\n${dogrudan ? cevir('opensInClaude') : cevir('copyContinuesHere')}`, onclick: () => (dogrudan ? claudedaAc(s) : s.alan && s.cli ? ctx.devamEt(s) : tost(cevir('otherAccountChat'))) }, h('span', s.baslik), h('small.kisa', `${s.chat ? (s.klasor ? s.klasor + ' · ' : '') : (s.klasor || cevir('noFolder')) + ' · '}${zamanYaz(s.mtime)}${ek}`)),
      !s.chat && h('div.d', s.alan && s.cli && h('button', { title: cevir('continueCopy'), 'aria-label': `${s.baslik}: ${cevir('continueCopy')}`, onclick: () => ctx.devamEt(s) }, ikon('sohbet')),
        !s.baskaHesap && h('button', { title: cevir('moveToFolder'), 'aria-label': `${s.baslik}: ${cevir('moveToFolder')}`, onclick: (e) => tasiAc(ctx, e, s) }, ikon('tasi')),
        dogrudan && h('button', { title: s.arsiv ? cevir('unarchive') : cevir('archive'), 'aria-label': `${s.baslik}: ${s.arsiv ? cevir('unarchive') : cevir('archive')}`, onclick: (e) => menuAc(e, arsivOgeleri(s)) }, ikon('arsiv'))));
  };
  const katla = (k, ad, l) => { const a = acik.has(k) || !!suzgec; return l.length > 0 && [h('button.yanbas.katla', { 'aria-expanded': String(a), onclick: () => { acik.has(k) ? acik.delete(k) : acik.add(k); ciz(); } }, ikon('ok', 'ok'), ad, h('span.sayi', l.length)), a && l.map(satir)]; };
  const secici = h('div.sekme.yansekme.sohtur', { role: 'group', 'aria-label': cevir('chatType') });
  function ciz() {
    secici.replaceChildren(...[['chat', cevir('chatTab')], ['code', cevir('codeTab')]].map(([v, t]) => h('button', { 'aria-pressed': String(bolumu === v), onclick: () => { bolumu = v; localStorage.setItem('sohbetTuru', v); ciz(); } }, t)));
    const T = L.filter((s) => !!s.chat === (bolumu === 'chat'));
    const q = suzgec.toLocaleLowerCase(LOKAL).trim(), l = q ? T.filter((s) => `${s.baslik} ${s.klasor || ''}`.toLocaleLowerCase(LOKAL).includes(q)) : T;
    const t = (k) => l.filter((s) => TUR(s) === k), a = t('acik'), bugun = new Date().setHours(0, 0, 0, 0), kalan = a.filter((s) => !s.sabit);
    const bolum = [[cevir('pinned'), a.filter((s) => s.sabit)], [cevir('today'), kalan.filter((s) => s.mtime >= bugun)], [cevir('yesterday'), kalan.filter((s) => s.mtime < bugun && s.mtime >= bugun - GUN)], [cevir('last7Days'), kalan.filter((s) => s.mtime < bugun - GUN && s.mtime >= bugun - 7 * GUN)], [cevir('older'), kalan.filter((s) => s.mtime < bugun - 7 * GUN)]];
    kutu.replaceChildren(...[bolum.map(([b, x]) => x.length > 0 && [h('div.yanbas', b), x.map(satir)]), katla('arsiv', cevir('archived'), t('arsiv')), katla('terminal', cevir('fromTerminal'), t('terminal')), katla('hesap', cevir('otherAccount'), t('hesap')), !l.length && h('p.bos', { style: 'padding:0 8px' }, T.length ? cevir('noChatMatch') : cevir('noChats')), bolumu === 'chat' && T.length > 0 && h('p.bos', { style: 'padding:8px;font-size:11.5px' }, cevir('recentChatsOnly'))].flat(Infinity).filter(Boolean));
  }
  const birak = sohbetDinle(() => (kutu.isConnected ? ciz() : birak()));
  ciz(); return [secici, ara, kutu];
}
