// Kızıl Elma / Swarm: seçilen ajanları bir hedefe doğru tur tur çalıştırır.
// Durum ve geçmiş yalnız Clue'nun veri klasöründeki suru.json dosyasında durur.
import fs from 'node:fs';
import crypto from 'node:crypto';
import net from 'node:net';
import { execFile } from 'node:child_process';
import path, { duz, yolIci } from './yol.mjs';
import { HEDEFLER, gizle } from './devir.mjs';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ISARET = /^\s*\[(?:GOAL_REACHED|HEDEF_TAMAM)\]\s*$/gim;
const MOTORLAR = new Set(['claude', 'gemini', 'codex']);
const MODLAR = new Set(['duzenle', 'komut', 'oku']);
const CALISMALAR = new Set(['paralel', 'sirali']);
const EN_COK_GOREV = 30;
const EN_COK_UYE = 24;
const EN_COK_PANO = 200;
const EN_COK_AKIS = 250;
const EN_COK_YON = 50;
const EN_COK_IZIN = 40;
const EN_COK_DOSYA = 50;

const json = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const kisalt = (s, n) => {
  const t = String(s || '');
  return t.length <= n ? t : t.slice(0, Math.max(0, n - 1)) + '…';
};

// Yanıtta bağımsız [GOAL_REACHED] veya [HEDEF_TAMAM] işareti varsa hedef tamam sayılır.
export function hedefTamamMi(metin) {
  const ham = typeof metin === 'string' ? metin : '';
  ISARET.lastIndex = 0;
  const tamam = ISARET.test(ham);
  const temiz = ham
    .replace(ISARET, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { tamam, temiz };
}

export function ozetCikar(metin, max = 500) {
  const { temiz } = hedefTamamMi(metin);
  const tek = gizle(temiz).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
  return kisalt(tek, max);
}

// Etkileşim kartlarında başlık, madde işareti ve biçimlendirme gürültüsü gösterme.
export function etkilesimOzeti(metin, max = 800) {
  // Kodu temizlemeden önce erken kırpma yapma; uzun bir blok, anlamlı son satırları
  // özetten düşürmemeli. Son kırpma aşağıda, gürültü çıkarıldıktan sonra yapılır.
  const ham = ozetCikar(metin, Math.max(max * 2, String(metin ?? '').length))
    // Kod blogunun yalnızca ``` satırlarını değil, içeriğini de özetten çıkar.
    // Kapanmamış bir blokta da kalan kodun karta sızmasını önle.
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/^\s*~~~[a-z0-9_-]*\s*[\s\S]*?(?:~~~|$)/gim, ' ')
    .replace(/<pre\b[^>]*>[\s\S]*?(?:<\/pre>|$)/gi, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?(?:<\/code>|$)/gi, ' ')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s{0,3}(?:[-*+]|>)(?:\s+|$)/gm, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1');
  return kisalt(ham.replace(/[ \t\n]+/g, ' ').trim(), max);
}

const etkilesimAnahtari = (x) => {
  const a = String(x?.kaynakId || ''), b = String(x?.hedefId || '');
  return `${x?.tur || 0}\0${a < b ? a : b}\0${a < b ? b : a}`;
};

function etkilesimleriTekillestir(gorev) {
  const tek = new Map();
  for (const x of gorev.etkilesimler || []) {
    if (!x || !x.kaynakId || !x.hedefId || x.kaynakId === x.hedefId) continue;
    const ozet = etkilesimOzeti(x.ozet);
    if (!ozet) continue;
    const kayit = { ...x, ozet };
    // Aynı turdaki çift için ilk kayıt, akış sırasını koruyarak tek mesaj olarak tutulur.
    if (!tek.has(etkilesimAnahtari(kayit))) tek.set(etkilesimAnahtari(kayit), kayit);
  }
  const yeni = [...tek.values()].slice(-120);
  const degisti = yeni.length !== (gorev.etkilesimler || []).length
    || yeni.some((x, i) => JSON.stringify(x) !== JSON.stringify(gorev.etkilesimler[i]));
  if (degisti) gorev.etkilesimler = yeni;
  return degisti;
}

// Bir turda ajana gönderilen yönerge: hedef, rol, takım arkadaşları, ortak pano ve kullanıcı yönlendirmeleri.
const HTML_VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const htmlCoz = (s) => String(s || '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/gi, (_, k) => HTML_VARLIK[k.toLowerCase()] || ' ')
  .replace(/[ \t\r\n]+/g, ' ')
  .trim();

// Yalnızca herkese açık https:// adreslerine izin ver (SSRF / yerel ağ koruması).
function urlGuvenliMi(ham) {
  let u;
  try { u = new URL(ham); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host || !host.includes('.')) return null;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return null;
  if (net.isIP(host) !== 0) return null;
  return u.href;
}

export function hedefUrlBul(metin, maks = 8) {
  const ham = String(metin || '');
  const gorulen = new Set();
  const sonuc = [];
  for (const m of ham.matchAll(/https:\/\/[^\s<>"')\]}]+/gi)) {
    const temiz = m[0].replace(/[.,;:!?)\]}]+$/, '');
    const guvenli = urlGuvenliMi(temiz);
    if (!guvenli || gorulen.has(guvenli)) continue;
    gorulen.add(guvenli);
    sonuc.push(guvenli);
    if (sonuc.length >= maks) break;
  }
  return sonuc;
}

