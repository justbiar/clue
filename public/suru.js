// Kızıl Elma / Swarm paneli: solda hedef küresi ve etrafındaki ajanlar, sağda kurulum, yönlendirme ve canlı akış.
import { cevir, LOKAL } from './dil.js';
import { h, doldur, api, tost, dene, ikon, md, motorIkon, hareketAz, isikBagla, kademeVer, sayiSay, sekmeHapKur, durumNokta, bosDurum } from './ortak.js';
import { stil } from './stiller/index.js';
import { stilKazan, gezginYap } from './stilli.js';
import { motorAdi } from './devir.js';

const NS = 'http://www.w3.org/2000/svg';
const SPEKTRUM_CUBUK = [
  ['.55', 1, 5, '5;10;4;8;5', '3.5;1;4;2;3.5', '0.95s'],
  ['.85', 5, 9, '9;4;11;6;9', '1.5;4;0.5;3;1.5', '0.85s'],
  ['.7', 9, 6, '6;11;5;9;6', '3;0.5;3.5;1.5;3', '1.05s'],
  ['1', 13, 8, '8;5;10;4;8', '2;3.5;1;4;2', '0.9s'],
];
function spektrumDalga(canli = true) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 16 12');
  s.setAttribute('width', '14');
  s.setAttribute('height', '11');
  s.setAttribute('aria-hidden', 'true');
  s.style.cssText = 'flex:none;display:inline-block;vertical-align:-1px;overflow:visible;color:var(--claude)';
  const oynat = canli && !hareketAz();
  for (const [opaklik, x, boy, hDeger, yDeger, sure] of SPEKTRUM_CUBUK) {
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', String(x));
    r.setAttribute('y', String((12 - boy) / 2));
    r.setAttribute('width', '2.2');
    r.setAttribute('height', String(boy));
    r.setAttribute('rx', '1.1');
    r.setAttribute('fill', 'currentColor');
    r.setAttribute('fill-opacity', opaklik);
    if (oynat) {
      const ah = document.createElementNS(NS, 'animate');
      ah.setAttribute('attributeName', 'height');
      ah.setAttribute('values', hDeger);
      ah.setAttribute('dur', sure);
      ah.setAttribute('repeatCount', 'indefinite');
      const ay = document.createElementNS(NS, 'animate');
      ay.setAttribute('attributeName', 'y');
      ay.setAttribute('values', yDeger);
      ay.setAttribute('dur', sure);
      ay.setAttribute('repeatCount', 'indefinite');
      r.append(ah, ay);
    }
    s.append(r);
  }
  return s;
}
const MAX_UYE = 24;
const MAX_GORUNEN_BAG = 6;
const DURUM_AD = {
  calisiyor: 'swStatusRunning',
  tamam: 'swStatusDone',
  durdu: 'swStatusStopped',
  hata: 'swStatusPausedError',
  hazir: 'swStatusIdle',
};

let durum = { aktifId: null, gorevler: [] };
let hedefler = [{ id: 'claude', ad: 'Claude', var: true }];
let modeller = { claude: [], gemini: [], codex: [] };
const GORUNUM_ANAHTAR = 'defter.suruGorunum';
function oturumGorunumOku() {
  try {
    const ham = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(GORUNUM_ANAHTAR) : null;
    const o = ham ? JSON.parse(ham) : null;
    if (!o || typeof o !== 'object') return null;
    return {
      gorevId: typeof o.gorevId === 'string' ? o.gorevId : null,
      sekme: ['akis', 'etkilesim', 'pano', 'gecmis'].includes(o.sekme) ? o.sekme : 'akis',
      suzUye: typeof o.suzUye === 'string' ? o.suzUye : null,
      seciliBag: Array.isArray(o.seciliBag) && o.seciliBag.length === 2 ? [String(o.seciliBag[0]), String(o.seciliBag[1])] : null,
      donusOdakUye: typeof o.donusOdakUye === 'string' ? o.donusOdakUye : null,
    };
  } catch {
    return null;
  }
}
function oturumGorunumYaz(v) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (!v) sessionStorage.removeItem(GORUNUM_ANAHTAR);
    else sessionStorage.setItem(GORUNUM_ANAHTAR, JSON.stringify(v));
  } catch {}
}

const baslangicGorunum = oturumGorunumOku();
let sahne = null;
let sonSeciliId = baslangicGorunum?.gorevId || null;
let sonGorunum = baslangicGorunum || { gorevId: null, sekme: 'akis', suzUye: null, seciliBag: null, donusOdakUye: null };
const sonEtkilesim = new Map();
const bagAnahtar = (a, b) => (a < b ? `${a}\0${b}` : `${b}\0${a}`);

function kisaMetin(s, max = 28) {
  const t = String(s || '').trim();
  return t.length <= max ? t : t.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
}

function kisaRolMetni(rol) {
  if (!rol) return '';
  const temel = String(rol).split(/\s*[:(]/)[0].trim() || String(rol).trim();
  return kisaMetin(temel, 26);
}

function temizEtkilesimMetni(metin) {
  const ham = String(metin || '')
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/^\s*~~~[\s\S]*?(?:~~~|$)/gm, ' ')
    .replace(/^\s*\[(?:GOAL_REACHED|HEDEF_TAMAM)\]\s*$/gim, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/file:\/\/\/[^\s)]+/g, (u) => u.split('/').at(-1) || u)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1');
  const satirlar = ham
    .split(/\r?\n/)
    .map((s) => s
      .replace(/^\s{0,3}#{1,6}\s*/, '')
      .replace(/^\s{0,3}(?:[-*+]|>|\d+[.)])(?:\s+|$)/, '')
      .replace(/[ \t]+/g, ' ')
      .trim())
    .filter(Boolean);
  let birlesik = '';
  for (const s of satirlar) {
    if (!birlesik) { birlesik = s; continue; }
    birlesik += /[.!?:;·\u2014\u2013-]$/.test(birlesik) ? ` ${s}` : ` · ${s}`;
  }
  return birlesik.trim();
}

// Aynı turda aynı ajanın birden çok takım arkadaşına iletilen özeti tek kartta grupla;
// böylece 4+ ajanlı sürülerde aynı mesaj art arda kopyalanmaz.
function etkilesimGrupla(liste) {
  const gruplar = [];
  const harita = new Map();
  for (const m of liste || []) {
    if (!m || !m.kaynakId || !m.hedefId || m.kaynakId === m.hedefId) continue;
    const temiz = temizEtkilesimMetni(m.ozet);
    const anahtar = `${m.tur || 0}\0${m.kaynakId}\0${temiz}`;
    let g = harita.get(anahtar);
    if (!g) {
      g = {
        id: m.id || anahtar,
        anahtar,
        tur: m.tur || 0,
        zaman: m.zaman || 0,
        kaynakId: m.kaynakId,
        kaynakAd: m.kaynakAd || '',
        hedefler: [{ id: m.hedefId, ad: m.hedefAd || '' }],
        ozet: m.ozet || '',
        temizOzet: temiz,
        dosyalar: [...(m.dosyalar || [])],
      };
      harita.set(anahtar, g);
      gruplar.push(g);
    } else {
      if ((m.zaman || 0) > g.zaman) g.zaman = m.zaman;
      if (!g.hedefler.some((x) => x.id === m.hedefId)) {
        g.hedefler.push({ id: m.hedefId, ad: m.hedefAd || '' });
      }
      for (const d of m.dosyalar || []) {
        if (d && !g.dosyalar.includes(d)) g.dosyalar.push(d);
      }
    }
  }
  return gruplar;
}

function motorModelleri(motor) {
  if (motor === 'claude') return (modeller.claude || []).map((m) => ({ id: m.id, ad: m.ad || m.id }));
  if (motor === 'codex') return (modeller.codex || []).map((m) => ({ id: m.id, ad: m.ad || m.id }));
  if (motor === 'gemini') {
    const out = [];
    for (const m of modeller.gemini || []) {
      const sv = m.seviye || [];
      if (sv.length && m.harita) {
        for (const s of sv) if (m.harita[s]) out.push({ id: m.harita[s], ad: `${m.ad} (${s})` });
      } else {
        out.push({ id: m.cozum || m.id, ad: m.ad || m.id });
      }
    }
    return out;
  }
  return [];
}

function modelEtiketi(motor, id) {
  if (!id) return '';
  return motorModelleri(motor).find((x) => x.id === id)?.ad || id;
}

