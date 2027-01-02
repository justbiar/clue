// Dosya sistemine dokunmayan mantık: bağlantı bulma, yol çözme, ajan görünürlüğü.
import path, { WINDOWS, yolIci } from './yol.mjs';

export const sluglastir = (p) => p.replace(/[^a-zA-Z0-9]/g, '-');
const YER_TUTUCU = /[<>*{}…]|YYYY|XX/;

function kodBloklari(text) {
  const out = [];
  let acik = null, bas = 0;
  for (const satir of text.split('\n')) {
    const m = /^[ \t]*(`{3,}|~{3,})([^\n]*)$/.exec(satir);
    if (m) {
      const [, isaret, kalan] = m;
      if (!acik) {
        // Backtick fences cannot have backticks in their info string.
        if (isaret[0] !== '`' || !kalan.includes('`')) acik = { bas, isaret };
      } else if (isaret[0] === acik.isaret[0] && isaret.length >= acik.isaret.length && /^[ \t\r]*$/.test(kalan)) {
        out.push([acik.bas, bas + satir.length]);
        acik = null;
      }
    }
    bas += satir.length + 1;
  }
  if (acik) out.push([acik.bas, text.length]);
  return out;
}

// Markdown bağlantısında yol URL gibi yazılabilir: "my%20file.md". Bozuk kodlama olduğu gibi kalır.
const kodCoz = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const kodla = (s) => s.replace(/[\s%#?()<>]/g, (c) => (c === '(' ? '%28' : c === ')' ? '%29' : encodeURIComponent(c)));

// Metindeki .md ve klasör göndermeleri. bas/son, yolun kendisinin konumudur.
// kodlu: taşımada yeni yol URL gibi yazılır. <açılı> bağlantıda yalnız boşluk serbesttir.
export function baglantilariBul(text) {
  const bloklar = kodBloklari(text);
  const bulunan = [];
  const dolu = (a, b) => bloklar.some(([x, y]) => a < y && b > x) || bulunan.some((l) => a < l.son && b > l.bas);
  const ekle = (tur, ref, bas) => { if (!dolu(bas, bas + ref.length)) bulunan.push({ tur, ref, bas, son: bas + ref.length }); };
  const gez = (re, fn) => { for (const m of text.matchAll(re)) fn(m); };
  gez(/\]\(<?([^)<>\n]+?\.md)(?:#[^)>\n]*)?>?(?:\s+"[^"\n]*")?\)/g, (m) => {
    if (/^[a-z]+:/i.test(m[1])) return;
    const bas = m.index + m[0].indexOf(m[1]), son = bas + m[1].length, ref = kodCoz(m[1]);
    if (!dolu(bas, son)) bulunan.push({ tur: 'link', ref, bas, son, kodlu: m[0][2] !== '<' || ref !== m[1] });
  });
  gez(/\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g, (m) => ekle('wiki', m[1], m.index + 2));
  gez(/`([^`\n]+?\.md)`/g, (m) => ekle('kod', m[1], m.index + 1));
  gez(/`([^`\n]+?\/)`/g, (m) => ekle('klasor', m[1], m.index + 1));
  // satır içi kodun içindeki @yol içe aktarma sayılmaz
  const kodlar = [...text.matchAll(/`[^`\n]+`/g)].map((m) => [m.index, m.index + m[0].length]);
  const kodda = (i) => kodlar.some(([a, b]) => i >= a && i < b);
  gez(/(^|\s)@((?:\\ |[^\s`])+?\.md)(?=\s|$|[.,;:)])/gm, (m) => {
    const bas = m.index + m[1].length + 1;
    if (!kodda(bas)) ekle('ice', m[2], bas);
  });
  gez(/(?<![\w\/`(\[~.@-])((?:~\/|\.\.?\/)?(?:[\p{L}\d_.-]+\/)+[\p{L}\d_.-]+\.md)\b/gu, (m) => {
    if (!kodda(m.index)) ekle('duz', m[1], m.index);
  });
  return bulunan.sort((a, b) => a.bas - b.bas);
}

// ctx: { kok, ev, var: yol => bool, diskteVar?: yol => bool, klasorVar: yol => bool, adla: ad => [yol] }
export function coz(ref, tur, dosya, ctx) {
  const ham = ref.replace(/\\ /g, ' ');
  if (tur === 'wiki') {
    const a = ctx.adla(path.basename(ham).replace(/\.md$/, ''));
    return a.length ? { hedef: a[0], bicim: 'wiki' } : { hedef: null, kirik: false };
  }
  if (tur === 'klasor') {
    const parca = ham.split('/');
    const i = parca.findIndex((x) => YER_TUTUCU.test(x));
    const kisa = i >= 0 ? parca.slice(0, i).join('/') + '/' : ham;
    if (!kisa.replace(/\//g, '')) return { hedef: null, kirik: false };
    const adaylar = kisa.startsWith('~/') ? [path.join(ctx.ev, kisa.slice(2))]
      : kisa.startsWith('/') ? [kisa] : [path.resolve(path.dirname(dosya), kisa), path.resolve(ctx.kok, kisa)];
    const k = adaylar.map((x) => x.replace(/\/$/, '')).find((x) => x !== ctx.kok && ctx.klasorVar(x));
    return { klasor: k || null, hedef: null, kirik: false };
  }
  if (YER_TUTUCU.test(ham)) return { hedef: null, kirik: false };
  if (ham.startsWith('~/')) return sonuc(path.join(ctx.ev, ham.slice(2)), 'ev');
  if (path.isAbsolute(ham)) return sonuc(path.normalize(ham), 'mutlak');
  const goreli = path.resolve(path.dirname(dosya), ham);
  if (ctx.var(goreli)) return { hedef: goreli, bicim: 'goreli' };
  if (tur === 'ice') return { hedef: null, kirik: !ctx.diskteVar?.(goreli) };
  let d = path.dirname(dosya), diskte = !!ctx.diskteVar?.(goreli);
  while (yolIci(d, ctx.kok) && (WINDOWS ? d.toLowerCase() !== ctx.kok.toLowerCase() : d !== ctx.kok)) {
    d = path.dirname(d);
    const y = path.resolve(d, ham);
    if (ctx.var(y)) return { hedef: y, bicim: 'kok' };
    diskte ||= !!ctx.diskteVar?.(y);
  }
  const kokte = path.resolve(ctx.kok, ham);
  if (ctx.var(kokte)) return { hedef: kokte, bicim: 'kok' };
  if (diskte || ctx.diskteVar?.(kokte)) return { hedef: null, kirik: false };
  if (!ham.includes('/')) {
    const a = ctx.adla(ham.replace(/\.md$/, ''));
    return a.length === 1 ? { hedef: a[0], bicim: 'ad' } : { hedef: null, kirik: false };
  }
  if (ctx.sonek?.(ham)) return { hedef: null, kirik: false }; // "shorts/adaylar.md" gibi her videoda bulunan yol
  // düz yazıdaki yol, ilk klasörü burada yoksa başka bir yeri anlatıyordur
  if (tur === 'duz' && !ctx.klasorVar(path.resolve(path.dirname(dosya), ham.split('/')[0])) && !ctx.klasorVar(path.join(ctx.kok, ham.split('/')[0]))) return { hedef: null, kirik: false };
  return { hedef: null, kirik: !/\s/.test(ham) };
  function sonuc(y, bicim) { return ctx.var(y) ? { hedef: y, bicim } : { hedef: null, kirik: !/\s/.test(ham) && yolIci(y, ctx.kok) && !ctx.diskteVar?.(y) }; }
}

// Bir dosya taşınınca göndermenin yeni yazılışı, eski biçimi koruyarak.
export function yeniRef(l, kaynakDosya, hedef, kok, ev) {
  const bosluk = (s) => (l.tur === 'ice' ? s.replace(/ /g, '\\ ') : l.kodlu || (l.tur === 'link' && /[%#?()<>]/.test(s)) ? kodla(s) : s);
  const icinde = yolIci(hedef, kok);
  const evli = yolIci(hedef, ev) ? '~/' + path.relative(ev, hedef) : hedef;
  if (l.bicim === 'wiki') return path.basename(hedef, '.md');
  if (l.bicim === 'ev' || l.bicim === 'mutlak' || !icinde) return bosluk(l.bicim === 'mutlak' ? hedef : evli);
  if (l.bicim === 'goreli' || l.tur === 'ice' || l.tur === 'link') return bosluk(path.relative(path.dirname(kaynakDosya), hedef));
  return path.relative(kok, hedef);
}

export function desenRegex(p) {
  let s = '';
  for (let i = 0; i < p.length; i++) {
    if (p.startsWith('**/', i)) { s += '(?:.*/)?'; i += 2; }
    else if (p.startsWith('**', i)) { s += '.*'; i++; }
    else if (p[i] === '*') s += '[^/]*';
    else if (p[i] === '?') s += '[^/]';
    else s += p[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + s + '(?:/.*)?$', WINDOWS ? 'i' : '');
}

// Claude Code izin kurallarında C:/klasor yolunu /c/klasor diye yazar.
export const okumaYasagi = (p) => `Read(/${p.replace(/^([a-z]):\//i, (_, s) => `/${s.toLowerCase()}/`)})`;
// "Read(//mutlak/yol)" biçimindeki kuralı mutlak desene çevirir.
export function okumaKurali(kural, ayarKlasoru, kok, ev) {
  const m = /^Read\((.+)\)$/.exec(kural);
  if (!m) return null;
  const p = m[1];
  if (p.startsWith('//')) return desenRegex(WINDOWS ? p.slice(1).replace(/^\/([a-z])\//i, '$1:/') : p.slice(1));
  if (p.startsWith('~/')) return desenRegex(path.join(ev, p.slice(2)));
  if (p.startsWith('/')) return desenRegex(path.join(ayarKlasoru, p));
  const q = p.replace(/^\.\//, '');
  return desenRegex(q.includes('/') ? path.join(kok, q) : path.join(kok, '**', q));
}

// Kaba tahmin: dört karakter yaklaşık bir token. Gerçek sayı modele ve dile göre değişir.
export function tokenTahmini(text) {
  let n = 0;
  for (const _ of text) n++;
  return Math.ceil(n / 4);
}

export function basligiBul(text, yol) {
  const g = text.replace(/^---\r?\n[\s\S]*?\n---\r?\n?/, '');
  const m = /^#\s+(.+)$/m.exec(g);
  return m ? m[1].replace(/[`*_]/g, '').trim() : path.basename(yol, '.md');
}

// Bir ajanın her dosya için durumu: bastan, yol, klasor, habersiz, gizli
export function ajanDurumu({ baslangic, dosyalar, gizliMi, haricMi }) {
  const durum = {};
  const kuyruk = [];
  const klasorler = new Set();
  const koy = (p, d, adim, kim) => {
    if (!dosyalar.has(p) || durum[p]) return;
    if (gizliMi(p)) { durum[p] = { d: 'gizli' }; return; }
    durum[p] = { d, adim, kim };
    kuyruk.push(p);
  };
  // 1. baştan yüklenenler ve onların @ ile çağırdıkları (en çok 4 adım)
  let sira = baslangic.map((p) => [p, 0, null]);
  while (sira.length) {
    const sonraki = [];
    for (const [p, n, kim] of sira) {
      if (durum[p] || haricMi(p)) continue;
      koy(p, 'bastan', 0, kim);
      if (durum[p]?.d !== 'bastan' || n >= 4) continue;
      for (const l of dosyalar.get(p).baglar) if (l.tur === 'ice' && l.hedef) sonraki.push([l.hedef, n + 1, p]);
    }
    sira = sonraki;
  }
  // 2. göndermeleri izleyerek ulaşılanlar
  for (let i = 0; i < kuyruk.length; i++) {
    const p = kuyruk[i];
    for (const l of dosyalar.get(p).baglar) {
      if (l.hedef) koy(l.hedef, 'yol', durum[p].adim + 1, p);
      else if (l.klasor) klasorler.add(l.klasor);
    }
  }
  return { durum, klasorler };
}

export const MOTORLAR = ['claude', 'gemini', 'codex'];

export function ortakKopruVarMi(metin, hedef = 'AGENTS.md') {
  if (typeof metin !== 'string' || !metin) return false;
  const temiz = hedef.replace(/^\.\//, '');
  return baglantilariBul(metin).some((l) => l.tur === 'ice' && l.ref.replace(/^\.\//, '') === temiz);
}

export function ortakKopruEkle(metin, hedef = 'AGENTS.md') {
  const ham = typeof metin === 'string' ? metin : '';
  if (ortakKopruVarMi(ham, hedef)) return ham;
  if (!ham.trim()) return `@${hedef}\n`;
  const son = /\r?\n\r?\n$/.test(ham) ? '' : /\r?\n$/.test(ham) ? '\n' : '\n\n';
  return `${ham}${son}@${hedef}\n`;
}

// Proje kural dosyalarının motorlar arası uyumunu hesaplar.
export function uyumHesapla({ kok, varMi, oku, motorDurum }) {
  const bul = (adaylar) => adaylar.map((rel) => path.join(kok, rel)).find((p) => varMi(p)) || null;
  const agents = bul(['AGENTS.md']);
  const claude = bul(['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md']);
  const gemini = bul(['GEMINI.md', '.gemini/GEMINI.md']);
  const eksikDosyalar = [];
  if (!agents) eksikDosyalar.push('AGENTS.md');
  if (!claude) eksikDosyalar.push('CLAUDE.md');
  if (!gemini) eksikDosyalar.push('GEMINI.md');
  const projeBastanVar = (m) => Object.entries(motorDurum[m] || {}).some(([p, s]) => s?.d === 'bastan' && yolIci(p, kok));
  const eksikMotorlar = MOTORLAR.filter((m) => !projeBastanVar(m));
  const ortakBagli = {
    claude: Boolean(agents && motorDurum.claude?.[agents]?.d === 'bastan'),
    gemini: Boolean(agents && motorDurum.gemini?.[agents]?.d === 'bastan' && (!gemini || ortakKopruVarMi(oku(gemini) || '', path.relative(path.dirname(gemini), agents)))),
    codex: Boolean(agents && motorDurum.codex?.[agents]?.d === 'bastan'),
  };
  const kopukMotorlar = [];
  if (agents && claude && !ortakBagli.claude) kopukMotorlar.push('claude');
  if (agents && gemini && !ortakBagli.gemini) kopukMotorlar.push('gemini');
  const durum = !agents && !claude && !gemini && eksikMotorlar.length === MOTORLAR.length
    ? 'bos'
    : eksikDosyalar.length > 0 || eksikMotorlar.length > 0
      ? 'eksik'
      : kopukMotorlar.length > 0
        ? 'kopuk'
        : 'ortak';
  return {
    durum,
    uyari: durum !== 'ortak',
    dosyalar: { agents, claude, gemini },
    eksikDosyalar,
    eksikMotorlar,
    kopukMotorlar,
    ortakBagli,
  };
}
