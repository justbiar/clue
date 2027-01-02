// Ayarlar sayfası. Ayarlar bu bilgisayarda, tarayıcının deposunda kalır.
import { cevir } from './dil.js';
import { h, doldur, tost, sekmeHapKur } from './ortak.js';
import { STILLER, stil, stilSec } from './stiller/index.js';

const DEPO = 'defter.ayarlar';
const VARSAYILAN = { gezinceKucult: true };
const oku = () => { try { return { ...VARSAYILAN, ...JSON.parse(localStorage.getItem(DEPO)) }; } catch { return { ...VARSAYILAN }; } };
export const ayar = (k) => oku()[k];
export function ayarVer(k, v) { try { localStorage.setItem(DEPO, JSON.stringify({ ...oku(), [k]: v })); } catch {} }

let ayarHaplar = [];
function hapBagla(kutu, hapKaydet) {
  const hp = sekmeHapKur(kutu);
  if (hp) {
    ayarHaplar.push(hp);
    hapKaydet?.(hp);
  }
  return kutu;
}

function temaSekmesi(temaSecici, temaDegisti, hapKaydet) {
  if (typeof window === 'undefined' || !window.tema) return temaSecici();
  const secenekler = [['', cevir('systemTheme')], ['light', cevir('lightTheme')], ['dark', cevir('darkTheme')]];
  const guncelle = (yeni, odakla = false) => {
    window.tema.sec(yeni);
    for (const b of kutu.querySelectorAll('button[data-tema-sec]')) {
      const aktif = b.dataset.temaSec === yeni;
      b.tabIndex = aktif ? 0 : -1;
      b.setAttribute('aria-pressed', String(aktif));
      if (aktif && odakla) b.focus({ preventScroll: true });
    }
    temaDegisti?.();
  };
  const kutu = h('div.sekme', {
    role: 'group',
    'aria-label': cevir('theme'),
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dugmeler = [...kutu.querySelectorAll('button[data-tema-sec]')];
      const aktif = dugmeler.indexOf(document.activeElement);
      const mevcut = aktif >= 0 ? aktif : secenekler.findIndex(([k]) => k === window.tema.secili);
      const i = mevcut >= 0 ? mevcut : 0;
      const hedef = e.key === 'ArrowRight' ? secenekler[(i + 1) % secenekler.length][0]
        : e.key === 'ArrowLeft' ? secenekler[(i - 1 + secenekler.length) % secenekler.length][0]
        : e.key === 'Home' ? secenekler[0][0]
        : e.key === 'End' ? secenekler.at(-1)[0] : null;
      if (hedef === null) return;
      e.preventDefault();
      guncelle(hedef, true);
    },
  }, secenekler.map(([k, ad]) => h('button', {
    type: 'button',
    'data-tema-sec': k,
    tabIndex: window.tema.secili === k ? 0 : -1,
    'aria-pressed': String(window.tema.secili === k),
    onclick: () => guncelle(k),
  }, ad)));
  return hapBagla(kutu, hapKaydet);
}

function stilSekmesi(hapKaydet) {
  const aktifStil = stil()?.id ?? '';
  if (typeof document === 'undefined' || STILLER.length > 4) {
    return h('select.dilsec', { 'aria-label': cevir('mapStyle'), onchange: (e) => stilSec(e.target.value) },
      STILLER.map((s) => h('option', { value: s.id, selected: s.id === aktifStil }, cevir(s.ad))));
  }
  const guncelle = (yeni, odakla = false) => {
    stilSec(yeni);
    for (const b of kutu.querySelectorAll('button[data-stil-sec]')) {
      const aktif = b.dataset.stilSec === yeni;
      b.tabIndex = aktif ? 0 : -1;
      b.setAttribute('aria-pressed', String(aktif));
      if (aktif && odakla) b.focus({ preventScroll: true });
    }
  };
  const kutu = h('div.sekme', {
    role: 'group',
    'aria-label': cevir('mapStyle'),
    onkeydown: (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !STILLER.length) return;
      const dugmeler = [...kutu.querySelectorAll('button[data-stil-sec]')];
      const aktif = dugmeler.indexOf(document.activeElement);
      const su = stil()?.id ?? '';
      const mevcut = aktif >= 0 ? aktif : STILLER.findIndex((s) => s.id === su);
      const i = mevcut >= 0 ? mevcut : 0;
      const hedef = e.key === 'ArrowRight' ? STILLER[(i + 1) % STILLER.length].id
        : e.key === 'ArrowLeft' ? STILLER[(i - 1 + STILLER.length) % STILLER.length].id
        : e.key === 'Home' ? STILLER[0].id
        : e.key === 'End' ? STILLER.at(-1).id : null;
      if (hedef === null) return;
      e.preventDefault();
      guncelle(hedef, true);
    },
  }, STILLER.map((s) => h('button', {
    type: 'button',
    'data-stil-sec': s.id,
    tabIndex: s.id === aktifStil ? 0 : -1,
    'aria-pressed': String(s.id === aktifStil),
    onclick: () => guncelle(s.id),
  }, cevir(s.ad))));
  return hapBagla(kutu, hapKaydet);
}

