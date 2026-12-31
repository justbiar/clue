// Ayarlar sayfası. Ayarlar bu bilgisayarda, tarayıcının deposunda kalır.
import { cevir } from './dil.js';
import { h, doldur, tost } from './ortak.js';
import { STILLER, stil, stilSec } from './stiller/index.js';

const DEPO = 'defter.ayarlar';
const VARSAYILAN = { gezinceKucult: true };
const oku = () => { try { return { ...VARSAYILAN, ...JSON.parse(localStorage.getItem(DEPO)) }; } catch { return { ...VARSAYILAN }; } };
export const ayar = (k) => oku()[k];
export function ayarVer(k, v) { try { localStorage.setItem(DEPO, JSON.stringify({ ...oku(), [k]: v })); } catch {} }

export function ayarlarSayfasi(ana, { panelSifirla, temaSecici, dilSecici, kisayolAc }) {
  const satir = (ad, aciklama, sag) => h('div.ayar', h('div.t', h('b', ad), h('small', aciklama)), sag);
  const anahtar = (k, ad, aciklama) => h('label.ayar', h('div.t', h('b', ad), h('small', aciklama)),
    h('input', { type: 'checkbox', role: 'switch', checked: !!ayar(k), onchange: (e) => ayarVer(k, e.target.checked) }));
  const grup = (baslik, ...satirlar) => h('fieldset', h('legend', baslik), h('div.ayarlist', ...satirlar));
  const stilSecim = h('select.dilsec', { 'aria-label': cevir('mapStyle'), onchange: (e) => stilSec(e.target.value) },
    STILLER.map((s) => h('option', { value: s.id, selected: s === stil() }, cevir(s.ad))));
  doldur(ana, h('div.sayfa.ayarlar', h('h1.bas', cevir('settingsTitle')), h('p.alt', cevir('settingsIntro')),
    grup(cevir('settingsAppearance'),
      satir(cevir('theme'), cevir('themeHint'), temaSecici()),
      satir(cevir('language'), cevir('languageHint'), dilSecici()),
      satir(cevir('mapStyle'), cevir('mapStyleHint'), stilSecim)),
    grup(cevir('map'),
      anahtar('gezinceKucult', cevir('shrinkWhilePanning'), cevir('shrinkWhilePanningHint')),
      satir(cevir('resetPanels'), cevir('resetPanelsHint'),
        h('button.dugme', { onclick: () => { panelSifirla(); tost(cevir('panelsReset')); } }, cevir('resetPanelsButton')))),
    grup(cevir('shortcuts'),
      satir(cevir('shortcuts'), cevir('shortcutsHint'),
        h('button.dugme', { onclick: kisayolAc }, cevir('showShortcuts'))))));
}