const saat = (z) => new Date(z).toLocaleTimeString(LOKAL, { hour: '2-digit', minute: '2-digit' });
const tarih = (z) => new Date(z).toLocaleString(LOKAL, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function durumMetni(g) {
  if (!g) return cevir('swStatusIdle');
  if (g.durum === 'duraklatildi') {
    if (g.duraklamaNedeni === 'sinir') return cevir('swStatusPausedLimit');
    if (g.duraklamaNedeni === 'hata') return cevir('swStatusPausedError');
    return cevir('swStatusPaused');
  }
  return cevir(DURUM_AD[g.durum] || 'swStatusIdle');
}

function turMetni(g) {
  if (!g) return '';
  return g.ayar?.turSiniri > 0 ? cevir('swRoundOf', { n: g.tur, max: g.ayar.turSiniri }) : cevir('swRound', { n: g.tur });
}

function uyeDurumMetni(u) {
  if (u.durum === 'calisiyor') return u.sonIslem || cevir('working');
  if (u.durum === 'tamam') return cevir('swAgentDone');
  if (u.durum === 'hata') return cevir('swAgentError');
  if (u.durum === 'durdu') return cevir('stopped');
  return u.sonIslem || cevir('swAgentWaiting');
}

export function suruOlay(o) {
  if (o.e === 'durum' && o.gorev) {
    durum.aktifId = o.aktifId ?? durum.aktifId;
    const i = durum.gorevler.findIndex((g) => g.id === o.gorev.id);
    if (i >= 0) {
      if (!o.gorev.etkilesimler && durum.gorevler[i]?.etkilesimler) o.gorev.etkilesimler = durum.gorevler[i].etkilesimler;
      durum.gorevler[i] = o.gorev;
    } else {
      durum.gorevler.unshift(o.gorev);
      if (o.gorev.durum === 'calisiyor') {
        sonSeciliId = o.gorev.id;
        sahne?.gorevSec?.(o.gorev.id);
      }
    }
  } else if (o.e === 'akis' && o.oge) {
    const g = durum.gorevler.find((x) => x.id === o.id);
    if (g) {
      g.akis ??= [];
      if (!g.akis.some((a) => a.id === o.oge.id)) {
        g.akis.push(o.oge);
        if (g.akis.length > 250) g.akis.splice(0, g.akis.length - 250);
      }
    }
    if (sahne?.akisYenile) return sahne.akisYenile(o.id);
  } else if (o.e === 'metin') {
    const g = durum.gorevler.find((x) => x.id === o.id);
    const u = g?.uyeler.find((x) => x.id === o.uyeId);
    if (u) {
      u.sonMetin = o.metin || '';
      if (o.sonIslem) u.sonIslem = o.sonIslem;
    }
    if (sahne?.metinCiz) return sahne.metinCiz(o.id, o.uyeId);
  } else if (o.e === 'pano' && o.kayit) {
    const g = durum.gorevler.find((x) => x.id === o.id);
    if (g) {
      g.pano ??= [];
      g.pano.push(o.kayit);
      if (g.pano.length > 200) g.pano.splice(0, g.pano.length - 200);
    }
    if (sahne?.panoYenile) return sahne.panoYenile(o.id);
  } else if (o.e === 'etkilesim' && o.kayit) {
    const g = durum.gorevler.find((x) => x.id === o.id);
    if (g) {
      g.etkilesimler ??= [];
      if (!o.kayit.id || !g.etkilesimler.some((e) => e.id === o.kayit.id)) {
        g.etkilesimler.push(o.kayit);
        if (g.etkilesimler.length > 120) g.etkilesimler.splice(0, g.etkilesimler.length - 120);
      }
      if (o.kayit.kaynakId && o.kayit.hedefId) {
        sonEtkilesim.set(`${o.id}\0${bagAnahtar(o.kayit.kaynakId, o.kayit.hedefId)}`, Date.now());
      }
    }
    if (sahne?.etkilesimYenile) return sahne.etkilesimYenile(o.id);
  } else if (o.e === 'izin' && o.izin) {
    const g = durum.gorevler.find((x) => x.id === o.id);
    if (g) {
      g.izinler ??= [];
      if (!g.izinler.some((x) => x.no === o.izin.no)) g.izinler.push(o.izin);
    }
  } else if (o.e === 'sil') {
    durum.gorevler = durum.gorevler.filter((g) => g.id !== o.id);
    if (durum.aktifId === o.id) durum.aktifId = null;
    if (sonSeciliId === o.id) sonSeciliId = null;
    if (sonGorunum.gorevId === o.id) {
      sonGorunum = { gorevId: null, sekme: 'akis', suzUye: null, seciliBag: null, donusOdakUye: null };
      oturumGorunumYaz(null);
    }
    for (const k of [...sonEtkilesim.keys()]) if (k.startsWith(`${o.id}\0`)) sonEtkilesim.delete(k);
  }
  sahne?.ciz();
}

export function suruHaritasi(tuval, ctx) {
  let acik = true, bekle = false, seciliId = sonSeciliId, kurulumAcik = false, ekleAcik = false;
  let sekme = ['akis', 'etkilesim', 'pano', 'gecmis'].includes(sonGorunum.sekme) ? sonGorunum.sekme : 'akis';
  let suzUye = sonGorunum.suzUye || null;
  let seciliBag = Array.isArray(sonGorunum.seciliBag) && sonGorunum.seciliBag.length === 2 ? [...sonGorunum.seciliBag] : null;
  const acikOzetler = new Set();
  const seciliGorevIdAyarla = (id) => { seciliId = id || null; sonSeciliId = seciliId; };
  let hedefTaslak = '', yonTaslak = '';
  let ekleTaslak = { alan: '', motor: 'claude', model: '', rol: '' };
  let mod = 'duzenle', calisma = 'paralel', turSiniri = 5, bekleme = 5, dal = false, kisa = false;
  // Seçili işçiler: [{ uid, alan, motor, model, rol }]
  const ilkAjanlar = ctx.ajanlar().slice(0, 2);
  let seciliUyeler = ilkAjanlar.map((a, i) => ({ uid: `u-${i}`, alan: a.id, motor: 'claude', model: '', rol: '' }));
  let uidSayac = seciliUyeler.length;
  const sonrakiAjan = (mevcut) => ctx.ajanlar().find((a) => !mevcut.includes(a.id)) || ctx.ajanlar()[0] || null;

  const arena = h('div.surusahne');
  const panel = h('aside.dtpanel.surupanel', {
    'aria-label': cevir('swarm'),
    onclick: (e) => {
      const a = e.target.closest?.('.bag[data-p]');
      if (!a) return;
      const g = !kurulumAcik ? seciliGorev() : null;
      if (g?.id) seciliGorevIdAyarla(g.id);
      gorunumKaydet(g);
      ctx.ac(a.dataset.p);
    },
    onkeydown: (e) => {
      if (e.key !== 'Enter') return;
      const a = e.target.closest?.('.bag[data-p]');
      if (!a) return;
      e.preventDefault();
      a.click();
    },
  });
  const kok = h('div.suru', arena, panel);
  doldur(tuval, kok);
  const isik = tuval.closest?.('#ana') ? null : isikBagla(kok);
  const escSec = (s) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(String(s)) : String(s).replace(/["\\]/g, '\\$&'));
  const kazanBellek = new Map();
  const bagSayac = new Map();
  const dokSayac = new Map();
  const turSayac = new Map();
  let sonUyeSayi = seciliUyeler.length;
  let sonEtkilesimSayi = null;
  let sonArenaImza = '', sonSekmeImza = '', sonAkisUstId = null, sonPanoSayi = 0, sonBagImza = '', bekleyenRozetOdak = null;

  const sekmeSirasi = ['akis', 'etkilesim', 'pano', 'gecmis'];
  const sekmeDugmeler = new Map();
  const sekmeEtiketGuncelle = (g) => {
    const b = sekmeDugmeler.get('etkilesim');
    if (!b) return;
    const adet = etkilesimGrupla(g?.etkilesimler || []).length;
    const baslik = cevir('swTabTalk');
    if (adet <= 0) {
      sonEtkilesimSayi = 0;
      if (b.textContent !== baslik) {
        b.textContent = baslik;
        sekmeHap?.guncelle(true);
      }
      return;
    }
    const mevcutSayac = b.querySelector('.rb-sayac');
    const degisti = sonEtkilesimSayi !== adet;
    if (mevcutSayac) {
      if (degisti) {
        sayiSay(mevcutSayac, adet, {
          baslangic: sonEtkilesimSayi ?? adet,
          sure: 360,
          animasyon: sonEtkilesimSayi != null && sonEtkilesimSayi > 0,
          bicim: (n) => String(Math.round(n)),
        });
      }
    } else {
      const sayacEl = h('span.rb-sayac', String(adet));
      if (sonEtkilesimSayi != null && sonEtkilesimSayi > 0 && sonEtkilesimSayi !== adet) {
        sayiSay(sayacEl, adet, { baslangic: sonEtkilesimSayi, sure: 360, animasyon: true, bicim: (n) => String(Math.round(n)) });
      }
      doldur(b, baslik, sayacEl);
    }
    sonEtkilesimSayi = adet;
    if (degisti) sekmeHap?.guncelle(true);
  };
  const sekmelerEl = h('div.sekme.surusekme', {
    role: 'group',
    'aria-label': cevir('swarm'),
    onkeydown: (e) => {
      const i = sekmeSirasi.indexOf(sekme);
      if (i < 0) return;
      let yeni = -1;
      if (e.key === 'ArrowRight') yeni = (i + 1) % sekmeSirasi.length;
      else if (e.key === 'ArrowLeft') yeni = (i - 1 + sekmeSirasi.length) % sekmeSirasi.length;
      else if (e.key === 'Home') yeni = 0;
      else if (e.key === 'End') yeni = sekmeSirasi.length - 1;
      if (yeni < 0) return;
      e.preventDefault();
      const hedefSekme = sekmeSirasi[yeni];
      if (sekme !== hedefSekme) { sekme = hedefSekme; simdiCiz(); }
      sekmeDugmeler.get(hedefSekme)?.focus({ preventScroll: true });
    },
  },
    [['akis', cevir('swTabFeed')], ['etkilesim', cevir('swTabTalk')], ['pano', cevir('swTabBoard')], ['gecmis', cevir('swTabHistory')]].map(([k, etiket]) => {
      const b = h('button', { type: 'button', tabIndex: sekme === k ? 0 : -1, 'aria-pressed': String(sekme === k), onclick: () => { if (sekme === k) return; sekme = k; simdiCiz(); } }, etiket);
      sekmeDugmeler.set(k, b);
      return b;
    }));
  let sekmeHap = null;

  const vurguTemizle = () => {
    for (const el of arena.querySelectorAll('.hedef')) el.classList.remove('hedef');
    for (const el of arena.querySelectorAll('[data-vurgu]')) {
      delete el.dataset.vurgu;
      if (el.tagName === 'path') { el.style.opacity = ''; el.style.strokeWidth = ''; }
    }
    if (seciliBag && !kurulumAcik) {
      for (const id of seciliBag) {
        arena.querySelector(`.suruajan[data-uye-id="${escSec(id)}"]`)?.classList.add('hedef');
      }
    }
  };
  const uyeVurgula = (uyeId) => {
    vurguTemizle();
    if (!uyeId) return;
    for (const p of arena.querySelectorAll(`.hip path[data-uye="${escSec(uyeId)}"]`)) {
      p.dataset.vurgu = '1';
      if (!p.classList.contains('yanik')) { p.style.opacity = '0.88'; p.style.strokeWidth = '2.4'; }
    }
    for (const p of arena.querySelectorAll('.hip path.ajanip[data-bag]')) {
      const cift = p.dataset.bag.split(':');
      if (cift.includes(uyeId)) {
        p.dataset.vurgu = '1';
        if (!p.classList.contains('secili') && !p.classList.contains('yanik')) {
          p.style.opacity = '0.92';
          p.style.strokeWidth = '2.5';
        }
        const diger = cift[0] === uyeId ? cift[1] : cift[0];
        arena.querySelector(`.suruajan[data-uye-id="${escSec(diger)}"]`)?.classList.add('hedef');
      }
    }
    for (const r of arena.querySelectorAll('.surubagrozet[data-bag]')) {
      if (r.dataset.bag.split(':').includes(uyeId)) r.dataset.vurgu = '1';
    }
  };
  const bagVurgula = (idA, idB) => {
    vurguTemizle();
    for (const id of [idA, idB]) {
      arena.querySelector(`.suruajan[data-uye-id="${escSec(id)}"]`)?.classList.add('hedef');
    }
    for (const p of arena.querySelectorAll('.hip path.ajanip[data-bag]')) {
      const [a, b] = p.dataset.bag.split(':');
      if (bagEslesir([idA, idB], a, b)) {
        p.dataset.vurgu = '1';
        if (!p.classList.contains('secili')) {
          p.style.opacity = '1';
          p.style.strokeWidth = '2.9';
        }
      }
    }
    for (const r of arena.querySelectorAll('.surubagrozet[data-bag]')) {
      const [a, b] = r.dataset.bag.split(':');
      if (bagEslesir([idA, idB], a, b)) r.dataset.vurgu = '1';
    }
  };
  const cokluBagVurgula = (kaynakId, hedefIdler) => {
    if (!kaynakId || !hedefIdler?.length) return;
    if (hedefIdler.length === 1) return bagVurgula(kaynakId, hedefIdler[0]);
    vurguTemizle();
    const hedefSet = new Set(hedefIdler);
    arena.querySelector(`.suruajan[data-uye-id="${escSec(kaynakId)}"]`)?.classList.add('hedef');
    for (const hid of hedefSet) {
      arena.querySelector(`.suruajan[data-uye-id="${escSec(hid)}"]`)?.classList.add('hedef');
    }
    for (const p of arena.querySelectorAll('.hip path.ajanip[data-bag]')) {
      const [a, b] = p.dataset.bag.split(':');
      if ((a === kaynakId && hedefSet.has(b)) || (b === kaynakId && hedefSet.has(a))) {
        p.dataset.vurgu = '1';
        if (!p.classList.contains('secili')) {
          p.style.opacity = '0.96';
          p.style.strokeWidth = '2.6';
        }
      }
    }
    for (const r of arena.querySelectorAll('.surubagrozet[data-bag]')) {
      const [a, b] = r.dataset.bag.split(':');
      if ((a === kaynakId && hedefSet.has(b)) || (b === kaynakId && hedefSet.has(a))) r.dataset.vurgu = '1';
    }
  };

  const seciliGorev = () => {
    if (seciliId) return durum.gorevler.find((g) => g.id === seciliId) || null;
    if (durum.aktifId) return durum.gorevler.find((g) => g.id === durum.aktifId) || null;
    return durum.gorevler[0] || null;
  };

  const bagBul = (ref) => {
    const d = ctx.D().dosyalar.find((x) => x.yol === ref || x.yol.endsWith('/' + ref.replace(/^~\/|^\.\//, '')));
    return d ? { hedef: d.yol } : null;
  };

  const kuruluMotorlar = () => {
    const l = [{ id: 'claude', ad: 'Claude' }];
    for (const t of hedefler) if (t.id !== 'claude' && t.var) l.push({ id: t.id, ad: t.ad });
    return l;
  };

  const bagEslesir = (bag, a, b) => !!bag && bagAnahtar(bag[0], bag[1]) === bagAnahtar(a, b);
  const bagMesajlari = (g, a, b) => (g?.etkilesimler || []).filter(
    (e) => (e.kaynakId === a && e.hedefId === b) || (e.kaynakId === b && e.hedefId === a),
  );
  // rol klasör adıyla aynıysa ("Design" / "design") başlıkta iki kez yazılmaz
  const adlaAyni = (a, b) => String(a || '').trim().toLocaleLowerCase() === String(b || '').trim().toLocaleLowerCase();
  const uyeAyirtEki = (g, u, kr) => {
    const ayniEtiketliler = (g?.uyeler || []).filter((x) => x.ad === u.ad && kisaRolMetni(x.rol) === kr);
    if (ayniEtiketliler.length <= 1) return '';
    const ayniMotorlular = ayniEtiketliler.filter((x) => x.motor === u.motor);
    if (ayniMotorlular.length <= 1) return motorAdi(u.motor);
    if (u.model) return `${motorAdi(u.motor)} ${kisaMetin(modelEtiketi(u.motor, u.model), 14)}`;
    return `${motorAdi(u.motor)} #${ayniEtiketliler.indexOf(u) + 1}`;
  };
  const uyeAdiBul = (g, id, yedek = '') => {
    const u = g?.uyeler?.find((x) => x.id === id);
    if (u) {
      const kr = kisaRolMetni(u.rol);
      const ek = uyeAyirtEki(g, u, kr);
      const temel = u.rol && !adlaAyni(u.rol, u.ad) ? `${u.ad} (${u.rol})` : u.ad;
      return ek ? `${temel} [${ek}]` : temel;
    }
    if (yedek) return yedek;
    const e = (g?.etkilesimler || []).find((x) => x.kaynakId === id || x.hedefId === id);
    if (e) return e.kaynakId === id ? e.kaynakAd : e.hedefAd;
    return id;
  };
  const uyeKisaAd = (g, id, yedek = '') => {
    const u = g?.uyeler?.find((x) => x.id === id);
    if (u) {
      const rol = kisaRolMetni(u.rol) || u.rol;
      const kr = rol && !adlaAyni(rol, u.ad) ? rol : '';
      const ek = uyeAyirtEki(g, u, kisaRolMetni(u.rol));
      const hepsiAyniKlasor = (g?.uyeler?.length || 0) > 1 && g.uyeler.every((x) => x.ad === u.ad);
      const temel = kr ? (hepsiAyniKlasor ? kr : `${u.ad} · ${kr}`) : u.ad;
      return ek ? `${temel} · ${ek}` : temel;
    }
    if (yedek) return kisaMetin(yedek, 30);
    return kisaMetin(uyeAdiBul(g, id, yedek), 30);
  };
  const hataRozeti = () => h('span.surutik', {
    style: 'color:var(--kirmizi);background:var(--kirmizi-ince)',
  }, cevir('swAgentError'));
  const uyeFiltreyeUygun = (uyeId) => {
    if (!uyeId) return !suzUye && !seciliBag;
    if (seciliBag) return seciliBag.includes(uyeId);
    if (suzUye) return uyeId === suzUye;
    return true;
  };
  const gorunumDogrula = (g) => {
    if (!g) return;
    if (sonGorunum.gorevId && sonGorunum.gorevId !== g.id) {
      suzUye = null;
      seciliBag = null;
      sonGorunum.donusOdakUye = null;
    }
    const uyeVar = (id) => g.uyeler?.some((u) => u.id === id)
      || (g.etkilesimler || []).some((e) => e.kaynakId === id || e.hedefId === id);
    if (suzUye && !uyeVar(suzUye)) suzUye = null;
    if (seciliBag && (!uyeVar(seciliBag[0]) || !uyeVar(seciliBag[1]))) seciliBag = null;
  };
  const gorunumKaydet = (g = seciliGorev(), ek = {}) => {
    sonGorunum = {
      gorevId: g?.id || seciliId || null,
      sekme,
      suzUye,
      seciliBag: seciliBag ? [...seciliBag] : null,
      donusOdakUye: ek.donusOdakUye !== undefined ? ek.donusOdakUye : (sonGorunum.donusOdakUye || null),
    };
    oturumGorunumYaz(sonGorunum);
  };
  const dosyaCoz = (yol) => {
    if (!yol) return null;
    return ctx.dosya(yol) || (bagBul(yol)?.hedef ? ctx.dosya(bagBul(yol).hedef) : null);
  };
  const kisaDosyaYolu = (g, uyeId, yol) => {
    const ham = String(yol || '');
    const d = dosyaCoz(ham);
    if (d) return d.rel;
    const u = uyeId ? g?.uyeler?.find((x) => x.id === uyeId) : null;
    const kokYol = u ? ctx.alan(u.alan)?.kok : null;
    if (kokYol && ham.startsWith(kokYol + '/')) return ham.slice(kokYol.length + 1);
    const parcalar = ham.split('/').filter(Boolean);
    return parcalar.length > 3 ? parcalar.slice(-3).join('/') : (parcalar.join('/') || ham);
  };
  const tekilDosyalar = (liste) => {
    const gorulen = new Set();
    const sonuc = [];
    for (const yol of liste || []) {
      if (!yol) continue;
      const d = dosyaCoz(yol);
      const anahtar = d ? d.yol : String(yol);
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      sonuc.push(String(yol));
    }
    return sonuc;
  };
  const dosyaEtiketiCiz = (g, uyeId, yol) => {
    const d = dosyaCoz(yol);
    const ad = String(d?.rel || yol).split('/').at(-1);
    const tam = kisaDosyaYolu(g, uyeId, yol);
    if (d) {
      return h('button.surudosya', {
        type: 'button',
        title: tam,
        onclick: (e) => {
          e.stopPropagation();
          if (g?.id) seciliGorevIdAyarla(g.id);
          gorunumKaydet(g);
          ctx.ac(d.yol);
        },
      }, ad);
    }
    return h('span', { title: tam }, ad);
  };
  const filtreTemizleCipi = (g) => {
    if (!suzUye && !seciliBag) return null;
    const etiket = seciliBag
      ? `${uyeKisaAd(g, seciliBag[0])} ↔ ${uyeKisaAd(g, seciliBag[1])}`
      : uyeKisaAd(g, suzUye);
    return h('button.surusuzgec', {
      type: 'button',
      'data-panel-odak': 'suz-temizle',
      title: cevir('swAllMembers'),
      onclick: () => { suzUye = null; seciliBag = null; simdiCiz(true); },
    }, `${etiket} · ${cevir('swAllMembers')}`, ikon('carpi'));
  };
  const bagSec = (idA, idB) => {
    const aciliyor = !bagEslesir(seciliBag, idA, idB);
    seciliBag = aciliyor ? [idA, idB] : null;
    if (aciliyor) {
      suzUye = null;
      sekme = 'etkilesim';
    }
    simdiCiz(true);
    if (aciliyor) panel.scrollTop = 0;
  };

  let ipRaf = 0, pariltiZaman = 0;
  const bezierNokta = (yol, t) => {
    const u = 1 - t;
    return {
      x: u * u * yol.x1 + 2 * u * t * yol.qx + t * t * yol.x2,
      y: u * u * yol.y1 + 2 * u * t * yol.qy + t * t * yol.y2,
    };
  };
  function yolOlustur(x1, y1, qx, qy, x2, y2) {
    return {
      x1, y1, qx, qy, x2, y2,
      d: `M${x1} ${y1}Q${qx} ${qy} ${x2} ${y2}`,
      mx: 0.25 * x1 + 0.5 * qx + 0.25 * x2,
      my: 0.25 * y1 + 0.5 * qy + 0.25 * y2,
    };
  }
  function yolKartKesenMi(yol, engeller, A, B) {
    if (!yol) return true;
    for (let i = 1; i < 16; i++) {
      const t = i / 16;
      const n = bezierNokta(yol, t);
      for (const k of engeller) {
        if (k === A || k === B) {
          if (t > 0.18 && t < 0.82 && n.x > k.left + 10 && n.x < k.right - 10 && n.y > k.top + 10 && n.y < k.bottom - 10) {
            return true;
          }
          continue;
        }
        if (n.x > k.left + 1 && n.x < k.right - 1 && n.y > k.top + 1 && n.y < k.bottom - 1) return true;
      }
    }
    return false;
  }
  function etkilesimYolu(A, B, engeller, cokSatir, genislik, siraNo = 0) {
    const ayniSatir = Math.abs(A.cy - B.cy) < 40;
    const kademe = (siraNo % 3) * 10;
    if (ayniSatir) {
      const [sol, sag] = A.cx <= B.cx ? [A, B] : [B, A];
      const aradaKartVar = engeller.some(
        (k) => k !== A && k !== B && Math.abs(k.cy - A.cy) < 40 && k.cx > sol.cx && k.cx < sag.cx,
      );
      const span = Math.max(1, Math.abs(B.idx - A.idx));
      const x1 = A.cx;
      const x2 = B.cx;
      const dx = Math.abs(x2 - x1);
      const altY = Math.max(A.bottom, B.bottom);
      const ustY = Math.min(A.top, B.top);
      let altEngelTop = Infinity;
      let ustEngelBottom = -Infinity;
      for (const k of engeller) {
        if (k === A || k === B) continue;
        if (k.right <= sol.cx - 8 || k.left >= sag.cx + 8) continue;
        if (k.top >= altY - 4 && k.top < altEngelTop) altEngelTop = k.top;
        if (k.bottom <= ustY + 4 && k.bottom > ustEngelBottom) ustEngelBottom = k.bottom;
      }
      const istenenAlt = Math.min(96, 20 + (span - 1) * 16 + dx * 0.03 + kademe);
      const izinAlt = altEngelTop < Infinity ? Math.max(0, altEngelTop - altY - 8) : istenenAlt;
      const izinUst = ustEngelBottom > -Infinity ? Math.max(0, ustY - ustEngelBottom - 6) : 48;
      if (!cokSatir && (izinAlt >= 14 || izinAlt >= izinUst)) {
        const y1 = A.bottom - 2;
        const y2 = B.bottom - 2;
        const sark = Math.max(10, Math.min(istenenAlt, izinAlt || 12));
        const ym = (y1 + y2) / 2;
        return yolOlustur(x1, y1, (x1 + x2) / 2, ym + sark * 2, x2, y2);
      }
      if (cokSatir && !aradaKartVar && izinAlt >= 18) {
        const y1 = A.bottom - 2;
        const y2 = B.bottom - 2;
        const sark = Math.max(12, Math.min(26 + (siraNo % 2) * 6, izinAlt));
        const ym = (y1 + y2) / 2;
        return yolOlustur(x1, y1, (x1 + x2) / 2, ym + sark * 2, x2, y2);
      }
      if (cokSatir && !aradaKartVar && izinUst >= 16) {
        const y1 = A.top + 2;
        const y2 = B.top + 2;
        const sark = Math.max(11, Math.min(20, izinUst - 2));
        const ym = (y1 + y2) / 2;
        return yolOlustur(x1, y1, (x1 + x2) / 2, ym - sark * 2, x2, y2);
      }
      if (cokSatir && !aradaKartVar) {
        const hx1 = sol.right - 1;
        const hx2 = sag.left + 1;
        const ym = (sol.cy + sag.cy) / 2 + (siraNo % 2 === 0 ? -5 : 5);
        return yolOlustur(hx1, ym, (hx1 + hx2) / 2, ym, hx2, ym);
      }
      const y1 = A.top + 2;
      const y2 = B.top + 2;
      const sark = Math.max(10, Math.min(46, izinUst));
      const ym = (y1 + y2) / 2;
      return yolOlustur(x1, y1, (x1 + x2) / 2, ym - sark * 2, x2, y2);
    }
    const [ust, alt] = A.cy <= B.cy ? [A, B] : [B, A];
    const araSatirVar = engeller.some(
      (k) => k !== ust && k !== alt && !k.hedefMi && k.cy > ust.bottom - 6 && k.cy < alt.top + 6,
    );
    if (!araSatirVar) {
      const ortakSol = Math.max(ust.left + 10, alt.left + 10);
      const ortakSag = Math.min(ust.right - 10, alt.right - 10);
      if (ortakSag >= ortakSol || Math.abs(ust.cx - alt.cx) < 36) {
        const ortakX = ortakSag >= ortakSol ? (ortakSol + ortakSag) / 2 : (ust.cx + alt.cx) / 2;
        const y1 = ust.bottom - 2;
        const y2 = alt.top + 2;
        const kay = (siraNo % 2 === 0 ? 1 : -1) * 4;
        return yolOlustur(ortakX, y1, ortakX + kay, (y1 + y2) / 2, ortakX, y2);
      }
      const saga = ust.cx < alt.cx;
      const x1 = saga ? Math.max(ust.cx, ust.right - 6) : Math.min(ust.cx, ust.left + 6);
      const y1 = ust.bottom - 2;
      const x2 = saga ? Math.min(alt.cx, alt.left + 6) : Math.max(alt.cx, alt.right - 6);
      const y2 = alt.top + 2;
      const yon = saga ? -1 : 1;
      return yolOlustur(x1, y1, (x1 + x2) / 2 + yon * 3, (y1 + y2) / 2 + yon * 2, x2, y2);
    }
    const ajanKutular = engeller.filter((k) => !k.hedefMi);
    const enSol = Math.min(...ajanKutular.map((k) => k.left));
    const enSag = Math.max(...ajanKutular.map((k) => k.right));
    const solAcik = ust.left <= enSol + 20 && alt.left <= enSol + 20;
    const sagAcik = ust.right >= enSag - 20 && alt.right >= enSag - 20;
    if (solAcik && (!sagAcik || siraNo % 2 === 0)) {
      const x1 = ust.left + 2;
      const x2 = alt.left + 2;
      const kenarX = Math.max(3, Math.min(ust.left, alt.left) - 10 - (siraNo % 2) * 4);
      return yolOlustur(x1, ust.cy, 2 * kenarX - 0.5 * (x1 + x2), (ust.cy + alt.cy) / 2, x2, alt.cy);
    }
    if (sagAcik) {
      const x1 = ust.right - 2;
      const x2 = alt.right - 2;
      const ustSinir = genislik > 24 ? genislik - 3 : enSag + 14;
      const kenarX = Math.min(ustSinir, Math.max(ust.right, alt.right) + 10 + (siraNo % 2) * 4);
      return yolOlustur(x1, ust.cy, 2 * kenarX - 0.5 * (x1 + x2), (ust.cy + alt.cy) / 2, x2, alt.cy);
    }
    return null;
  }
  function rozetKonumuSec(yol, yerlesmis, kartlar, genislik = 0) {
    const sinirla = (n) => ({
      x: genislik > 44 ? Math.max(20, Math.min(genislik - 20, n.x)) : n.x,
      y: Math.max(14, n.y),
    });
    const adayT = [0.5, 0.36, 0.64, 0.27, 0.73];
    const kartIciMi = (x, y) => kartlar.some(
      (k) => x > k.left + 2 && x < k.right - 2 && y > k.top + 2 && y < k.bottom - 2,
    );
    const cakisiyorMu = (x, y) => yerlesmis.some(
      (p) => Math.abs(p.x - x) < 38 && Math.abs(p.y - y) < 24,
    );
    for (const t of adayT) {
      const n = sinirla(bezierNokta(yol, t));
      if (!cakisiyorMu(n.x, n.y) && !kartIciMi(n.x, n.y)) return n;
    }
    const merkez = sinirla({ x: yol.mx, y: yol.my });
    if (!cakisiyorMu(merkez.x, merkez.y) && !kartIciMi(merkez.x, merkez.y)) return merkez;
    for (const [dx, dy] of [[-22, 0], [22, 0], [-40, 0], [40, 0], [0, -25], [0, 25], [0, -42], [0, 42]]) {
      const kayik = sinirla({ x: merkez.x + dx, y: merkez.y + dy });
      if (!cakisiyorMu(kayik.x, kayik.y) && !kartIciMi(kayik.x, kayik.y)) return kayik;
    }
    return merkez;
  }

  function ipCiz() {
    ipRaf = 0;
    if (pariltiZaman) { clearTimeout(pariltiZaman); pariltiZaman = 0; }
    if (!acik) return;
    const iz = arena.querySelector('.suruizgara');
    if (!iz) return;
    const hedefEl = iz.querySelector('.kizilelma');
    if (!hedefEl) {
      iz.querySelector(':scope>svg.hip')?.remove();
      for (const b of iz.querySelectorAll(':scope>button.surubagrozet')) b.remove();
      return;
    }
    // Önce tüm geometriyi tek geçişte oku (forced reflow üretmemek için DOM silme/ekleme sonraya bırakılır).
    const r = iz.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const hr = hedefEl.getBoundingClientRect();
    const hedefKutu = {
      hedefMi: true,
      left: hr.left - r.left,
      right: hr.right - r.left,
      top: hr.top - r.top,
      bottom: hr.bottom - r.top,
      cx: hr.left - r.left + hr.width / 2,
      cy: hr.top - r.top + hr.height / 2,
    };
    const cx = hedefKutu.cx;
    const hy = hedefKutu.bottom - 2;
    const tumKartEls = [...iz.querySelectorAll('.suruajan')];
    const elHarita = new Map();
    const ekEngeller = [];
    const satirMerkezleri = [];
    let idxSayac = 0;
    tumKartEls.forEach((el) => {
      const br = el.getBoundingClientRect();
      if (!br.width || !br.height) return;
      const top = br.top - r.top;
      const bottom = br.bottom - r.top;
      const left = br.left - r.left;
      const right = br.right - r.left;
      const cy = top + br.height / 2;
      if (!el.dataset.uyeId) {
        ekEngeller.push({ left, right, top, bottom, cx: left + br.width / 2, cy });
        return;
      }
      if (!satirMerkezleri.some((sy) => Math.abs(sy - cy) < 40)) satirMerkezleri.push(cy);
      const idx = idxSayac++;
      elHarita.set(el.dataset.uyeId, {
        id: el.dataset.uyeId,
        el,
        idx,
        left,
        right,
        top,
        bottom,
        cx: left + br.width / 2,
        cy,
        calisiyor: el.classList.contains('calisiyor'),
        tamam: el.classList.contains('tamam'),
        hata: el.classList.contains('hata'),
      });
    });
    const cokSatir = satirMerkezleri.length > 1;
    const tumCokSatir = cokSatir || (satirMerkezleri.length === 1 && ekEngeller.some((k) => Math.abs(k.cy - satirMerkezleri[0]) >= 40));

    const svgEl = document.createElementNS(NS, 'svg');
    svgEl.setAttribute('class', 'hip');
    svgEl.setAttribute('aria-hidden', 'true');
    // Dar ekranda kartlar birden çok satıra sarıldığında hedef çizgileri üst satır kartlarını kesmesin.
    if (!tumCokSatir) {
      for (const oge of elHarita.values()) {
        if (!oge.calisiyor && !oge.tamam && !oge.hata) continue;
        const uy = oge.top + 3;
        const my = (hy + uy) / 2;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `M${cx} ${hy}C${cx} ${my} ${oge.cx} ${my} ${oge.cx} ${uy}`);
        p.dataset.uye = oge.id;
        const sinif = oge.calisiyor ? 'yanik' : oge.tamam ? 'secili' : '';
        if (sinif) p.setAttribute('class', sinif);
        else if (oge.hata) {
          p.style.stroke = 'var(--kirmizi)';
          p.style.opacity = '0.78';
          p.style.strokeDasharray = '4 4';
        }
        svgEl.append(p);
      }
    }

    const gorev = kurulumAcik ? null : seciliGorev();
    const rozetler = [];
    if (gorev && elHarita.size >= 2) {
      const ciftler = new Map();
      const ciftEkle = (idA, idB) => {
        if (!idA || !idB || idA === idB) return;
        const a = elHarita.get(idA), b = elHarita.get(idB);
        if (!a || !b) return;
        const k = bagAnahtar(idA, idB);
        if (!ciftler.has(k)) ciftler.set(k, a.idx <= b.idx ? [a, b] : [b, a]);
      };
      // Boş bağlantıları üretme: yalnızca gerçekten mesajlaşan çiftler görünür.
      // Seçili bağlantı, veri akışı gecikmeli geldiğinde de bağlamı korumak için eklenir.
      for (const e of gorev.etkilesimler || []) ciftEkle(e.kaynakId, e.hedefId);
      if (seciliBag) ciftEkle(seciliBag[0], seciliBag[1]);

      const bagSonZaman = ([A, B]) => bagMesajlari(gorev, A.id, B.id).reduce(
        (son, mesaj) => Math.max(son, mesaj.zaman || 0), 0,
      );
      const siraliCiftler = [...ciftler.values()].sort((a, b) => bagSonZaman(b) - bagSonZaman(a));
      // Çizgi karmaşasını önle: çift seçiliyse yalnız o çift, ajan seçiliyse yalnız onun bağlantıları,
      // hiçbir seçim yoksa yalnız en güncel MAX_GORUNEN_BAG bağlantı gösterilir.
      const maksBag = tumCokSatir && r.width < 520 ? 3 : MAX_GORUNEN_BAG;
      const gorunenCiftler = seciliBag
        ? siraliCiftler.filter(([A, B]) => bagEslesir(seciliBag, A.id, B.id))
        : suzUye
          ? siraliCiftler.filter(([A, B]) => A.id === suzUye || B.id === suzUye)
          : siraliCiftler.slice(0, maksBag);

      const simdi = Date.now();
      let enYakinBitim = Infinity;
      const kartKutulari = [hedefKutu, ...elHarita.values(), ...ekEngeller];
      const yerlesmisRozetler = [];
      gorunenCiftler.forEach(([A, B], siraNo) => {
        const mesajlar = bagMesajlari(gorev, A.id, B.id);
        const sayi = mesajlar.length;
        let sonZaman = sonEtkilesim.get(`${gorev.id}\0${bagAnahtar(A.id, B.id)}`) || 0;
        let sonMesaj = null;
        for (const m of mesajlar) {
          if ((m.zaman || 0) > sonZaman) sonZaman = m.zaman;
          if (!sonMesaj || (m.zaman || 0) >= (sonMesaj.zaman || 0)) sonMesaj = m;
        }
        const kalan = sonZaman ? 15000 - (simdi - sonZaman) : 0;
        const taze = kalan > 0;
        if (taze && kalan < enYakinBitim) enYakinBitim = kalan;
        const calisiyor = sayi > 0 && (A.calisiyor || B.calisiyor);
        const yanik = taze || calisiyor;
        const secili = bagEslesir(seciliBag, A.id, B.id);
        if (!sayi && !secili) return;
        const yol = etkilesimYolu(A, B, kartKutulari, tumCokSatir, r.width, siraNo);
        if (yolKartKesenMi(yol, kartKutulari, A, B)) return;
        const { x: rx, y: ry } = rozetKonumuSec(yol, yerlesmisRozetler, kartKutulari, r.width);
        yerlesmisRozetler.push({ x: rx, y: ry });

        const ip = document.createElementNS(NS, 'path');
        ip.setAttribute('d', yol.d);
        ip.setAttribute('class', ['ajanip', yanik && 'yanik', secili && 'secili', !sayi && 'bos'].filter(Boolean).join(' '));
        ip.dataset.bag = `${A.id}:${B.id}`;

        const hit = document.createElementNS(NS, 'path');
        hit.setAttribute('d', yol.d);
        hit.setAttribute('class', 'ajanip-hit');
        hit.dataset.bag = `${A.id}:${B.id}`;
        hit.addEventListener('pointerenter', () => bagVurgula(A.id, B.id));
        hit.addEventListener('pointerleave', vurguTemizle);
        hit.addEventListener('click', (e) => {
          e.stopPropagation();
          bagSec(A.id, B.id);
        });
        svgEl.append(ip, hit);

        const kimdenAd = sonMesaj ? uyeKisaAd(gorev, sonMesaj.kaynakId, sonMesaj.kaynakAd) : uyeKisaAd(gorev, A.id);
        const kimeAd = sonMesaj ? uyeKisaAd(gorev, sonMesaj.hedefId, sonMesaj.hedefAd) : uyeKisaAd(gorev, B.id);
        const turEk = sonMesaj?.tur > 0 ? ` · ${cevir('swRound', { n: sonMesaj.tur })}` : '';
        const etiket = `${cevir('swLinkFromTo', { from: kimdenAd, to: kimeAd })}${turEk} · ${cevir('swLinkCount', { n: sayi })}`;
        const ozetIpucu = sonMesaj?.ozet ? `\n${kisaMetin(temizEtkilesimMetni(sonMesaj.ozet), 120)}` : '';
        const rozet = h('button.surubagrozet' + (yanik ? '.yanik' : '') + (secili ? '.secili' : '') + (!sayi ? '.bos' : ''), {
          type: 'button',
          title: etiket + ozetIpucu,
          'aria-label': etiket,
          'aria-pressed': String(secili),
          onpointerenter: () => bagVurgula(A.id, B.id),
          onpointerleave: vurguTemizle,
          onfocus: () => bagVurgula(A.id, B.id),
          onblur: vurguTemizle,
          onkeydown: (e) => {
            if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
            const hepsi = [...iz.querySelectorAll(':scope>button.surubagrozet')];
            const i = hepsi.indexOf(e.currentTarget);
            if (i < 0 || hepsi.length < 2) return;
            e.preventDefault();
            const yeni = e.key === 'Home' ? 0 : e.key === 'End' ? hepsi.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + hepsi.length) % hepsi.length;
            hepsi[yeni]?.focus({ preventScroll: true });
          },
          onclick: (e) => {
            e.stopPropagation();
            bagSec(A.id, B.id);
          },
        }, String(sayi));
        const sayacAnahtar = `${gorev.id}\0${bagAnahtar(A.id, B.id)}`;
        const oncekiSayi = bagSayac.get(sayacAnahtar);
        bagSayac.set(sayacAnahtar, sayi);
        if (oncekiSayi != null && oncekiSayi !== sayi) {
          sayiSay(rozet, sayi, { baslangic: oncekiSayi, sure: 380, animasyon: true, bicim: (n) => String(Math.round(n)) });
        }
        rozet.style.left = `${Math.round(rx)}px`;
        rozet.style.top = `${Math.round(ry)}px`;
        rozet.dataset.bag = `${A.id}:${B.id}`;
        rozetler.push(rozet);
      });
      if (enYakinBitim < Infinity) {
        pariltiZaman = setTimeout(() => { pariltiZaman = 0; ipler(); }, Math.min(15500, enYakinBitim + 80));
      }
    }

    // Tüm okumalar bittikten sonra tek adımda DOM yazımı yap.
    iz.querySelector(':scope>svg.hip')?.remove();
    for (const b of iz.querySelectorAll(':scope>button.surubagrozet')) b.remove();
    iz.prepend(svgEl);
    for (const rozet of rozetler) iz.append(rozet);
    if (bekleyenRozetOdak) {
      const rOdak = iz.querySelector(`.surubagrozet[data-bag="${escSec(bekleyenRozetOdak)}"]`);
      bekleyenRozetOdak = null;
      rOdak?.focus({ preventScroll: true });
    }
  }
  function ipler() {
    if (!acik || ipRaf) return;
    ipRaf = requestAnimationFrame(ipCiz);
  }
  const boyut = new ResizeObserver(ipler);
  let gozlenenIzgara = null;

  function arenaCiz() {
    const kay = arena.scrollTop;
    let arenaOdak = null;
    if (arena.contains(document.activeElement)) {
      const ae = document.activeElement;
      if (ae.classList.contains('surubagrozet') && ae.dataset.bag) arenaOdak = { tur: 'rozet', bag: ae.dataset.bag };
      else if (ae.classList.contains('suruajanekle')) arenaOdak = { tur: 'ekle' };
      else {
        const kartEl = ae.closest?.('.suruajan[data-uye-id]');
        if (kartEl) {
          const alt = ae.classList.contains('surudetay') ? '.surudetay' : ae.classList.contains('suruayril') ? '.suruayril' : '.suruajantik';
          arenaOdak = { tur: 'kart', id: kartEl.dataset.uyeId, alt };
        }
      }
    }
    const g = kurulumAcik ? null : seciliGorev();
    const aktifMi = g && g.durum === 'calisiyor';
    const tamamMi = g && g.durum === 'tamam';
    const gosterUyeler = g ? g.uyeler : seciliUyeler.map((u) => ({
      id: u.uid,
      alan: u.alan,
      ad: ctx.alan(u.alan)?.ad || u.alan,
      rol: u.rol,
      motor: u.motor,
      model: u.model || null,
      durum: 'bekliyor',
      sonIslem: cevir('swAgentWaiting'),
      dokunulan: [],
    }));

    const turEl = g && g.tur > 0 && h('span.rb-sayac', turMetni(g));
    if (g && turEl) {
      const oncekiTur = turSayac.get(g.id);
      turSayac.set(g.id, g.tur);
      if (oncekiTur != null && oncekiTur !== g.tur) {
        const sinir = g.ayar?.turSiniri > 0 ? g.ayar.turSiniri : 0;
        sayiSay(turEl, g.tur, {
          baslangic: oncekiTur,
          sure: 380,
          animasyon: true,
          bicim: (n) => (sinir ? cevir('swRoundOf', { n: Math.round(n), max: sinir }) : cevir('swRound', { n: Math.round(n) })),
        });
      }
    }

    const hataMi = g && (g.durum === 'hata' || (g.durum === 'duraklatildi' && g.duraklamaNedeni === 'hata'));
    const durumNoktaHal = (d) => (d === 'calisiyor' ? 'calisiyor' : d === 'tamam' ? 'tamam' : d === 'hata' ? 'hata' : d === 'duraklatildi' ? 'bekliyor' : 'bosta');
    const turSinir = g?.ayar?.turSiniri > 0 ? g.ayar.turSiniri : 0;
    const turYuzde = g && turSinir > 0 && g.tur > 0 ? Math.max(8, Math.min(100, Math.round((Math.min(g.tur, turSinir) / turSinir) * 100))) : 0;
    const merkez = h('div.kizilelma' + (aktifMi ? '.calisiyor' : tamamMi ? '.tamam' : hataMi ? '.hata' : g ? '.' + g.durum : ''),
      h('div.kizilikon', ikon('hedef')),
      h('div.kizilmetin',
        h('span.kizilrozet', { style: 'display:inline-flex;align-items:center;gap:6px' },
          g && durumNokta(hataMi ? 'hata' : durumNoktaHal(g.durum)),
          aktifMi && spektrumDalga(),
          g ? durumMetni(g) : cevir('swStatusIdle'),
          turEl && [' · ', turEl]),
        h('h2', g ? g.hedef : (hedefTaslak.trim() || cevir('swarm'))),
        turYuzde > 0 && h('div', {
          role: 'progressbar',
          'aria-label': turMetni(g),
          'aria-valuemin': '0',
          'aria-valuemax': String(turSinir),
          'aria-valuenow': String(Math.min(g.tur, turSinir)),
          style: 'width:min(240px,100%);height:4px;margin-top:2px;border-radius:var(--r-hap);background:var(--dolgu);box-shadow:inset 0 0 0 .5px var(--kenar-ince);overflow:hidden',
        }, h('i', {
          style: `display:block;height:100%;width:${tamamMi ? 100 : turYuzde}%;border-radius:var(--r-hap);background:${tamamMi ? 'var(--yesil)' : hataMi ? 'var(--kirmizi)' : 'var(--claude)'};transition:width var(--t-yavas) var(--egri-akis)`,
        })),
        !g && h('p', cevir('swEmptyArena'))));

    const stilId = stil().id;
    if (kazanBellek.size > 64) kazanBellek.clear();
    const kazanOrani = (u) => {
      if (!g) return null;
      if (u.durum === 'tamam' || u.hedefTamam) return 1;
      const sinir = g.ayar?.turSiniri > 0 ? g.ayar.turSiniri : 0;
      if (u.durum === 'calisiyor') return sinir ? Math.max(0.34, Math.min(0.92, g.tur / sinir)) : 0.56;
      if (g.tur > 0) return sinir ? Math.max(0.18, Math.min(0.88, (g.tur - 0.4) / sinir)) : 0.26;
      return null;
    };

    const kartlar = gosterUyeler.map((u) => {
      const kAnahtar = `${stilId}\0${g ? g.id : 'kur'}\0${u.id}`;
      let kz = kazanBellek.get(kAnahtar);
      if (!kz) { kz = stilKazan(u.motor); kazanBellek.set(kAnahtar, kz); }
      kz.motor(u.motor, [u.motor]);
      kz.doldur(kazanOrani(u));
      const sec = g && suzUye === u.id;
      const bagHedef = g && seciliBag?.includes(u.id);
      const dokSayi = u.dokunulan?.length || 0;
      const dokEl = dokSayi > 0 && h('small.surudok', cevir('swTouched', { n: dokSayi }));
      if (g && dokEl) {
        const dAnahtar = `${g.id}\0${u.id}`;
        const oncekiDok = dokSayac.get(dAnahtar);
        dokSayac.set(dAnahtar, dokSayi);
        if (oncekiDok != null && oncekiDok !== dokSayi) {
          sayiSay(dokEl, dokSayi, { baslangic: oncekiDok, sure: 380, animasyon: true, bicim: (n) => cevir('swTouched', { n: Math.round(n) }) });
        }
      }
      const kart = h('div.suruajan.hub' + (u.durum === 'calisiyor' ? '.calisiyor' : u.durum === 'tamam' ? '.tamam' : u.durum === 'hata' ? '.hata' : '') + (sec ? '.secili' : '') + (bagHedef ? '.hedef' : ''),
        {
          'data-motor': u.motor,
          onpointerenter: () => g && uyeVurgula(u.id),
          onpointerleave: vurguTemizle,
          onfocusin: () => g && uyeVurgula(u.id),
          onfocusout: vurguTemizle,
        },
        h('button.suruajantik', {
          type: 'button',
          'aria-pressed': String(!!sec),
          'aria-label': `${u.ad}, ${uyeDurumMetni(u)}`,
          onclick: () => {
            if (!g) return;
            const ayniTekSecim = suzUye === u.id && !seciliBag;
            seciliBag = null;
            suzUye = ayniTekSecim ? null : u.id;
            if (sekme === 'gecmis') sekme = g.etkilesimler?.length ? 'etkilesim' : 'akis';
            simdiCiz(true);
            if (suzUye) panel.scrollTop = 0;
          },
        },
          h('div.top', kz),
          stil().gezgin && gezginYap(u.durum === 'calisiyor' ? 'yaz' : 'bekliyor', u.motor),
          h('span', { style: 'display:inline-flex;align-items:center;justify-content:center;gap:5px;max-width:100%' },
            g && ['calisiyor', 'tamam', 'hata'].includes(u.durum) && durumNokta(durumNoktaHal(u.durum)),
            h('b', u.ad),
            u.durum === 'calisiyor' && spektrumDalga()),
          u.rol && (kisaRolMetni(u.rol) || u.rol) !== u.ad && h('span.sururol', { title: u.rol }, kisaRolMetni(u.rol) || u.rol),
          h('span.surumotor', motorIkon(u.motor), motorAdi(u.motor)),
          u.model && h('span.surumodel', { title: u.model }, modelEtiketi(u.motor, u.model)),
          h('div.huby', uyeDurumMetni(u)),
          dokEl),
        g && h('button.ikd.surudetay', {
          type: 'button',
          title: cevir('dtOpen'),
          'aria-label': cevir('dtOpen'),
          onclick: (e) => {
            e.stopPropagation();
            seciliGorevIdAyarla(g.id);
            gorunumKaydet(g, { donusOdakUye: u.id });
            ctx.detay(u.alan, { kaynak: 'suru', gorevId: g.id });
          },
        }, ikon('dagit')),
        g && g.durum !== 'tamam' && g.uyeler.length > 1 && h('button.ikd.suruayril', {
          type: 'button',
          title: cevir('swRemoveAgent'),
          'aria-label': cevir('swRemoveAgent'),
          onclick: dene(async (e) => {
            e.stopPropagation();
            const r = await api('suru-uye-cikar', { id: g.id, uyeId: u.id });
            if (suzUye === u.id) suzUye = null;
            if (seciliBag?.includes(u.id)) seciliBag = null;
            suruOlay({ e: 'durum', gorev: r.gorev, aktifId: durum.aktifId });
          }),
        }, ikon('carpi')));
      kart.dataset.motor = u.motor;
      kart.dataset.uyeId = u.id;
      return kart;
    });

    const ekleKart = (!g || (g.durum !== 'tamam' && g.uyeler.length < MAX_UYE)) && ctx.ajanlar().length > 0 && h('button.suruajan.suruajanekle', {
      type: 'button',
      onclick: () => {
        if (!g) {
          const a = sonrakiAjan(seciliUyeler.map((x) => x.alan));
          if (!a || seciliUyeler.length >= MAX_UYE) return;
          seciliUyeler.push({ uid: `u-${++uidSayac}`, alan: a.id, motor: 'claude', model: '', rol: '' });
          simdiCiz(true);
          return;
        }
        ekleAcik = true;
        ekleTaslak.alan = sonrakiAjan(g.uyeler.map((x) => x.alan))?.id || '';
        simdiCiz(true);
        panel.querySelector('.suruekleform input')?.focus();
      },
    }, ikon('arti'), h('span', cevir('swAddWorker')));

    const kartKutu = h('div.suruajanlar', {
      onkeydown: (e) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        const dugmeler = [...kartKutu.querySelectorAll('.suruajantik, .suruajanekle')];
        const idx = dugmeler.indexOf(e.target);
        if (idx < 0 || dugmeler.length < 2) return;
        e.preventDefault();
        const yeni = e.key === 'Home' ? 0 : e.key === 'End' ? dugmeler.length - 1 : (idx + (e.key === 'ArrowRight' ? 1 : -1) + dugmeler.length) % dugmeler.length;
        dugmeler[yeni]?.focus({ preventScroll: true });
      },
    }, kartlar, ekleKart);
    const yeniImza = `${g ? g.id : 'kurulum'}:${gosterUyeler.map((u) => u.id).join(',')}`;
    if (yeniImza !== sonArenaImza) {
      sonArenaImza = yeniImza;
      kademeVer(kartKutu, '.suruajan', { adim: 34, maks: 280 });
    }
    const izgaraEl = h('div.suruizgara', merkez, kartKutu);
    if (gozlenenIzgara && gozlenenIzgara !== izgaraEl) boyut.unobserve(gozlenenIzgara);
    gozlenenIzgara = izgaraEl;
    boyut.observe(izgaraEl);
    doldur(arena, izgaraEl);
    arena.scrollTop = kay;
    if (arenaOdak) {
      if (arenaOdak.tur === 'ekle') arena.querySelector('.suruajanekle')?.focus({ preventScroll: true });
      else if (arenaOdak.tur === 'kart') arena.querySelector(`.suruajan[data-uye-id="${escSec(arenaOdak.id)}"] ${arenaOdak.alt}`)?.focus({ preventScroll: true });
      else if (arenaOdak.tur === 'rozet') bekleyenRozetOdak = arenaOdak.bag;
    } else if (g && sonGorunum.donusOdakUye && sonGorunum.gorevId === g.id) {
      const donusHedef = arena.querySelector(`.suruajan[data-uye-id="${escSec(sonGorunum.donusOdakUye)}"] .surudetay`);
      if (donusHedef) {
        sonGorunum.donusOdakUye = null;
        oturumGorunumYaz(sonGorunum);
        donusHedef.focus({ preventScroll: true });
      }
    }
    ipler();
  }

  function kurulumCiz() {
    const ajanlar = ctx.ajanlar();
    const motorlar = kuruluMotorlar();
    let basliyor = false;
    const baslat = dene(async () => {
      if (basliyor) return;
      const hedef = hedefTaslak.trim();
      if (!hedef) { hedefAlan.focus(); return tost(cevir('errSwarmGoal')); }
      if (!seciliUyeler.length) return tost(cevir('errSwarmAgents'));
      basliyor = true;
      baslaDugme.disabled = true;
      try {
        const r = await api('suru-basla', {
          hedef,
          uyeler: seciliUyeler.map((u) => ({ alan: u.alan, motor: u.motor, ...(u.model ? { model: u.model } : {}), rol: u.rol })),
          ayar: { mod, calisma, turSiniri: Number(turSiniri), bekleme: Number(bekleme), dal, kisa },
        });
        kurulumAcik = false;
        seciliGorevIdAyarla(r.gorev.id);
        suzUye = null;
        seciliBag = null;
        sekme = 'akis';
        hedefTaslak = '';
        suruOlay({ e: 'durum', gorev: r.gorev, aktifId: r.gorev.id });
      } finally {
        basliyor = false;
        baslaDugme.disabled = false;
      }
    });
    const hedefAlan = h('textarea.suruhedef', {
      placeholder: cevir('swGoalPlaceholder'),
      'aria-label': cevir('swGoal'),
      value: hedefTaslak,
      oninput: (e) => {
        hedefTaslak = e.target.value;
        const bas = arena.querySelector('.kizilmetin h2');
        if (bas) { bas.textContent = hedefTaslak.trim() || cevir('swarm'); ipler(); }
      },
      onkeydown: (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); baslat(); }
      },
    });
    const baslaDugme = h('button.dugme.ana.surubasla', { type: 'button', onclick: baslat }, ikon('hedef'), cevir('swStart'));

    return h('div.suruform',
      h('div.suruformbas',
        h('h3', cevir('swConfig')),
        durum.gorevler.length > 0 && h('button.dugme', {
          type: 'button',
          onclick: () => {
            kurulumAcik = false;
            simdiCiz(true);
            panel.querySelector('[data-panel-odak="ust-yeni"]')?.focus({ preventScroll: true });
          },
        }, cevir('cancel'))),
      h('label.surulabel', cevir('swGoal'), hedefAlan),
      h('div.suruuyebas',
        (() => {
          const adetEl = h('span.rb-sayac', String(seciliUyeler.length));
          if (sonUyeSayi !== seciliUyeler.length) {
            sayiSay(adetEl, seciliUyeler.length, { baslangic: sonUyeSayi, sure: 320, animasyon: true });
            sonUyeSayi = seciliUyeler.length;
          }
          return h('span', `${cevir('swSelectAgents')} (`, adetEl, ')');
        })(),
        ajanlar.length > 0 && h('div.surusayac',
          h('button.suruekle', {
            type: 'button',
            disabled: seciliUyeler.length <= 1,
            'aria-label': cevir('swRemoveAgent'),
            onclick: () => { if (seciliUyeler.length > 1) { seciliUyeler.pop(); simdiCiz(true); } },
          }, '−'),
          h('button.suruekle', {
            type: 'button',
            disabled: seciliUyeler.length >= MAX_UYE,
            onclick: () => {
              const a = sonrakiAjan(seciliUyeler.map((x) => x.alan));
              if (!a || seciliUyeler.length >= MAX_UYE) return;
              seciliUyeler.push({ uid: `u-${++uidSayac}`, alan: a.id, motor: 'claude', model: '', rol: '' });
              simdiCiz(true);
            },
          }, ikon('arti'), cevir('swAddWorker')))),
      ajanlar.some((a) => !seciliUyeler.some((u) => u.alan === a.id)) && h('div.suruhizli',
        ajanlar.filter((a) => !seciliUyeler.some((u) => u.alan === a.id)).map((a) => h('button', {
          type: 'button',
          onclick: () => {
            if (seciliUyeler.length >= MAX_UYE) return;
            seciliUyeler.push({ uid: `u-${++uidSayac}`, alan: a.id, motor: 'claude', model: '', rol: '' });
            simdiCiz(true);
          },
        }, ikon('arti'), a.ad))),
      h('div.suruuyeler',
        seciliUyeler.map((u) => {
          const mlist = motorModelleri(u.motor);
          return h('div.suruuyesat',
            h('div.suruuyeust',
              h('select', {
                'aria-label': cevir('whichAgent'),
                onchange: (e) => { u.alan = e.target.value; simdiCiz(); },
              }, ajanlar.map((a) => h('option', { value: a.id, selected: a.id === u.alan }, a.ad))),
              motorlar.length > 1 && h('select', {
                'aria-label': cevir('chooseEngine'),
                onchange: (e) => { u.motor = e.target.value; u.model = ''; simdiCiz(true); },
              }, motorlar.map((m) => h('option', { value: m.id, selected: m.id === u.motor }, m.ad))),
              seciliUyeler.length > 1 && h('button.ikd', {
                type: 'button',
                title: cevir('close'),
                'aria-label': cevir('close'),
                onclick: () => { seciliUyeler = seciliUyeler.filter((x) => x.uid !== u.uid); simdiCiz(); },
              }, ikon('carpi'))),
            mlist.length > 0 && h('select.surumodelsec', {
              'aria-label': cevir('chooseModel'),
              onchange: (e) => { u.model = e.target.value; simdiCiz(); },
            }, [h('option', { value: '', selected: !u.model }, cevir('swModelDefault')), ...mlist.map((m) => h('option', { value: m.id, selected: m.id === u.model }, m.ad))]),
            h('input.sururolgiris', {
              type: 'text',
              value: u.rol,
              placeholder: cevir('swRolePlaceholder'),
              'aria-label': cevir('swRolePlaceholder'),
              oninput: (e) => { u.rol = e.target.value; },
            }));
        }),
        !ajanlar.length && bosDurum({
          ik: 'klasor',
          baslik: cevir('swSelectAgents'),
          acikla: cevir('errSwarmAgents'),
          islem: h('button.dugme', { type: 'button', onclick: () => ctx.yeniDosya() }, ikon('arti'), cevir('newFile')),
        })),
      h('div.suruayar',
        h('label', cevir('swMode'),
          h('select', { onchange: (e) => { calisma = e.target.value; } },
            [['paralel', cevir('swParallel')], ['sirali', cevir('swSequential')]].map(([v, t]) => h('option', { value: v, selected: v === calisma }, t)))),
        h('label', cevir('swRounds'),
          h('select', { onchange: (e) => { turSiniri = Number(e.target.value); } },
            [[3, '3'], [5, '5'], [10, '10'], [0, cevir('swContinuous')]].map(([v, t]) => h('option', { value: String(v), selected: v === turSiniri }, t)))),
        h('label', cevir('permission'),
          h('select', { onchange: (e) => { mod = e.target.value; } },
            [['duzenle', cevir('swPermEdits')], ['komut', cevir('swPermCommands')], ['oku', cevir('swPermRead')]].map(([v, t]) => h('option', { value: v, selected: v === mod }, t)))),
        h('label', cevir('swCooldown'),
          h('select', { onchange: (e) => { bekleme = Number(e.target.value); } },
            [[0, '0 s'], [5, '5 s'], [15, '15 s'], [30, '30 s']].map(([v, t]) => h('option', { value: String(v), selected: v === bekleme }, t))))),
      h('label.suruonay', h('input', { type: 'checkbox', checked: dal, onchange: (e) => { dal = e.target.checked; } }), h('span', cevir('swBranch'))),
      h('label.suruonay', h('input', { type: 'checkbox', checked: kisa, onchange: (e) => { kisa = e.target.checked; } }), h('span', cevir('shortModeHint'))),
      baslaDugme);
  }

  function uyeBagla(el, uyeId) {
    if (!el || !uyeId) return el;
    el.addEventListener('pointerenter', () => uyeVurgula(uyeId));
    el.addEventListener('pointerleave', vurguTemizle);
    el.addEventListener('focusin', () => uyeVurgula(uyeId));
    el.addEventListener('focusout', vurguTemizle);
    return el;
  }

  function bitmisAkisOzetiCiz(g) {
    const tamamMi = g.durum === 'tamam';
    const hataMi = g.durum === 'hata' || (g.durum === 'duraklatildi' && g.duraklamaNedeni === 'hata');
    const noktaHal = tamamMi ? 'tamam' : hataMi ? 'hata' : g.durum === 'duraklatildi' ? 'bekliyor' : 'bosta';
    const ilgiliUyeler = (g.uyeler || []).filter((u) => uyeFiltreyeUygun(u.id));
    const ilgiliPano = (g.pano || []).filter((p) => {
      const uid = panoUyeIdBul(g, p);
      return uid ? uyeFiltreyeUygun(uid) : (!suzUye && !seciliBag);
    });
    const enSonTur = Math.max(
      g.tur || 0,
      ...ilgiliPano.map((p) => p?.tur || 0),
      ...ilgiliUyeler.map((u) => u?.turSayisi || 0),
    );
    const turEtiketi = g.tur > 0
      ? turMetni(g)
      : (g.ayar?.turSiniri > 0 && enSonTur > 0
        ? cevir('swRoundOf', { n: enSonTur, max: g.ayar.turSiniri })
        : cevir('swRound', { n: enSonTur }));

    const gorulenDosya = new Set();
    const dokunulanlar = [];
    const dosyaKaydet = (uyeId, yol) => {
      if (!yol) return;
      const d = dosyaCoz(yol);
      const anahtar = d ? d.yol : kisaDosyaYolu(g, uyeId, yol);
      if (gorulenDosya.has(anahtar)) return;
      gorulenDosya.add(anahtar);
      dokunulanlar.push({ uyeId, yol: String(yol) });
    };
    for (const u of ilgiliUyeler) {
      for (const yol of u.dokunulan || []) dosyaKaydet(u.id, yol);
    }
    for (const p of ilgiliPano) {
      const uid = panoUyeIdBul(g, p);
      for (const yol of p.dosyalar || []) dosyaKaydet(uid, yol);
    }
    for (const e of g.etkilesimler || []) {
      if (e?.kaynakId && uyeFiltreyeUygun(e.kaynakId)) {
        for (const yol of e.dosyalar || []) dosyaKaydet(e.kaynakId, yol);
      }
    }

    const sonPanoHarita = new Map();
    for (const p of ilgiliPano) {
      const anahtar = panoUyeIdBul(g, p) || p.ad || '';
      const mevcut = sonPanoHarita.get(anahtar);
      if (!mevcut || (p.tur || 0) >= (mevcut.tur || 0)) sonPanoHarita.set(anahtar, p);
    }
    const sonSonuclar = [];
    if (sonPanoHarita.size) {
      for (const p of sonPanoHarita.values()) {
        const temiz = temizEtkilesimMetni(p.ozet) || String(p.ozet || '').trim();
        if (!temiz) continue;
        const uid = panoUyeIdBul(g, p);
        sonSonuclar.push({
          uyeId: uid,
          motor: p.motor || g.uyeler?.find((u) => u.id === uid)?.motor || 'claude',
          baslik: uid ? uyeKisaAd(g, uid, p.ad) : (p.ad || ''),
          tamAd: uid ? uyeAdiBul(g, uid, p.ad) : (p.ad || ''),
          tur: p.tur || 0,
          hedefTamam: Boolean(p.hedefTamam),
          hata: Boolean(p.hata),
          metin: temiz,
          dosyalar: tekilDosyalar(p.dosyalar),
        });
      }
    } else {
      for (const u of ilgiliUyeler) {
        const temiz = temizEtkilesimMetni(u.sonMetin) || String(u.sonMetin || '').trim();
        if (!temiz) continue;
        sonSonuclar.push({
          uyeId: u.id,
          motor: u.motor,
          baslik: uyeKisaAd(g, u.id, u.ad),
          tamAd: uyeAdiBul(g, u.id, u.ad),
          tur: u.turSayisi || g.tur || 0,
          hedefTamam: Boolean(u.hedefTamam || u.durum === 'tamam'),
          hata: u.durum === 'hata',
          metin: temiz,
          dosyalar: tekilDosyalar(u.dokunulan),
        });
      }
    }

    const bitisZaman = g.bitis || g.guncelleme || 0;
    const ozetKart = h('div.suruog' + (hataMi ? '.hata' : tamamMi ? '.tamam' : ''),
      h('div.suruogbas', { style: 'flex-wrap:wrap;row-gap:4px' },
        durumNokta(noktaHal),
        h('b', durumMetni(g)),
        turEtiketi && h('span.surubagtur.rb-sayac', turEtiketi),
        h('span.surudok.rb-sayac', cevir('swTouched', { n: dokunulanlar.length })),
        bitisZaman > 0 && h('time', tarih(bitisZaman))),
      g.hedef && h('p', sonSonuclar.length ? kisaMetin(g.hedef, 180) : g.hedef),
      !sonSonuclar.length && ilgiliUyeler.length > 0 && h('div.suruhizli', { style: 'margin-top:6px' },
        ilgiliUyeler.map((u) => {
          const sec = suzUye === u.id && !seciliBag;
          return uyeBagla(h('button', {
            type: 'button',
            title: uyeAdiBul(g, u.id, u.ad),
            'aria-pressed': String(sec),
            onclick: () => {
              seciliBag = null;
              suzUye = sec ? null : u.id;
              simdiCiz(true);
            },
          }, motorIkon(u.motor), `${uyeKisaAd(g, u.id, u.ad)} · ${uyeDurumMetni(u)}`), u.id);
        })),
      dokunulanlar.length > 0 && h('div.surudosyalar',
        dokunulanlar.map(({ uyeId, yol }) => dosyaEtiketiCiz(g, uyeId, yol))));

    const sonucKartlari = sonSonuclar.map((s, idx) => {
      const kartAnahtar = `bitis:${g.id}:${s.uyeId || idx}`;
      const uzunMu = s.metin.length > 220;
      const acikMi = uzunMu && acikOzetler.has(kartAnahtar);
      const gorunen = uzunMu && !acikMi ? kisaMetin(s.metin, 220) : s.metin;
      return uyeBagla(h('div.suruog' + (s.hata ? '.hata' : s.hedefTamam ? '.tamam' : ''),
        h('div.suruogbas', { style: 'flex-wrap:wrap;row-gap:4px' },
          h('span.surumotor', motorIkon(s.motor)),
          h('b', { title: s.tamAd }, s.baslik),
          s.tur > 0 && h('span.surubagtur', cevir('swRound', { n: s.tur })),
          s.hedefTamam && h('span.surutik', cevir('swAgentDone')),
          s.hata && hataRozeti()),
        h('p',
          gorunen,
          uzunMu && [' ', h('button.surudosya', {
            type: 'button',
            'data-panel-odak': `ozet:${kartAnahtar}`,
            'aria-expanded': String(acikMi),
            onclick: (e) => {
              e.stopPropagation();
              if (acikMi) acikOzetler.delete(kartAnahtar);
              else acikOzetler.add(kartAnahtar);
              simdiCiz(true);
            },
          }, acikMi ? cevir('showLess') : '…')]),
        s.dosyalar.length > 0 && sonSonuclar.length > 1 && h('div.surudosyalar',
          s.dosyalar.map((yol) => dosyaEtiketiCiz(g, s.uyeId, yol)))), s.uyeId);
    });

    return [ozetKart, ...sonucKartlari];
  }

  function akisCiz(g) {
    const hamListe = (g.akis || []).filter((x) => (x.t === 'tur' ? true : (!x.uyeId || uyeFiltreyeUygun(x.uyeId))));
    const temizListe = [];
    for (let i = 0; i < hamListe.length; i++) {
      const x = hamListe[i];
      if (x.t === 'tur') {
        let doluTur = false;
        for (let j = i + 1; j < hamListe.length && hamListe[j].t !== 'tur'; j++) {
          doluTur = true;
          break;
        }
        if (!doluTur && (suzUye || seciliBag || (g.durum && g.durum !== 'calisiyor'))) continue;
      }
      temizListe.push(x);
    }
    const l = temizListe.reverse();
    const anlamliAkis = l.some((x) => x.t !== 'tur');
    const canliMetin = (g.uyeler || []).filter((u) => u.durum === 'calisiyor' && u.sonMetin && uyeFiltreyeUygun(u.id));
    const bittiOzetGoster = !anlamliAkis && !canliMetin.length && g.durum && g.durum !== 'calisiyor' && g.durum !== 'hazir';
    const ustId = l[0]?.id ?? null;
    const sekmeImza = `${g.id}:akis:${suzUye || ''}:${seciliBag ? bagAnahtar(seciliBag[0], seciliBag[1]) : ''}`;
    const sekmeDegisti = sonSekmeImza !== sekmeImza;
    const yeniGeldi = !sekmeDegisti && ustId != null && ustId !== sonAkisUstId;
    sonSekmeImza = sekmeImza;
    sonAkisUstId = ustId;
    const konusanAdi = (x) => (x.uyeId ? uyeKisaAd(g, x.uyeId, x.ad) : (x.ad || ''));
    const kutu = h('div.suruakis',
      filtreTemizleCipi(g),
      canliMetin.map((u) => {
        const el = uyeBagla(h('div.suruog.canli',
          h('div.suruogbas', motorIkon(u.motor), h('b', { title: uyeAdiBul(g, u.id, u.ad) }, uyeKisaAd(g, u.id, u.ad)), h('span', { style: 'margin-left:auto;display:inline-flex;align-items:center;gap:6px;color:var(--ikinci);font-size:11.5px' }, spektrumDalga(), cevir('workingDots'))),
          h('div.o.md', { html: md(u.sonMetin.slice(-1500), bagBul) })), u.id);
        el.dataset.uyeId = u.id;
        return el;
      }),
      !bittiOzetGoster && l.length ? l.map((x) => {
        if (x.t === 'tur') return h('div.surutur', h('span', x.metin));
        if (x.t === 'yon') return h('div.suruog.yon', h('div.suruogbas', ikon('gonder'), h('b', cevir('swSteerSend')), h('time', saat(x.zaman))), h('p', x.metin));
        if (x.t === 'uyeEkle') return uyeBagla(h('div.suruog.arac', ikon('arti'), h('span', x.metin), h('time', saat(x.zaman))), x.uyeId);
        if (x.t === 'uyeCikar') return h('div.suruog.arac', ikon('carpi'), h('span', x.metin), h('time', saat(x.zaman)));
        if (x.t === 'devir') return uyeBagla(h('div.suruog.yon', h('div.suruogbas', ikon('simsek'), h('b', konusanAdi(x)), h('time', saat(x.zaman))), h('p', x.metin)), x.uyeId);
        if (x.t === 'dal') return uyeBagla(h('div.suruog.arac', ikon('dal'), h('span', x.metin)), x.uyeId);
        if (x.t === 'hata') return uyeBagla(h('div.suruog.hata', h('div.suruogbas', h('b', konusanAdi(x)), h('time', saat(x.zaman))), h('p', x.metin)), x.uyeId);
        if (x.t === 'arac') {
          const dosyaVar = x.yol && dosyaCoz(x.yol);
          return uyeBagla(h('div.suruog.arac', h('time', saat(x.zaman)), h('b', konusanAdi(x)), ' ',
            dosyaVar ? h('button.surudosya', {
              type: 'button',
              title: dosyaVar.rel,
              onclick: () => { seciliGorevIdAyarla(g.id); gorunumKaydet(g); ctx.ac(dosyaVar.yol); },
            }, x.ne || dosyaVar.rel) : h('span', x.arac + (x.ne ? ': ' + x.ne : ''))), x.uyeId);
        }
        return uyeBagla(h('div.suruog.metin' + (x.hedefTamam ? '.tamam' : ''),
          h('div.suruogbas', h('b', { title: x.uyeId ? uyeAdiBul(g, x.uyeId, x.ad) : null }, konusanAdi(x)), x.hedefTamam && h('span.surutik', cevir('swAgentDone')), h('time', saat(x.zaman))),
          h('div.o.md', { html: md(x.metin || '', bagBul) })), x.uyeId);
      }) : !canliMetin.length && (bittiOzetGoster
        ? bitmisAkisOzetiCiz(g)
        : bosDurum({
          ik: 'hedef',
          baslik: cevir('swTabFeed'),
          acikla: cevir('swEmptyFeed'),
          islem: (suzUye || seciliBag)
            ? h('button.dugme', { type: 'button', onclick: () => { suzUye = null; seciliBag = null; simdiCiz(true); } }, cevir('swAllMembers'))
            : ['calisiyor', 'duraklatildi'].includes(g.durum)
              ? h('button.dugme', { type: 'button', onclick: () => panel.querySelector('.suruyon input')?.focus() }, ikon('gonder'), cevir('swSteerSend'))
              : !durum.aktifId && h('button.dugme.ana', { type: 'button', onclick: dene(() => api('suru-devam', { id: g.id })) }, ikon('oynat'), cevir('swResume')),
        })));
    if (sekmeDegisti) kademeVer(kutu, ':scope > .suruog, :scope > .surutur', { adim: 24, maks: 220 });
    else if (yeniGeldi) kademeVer(kutu, ':scope > .suruog:not(.canli):first-of-type', { adim: 0, maks: 0 });
    return kutu;
  }

  function panoUyeIdBul(g, p) {
    return p.uyeId
      || g.uyeler?.find((u) => u.ad === p.ad && (!p.rol || u.rol === p.rol))?.id
      || g.uyeler?.find((u) => u.ad === p.ad)?.id
      || null;
  }

  function panoCiz(g) {
    const tum = [...(g.pano || [])].reverse();
    const l = tum.filter((p) => {
      if (!suzUye && !seciliBag) return true;
      const pUyeId = panoUyeIdBul(g, p);
      return pUyeId ? uyeFiltreyeUygun(pUyeId) : false;
    });
    const sekmeImza = `${g.id}:pano:${suzUye || ''}:${seciliBag ? bagAnahtar(seciliBag[0], seciliBag[1]) : ''}`;
    const sekmeDegisti = sonSekmeImza !== sekmeImza;
    const yeniGeldi = !sekmeDegisti && tum.length > sonPanoSayi;
    sonSekmeImza = sekmeImza;
    sonPanoSayi = tum.length;
    const suzCip = filtreTemizleCipi(g);
    if (!l.length) {
      const bos = bosDurum({
        ik: 'kitap',
        baslik: cevir('swTabBoard'),
        acikla: cevir('swEmptyBoard'),
        islem: (suzUye || seciliBag)
          ? h('button.dugme', { type: 'button', onclick: () => { suzUye = null; seciliBag = null; simdiCiz(true); } }, cevir('swAllMembers'))
          : g.durum === 'calisiyor'
            ? h('button.dugme', { type: 'button', onclick: () => { sekme = 'akis'; simdiCiz(true); } }, ikon('hedef'), cevir('swTabFeed'))
            : !durum.aktifId && h('button.dugme.ana', { type: 'button', onclick: dene(() => api('suru-devam', { id: g.id })) }, ikon('oynat'), cevir('swResume')),
      });
      return suzCip ? h('div.surupano', suzCip, bos) : bos;
    }
    const farkliTurSayisi = new Set(l.map((p) => p.tur).filter((t) => t > 0)).size;
    let sonTur = null;
    const ogeler = [];
    l.forEach((p, idx) => {
      if (farkliTurSayisi > 1 && p.tur > 0 && p.tur !== sonTur) {
        sonTur = p.tur;
        ogeler.push(h('div.surutur', h('span', cevir('swRound', { n: p.tur }))));
      }
      const pUyeId = panoUyeIdBul(g, p);
      const kr = kisaRolMetni(p.rol);
      const dosyalar = tekilDosyalar(p.dosyalar);
      const temiz = temizEtkilesimMetni(p.ozet) || p.ozet || '';
      const kartAnahtar = `pano:${pUyeId || p.ad || ''}:${p.tur || 0}:${p.zaman || idx}`;
      const uzunMu = temiz.length > 210;
      const acikMi = uzunMu && acikOzetler.has(kartAnahtar);
      const gorunenOzet = uzunMu && !acikMi ? kisaMetin(temiz, 210) : temiz;
      const kartSeciliMi = Boolean(pUyeId && suzUye === pUyeId && !seciliBag);
      const uyeSuzDegistir = () => {
        if (!pUyeId) return;
        seciliBag = null;
        suzUye = kartSeciliMi ? null : pUyeId;
        simdiCiz(true);
      };
      ogeler.push(uyeBagla(h('article.surupanokart' + (p.hata ? '.hata' : p.hedefTamam ? '.tamam' : ''),
        pUyeId ? {
          tabIndex: 0,
          'data-panel-odak': kartAnahtar,
          'aria-pressed': String(kartSeciliMi),
          style: 'cursor:pointer',
          onkeydown: (e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              uyeSuzDegistir();
            }
          },
          onclick: (e) => {
            if (e.target.closest?.('button')) return;
            uyeSuzDegistir();
          },
        } : null,
        h('div.suruogbas',
          motorIkon(p.motor),
          h('b', { title: pUyeId ? uyeAdiBul(g, pUyeId, p.ad) : (p.rol ? `${p.ad} (${p.rol})` : p.ad) }, pUyeId ? uyeKisaAd(g, pUyeId, p.ad) : `${p.ad}${kr ? ' · ' + kr : ''}`),
          p.model && h('span.surumodel', modelEtiketi(p.motor, p.model)),
          h('span.surubagtur', cevir('swRound', { n: p.tur })),
          p.hedefTamam && h('span.surutik', cevir('swAgentDone')),
          p.hata && hataRozeti(),
          h('time', saat(p.zaman))),
        gorunenOzet && h('p',
          gorunenOzet,
          uzunMu && [' ', h('button.surudosya', {
            type: 'button',
            'data-panel-odak': `ozet:${kartAnahtar}`,
            'aria-expanded': String(acikMi),
            onclick: (e) => {
              e.stopPropagation();
              if (acikMi) acikOzetler.delete(kartAnahtar);
              else acikOzetler.add(kartAnahtar);
              simdiCiz(true);
            },
          }, acikMi ? cevir('showLess') : '…')]),
        dosyalar.length > 0 && h('div.surudosyalar', dosyalar.map((yol) => dosyaEtiketiCiz(g, pUyeId, yol)))), pUyeId));
    });
    const kutu = h('div.surupano', {
      onkeydown: (e) => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
        if (!e.target.matches?.('article.surupanokart[tabindex]')) return;
        const kartlar = [...e.currentTarget.querySelectorAll(':scope > article.surupanokart[tabindex]')];
        const i = kartlar.indexOf(e.target);
        if (i < 0 || kartlar.length < 2) return;
        e.preventDefault();
        const yeni = e.key === 'Home' ? 0 : e.key === 'End' ? kartlar.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + kartlar.length) % kartlar.length;
        kartlar[yeni]?.focus();
      },
    }, suzCip, ogeler);
    if (sekmeDegisti) kademeVer(kutu, ':scope > .surupanokart, :scope > .surutur', { adim: 32, maks: 240 });
    else if (yeniGeldi) kademeVer(kutu, ':scope > .surupanokart:first-of-type', { adim: 0, maks: 0 });
    return kutu;
  }

  function gecmisCiz() {
    const sekmeDegisti = sonSekmeImza !== 'gecmis';
    sonSekmeImza = 'gecmis';
    if (!durum.gorevler.length) {
      return bosDurum({
        ik: 'gecmis',
        baslik: cevir('swTabHistory'),
        acikla: cevir('swEmptyHistory'),
        islem: h('button.dugme.ana', {
          type: 'button',
          onclick: () => {
            kurulumAcik = true;
            ekleAcik = false;
            suzUye = null;
            seciliBag = null;
            simdiCiz(true);
            panel.querySelector('.suruhedef')?.focus();
          },
        }, ikon('arti'), cevir('swNewMission')),
      });
    }
    const gecmisDurumHal = (g) => {
      if (g.durum === 'calisiyor') return 'calisiyor';
      if (g.durum === 'tamam') return 'tamam';
      if (g.durum === 'hata' || (g.durum === 'duraklatildi' && g.duraklamaNedeni === 'hata')) return 'hata';
      if (g.durum === 'duraklatildi') return 'bekliyor';
      return 'bosta';
    };
    const kutu = h('div.surugecmis', durum.gorevler.map((g) => {
      const seciliMi = seciliGorev()?.id === g.id;
      const motorlar = [...new Set((g.uyeler || []).map((u) => u.motor).filter(Boolean))];
      return h('div.surugecsat' + (seciliMi ? '.secili' : ''),
        h('button.surugecsec', {
          type: 'button',
          'aria-pressed': String(seciliMi),
          onclick: () => {
            seciliGorevIdAyarla(g.id);
            kurulumAcik = false;
            suzUye = null;
            seciliBag = null;
            sekme = g.etkilesimler?.length ? 'etkilesim' : 'akis';
            simdiCiz();
          },
        },
          h('span', { style: 'display:flex;align-items:center;gap:6px;min-width:0' },
            durumNokta(gecmisDurumHal(g)),
            g.durum === 'calisiyor' && spektrumDalga(),
            h('b', { style: 'min-width:0;flex:1' }, g.hedef)),
          h('small', { style: 'display:flex;align-items:center;gap:5px;flex-wrap:wrap' },
            motorlar.length > 0 && h('span', { style: 'display:inline-flex;align-items:center;gap:3px' }, motorlar.map((m) => motorIkon(m))),
            h('span', `${durumMetni(g)} · ${turMetni(g)} · ${tarih(g.guncelleme)}`))),
        durum.aktifId !== g.id && h('button.ikd.surugecsil', {
          type: 'button',
          title: cevir('swDeleteMission'),
          'aria-label': cevir('swDeleteMission'),
          onclick: dene(async () => {
            await api('suru-sil', { id: g.id });
            suruOlay({ e: 'sil', id: g.id });
            if (seciliId === g.id) { seciliGorevIdAyarla(null); suzUye = null; seciliBag = null; }
            simdiCiz();
          }),
        }, ikon('cop')));
    }));
    if (sekmeDegisti) kademeVer(kutu, '.surugecsat', { adim: 30, maks: 220 });
    return kutu;
  }

  function etkilesimCiz(g) {
    const tum = g?.etkilesimler || [];
    gorunumDogrula(g);

    // Pano kayıtlarını (kaynakId + tur) ile eşleştirerek her mesajda ne olduğunu (hedefTamam / hata) göster.
    const panoMap = new Map();
    for (const p of g?.pano || []) {
      const uid = panoUyeIdBul(g, p);
      if (uid && p.tur > 0) panoMap.set(`${uid}\0${p.tur}`, p);
    }

    // Benzersiz çiftleri son etkileşim zamanına göre sırala; katılımcı başına tekil mesaj sayısını hesapla.
    const ciftMap = new Map();
    for (const m of tum) {
      if (!m.kaynakId || !m.hedefId || m.kaynakId === m.hedefId) continue;
      const k = bagAnahtar(m.kaynakId, m.hedefId);
      const z = m.zaman || 0;
      const mevcut = ciftMap.get(k);
      if (!mevcut) ciftMap.set(k, { key: k, a: m.kaynakId, b: m.hedefId, sayi: 1, sonZaman: z });
      else {
        mevcut.sayi += 1;
        if (z > mevcut.sonZaman) mevcut.sonZaman = z;
      }
    }
    const ciftler = [...ciftMap.values()].sort((x, y) => y.sonZaman - x.sonZaman);

    const tumGruplar = etkilesimGrupla(tum);
    const uyeSayim = new Map();
    for (const gr of tumGruplar) {
      const katilan = new Set([gr.kaynakId, ...gr.hedefler.map((x) => x.id)]);
      for (const uid of katilan) uyeSayim.set(uid, (uyeSayim.get(uid) || 0) + 1);
    }
    const katilimcilar = (g?.uyeler || []).filter((u) => uyeSayim.has(u.id));

    const hamFiltreli = tum.filter((m) => {
      if (seciliBag) {
        return (m.kaynakId === seciliBag[0] && m.hedefId === seciliBag[1])
          || (m.kaynakId === seciliBag[1] && m.hedefId === seciliBag[0]);
      }
      if (suzUye) return m.kaynakId === suzUye || m.hedefId === suzUye;
      return true;
    });
    const filtrelenmis = (seciliBag ? hamFiltreli.map((m) => ({
      id: m.id,
      anahtar: m.id || `${m.tur || 0}\0${m.kaynakId}\0${m.hedefId}`,
      tur: m.tur || 0,
      zaman: m.zaman || 0,
      kaynakId: m.kaynakId,
      kaynakAd: m.kaynakAd || '',
      hedefler: [{ id: m.hedefId, ad: m.hedefAd || '' }],
      ozet: m.ozet || '',
      temizOzet: temizEtkilesimMetni(m.ozet),
      dosyalar: [...(m.dosyalar || [])],
    })) : etkilesimGrupla(hamFiltreli)).reverse();

    const sekmeImza = `${g?.id || ''}:etkilesim:${suzUye || ''}:${seciliBag ? bagAnahtar(seciliBag[0], seciliBag[1]) : ''}`;
    const sekmeDegisti = sonSekmeImza !== sekmeImza;
    sonSekmeImza = sekmeImza;
    sonBagImza = sekmeImza;

    // Filtre çubuğunu sade tut: ajan seçiliyse yalnız o ajanın çiftlerini göster;
    // büyük sürülerde ise sahnedeki MAX_GORUNEN_BAG disiplinini koru (seçili öğeyi her zaman dahil et).
    const ilgiliCiftler = suzUye
      ? ciftler.filter((c) => c.a === suzUye || c.b === suzUye)
      : ciftler;
    const gorunenCiftCipleri = ilgiliCiftler.slice(0, MAX_GORUNEN_BAG);
    if (seciliBag) {
      const seciliCift = ilgiliCiftler.find((c) => bagEslesir(seciliBag, c.a, c.b));
      if (seciliCift && !gorunenCiftCipleri.includes(seciliCift)) gorunenCiftCipleri.unshift(seciliCift);
    }
    const siraliKatilimcilar = [...katilimcilar].sort((a, b) => (uyeSayim.get(b.id) || 0) - (uyeSayim.get(a.id) || 0));
    const gorunenUyeCipleri = siraliKatilimcilar.slice(0, MAX_GORUNEN_BAG);
    if (suzUye) {
      const seciliKatilimci = siraliKatilimcilar.find((u) => u.id === suzUye);
      if (seciliKatilimci && !gorunenUyeCipleri.includes(seciliKatilimci)) gorunenUyeCipleri.unshift(seciliKatilimci);
    }

    const suzgecSatiri = (gorunenCiftCipleri.length > 1 || gorunenUyeCipleri.length > 2 || suzUye || seciliBag) && (() => {
      const kutu = h('div.suruhizli', {
        role: 'toolbar',
        'aria-label': cevir('swLinkTitle'),
        onkeydown: (e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          const dugmeler = [...e.currentTarget.querySelectorAll('button')];
          const i = dugmeler.indexOf(e.target);
          if (i < 0 || dugmeler.length < 2) return;
          e.preventDefault();
          const yeni = e.key === 'Home' ? 0 : e.key === 'End' ? dugmeler.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + dugmeler.length) % dugmeler.length;
          dugmeler.forEach((d, idx) => { d.tabIndex = idx === yeni ? 0 : -1; });
          dugmeler[yeni]?.focus({ preventScroll: true });
        },
      },
        (suzUye || seciliBag) && h('button.surusuzgec', {
          type: 'button',
          'data-panel-odak': 'suz-temizle',
          onclick: () => { suzUye = null; seciliBag = null; simdiCiz(true); },
        }, cevir('swAllMembers'), ikon('carpi')),
        katilimcilar.length > 2 && gorunenUyeCipleri.map((u) => {
          const aktif = suzUye === u.id && !seciliBag;
          return h('button', {
            type: 'button',
            'data-panel-odak': `suz-uye:${u.id}`,
            title: uyeAdiBul(g, u.id, u.ad),
            'aria-pressed': String(aktif),
            onpointerenter: () => uyeVurgula(u.id),
            onpointerleave: vurguTemizle,
            onfocus: () => uyeVurgula(u.id),
            onblur: vurguTemizle,
            onclick: () => {
              seciliBag = null;
              suzUye = aktif ? null : u.id;
              simdiCiz(true);
            },
          }, motorIkon(u.motor), `${uyeKisaAd(g, u.id, u.ad)} · ${uyeSayim.get(u.id)}`);
        }),
        gorunenCiftCipleri.map((c) => {
          const aktif = bagEslesir(seciliBag, c.a, c.b);
          const adA = uyeKisaAd(g, c.a);
          const adB = uyeKisaAd(g, c.b);
          return h('button', {
            type: 'button',
            'data-panel-odak': `suz-cift:${c.a}:${c.b}`,
            title: `${uyeAdiBul(g, c.a)} ↔ ${uyeAdiBul(g, c.b)}`,
            'aria-pressed': String(aktif),
            onpointerenter: () => bagVurgula(c.a, c.b),
            onpointerleave: vurguTemizle,
            onfocus: () => bagVurgula(c.a, c.b),
            onblur: vurguTemizle,
            onclick: () => {
              seciliBag = aktif ? null : [c.a, c.b];
              suzUye = null;
              simdiCiz(true);
            },
          }, `${adA} ↔ ${adB} · ${c.sayi}`);
        }));
      const cipler = [...kutu.querySelectorAll('button')];
      const aktifIdx = Math.max(0, cipler.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
      cipler.forEach((b, idx) => { b.tabIndex = idx === aktifIdx ? 0 : -1; });
      return kutu;
    })();

    const baslikMetni = seciliBag
      ? `${uyeKisaAd(g, seciliBag[0])} ↔ ${uyeKisaAd(g, seciliBag[1])}`
      : suzUye
        ? uyeKisaAd(g, suzUye)
        : cevir('swLinkTitle');
    const baslikOzet = h('div.suruogbas',
      ikon('bag'),
      h('b', {
        title: seciliBag
          ? `${uyeAdiBul(g, seciliBag[0])} ↔ ${uyeAdiBul(g, seciliBag[1])}`
          : suzUye ? uyeAdiBul(g, suzUye) : cevir('swLinkTitle'),
      }, baslikMetni),
      h('span.surubagtur', cevir('swLinkCount', { n: filtrelenmis.length })));

    const farkliTurSayisi = new Set(filtrelenmis.map((m) => m.tur).filter((t) => t > 0)).size;
    let sonGosterilenTur = null;
    const ogeler = [];
    filtrelenmis.forEach((m, idx) => {
      if (farkliTurSayisi > 1 && m.tur > 0 && m.tur !== sonGosterilenTur) {
        sonGosterilenTur = m.tur;
        ogeler.push(h('div.surutur', h('span', cevir('swRound', { n: m.tur }))));
      }
      const kimden = uyeKisaAd(g, m.kaynakId, m.kaynakAd);
      const aliciHedefler = m.hedefler || [];
      const tekHedef = aliciHedefler.length === 1 ? aliciHedefler[0] : null;
      const kimeAdlar = aliciHedefler.map((x) => uyeKisaAd(g, x.id, x.ad));
      const kime = kimeAdlar.length <= 2
        ? kimeAdlar.join(', ')
        : `${kimeAdlar[0]}, ${kimeAdlar[1]} +${kimeAdlar.length - 2}`;
      const tamYon = cevir('swLinkFromTo', {
        from: uyeAdiBul(g, m.kaynakId, m.kaynakAd),
        to: aliciHedefler.map((x) => uyeAdiBul(g, x.id, x.ad)).join(', '),
      });
      const panoKaydi = m.kaynakId && m.tur > 0 ? panoMap.get(`${m.kaynakId}\0${m.tur}`) : null;
      const tamamMi = Boolean(panoKaydi?.hedefTamam);
      const hataMi = Boolean(panoKaydi?.hata);
      const temiz = m.temizOzet ?? temizEtkilesimMetni(m.ozet);
      const kartAnahtar = m.id || `${m.tur || 0}:${m.kaynakId}:${idx}`;
      const uzunMu = temiz.length > 210;
      const acikMi = uzunMu && acikOzetler.has(kartAnahtar);
      const gorunenOzet = uzunMu && !acikMi ? kisaMetin(temiz, 210) : temiz;
      const dosyalar = tekilDosyalar(m.dosyalar);
      const kartSeciliMi = tekHedef
        ? bagEslesir(seciliBag, m.kaynakId, tekHedef.id)
        : (suzUye === m.kaynakId && !seciliBag);

      const kartSecimDegistir = () => {
        if (!m.kaynakId) return;
        if (tekHedef) {
          seciliBag = bagEslesir(seciliBag, m.kaynakId, tekHedef.id) ? null : [m.kaynakId, tekHedef.id];
          suzUye = null;
        } else {
          seciliBag = null;
          suzUye = suzUye === m.kaynakId ? null : m.kaynakId;
        }
        simdiCiz(true);
      };
      const hedefIdler = aliciHedefler.map((x) => x.id);
      const kaynakUye = g?.uyeler?.find((x) => x.id === m.kaynakId);

      ogeler.push(h('article.suruog' + (hataMi ? '.hata' : tamamMi ? '.tamam' : ''), {
        tabIndex: 0,
        'data-panel-odak': `kart:${kartAnahtar}`,
        'aria-pressed': String(kartSeciliMi),
        style: 'display:flex;flex-direction:column;gap:5px;cursor:pointer',
        onpointerenter: () => cokluBagVurgula(m.kaynakId, hedefIdler),
        onpointerleave: vurguTemizle,
        onfocusin: () => cokluBagVurgula(m.kaynakId, hedefIdler),
        onfocusout: vurguTemizle,
        onkeydown: (e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            kartSecimDegistir();
          }
        },
        onclick: (e) => {
          if (e.target.closest?.('button')) return;
          kartSecimDegistir();
        },
      },
        h('div.suruogbas', { style: 'flex-wrap:wrap;row-gap:4px;margin-bottom:0' },
          kaynakUye && motorIkon(kaynakUye.motor),
          h('b.surubagyon', { title: tamYon, style: 'color:var(--bag);font-size:12px' }, cevir('swLinkFromTo', { from: kimden, to: kime })),
          tamamMi && h('span.surutik', cevir('swAgentDone')),
          hataMi && hataRozeti(),
          m.tur > 0 && h('span.surubagtur', cevir('swRound', { n: m.tur })),
          m.zaman && h('time', saat(m.zaman))),
        aliciHedefler.length > 1 && h('div.suruhizli', aliciHedefler.map((hd) => {
          const hdUye = g?.uyeler?.find((x) => x.id === hd.id);
          return h('button', {
            type: 'button',
            'data-panel-odak': `hedef:${kartAnahtar}:${hd.id}`,
            title: cevir('swLinkFromTo', { from: uyeAdiBul(g, m.kaynakId, m.kaynakAd), to: uyeAdiBul(g, hd.id, hd.ad) }),
            onpointerenter: () => bagVurgula(m.kaynakId, hd.id),
            onpointerleave: () => cokluBagVurgula(m.kaynakId, hedefIdler),
            onfocus: () => bagVurgula(m.kaynakId, hd.id),
            onclick: (e) => {
              e.stopPropagation();
              seciliBag = [m.kaynakId, hd.id];
              suzUye = null;
              simdiCiz(true);
            },
          }, hdUye && motorIkon(hdUye.motor), `→ ${uyeKisaAd(g, hd.id, hd.ad)}`);
        })),
        gorunenOzet && h('p', { style: 'line-height:1.45' },
          gorunenOzet,
          uzunMu && [' ', h('button.surudosya', {
            type: 'button',
            'data-panel-odak': `ozet:${kartAnahtar}`,
            'aria-expanded': String(acikMi),
            onclick: (e) => {
              e.stopPropagation();
              if (acikMi) acikOzetler.delete(kartAnahtar);
              else acikOzetler.add(kartAnahtar);
              simdiCiz(true);
            },
          }, acikMi ? cevir('showLess') : '…')]),
        dosyalar.length > 0 && h('div.surudosyalar', { style: 'margin-top:1px' },
          dosyalar.map((yol) => dosyaEtiketiCiz(g, m.kaynakId, yol)))));
    });

    const listeEl = filtrelenmis.length
      ? h('div.surubagliste', {
        style: 'display:flex;flex-direction:column;gap:7px',
        onkeydown: (e) => {
          if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
          if (!e.target.matches?.('article.suruog[tabindex]')) return;
          const kartlar = [...e.currentTarget.querySelectorAll(':scope > article.suruog[tabindex]')];
          const i = kartlar.indexOf(e.target);
          if (i < 0 || kartlar.length < 2) return;
          e.preventDefault();
          const yeni = e.key === 'Home' ? 0 : e.key === 'End' ? kartlar.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + kartlar.length) % kartlar.length;
          kartlar[yeni]?.focus();
        },
      }, ogeler)
      : bosDurum({
        ik: 'bag',
        baslik: cevir('swLinkTitle'),
        acikla: cevir('swLinksEmpty'),
        islem: (suzUye || seciliBag)
          ? h('button.dugme', { type: 'button', onclick: () => { suzUye = null; seciliBag = null; simdiCiz(true); } }, cevir('swAllMembers'))
          : (g?.uyeler?.length || 0) < 2 && g?.durum !== 'tamam' && (g?.uyeler?.length || 0) < MAX_UYE && ctx.ajanlar().length > (g?.uyeler?.length || 0)
            ? h('button.dugme', {
              type: 'button',
              onclick: () => {
                ekleAcik = true;
                ekleTaslak.alan = sonrakiAjan(g.uyeler.map((x) => x.alan))?.id || '';
                simdiCiz(true);
                panel.querySelector('.suruekleform select, .suruekleform input')?.focus();
              },
            }, ikon('arti'), cevir('swAddWorker'))
            : (g?.pano?.length || 0) > 0
              ? h('button.dugme', { type: 'button', onclick: () => { sekme = 'pano'; simdiCiz(true); } }, ikon('kitap'), cevir('swTabBoard'))
              : h('button.dugme', { type: 'button', onclick: () => { sekme = 'akis'; simdiCiz(true); } }, ikon('hedef'), cevir('swTabFeed')),
      });

    if (filtrelenmis.length && sekmeDegisti) kademeVer(listeEl, '.suruog', { adim: 24, maks: 200 });
    return h('div.suruakis', baslikOzet, suzgecSatiri, listeEl);
  }

  function panelCiz() {
    const kay = panel.scrollTop;
    let panelOdak = null;
    if (panel.contains(document.activeElement)) {
      const ae = document.activeElement;
      if (ae.dataset?.panelOdak) panelOdak = ae.dataset.panelOdak;
      else if (sekmelerEl.contains(ae)) panelOdak = `sekme:${sekme}`;
    }
    const g = seciliGorev();
    const gosterKurulum = kurulumAcik || !g;

    const ust = h('div.suruust', { role: 'toolbar', 'aria-label': cevir('swarm') },
      g && !gosterKurulum && g.durum === 'calisiyor' && h('button.dugme', { type: 'button', onclick: dene(() => api('suru-duraklat', { id: g.id })) }, ikon('dur'), cevir('swPause')),
      g && !gosterKurulum && ['duraklatildi', 'durdu', 'hata', 'tamam'].includes(g.durum) && !durum.aktifId && h('button.dugme.ana', { type: 'button', onclick: dene(() => api('suru-devam', { id: g.id })) }, ikon('oynat'), cevir('swResume')),
      g && !gosterKurulum && g.durum === 'calisiyor' && h('button.dugme', { type: 'button', onclick: dene(() => api('suru-dur', { id: g.id })) }, cevir('swStop')),
      g && !gosterKurulum && g.durum !== 'tamam' && g.uyeler.length < MAX_UYE && h('button.dugme', {
        type: 'button',
        'data-panel-odak': 'ust-ekle',
        'aria-expanded': String(ekleAcik),
        onclick: () => {
          ekleAcik = !ekleAcik;
          if (ekleAcik) ekleTaslak.alan = sonrakiAjan(g.uyeler.map((x) => x.alan))?.id || '';
          simdiCiz(true);
          if (ekleAcik) panel.querySelector('.suruekleform select, .suruekleform input')?.focus();
        },
      }, ikon('arti'), cevir('swAddWorker')),
      !gosterKurulum && h('button.dugme', {
        type: 'button',
        'data-panel-odak': 'ust-yeni',
        onclick: () => {
          kurulumAcik = true;
          ekleAcik = false;
          suzUye = null;
          seciliBag = null;
          simdiCiz(true);
          panel.querySelector('.suruhedef')?.focus();
        },
      }, ikon('arti'), cevir('swNewMission')));

    const ajanlar = ctx.ajanlar();
    const motorlar = kuruluMotorlar();
    if (g && ekleAcik && (!ekleTaslak.alan || !ajanlar.some((a) => a.id === ekleTaslak.alan))) {
      ekleTaslak.alan = sonrakiAjan(g.uyeler.map((x) => x.alan))?.id || '';
    }
    const ekleModeller = motorModelleri(ekleTaslak.motor);
    const ekleForm = g && !gosterKurulum && ekleAcik && g.durum !== 'tamam' && h('form.suruekleform', {
      'aria-label': cevir('swAddWorker'),
      onsubmit: dene(async (e) => {
        e.preventDefault();
        if (!ekleTaslak.alan) return;
        const r = await api('suru-uye-ekle', { id: g.id, alan: ekleTaslak.alan, motor: ekleTaslak.motor, ...(ekleTaslak.model ? { model: ekleTaslak.model } : {}), rol: ekleTaslak.rol });
        ekleAcik = false;
        ekleTaslak.rol = '';
        ekleTaslak.model = '';
        suruOlay({ e: 'durum', gorev: r.gorev, aktifId: durum.aktifId });
        tost(cevir('swAgentAdded', { name: r.uye.rol ? `${r.uye.ad} (${r.uye.rol})` : r.uye.ad }));
        simdiCiz(true);
      }),
    },
      h('div.suruuyeust',
        h('select', {
          'aria-label': cevir('whichAgent'),
          onchange: (e) => { ekleTaslak.alan = e.target.value; },
        }, ajanlar.map((a) => h('option', { value: a.id, selected: a.id === ekleTaslak.alan }, a.ad))),
        motorlar.length > 1 && h('select', {
          'aria-label': cevir('chooseEngine'),
          onchange: (e) => { ekleTaslak.motor = e.target.value; ekleTaslak.model = ''; simdiCiz(true); },
        }, motorlar.map((m) => h('option', { value: m.id, selected: m.id === ekleTaslak.motor }, m.ad)))),
      ekleModeller.length > 0 && h('select.surumodelsec', {
        'aria-label': cevir('chooseModel'),
        onchange: (e) => { ekleTaslak.model = e.target.value; },
      }, [h('option', { value: '', selected: !ekleTaslak.model }, cevir('swModelDefault')), ...ekleModeller.map((m) => h('option', { value: m.id, selected: m.id === ekleTaslak.model }, m.ad))]),
      h('input.sururolgiris', {
        type: 'text',
        value: ekleTaslak.rol,
        placeholder: cevir('swRolePlaceholder'),
        'aria-label': cevir('swRolePlaceholder'),
        oninput: (e) => { ekleTaslak.rol = e.target.value; },
      }),
      h('div.surueklealt',
        h('button.dugme', {
          type: 'button',
          onclick: () => {
            ekleAcik = false;
            simdiCiz(true);
            panel.querySelector('[data-panel-odak="ust-ekle"]')?.focus({ preventScroll: true });
          },
        }, cevir('cancel')),
        h('button.dugme.ana', { type: 'submit' }, cevir('swAdd'))));

    const izinler = g && !gosterKurulum ? (g.izinler || []).filter((i) => i.yanit === null).map((i) => h('div.izin', { role: 'alert', 'aria-live': 'assertive' },
      h('p', `${i.ad}: `, cevir('askCommand', { name: i.arac })),
      i.not && h('p.arac', i.not),
      h('pre', h('code', i.komut)),
      h('p.izindugme',
        h('button.evet', { type: 'button', onclick: dene(async () => { i.yanit = true; simdiCiz(); await api('suru-izin', { no: i.no, evet: true }); }) }, cevir('allowCommand')),
        h('button', { type: 'button', onclick: dene(async () => { i.yanit = false; simdiCiz(); await api('suru-izin', { no: i.no, evet: false }); }) }, cevir('denyCommand'))))) : [];

    const yonlendirme = g && !gosterKurulum && ['calisiyor', 'duraklatildi'].includes(g.durum) && h('form.suruyon', {
      'aria-label': cevir('swSteerSend'),
      onsubmit: dene(async (e) => {
        e.preventDefault();
        const metin = yonTaslak.trim();
        if (!metin) return;
        await api('suru-yonlendir', { id: g.id, metin });
        yonTaslak = '';
        tost(cevir('swSteered'));
        simdiCiz(true);
      }),
    },
      h('input', { type: 'text', value: yonTaslak, placeholder: cevir('swSteerPlaceholder'), 'aria-label': cevir('swSteerPlaceholder'), oninput: (e) => { yonTaslak = e.target.value; } }),
      h('button.dugme', { type: 'submit' }, cevir('swSteerSend')));

    const sekmelerBagliydi = sekmelerEl.isConnected;
    for (const [k, b] of sekmeDugmeler) {
      const aktif = sekme === k;
      b.tabIndex = aktif ? 0 : -1;
      b.setAttribute('aria-pressed', String(aktif));
    }
    sekmeEtiketGuncelle(gosterKurulum ? null : g);

    const icerik = gosterKurulum
      ? [kurulumCiz(), durum.gorevler.length > 0 && h('div.suruayrac', h('h3', cevir('swTabHistory')), gecmisCiz())]
      : [ekleForm, izinler, yonlendirme, sekmelerEl, h('div.surusekmekap', sekme === 'etkilesim' ? etkilesimCiz(g) : sekme === 'pano' ? panoCiz(g) : sekme === 'gecmis' ? gecmisCiz() : akisCiz(g))];

    doldur(panel, ust.childNodes.length ? ust : null, icerik);
    if (!gosterKurulum) {
      if (!sekmeHap) sekmeHap = sekmeHapKur(sekmelerEl);
      else requestAnimationFrame(() => sekmeHap?.guncelle(!sekmelerBagliydi));
    }
    panel.scrollTop = kay;
    if (panelOdak) {
      if (panelOdak.startsWith('sekme:')) {
        sekmeDugmeler.get(sekme)?.focus({ preventScroll: true });
      } else {
        const hedef = panel.querySelector(`[data-panel-odak="${escSec(panelOdak)}"]`)
          || (panelOdak === 'suz-temizle' || panelOdak.startsWith('hedef:')
            ? (panel.querySelector('.suruhizli button, .surubagliste article.suruog[tabindex], .surupano article.surupanokart[tabindex]') || sekmeDugmeler.get(sekme))
            : null);
        hedef?.focus?.({ preventScroll: true });
      }
    }
  }

  function sekmeKapYenile(g) {
    const kap = panel.querySelector('.surusekmekap');
    if (!kap || !g) return false;
    const kay = panel.scrollTop;
    const odakAnahtar = kap.contains(document.activeElement) ? document.activeElement?.dataset?.panelOdak : null;
    doldur(kap, sekme === 'etkilesim' ? etkilesimCiz(g) : sekme === 'pano' ? panoCiz(g) : sekme === 'gecmis' ? gecmisCiz() : akisCiz(g));
    panel.scrollTop = kay;
    if (odakAnahtar) {
      kap.querySelector(`[data-panel-odak="${escSec(odakAnahtar)}"]`)?.focus?.({ preventScroll: true });
    }
    return true;
  }

  function simdiCiz(zorla = false) {
    if (!acik) return;
    const aktifGorev = !kurulumAcik ? seciliGorev() : null;
    if (aktifGorev) {
      gorunumDogrula(aktifGorev);
      gorunumKaydet(aktifGorev);
    }
    // Yazı yazarken odak kaybolmasın, ama canlı akış/pano güncel kalsın
    const od = document.activeElement;
    if (!zorla && panel.contains(od) && (od.tagName === 'TEXTAREA' || od.tagName === 'INPUT')) {
      arenaCiz();
      const g = aktifGorev;
      sekmeEtiketGuncelle(g || null);
      if (g) sekmeKapYenile(g);
      return;
    }
    arenaCiz();
    panelCiz();
  }

  let cizZaman = 0, metinRaf = 0, gizliBekleyen = false;
  const bekleyenMetin = new Set();
  function metinUygula() {
    metinRaf = 0;
    if (!acik || kurulumAcik) { bekleyenMetin.clear(); return; }
    if (document.visibilityState === 'hidden') { gizliBekleyen = true; return; }
    const g = seciliGorev();
    if (!g) { bekleyenMetin.clear(); return; }
    const uyeIdler = [...bekleyenMetin];
    bekleyenMetin.clear();
    for (const uyeId of uyeIdler) {
      const u = g.uyeler.find((x) => x.id === uyeId);
      if (!u) continue;
      const huby = arena.querySelector(`.suruajan[data-uye-id="${escSec(uyeId)}"] .huby`);
      if (huby) huby.textContent = uyeDurumMetni(u);
      if (sekme === 'akis' && uyeFiltreyeUygun(u.id)) {
        const akisKutu = panel.querySelector('.suruakis');
        if (!akisKutu) continue;
        let canliKart = akisKutu.querySelector(`.suruog.canli[data-uye-id="${escSec(u.id)}"]`);
        if (u.durum === 'calisiyor' && u.sonMetin) {
          if (!canliKart) {
            akisKutu.querySelector(':scope > p.dtnot, :scope > .ui-bos')?.remove();
            canliKart = uyeBagla(h('div.suruog.canli',
              h('div.suruogbas', motorIkon(u.motor), h('b', { title: uyeAdiBul(g, u.id, u.ad) }, uyeKisaAd(g, u.id, u.ad)), h('span', { style: 'margin-left:auto;display:inline-flex;align-items:center;gap:6px;color:var(--ikinci);font-size:11.5px' }, spektrumDalga(), cevir('workingDots'))),
              h('div.o.md')), u.id);
            canliKart.dataset.uyeId = u.id;
            const suzDugme = akisKutu.querySelector(':scope > .surusuzgec');
            if (suzDugme) suzDugme.after(canliKart);
            else akisKutu.prepend(canliKart);
          }
          const mdKutu = canliKart.querySelector('.o.md');
          if (mdKutu) mdKutu.innerHTML = md(u.sonMetin.slice(-1500), bagBul);
        } else if (canliKart) {
          canliKart.remove();
        }
      }
    }
  }
  function metinCiz(gorevId, uyeId) {
    if (!acik || kurulumAcik || seciliGorev()?.id !== gorevId) return;
    if (!arena.querySelector(`.suruajan[data-uye-id="${escSec(uyeId)}"]`)) return ciz();
    bekleyenMetin.add(uyeId);
    if (document.visibilityState === 'hidden') { gizliBekleyen = true; return; }
    if (!metinRaf) metinRaf = requestAnimationFrame(metinUygula);
  }
  const gorunurDinle = () => {
    if (!acik || document.visibilityState !== 'visible') return;
    ipler();
    sekmeHap?.guncelle(true);
    if (!gizliBekleyen) return;
    gizliBekleyen = false;
    if (bekleyenMetin.size && !metinRaf) metinRaf = requestAnimationFrame(metinUygula);
  };
  document.addEventListener('visibilitychange', gorunurDinle);
  function akisYenile(gorevId) {
    if (!acik || kurulumAcik || seciliGorev()?.id !== gorevId) return;
    if (sekme !== 'akis') return;
    const g = seciliGorev();
    if (!sekmeKapYenile(g)) ciz();
  }
  function panoYenile(gorevId) {
    if (!acik || kurulumAcik || seciliGorev()?.id !== gorevId) return;
    if (sekme !== 'pano' && sekme !== 'etkilesim') return;
    const g = seciliGorev();
    if (!sekmeKapYenile(g)) ciz();
  }
  function etkilesimYenile(gorevId) {
    if (!acik || kurulumAcik || seciliGorev()?.id !== gorevId) return;
    ipler();
    const g = seciliGorev();
    sekmeEtiketGuncelle(g || null);
    sekmeHap?.guncelle(true);
    if (sekme !== 'etkilesim') return;
    sekmeKapYenile(g);
  }
  function ciz() {
    if (bekle) return;
    bekle = true;
    cizZaman = setTimeout(() => { bekle = false; cizZaman = 0; simdiCiz(); }, 40);
  }

  const escDinle = (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]') || !acik) return;
    if (ekleAcik) {
      e.preventDefault();
      ekleAcik = false;
      simdiCiz(true);
      (panel.querySelector('[data-panel-odak="ust-ekle"]') || arena.querySelector('.suruajanekle'))?.focus({ preventScroll: true });
      return;
    }
    if (seciliBag) {
      const eski = `${seciliBag[0]}:${seciliBag[1]}`;
      e.preventDefault();
      seciliBag = null;
      simdiCiz(true);
      arena.querySelector(`.surubagrozet[data-bag="${escSec(eski)}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (suzUye) {
      const eski = suzUye;
      e.preventDefault();
      suzUye = null;
      simdiCiz();
      arena.querySelector(`.suruajan[data-uye-id="${escSec(eski)}"] .suruajantik`)?.focus({ preventScroll: true });
    }
  };
  addEventListener('keydown', escDinle);

  function gorevSec(id) {
    if (!id || seciliId === id) return;
    seciliGorevIdAyarla(id);
    kurulumAcik = false;
    ekleAcik = false;
    suzUye = null;
    seciliBag = null;
  }

  boyut.observe(arena);
  sahne = { ciz, guncelle: ciz, metinCiz, akisYenile, panoYenile, etkilesimYenile, gorevSec };
  simdiCiz();

  Promise.all([
    api('suru').catch(() => null),
    api('devir').catch(() => null),
    api('modeller').catch(() => null),
  ]).then(([s, d, m]) => {
    if (!acik) return;
    if (s) {
      durum = s;
      if (seciliId && !s.gorevler.some((g) => g.id === seciliId)) seciliGorevIdAyarla(null);
      if (s.aktifId && seciliId !== s.aktifId) {
        seciliGorevIdAyarla(s.aktifId);
        suzUye = null;
        seciliBag = null;
      }
    }
    if (d?.hedefler) hedefler = [{ id: 'claude', ad: 'Claude', var: true }, ...d.hedefler];
    if (m) modeller = { claude: m.modeller || [], gemini: m.gemini?.modeller || [], codex: m.codex?.modeller || [] };
    simdiCiz();
  });

  return {
    guncelle: ciz,
    kapat: () => {
      acik = false;
      if (cizZaman) { clearTimeout(cizZaman); cizZaman = 0; bekle = false; }
      if (metinRaf) { cancelAnimationFrame(metinRaf); metinRaf = 0; }
      if (ipRaf) { cancelAnimationFrame(ipRaf); ipRaf = 0; }
      if (pariltiZaman) { clearTimeout(pariltiZaman); pariltiZaman = 0; }
      removeEventListener('keydown', escDinle);
      document.removeEventListener('visibilitychange', gorunurDinle);
      isik?.kapat();
      sekmeHap?.kapat();
      boyut.disconnect();
      if (sahne?.ciz === ciz) sahne = null;
    },
  };
}