export function ayarlarSayfasi(ana, { panelSifirla, temaSecici, dilSecici, kisayolAc, temaDegisti, hapKaydet }) {
  ayarHaplar.forEach((hp) => hp?.kapat());
  ayarHaplar = [];
  let sayac = 0;
  const satir = (ad, aciklama, sag) => {
    const no = ++sayac, adId = `ayar-ad-${no}`, notId = `ayar-not-${no}`;
    const formMu = sag && (sag.tagName === 'SELECT' || sag.tagName === 'INPUT');
    if (formMu) {
      sag.id ||= `ayar-giris-${no}`;
      sag.setAttribute('aria-describedby', notId);
    } else if (sag?.setAttribute) {
      sag.setAttribute('aria-describedby', notId);
      if (sag.tagName === 'BUTTON' && !sag.getAttribute('aria-label')) {
        sag.id ||= `ayar-eylem-${no}`;
        sag.setAttribute('aria-labelledby', `${adId} ${sag.id}`);
      } else if (!sag.getAttribute('aria-label')) {
        sag.setAttribute('aria-labelledby', adId);
      }
    }
    const odakHedef = () => sag?.querySelector?.('button[aria-pressed="true"]:not(:disabled), button:not(:disabled)') || (sag?.focus ? sag : null);
    const sol = formMu
      ? h('label.t', { for: sag.id }, h('b', { id: adId }, ad), h('small', { id: notId }, aciklama))
      : h('div.t', {
        style: sag ? 'cursor:pointer' : null,
        onclick: () => odakHedef()?.focus({ preventScroll: true }),
      }, h('b', { id: adId }, ad), h('small', { id: notId }, aciklama));
    return h('div.ayar', sol, sag);
  };
  const anahtar = (k, ad, aciklama) => {
    const adId = `ayar-ad-${k}`, notId = `ayar-not-${k}`, baslangic = !!ayar(k);
    return h('label.ayar', h('div.t', h('b', { id: adId }, ad), h('small', { id: notId }, aciklama)),
      h('input', {
        type: 'checkbox',
        role: 'switch',
        checked: baslangic,
        'aria-checked': String(baslangic),
        'aria-labelledby': adId,
        'aria-describedby': notId,
        onkeydown: (e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.click(); }
        },
        onchange: (e) => {
          const v = e.target.checked;
          e.target.setAttribute('aria-checked', String(v));
          ayarVer(k, v);
        },
      }));
  };
  const grup = (baslik, ...satirlar) => h('fieldset', h('legend', baslik), h('div.ayarlist', ...satirlar));
  const stilSecim = stilSekmesi(hapKaydet);
  doldur(ana, h('div.sayfa.ayarlar', h('h1.bas', cevir('settingsTitle')), h('p.alt', cevir('settingsIntro')),
    grup(cevir('settingsAppearance'),
      satir(cevir('theme'), cevir('themeHint'), temaSekmesi(temaSecici, temaDegisti, hapKaydet)),
      satir(cevir('language'), cevir('languageHint'), dilSecici()),
      satir(cevir('mapStyle'), cevir('mapStyleHint'), stilSecim)),
    grup(cevir('map'),
      anahtar('gezinceKucult', cevir('shrinkWhilePanning'), cevir('shrinkWhilePanningHint')),
      satir(cevir('resetPanels'), cevir('resetPanelsHint'),
        h('button.dugme', { type: 'button', onclick: () => { panelSifirla(); tost(cevir('panelsReset')); } }, cevir('resetPanelsButton')))),
    grup(cevir('shortcuts'),
      satir(cevir('shortcuts'), cevir('shortcutsHint'),
        h('button.dugme', { type: 'button', onclick: kisayolAc }, cevir('showShortcuts'), h('kbd', '?'))))));
}