export function htmlOzetCikar(html, url) {
  const temizHtml = String(html || '')
    .replace(/<(script|style|noscript|svg|link)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<link\b[^>]*>/gi, ' ');
  const hamBaslik = htmlCoz(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(temizHtml)?.[1] || '');
  const baslik = /^(?:@font-face|\/\*!|:root\{)/i.test(hamBaslik) ? '' : gizle(kisalt(hamBaslik, 120));
  const metaAciklama = /<meta\b[^>]*\b(?:name=["']description["']|property=["']og:description["'])[^>]*\bcontent=["']([^"']*)["']/i.exec(temizHtml)?.[1]
    || /<meta\b[^>]*\bcontent=["']([^"']*)["'][^>]*\b(?:name=["']description["']|property=["']og:description["'])/i.exec(temizHtml)?.[1]
    || '';
  const aciklama = gizle(kisalt(htmlCoz(metaAciklama), 220));
  const baslikSet = new Set();
  const basliklar = [];
  for (const m of temizHtml.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)) {
    const b = gizle(kisalt(htmlCoz(m[1]), 80));
    if (!b || baslikSet.has(b)) continue;
    baslikSet.add(b);
    basliklar.push(b);
    if (basliklar.length >= 8) break;
  }
  const govde = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(temizHtml)?.[1]
    || /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(temizHtml)?.[1]
    || temizHtml;
  const hamOzet = htmlCoz(govde);
  const ozet = /^(?:@font-face|\/\*!|:root\{)/i.test(hamOzet) ? '' : gizle(kisalt(hamOzet, 260));
  return { url, baslik, aciklama, basliklar, ozet };
}

async function urlOzetGetir(url) {
  let simdiki = urlGuvenliMi(url);
  if (!simdiki) return { url, hata: 'blocked URL' };
  try {
    let res = null;
    for (let adim = 0; adim < 4; adim++) {
      res = await fetch(simdiki, {
        redirect: 'manual',
        headers: { accept: 'text/html, text/plain;q=0.8', 'user-agent': 'Clue-Swarm/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (res.status >= 300 && res.status < 400) {
        const konum = res.headers.get('location');
        if (!konum) return { url, hata: `HTTP ${res.status}` };
        const sonraki = urlGuvenliMi(new URL(konum, simdiki).href);
        if (!sonraki) return { url, hata: 'blocked redirect' };
        simdiki = sonraki;
        continue;
      }
      break;
    }
    if (!res || !res.ok) return { url: simdiki, hata: `HTTP ${res?.status || 'error'}` };
    const tur = (res.headers.get('content-type') || '').toLowerCase();
    if (!tur.includes('text/html') && !tur.includes('text/plain')) {
      return { url: simdiki, hata: 'non-HTML content' };
    }
    const enCok = 120 * 1024;
    let govde = '';
    if (res.body?.getReader) {
      const okur = res.body.getReader();
      const cozucu = new TextDecoder('utf-8');
      let toplam = 0;
      while (toplam < enCok) {
        const { done, value } = await okur.read();
        if (done) break;
        const kalan = enCok - toplam;
        const parca = value.byteLength > kalan ? value.subarray(0, kalan) : value;
        govde += cozucu.decode(parca, { stream: true });
        toplam += parca.byteLength;
        if (value.byteLength >= kalan) break;
      }
      govde += cozucu.decode();
      await okur.cancel().catch(() => {});
    } else {
      govde = (await res.text()).slice(0, enCok);
    }
    if (tur.includes('text/plain')) {
      const metin = gizle(kisalt(govde.replace(/\s+/g, ' ').trim(), 260));
      return { url: simdiki, baslik: '', aciklama: '', basliklar: [], ozet: metin };
    }
    return htmlOzetCikar(govde, simdiki);
  } catch (e) {
    return { url: simdiki, hata: kisalt(e?.message || 'unreachable', 120) };
  }
}

function cssParantezDengeliMi(css) {
  let derinlik = 0;
  let alinti = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    const son = css[i + 1];
    if (alinti) {
      if (c === '\\') { i++; continue; }
      if (c === alinti) alinti = '';
      continue;
    }
    if (c === '/' && son === '*') {
      const bit = css.indexOf('*/', i + 2);
      if (bit < 0) return 'unclosed CSS comment';
      i = bit + 1;
      continue;
    }
    if (c === '"' || c === "'") { alinti = c; continue; }
    if (c === '{') derinlik++;
    else if (c === '}') {
      derinlik--;
      if (derinlik < 0) return 'unexpected closing brace }';
    }
  }
  if (derinlik > 0) return `unclosed brace { (${derinlik})`;
  return null;
}

const nodeKontrol = (tam) => new Promise((ok) => {
  execFile(process.execPath, ['--check', tam], { timeout: 5000, windowsHide: true }, (e, _, err) => {
    if (!e) return ok(null);
    const ilk = String(err || e.message || 'syntax error').split('\n').map((x) => x.trim()).find(Boolean) || 'syntax error';
    ok(kisalt(ilk, 200));
  });
});

export async function dosyaDogrula(yollar, kok) {
  const gorulen = new Set();
  const hatalar = [];
  const base = kok ? path.resolve(kok) : null;
  let gercekBase = base;
  if (base) { try { gercekBase = duz(fs.realpathSync(base)); } catch {} }
  for (const ham of yollar || []) {
    if (typeof ham !== 'string' || !ham.trim()) continue;
    const tam = path.isAbsolute(ham) ? path.resolve(ham) : (base ? path.resolve(base, ham) : null);
    if (!tam || gorulen.has(tam)) continue;
    if (base && (!yolIci(tam, base) || tam === base)) continue;
    if (!fs.existsSync(tam)) continue;
    let st, gercekTam;
    try {
      st = fs.statSync(tam);
      gercekTam = duz(fs.realpathSync(tam));
    } catch { continue; }
    if (!st.isFile()) continue;
    if (gercekBase && (!yolIci(gercekTam, gercekBase) || gercekTam === gercekBase)) continue;
    gorulen.add(tam);
    const ext = path.extname(tam).toLowerCase();
    const ad = path.basename(tam);
    if (ext === '.js' || ext === '.mjs') {
      const hata = await nodeKontrol(tam);
      if (hata) hatalar.push({ dosya: ad, hata });
    } else if (ext === '.json') {
      try { JSON.parse(fs.readFileSync(tam, 'utf8')); }
      catch (e) { hatalar.push({ dosya: ad, hata: kisalt(e?.message || 'invalid JSON', 180) }); }
    } else if (ext === '.css') {
      const hata = cssParantezDengeliMi(fs.readFileSync(tam, 'utf8'));
      if (hata) hatalar.push({ dosya: ad, hata });
    }
    if (gorulen.size >= 12) break;
  }
  return { tamam: hatalar.length === 0, hatalar };
}

export function turIstegi({ gorev, uye, tur, pano = [], yonlendirmeler = [], kisa = false }) {
  const sinir = gorev.ayar?.turSiniri || 0;
  const satirlar = [
    `# Kızıl Elma / Goal`,
    String(gorev.hedef || '').trim(),
    '',
    `## Round`,
    sinir > 0 ? `Round ${tur} of ${sinir}` : `Round ${tur} (continuous mode)`,
    '',
    `## Your assignment`,
    `Agent: ${uye.ad}${uye.rol ? ` (${uye.rol})` : ''}`,
    `Mode: ${gorev.ayar?.mod === 'oku' ? 'read-only (inspect, analyze, review — do not edit files)' : gorev.ayar?.mod === 'komut' ? 'edit files and run approved commands' : 'edit files directly (no shell commands)'}`,
  ];

  const diger = (gorev.uyeler || []).filter((x) => x.id !== uye.id);
  if (diger.length) {
    satirlar.push('', '## Teammates');
    for (const x of diger) {
      const m = x.model ? `${x.motor}/${x.model}` : x.motor;
      satirlar.push(`- ${x.ad}${x.rol ? ` — ${x.rol}` : ''} (${m})`);
    }
  }

  const sonPano = pano.slice(-12);
  if (sonPano.length) {
    satirlar.push('', '## Shared board (recent rounds)');
    for (const p of sonPano) {
      const kim = `${p.ad}${p.rol ? ` (${p.rol})` : ''}`;
      const durum = p.hata ? ' [ERROR]' : p.hedefTamam ? ' [GOAL_REACHED]' : '';
      const dosyalar = Array.isArray(p.dosyalar) && p.dosyalar.length ? ` | Files: ${p.dosyalar.slice(0, 6).join(', ')}` : '';
      satirlar.push(`- [Round ${p.tur}] ${kim}${durum}: ${gizle(String(p.ozet || '')) || '(no summary)'}${dosyalar}`);
    }
  }

  const kaynaklar = Array.isArray(gorev.kaynaklar) ? gorev.kaynaklar : [];
  if (kaynaklar.length) {
    satirlar.push('', '## Reference pages (auto-fetched from goal)');
    for (const k of kaynaklar.slice(0, 8)) {
      if (k.hata) {
        satirlar.push(`- ${k.url} — unreachable (${gizle(k.hata)})`);
        continue;
      }
      const parcalar = [k.baslik, k.aciklama].filter(Boolean).map((x) => gizle(x));
      if (Array.isArray(k.basliklar) && k.basliklar.length) parcalar.push(`Headings: ${k.basliklar.map((x) => gizle(x)).join(' / ')}`);
      if (!parcalar.length && k.ozet) parcalar.push(gizle(k.ozet));
      satirlar.push(`- ${k.url}${parcalar.length ? ` — ${parcalar.join(' | ')}` : ''}`);
    }
  }

  const bekleyenYon = yonlendirmeler.filter((y) => y && y.metin && (y.tur || 0) <= tur);
  if (bekleyenYon.length) {
    satirlar.push('', '## User steering notes (apply these carefully)');
    for (const y of bekleyenYon.slice(-10)) {
      satirlar.push(`- [Round ${y.tur}] ${y.metin}`);
    }
  }

  satirlar.push(
    '',
    '## Instructions',
    '1. Check the current state of the files before editing so you build on teammates\' progress and avoid undoing recent work.',
    gorev.ayar?.mod === 'oku'
      ? '2. Identify the highest-value concrete gap, risk, or next step toward the goal and report it clearly.'
      : '2. Make one concrete, verifiable improvement toward the goal in this round. Read existing DOM selectors, CSS custom properties, and exports in target files before editing; wire every UI/CSS change into the real render path and existing design tokens. Never invent unused CSS classes, undefined CSS variables, or dead DOMContentLoaded listeners. Keep compact UI labels concise.',
    '3. End with a brief summary of what you did (or found) and what remains for the next round.',
    '4. Only when the ENTIRE goal is completely satisfied and verified, add `[GOAL_REACHED]` on its own final line.',
  );
  if (kisa) satirlar.push('5. Keep your final summary concise (at most 5 short bullets).');
  return satirlar.join('\n');
}

export function suruDefteri({
  veri, alanBul, claudeBin, aracBul, geminiModelDurumu, geminiModelSec, surecKos,
  gitKok, dalAc, dalYolu, eylem, dokunulan, kutuAl, yerler, bildir, hata, cevir,
  sinirYaz, sinirOku, sinirDolu, sinirHatasi, sinirAl, devirAyari,
  modelGecerli, SEVIYELER,
}) {
  const dosya = path.join(veri, 'suru.json');
  let gorevler = [];
  let aktif = null; // { id, duraklatIstendi, durdu, bekleZaman, surecler: Map<uyeId, { is, izinMap, yanitla }> }
  let kayitZaman = null;

  function yukle() {
    const o = json(dosya);
    if (!o || !Array.isArray(o.gorevler)) return;
    let degisti = false;
    gorevler = o.gorevler.slice(0, EN_COK_GOREV).map((g) => {
      if (!g || typeof g !== 'object' || !ID.test(g.id || '')) return null;
      const eskiEtkilesimler = g.etkilesimler;
      g.etkilesimler ??= [];
      if (!Array.isArray(g.etkilesimler)) {
        g.etkilesimler = [];
        degisti = true;
      }
      if (eskiEtkilesimler == null) degisti = true;
      if (g.etkilesimler.length > 120) {
        g.etkilesimler.splice(0, g.etkilesimler.length - 120);
        degisti = true;
      }
      if (etkilesimleriTekillestir(g)) degisti = true;
      if (!Array.isArray(g.kaynaklar)) { g.kaynaklar = []; degisti = true; }
      if (g.durum === 'calisiyor') {
        degisti = true;
        g.durum = 'duraklatildi';
        g.duraklamaNedeni = 'restart';
        for (const u of g.uyeler || []) if (u.durum === 'calisiyor') u.durum = 'bekliyor';
      }
      return g;
    }).filter(Boolean);
    if (degisti) yazSimdi();
  }

  function yazSimdi() {
    clearTimeout(kayitZaman);
    kayitZaman = null;
    try {
      fs.mkdirSync(veri, { recursive: true, mode: 0o700 });
      fs.writeFileSync(dosya + '.yeni', JSON.stringify({ gorevler }), { mode: 0o600 });
      fs.renameSync(dosya + '.yeni', dosya);
    } catch {}
  }

  function yazBekle() {
    if (kayitZaman) return;
    kayitZaman = setTimeout(yazSimdi, 500);
  }

  yukle();

  const gorevBul = (id) => {
    if (typeof id !== 'string' || !ID.test(id)) throw hata(400, 'errSwarmNotFound');
    const g = gorevler.find((x) => x.id === id);
    if (!g) throw hata(404, 'errSwarmNotFound');
    return g;
  };

  function durumYay(gorev, ek = {}) {
    gorev.guncelleme = Date.now();
    yazBekle();
    bildir({ t: 'suru', e: 'durum', id: gorev.id, gorev, aktifId: aktif?.id || null, ...ek });
  }

  function akisEkle(gorev, oge) {
    const kayit = { id: crypto.randomUUID(), zaman: Date.now(), tur: gorev.tur, ...oge };
    gorev.akis.push(kayit);
    if (gorev.akis.length > EN_COK_AKIS) gorev.akis.splice(0, gorev.akis.length - EN_COK_AKIS);
    gorev.guncelleme = kayit.zaman;
    yazBekle();
    bildir({ t: 'suru', e: 'akis', id: gorev.id, oge: kayit });
  }

  function etkilesimEkle(gorev, kaynak, hedef) {
    if (!kaynak || kaynak.uyeId === hedef.id) return;
    const kaynakId = kaynak.uyeId;
    const zaman = Number(kaynak.zaman) || Date.now();
    const cift = etkilesimAnahtari({ kaynakId, hedefId: hedef.id, tur: kaynak.tur });
    const mevcut = gorev.etkilesimler.some((x) => etkilesimAnahtari(x) === cift);
    if (mevcut) return;
    const kayit = {
      id: crypto.randomUUID(),
      zaman,
      tur: kaynak.tur,
      kaynakId,
      kaynakAd: kaynak.ad || gorev.uyeler.find((u) => u.id === kaynakId)?.ad || kaynakId,
      hedefId: hedef.id,
      hedefAd: hedef.ad,
      ozet: etkilesimOzeti(kaynak.ozet),
      dosyalar: Array.isArray(kaynak.dosyalar) ? kaynak.dosyalar.slice(0, 8) : [],
    };
    if (!kayit.ozet) return;
    gorev.etkilesimler.push(kayit);
    if (gorev.etkilesimler.length > 120) gorev.etkilesimler.splice(0, gorev.etkilesimler.length - 120);
    gorev.guncelleme = Date.now();
    yazBekle();
    bildir({ t: 'suru', e: 'etkilesim', id: gorev.id, kayit });
  }

  function uyeDosyaEkle(uye, yol) {
    if (!yol || typeof yol !== 'string') return;
    if (!uye.dokunulan.includes(yol)) {
      uye.dokunulan.push(yol);
      if (uye.dokunulan.length > EN_COK_DOSYA) uye.dokunulan.shift();
    }
  }

  function bekle(ms, calisan) {
    if (ms <= 0 || calisan.durdu || calisan.duraklatIstendi) return Promise.resolve();
    return new Promise((ok) => {
      calisan.bekleCoz = ok;
      calisan.bekleZaman = setTimeout(() => {
        calisan.bekleZaman = null;
        calisan.bekleCoz = null;
        ok();
      }, ms);
    });
  }

  function beklemeyiKes(calisan) {
    if (calisan?.bekleZaman) {
      clearTimeout(calisan.bekleZaman);
      calisan.bekleZaman = null;
      const coz = calisan.bekleCoz;
      calisan.bekleCoz = null;
      coz?.();
    }
  }

  function dosyaAdi(p) {
    if (!p) return '';
    return String(p).split('/').at(-1);
  }

  async function dalHazirla(gorev, uye, a) {
    if (!gorev.ayar.dal) return null;
    if (uye.dalKopya) {
      const p = dalYolu(a, uye.dalKopya);
      if (p) return p;
    }
    const d = await dalAc(a);
    if (!d) return null;
    uye.dalKopya = d.ad;
    uye.dalAdi = d.dal;
    akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'dal', metin: cevir('branchStarted', { name: d.ad }) });
    return d.kopya;
  }

  async function claudeTur(gorev, uye, a, calismaKoku, prompt, calisan, runId) {
    const mod = gorev.ayar.mod;
    const komutAcik = mod === 'komut';
    const arac = mod === 'oku' ? 'Read,Grep,Glob' : komutAcik ? 'Read,Grep,Glob,Edit,Write,Bash' : 'Read,Grep,Glob,Edit,Write';
    const sysNot = 'You are working inside Clue\'s Swarm (Kızıl Elma) continuous multi-agent mode. Collaborate through the shared board, make incremental verifiable progress each round, and append [GOAL_REACHED] on its own final line only when the full goal is completely satisfied.';
    const arg = [
      '-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
      '--tools', arac, '--strict-mcp-config',
      '--permission-mode', mod === 'oku' ? 'manual' : 'acceptEdits',
      ...(komutAcik ? ['--permission-prompts', 'host', '--permission-prompt-tool', 'stdio', '--input-format', 'stream-json'] : ['--permission-prompts', 'none']),
      '--append-system-prompt', sysNot + (gorev.ayar.kisa ? '\n\n' + cevir('instructionsShort') : ''),
    ];
    const seciliModel = (uye.model && modelGecerli(uye.model) ? uye.model : null) || (gorev.ayar.model && modelGecerli(gorev.ayar.model) ? gorev.ayar.model : null);
    const seciliSeviye = (uye.seviye && SEVIYELER.includes(uye.seviye) ? uye.seviye : null) || (gorev.ayar.seviye && SEVIYELER.includes(gorev.ayar.seviye) ? gorev.ayar.seviye : null);
    if (seciliModel) arg.push('--model', seciliModel);
    if (seciliSeviye) arg.push('--effort', seciliSeviye);
    if (uye.oturum) arg.push('--resume', uye.oturum);

    const is = { surec: null, durdu: false };
    const izinler = new Map();
    const yanitla = (r) => {
      if (is.surec?.stdin?.writable) {
        is.surec.stdin.write(JSON.stringify({ type: 'control_response', response: r }) + '\n');
      }
    };
    const izinCoz = (no, evet) => {
      const girdi = izinler.get(no);
      if (!girdi) return false;
      izinler.delete(no);
      yanitla({
        subtype: 'success',
        request_id: no,
        response: evet ? { behavior: 'allow', updatedInput: girdi } : { behavior: 'deny', message: 'The user declined this in Clue.' },
      });
      return true;
    };
    calisan.surecler.set(uye.id, { is, izinCoz, izinler });

    const girdi = komutAcik
      ? JSON.stringify({ type: 'user', message: { role: 'user', content: prompt }, parent_tool_use_id: null, session_id: '' }) + '\n'
      : prompt;

    const canli = (e) => bildir({ t: 'canli', alan: a.id, oturum: runId, ...e });
    const turDosyalar = [];
    let biriken = '', sonuc = null, sinirVurdu = false, sonYay = 0;

    const metinYay = (zorla = false) => {
      const simdi = Date.now();
      if (!zorla && simdi - sonYay < 120) return;
      sonYay = simdi;
      uye.sonMetin = biriken.slice(-4000);
      bildir({ t: 'suru', e: 'metin', id: gorev.id, uyeId: uye.id, metin: uye.sonMetin, sonIslem: uye.sonIslem });
    };

    const calismaAlani = calismaKoku === a.kok ? a : { ...a, kok: calismaKoku };

    canli({ e: 'istek', ilk: gorev.tur === 1 });

    return new Promise((ok) => {
      surecKos(is, claudeBin(), arg, calismaAlani, girdi, (o) => {
        if (o.type === 'control_request') {
          const r = o.request || {};
          if (r.subtype !== 'can_use_tool' || calisan.durdu) {
            return yanitla({ subtype: 'error', request_id: o.request_id, error: 'Not supported in Clue' });
          }
          izinler.set(o.request_id, r.input || {});
          const kayit = {
            no: o.request_id,
            uyeId: uye.id,
            alan: uye.alan,
            ad: uye.ad,
            arac: r.tool_name,
            komut: String(r.input?.command ?? r.input?.file_path ?? '').slice(0, 2000),
            not: String(r.input?.description || '').slice(0, 300),
            yanit: null,
          };
          gorev.izinler.push(kayit);
          if (gorev.izinler.length > EN_COK_IZIN) gorev.izinler.shift();
          uye.sonIslem = cevir('waitingApproval');
          yazBekle();
          bildir({ t: 'suru', e: 'izin', id: gorev.id, izin: kayit });
          return;
        }
        if (o.type === 'system' && o.subtype === 'init') {
          if (o.session_id && ID.test(o.session_id)) uye.oturum = o.session_id;
        } else if (o.type === 'rate_limit_event') {
          sinirYaz(sinirOku(o.rate_limit_info));
          if (sinirDolu(sinirAl(), devirAyari.esik)) sinirVurdu = true;
        } else if (o.type === 'stream_event' && !o.parent_tool_use_id) {
          const e = o.event;
          if (e?.type === 'content_block_delta' && e.delta?.type === 'text_delta' && e.delta.text) {
            biriken += e.delta.text;
            metinYay(false);
          }
        } else if (o.type === 'assistant') {
          if (sinirHatasi(o) || o.error === 'rate_limit') sinirVurdu = true;
          for (const b of o.message?.content || []) {
            if (b.type === 'tool_use') {
              const yol = b.input?.file_path || b.input?.path || null;
              const ey = eylem(b.name, b.input);
              const yoll = dokunulan(calismaAlani, b.name, b.input);
              for (const p of yoll) {
                uyeDosyaEkle(uye, p);
                if (!turDosyalar.includes(p)) turDosyalar.push(p);
              }
              const ne = yol ? dosyaAdi(yol) : String(b.input?.description || b.input?.pattern || b.input?.command || '').slice(0, 80);
              uye.sonIslem = ne ? `${b.name}: ${ne}` : b.name;
              akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'arac', arac: b.name, yol, ne, ey });
              canli({ e: 'basla', id: `${runId}-${b.id || Math.random()}`, ad: b.name, ey, yaz: ey.ne !== 'oku', yollar: yoll, d: kutuAl(calismaAlani, b.name, b.input, yerler(b.name, b.input)), ne });
            } else if (b.type === 'text' && b.text && !biriken) {
              biriken = b.text;
              metinYay(false);
            }
          }
        } else if (o.type === 'result') {
          if (typeof o.result === 'string' && !biriken) biriken = o.result;
          sonuc = { hata: o.is_error ? String(o.result || o.subtype || 'error') : null };
          if (komutAcik) is.surec?.stdin?.end();
        }
      }, (kod, err) => {
        calisan.surecler.delete(uye.id);
        canli({ e: 'cevap' });
        metinYay(true);
        const durduruldu = calisan.durdu || is.durdu;
        const hataMetni = durduruldu
          ? null
          : sonuc
            ? sonuc.hata
            : kod === -1
              ? cevir('errClaudeStart', { reason: err })
              : cevir('errClaudeExit', { code: kod, detail: err });
        const limitHata = !!hataMetni && /rate.?limit|weekly limit|usage limit|out of usage credits|quota/i.test(hataMetni);
        ok({ metin: biriken, dosyalar: turDosyalar, hata: hataMetni, sinir: sinirVurdu || limitHata, durduruldu });
      }, undefined, komutAcik);
    });
  }

  async function baskaMotorTur(gorev, uye, a, calismaKoku, prompt, calisan, runId) {
    const x = aracBul(uye.motor);
    const motorAd = HEDEFLER[uye.motor]?.ad || uye.motor;
    if (!x) return { metin: '', dosyalar: [], hata: cevir('errHandoffMissing', { name: motorAd }), sinir: false, durduruldu: false };

    let model = uye.model && modelGecerli(uye.model) ? uye.model : null;
    if (x.ad === 'agy') {
      const gm = await geminiModelDurumu();
      model = (model && geminiModelSec?.(gm.modeller, model, uye.seviye)) || gm.modeller?.[0]?.cozum || model || null;
    }
    if (calisan.durdu) return { metin: '', dosyalar: [], hata: null, sinir: false, durduruldu: true };

    const is = { surec: null, durdu: false };
    calisan.surecler.set(uye.id, { is, izinCoz: () => false, izinler: new Map() });
    const canli = (e) => bildir({ t: 'canli', alan: a.id, oturum: runId, motor: uye.motor, ...e });
    const turDosyalar = [];
    const acikIs = new Set();
    let biriken = '', sonuc = null, sonYay = 0;

    const metinYay = (zorla = false) => {
      const simdi = Date.now();
      if (!zorla && simdi - sonYay < 120) return;
      sonYay = simdi;
      uye.sonMetin = biriken.slice(-4000);
      bildir({ t: 'suru', e: 'metin', id: gorev.id, uyeId: uye.id, metin: uye.sonMetin, sonIslem: uye.sonIslem });
    };

    const calismaAlani = calismaKoku === a.kok ? a : { ...a, kok: calismaKoku };

    const e = {
      adim: null,
      oturum: (o) => { if (o) uye.oturum = o; },
      yeni: () => { if (biriken) biriken += '\n\n'; },
      metin: (s) => { if (s) { biriken += s; metinYay(false); } },
      basla(id, tur, yol, ne, sil) {
        if (acikIs.has(id)) return;
        acikIs.add(id);
        const ey = sil ? { ne: 'sil', arti: 0, eksi: 0 } : eylem(tur, { command: ne });
        const yoll = dokunulan(calismaAlani, tur, { file_path: yol, command: ne });
        for (const p of yoll) {
          uyeDosyaEkle(uye, p);
          if (!turDosyalar.includes(p)) turDosyalar.push(p);
        }
        const kisaNe = yol ? dosyaAdi(yol) : String(ne || '').slice(0, 60);
        uye.sonIslem = kisaNe ? `${tur}: ${kisaNe}` : tur;
        akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'arac', arac: tur, yol, ne: kisaNe, ey });
        canli({ e: 'basla', id: runId + id, ad: tur, ey, yaz: ey.ne !== 'oku', yollar: yoll, d: kutuAl(calismaAlani, tur, { file_path: yol, command: ne }, yerler(tur, { file_path: yol, command: ne })), ne: kisaNe });
      },
      bitir(id) { if (acikIs.delete(id)) canli({ e: 'bitir', id: runId + id }); },
      son(h) { sonuc = { hata: h }; },
    };

    const mod = gorev.ayar.mod === 'oku' ? 'oku' : 'duzenle';
    canli({ e: 'istek', ilk: gorev.tur === 1 });

    return new Promise((ok) => {
      surecKos(
        is,
        x.bin,
        x.arg({ mod, oturum: uye.oturum, model }),
        calismaAlani,
        x.girdi(prompt + (uye.oturum ? '' : x.not || '')),
        (o) => x.isle(o, e),
        (kod, err) => {
          calisan.surecler.delete(uye.id);
          canli({ e: 'cevap' });
          metinYay(true);
          const durduruldu = calisan.durdu || is.durdu;
          const hataMetni = durduruldu
            ? null
            : sonuc
              ? sonuc.hata && `${motorAd}: ${sonuc.hata}`
              : cevir('errHandoffExit', { name: motorAd, code: kod, detail: err.split('\n').at(-1).slice(0, 400) });
          const sinirVurdu = !!hataMetni && /rate.?limit|quota/i.test(hataMetni);
          ok({ metin: biriken, dosyalar: turDosyalar, hata: hataMetni, sinir: sinirVurdu, durduruldu });
        },
        x.ad === 'gemini' && { NO_BROWSER: 'true' },
      );
    });
  }

  const motorAdiBul = (m) => (m === 'claude' ? 'Claude' : HEDEFLER[m]?.ad || m);

  function yedekMotorBul(mevcut, denenen) {
    const adaylar = [];
    if (devirAyari?.oto && MOTORLAR.has(devirAyari.oto)) adaylar.push(devirAyari.oto);
    for (const m of ['gemini', 'codex', 'claude']) if (!adaylar.includes(m)) adaylar.push(m);
    for (const m of adaylar) {
      if (m === mevcut || denenen.has(m)) continue;
      if (m === 'claude') {
        if (sinirDolu(sinirAl(), devirAyari?.esik)) continue;
        return m;
      }
      if (aracBul(m)) return m;
    }
    return null;
  }

  async function uyeTurKos(gorev, uye, calisan, denenen = new Set()) {
    if (calisan.durdu || !gorev.uyeler.includes(uye)) return { sinir: false };
    const a = alanBul(uye.alan);
    if (!a) {
      uye.durum = 'hata';
      uye.hataSayisi++;
      akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'hata', metin: cevir('errAgentNotFound') });
      return { sinir: false };
    }

    const calismaKoku = (await dalHazirla(gorev, uye, a)) || a.kok;
    if (calisan.durdu) return { sinir: false };

    denenen.add(uye.motor);
    uye.durum = 'calisiyor';
    uye.sonIslem = cevir('thinking');
    uye.sonMetin = '';
    if (denenen.size === 1) uye.turSayisi++;
    durumYay(gorev);

    for (const kayit of gorev.pano.filter((p) => p && p.uyeId !== uye.id).slice(-6)) {
      etkilesimEkle(gorev, kayit, uye);
    }
    const prompt = turIstegi({
      gorev,
      uye,
      tur: gorev.tur,
      pano: gorev.pano,
      yonlendirmeler: gorev.yonlendirmeler,
      kisa: gorev.ayar.kisa,
    });
    const runId = crypto.randomUUID();
    const res = uye.motor === 'claude'
      ? await claudeTur(gorev, uye, a, calismaKoku, prompt, calisan, runId)
      : await baskaMotorTur(gorev, uye, a, calismaKoku, prompt, calisan, runId);

    if (res.durduruldu || calisan.durdu || !gorev.uyeler.includes(uye)) {
      if (!res.durduruldu && !calisan.durdu) return { sinir: false };
      uye.durum = 'durdu';
      uye.sonIslem = cevir('stopped');
      return { sinir: false };
    }

    // Limit dolduysa otomatik olarak kurulu başka bir motora devret ve aynı turda sürdür
    if (res.sinir) {
      const yedek = yedekMotorBul(uye.motor, denenen);
      if (yedek) {
        const eski = uye.motor;
        uye.motor = yedek;
        uye.model = null;
        uye.seviye = null;
        uye.oturum = null;
        uye.hataSayisi = 0;
        const kim = uye.rol ? `${uye.ad} (${uye.rol})` : uye.ad;
        akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'devir', metin: cevir('swHandoff', { name: kim, from: motorAdiBul(eski), to: motorAdiBul(yedek) }) });
        durumYay(gorev);
        return uyeTurKos(gorev, uye, calisan, denenen);
      }
    }

    let { tamam, temiz } = hedefTamamMi(res.metin);
    let ozet = ozetCikar(res.hata || temiz, 500);
    let dogrulamaHata = null;

    if (!res.hata && gorev.ayar.mod !== 'oku' && res.dosyalar.length) {
      const dogrula = await dosyaDogrula(res.dosyalar, calismaKoku);
      if (!dogrula.tamam) {
        tamam = false;
        dogrulamaHata = dogrula.hatalar;
        const ozetHata = dogrula.hatalar.map((x) => `${x.dosya}: ${x.hata}`).join('; ');
        ozet = kisalt(`${ozet ? ozet + ' ' : ''}[VERIFICATION FAILED: ${ozetHata}]`, 500);
        akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'hata', metin: `Verification failed: ${ozetHata}` });
      }
    }

    const panoKaydi = {
      tur: gorev.tur,
      uyeId: uye.id,
      alan: uye.alan,
      ad: uye.ad,
      rol: uye.rol,
      motor: uye.motor,
      model: uye.model || null,
      zaman: Date.now(),
      ozet,
      dosyalar: res.dosyalar.slice(0, 12),
      hedefTamam: !res.hata && tamam,
      hata: !!res.hata,
      ...(dogrulamaHata ? { dogrulamaHata } : {}),
    };
    gorev.pano.push(panoKaydi);
    if (gorev.pano.length > EN_COK_PANO) gorev.pano.splice(0, gorev.pano.length - EN_COK_PANO);
    bildir({ t: 'suru', e: 'pano', id: gorev.id, kayit: panoKaydi });

    if (res.hata) {
      uye.durum = 'hata';
      uye.hataSayisi++;
      uye.hedefTamam = false;
      uye.sonIslem = cevir('swAgentError');
      akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'hata', metin: kisalt(res.hata, 1000) });
    } else {
      uye.hataSayisi = 0;
      uye.hedefTamam = tamam;
      uye.durum = tamam ? 'tamam' : 'bekliyor';
      uye.sonIslem = tamam ? cevir('swAgentDone') : cevir('swAgentWaiting');
      if (temiz) akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'metin', metin: kisalt(temiz, 4000), hedefTamam: tamam });
    }
    durumYay(gorev);
    return { sinir: !!res.sinir };
  }

  async function kaynaklariHazirla(gorev) {
    gorev.kaynaklar ??= [];
    const metin = [gorev.hedef, ...(gorev.yonlendirmeler || []).map((y) => y?.metin || '')].join('\n');
    const adaylar = hedefUrlBul(metin, 8);
    const mevcut = new Set(gorev.kaynaklar.map((k) => k?.url).filter(Boolean));
    const yeni = adaylar.filter((u) => !mevcut.has(u));
    if (!yeni.length) return;
    const sonuclar = await Promise.allSettled(yeni.map(urlOzetGetir));
    for (let i = 0; i < sonuclar.length; i++) {
      const s = sonuclar[i];
      const kayit = s.status === 'fulfilled' ? s.value : { url: yeni[i], hata: 'unreachable' };
      if (!mevcut.has(kayit.url)) {
        gorev.kaynaklar.push(kayit);
        mevcut.add(kayit.url);
      }
    }
    if (gorev.kaynaklar.length > 12) gorev.kaynaklar.splice(0, gorev.kaynaklar.length - 12);
    yazBekle();
    durumYay(gorev);
  }

  async function dongu(gorev, calisan) {
    try {
      while (!calisan.durdu && !calisan.duraklatIstendi) {
        gorev.tur++;
        await kaynaklariHazirla(gorev);
        akisEkle(gorev, { t: 'tur', metin: gorev.ayar.turSiniri > 0 ? cevir('swRoundOf', { n: gorev.tur, max: gorev.ayar.turSiniri }) : cevir('swRound', { n: gorev.tur }) });
        durumYay(gorev);

        let sinirVurdu = false;
        const turUyeleri = [...gorev.uyeler];
        if (gorev.ayar.calisma === 'sirali') {
          for (const uye of turUyeleri) {
            if (calisan.durdu || calisan.duraklatIstendi) break;
            if (!gorev.uyeler.includes(uye)) continue;
            const r = await uyeTurKos(gorev, uye, calisan);
            if (r.sinir) { sinirVurdu = true; break; }
          }
        } else {
          const sonuclar = await Promise.allSettled(turUyeleri.map((uye) => uyeTurKos(gorev, uye, calisan)));
          sinirVurdu = sonuclar.some((x) => x.status === 'fulfilled' && x.value?.sinir);
        }

        if (calisan.durdu) break;
        if (sinirVurdu) {
          gorev.durum = 'duraklatildi';
          gorev.duraklamaNedeni = 'sinir';
          break;
        }
        if (gorev.uyeler.every((u) => u.hedefTamam)) {
          gorev.durum = 'tamam';
          gorev.duraklamaNedeni = null;
          gorev.bitis = Date.now();
          break;
        }
        if (gorev.uyeler.every((u) => u.hataSayisi >= 2)) {
          gorev.durum = 'duraklatildi';
          gorev.duraklamaNedeni = 'hata';
          break;
        }
        if (gorev.ayar.turSiniri > 0 && gorev.tur >= gorev.ayar.turSiniri) {
          gorev.durum = 'tamam';
          gorev.duraklamaNedeni = null;
          gorev.bitis = Date.now();
          break;
        }
        if (calisan.duraklatIstendi) {
          gorev.durum = 'duraklatildi';
          gorev.duraklamaNedeni = 'kullanici';
          break;
        }

        await bekle(gorev.ayar.bekleme * 1000, calisan);
      }
      if (calisan.duraklatIstendi && !calisan.durdu && gorev.durum === 'calisiyor') {
        gorev.durum = 'duraklatildi';
        gorev.duraklamaNedeni = 'kullanici';
      }
    } catch (e) {
      if (!calisan.durdu) {
        gorev.durum = 'hata';
        gorev.duraklamaNedeni = 'hata';
        akisEkle(gorev, { t: 'hata', metin: kisalt(e.message, 500) });
      }
    } finally {
      if (aktif === calisan) aktif = null;
      yazSimdi();
      durumYay(gorev);
    }
  }

  function uyeOlustur(u, { dal }) {
    const a = alanBul(u?.alan);
    if (!a || a.id === 'genel') throw hata(400, 'errAgentNotFound');
    const motor = MOTORLAR.has(u?.motor) ? u.motor : 'claude';
    if (motor !== 'claude' && !aracBul(motor)) throw hata(400, 'errHandoffMissing', null, { name: HEDEFLER[motor]?.ad || motor });
    if (dal && !gitKok(a.kok)) throw hata(400, 'errBranch');
    return {
      id: crypto.randomUUID(),
      alan: a.id,
      ad: a.ad || a.id,
      rol: typeof u?.rol === 'string' ? u.rol.trim().slice(0, 120) : '',
      motor,
      model: u?.model && modelGecerli(u.model) ? u.model : null,
      seviye: u?.seviye && SEVIYELER.includes(u.seviye) ? u.seviye : null,
      durum: 'bekliyor',
      sonIslem: cevir('swAgentWaiting'),
      sonMetin: '',
      oturum: null,
      dalKopya: null,
      dalAdi: '',
      turSayisi: 0,
      hataSayisi: 0,
      hedefTamam: false,
      dokunulan: [],
    };
  }

  function basla(g) {
    if (aktif) throw hata(409, 'errSwarmRunning');
    const hedef = typeof g?.hedef === 'string' ? g.hedef.trim().slice(0, 4000) : '';
    if (!hedef) throw hata(400, 'errSwarmGoal');

    const hamUyeler = Array.isArray(g?.uyeler) ? g.uyeler.slice(0, EN_COK_UYE) : [];
    if (!hamUyeler.length) throw hata(400, 'errSwarmAgents');

    const ayar = g.ayar || {};
    const mod = MODLAR.has(ayar.mod) ? ayar.mod : 'duzenle';
    const calisma = CALISMALAR.has(ayar.calisma) ? ayar.calisma : 'paralel';
    const turSiniriRaw = Number(ayar.turSiniri);
    const turSiniri = Number.isFinite(turSiniriRaw) ? (turSiniriRaw <= 0 ? 0 : Math.min(100, Math.round(turSiniriRaw))) : 5;
    const beklemeRaw = Number(ayar.bekleme);
    const bekleme = Number.isFinite(beklemeRaw) ? Math.max(0, Math.min(300, Math.round(beklemeRaw))) : 5;
    const dal = !!ayar.dal;

    const uyeler = hamUyeler.map((u) => uyeOlustur(u, { dal }));

    const gorev = {
      id: crypto.randomUUID(),
      hedef,
      durum: 'calisiyor',
      duraklamaNedeni: null,
      olusturma: Date.now(),
      guncelleme: Date.now(),
      bitis: null,
      ayar: {
        mod,
        calisma,
        turSiniri,
        bekleme,
        dal,
        model: ayar.model && modelGecerli(ayar.model) ? ayar.model : null,
        seviye: ayar.seviye && SEVIYELER.includes(ayar.seviye) ? ayar.seviye : null,
        kisa: ayar.kisa === true,
      },
      tur: 0,
      uyeler,
      pano: [],
      etkilesimler: [],
      kaynaklar: [],
      yonlendirmeler: [],
      akis: [],
      izinler: [],
    };

    gorevler.unshift(gorev);
    if (gorevler.length > EN_COK_GOREV) gorevler.length = EN_COK_GOREV;

    const calisan = { id: gorev.id, duraklatIstendi: false, durdu: false, bekleZaman: null, bekleCoz: null, surecler: new Map() };
    aktif = calisan;
    yazSimdi();
    durumYay(gorev);
    void dongu(gorev, calisan);
    return { gorev };
  }

  function duraklat(id) {
    const gorev = gorevBul(id);
    if (!aktif || aktif.id !== gorev.id) return { gorev };
    aktif.duraklatIstendi = true;
    gorev.durum = 'duraklatildi';
    gorev.duraklamaNedeni = 'kullanici';
    beklemeyiKes(aktif);
    yazSimdi();
    durumYay(gorev);
    return { gorev };
  }

  function devam(id) {
    if (aktif) throw hata(409, 'errSwarmRunning');
    const gorev = gorevBul(id);
    if (gorev.durum === 'tamam' && gorev.ayar.turSiniri > 0 && gorev.tur >= gorev.ayar.turSiniri) gorev.tur = 0;
    gorev.durum = 'calisiyor';
    gorev.duraklamaNedeni = null;
    gorev.bitis = null;
    for (const u of gorev.uyeler) {
      u.hataSayisi = 0;
      u.hedefTamam = false;
      u.durum = 'bekliyor';
      u.sonIslem = cevir('swAgentWaiting');
    }
    const calisan = { id: gorev.id, duraklatIstendi: false, durdu: false, bekleZaman: null, bekleCoz: null, surecler: new Map() };
    aktif = calisan;
    yazSimdi();
    durumYay(gorev);
    void dongu(gorev, calisan);
    return { gorev };
  }

  function dur(id) {
    const gorev = gorevBul(id);
    if (aktif && aktif.id === gorev.id) {
      const calisan = aktif;
      calisan.durdu = true;
      beklemeyiKes(calisan);
      for (const s of calisan.surecler.values()) {
        s.is.durdu = true;
        try { s.is.surec?.kill(); } catch {}
      }
      aktif = null;
    }
    for (const u of gorev.uyeler) {
      if (u.durum === 'calisiyor' || u.durum === 'bekliyor') {
        u.durum = 'durdu';
        u.sonIslem = cevir('stopped');
      }
    }
    gorev.durum = 'durdu';
    gorev.bitis = Date.now();
    yazSimdi();
    durumYay(gorev);
    return { gorev };
  }

  function yonlendir(id, metin) {
    const gorev = gorevBul(id);
    const t = typeof metin === 'string' ? metin.trim().slice(0, 2000) : '';
    if (!t) throw hata(400, 'errMessageEmpty');
    const kayit = { id: crypto.randomUUID(), zaman: Date.now(), metin: t, tur: gorev.tur + 1 };
    gorev.yonlendirmeler.push(kayit);
    if (gorev.yonlendirmeler.length > EN_COK_YON) gorev.yonlendirmeler.shift();
    akisEkle(gorev, { t: 'yon', metin: t });
    durumYay(gorev);
    return { kayit, gorev };
  }

  function izin(no, evet) {
    if (!aktif || typeof no !== 'string') return {};
    const gorev = gorevler.find((x) => x.id === aktif.id);
    for (const s of aktif.surecler.values()) {
      if (s.izinCoz(no, evet)) {
        const kayit = gorev?.izinler.find((i) => i.no === no);
        if (kayit) kayit.yanit = !!evet;
        if (gorev) durumYay(gorev);
        break;
      }
    }
    return {};
  }

  function sil(id) {
    if (typeof id !== 'string' || !ID.test(id)) throw hata(400, 'errSwarmNotFound');
    if (aktif?.id === id) throw hata(409, 'errSwarmRunning');
    gorevler = gorevler.filter((x) => x.id !== id);
    yazSimdi();
    bildir({ t: 'suru', e: 'sil', id });
    return {};
  }

  function hepsiniDurdur() {
    if (!aktif) return;
    const calisan = aktif;
    calisan.durdu = true;
    beklemeyiKes(calisan);
    for (const s of calisan.surecler.values()) {
      s.is.durdu = true;
      try { s.is.surec?.kill(); } catch {}
    }
    const gorev = gorevler.find((x) => x.id === calisan.id);
    if (gorev && gorev.durum === 'calisiyor') {
      gorev.durum = 'duraklatildi';
      gorev.duraklamaNedeni = 'restart';
      for (const u of gorev.uyeler) if (u.durum === 'calisiyor') u.durum = 'bekliyor';
    }
    aktif = null;
    yazSimdi();
  }

  function uyeEkle(id, u) {
    const gorev = gorevBul(id);
    if (gorev.durum === 'tamam') throw hata(409, 'errSwarmFinished');
    if (gorev.uyeler.length >= EN_COK_UYE) throw hata(400, 'errSwarmMaxAgents');
    const uye = uyeOlustur(u, { dal: gorev.ayar.dal });
    gorev.uyeler.push(uye);
    akisEkle(gorev, { uyeId: uye.id, alan: uye.alan, ad: uye.ad, t: 'uyeEkle', metin: cevir('swAgentAdded', { name: uye.rol ? `${uye.ad} (${uye.rol})` : uye.ad }) });
    yazSimdi();
    durumYay(gorev);
    return { uye, gorev };
  }

  function uyeCikar(id, uyeId) {
    const gorev = gorevBul(id);
    if (gorev.durum === 'tamam') throw hata(409, 'errSwarmFinished');
    const i = gorev.uyeler.findIndex((x) => x.id === uyeId);
    if (i < 0) throw hata(404, 'errAgentNotFound');
    if (gorev.uyeler.length <= 1) throw hata(400, 'errSwarmAgents');
    const [uye] = gorev.uyeler.splice(i, 1);
    if (aktif?.id === gorev.id && aktif.surecler.has(uyeId)) {
      const s = aktif.surecler.get(uyeId);
      aktif.surecler.delete(uyeId);
      s.is.durdu = true;
      try { s.is.surec?.kill(); } catch {}
    }
    akisEkle(gorev, { uyeId, alan: uye.alan, ad: uye.ad, t: 'uyeCikar', metin: cevir('swAgentRemoved', { name: uye.ad }) });
    yazSimdi();
    durumYay(gorev);
    return { gorev };
  }

  return {
    durum: () => ({ aktifId: aktif?.id || null, gorevler }),
    aktifMi: () => !!aktif,
    basla,
    duraklat,
    devam,
    dur,
    yonlendir,
    uyeEkle,
    uyeCikar,
    izin,
    sil,
    hepsiniDurdur,
  };
}
