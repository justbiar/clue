// Şu an kim çalışıyor: Clue'nun dışında açılmış Gemini ve ChatGPT, bir de Claude'un arkada süren komutları (onları arkaplan.mjs bulur).
// Yalnız işlem listesi ve programların klasörü okunur. Komut satırları istek metni taşıyabildiği için bu dosyadan dışarı çıkmaz.
import fsp from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { WINDOWS, duz } from './yol.mjs';

const MOTOR = { agy: 'gemini', gemini: 'gemini', codex: 'codex' };
const HIZMET = /^(app-server|mcp|mcp-server|acp|mic-serve|login|logout|models|help|install|update|plugins?|agents?|changelog|conversations)$/;

// `ps` satırı -> { pid, ust, motor, durum, model }. Tek seferlik istek çalışıyordur, terminalde açık duran yalnız açıktır.
export function islemCoz(satir) {
  const m = /^\s*(\d+)\s+(\d+)\s+(.+)$/.exec(satir); if (!m) return null;
  let l = m[3].trim().split(/\s+/); const ad = (s) => duz(s || '').split('/').at(-1).replace(/\.(m?js|exe)$/, '');
  if (/^(node|bun)$/.test(ad(l[0]))) l = l.slice(1);
  const motor = Object.hasOwn(MOTOR, ad(l[0])) ? MOTOR[ad(l[0])] : null, arg = l.slice(1);
  if (!motor || HIZMET.test(arg[0] || '') || arg.some((x) => /^--(hub|version|help)$/.test(x))) return null;
  const tek = motor === 'codex' ? /^(exec|e|review)$/.test(arg[0] || '') : arg.some((x) => /^(-p|--print|--prompt)(=|$)/.test(x));
  const model = / (?:--model|-m)[= ]([\w.:-]{2,60})(?= |$)/.exec(' ' + arg.slice(0, 40).join(' '))?.[1] || null;
  return { pid: +m[1], ust: +m[2], motor, durum: tek ? 'calisiyor' : 'acik', model };
}
// Bir işlemi başlatan en yakın Claude. ata: pid -> { ust, claude }. Claude, Gemini'yi geçici bir klasörde başlatabilir, o zaman yerini Claude'unki söyler.
const CLAUDE = /^(?:\S*\/)?(?:(?:node|bun)\s+)?(?:\/(?:(?! -).)*\/)?claude(?:\.exe)?(?=\s|$)/;
export const claudeMu = (komut) => CLAUDE.test(komut);
export function baslatan(pid, ata) {
  for (let p = ata.get(pid)?.ust, n = 0; p > 1 && n < 40; p = ata.get(p)?.ust, n++) if (ata.get(p)?.claude) return p;
  return null;
}
// `lsof -Fan`: yazmak için açık dosyalar
export function yazilanDosyalar(cikti) {
  const out = new Set(); let yaz = false;
  for (const s of cikti.split('\n')) if (s[0] === 'a') yaz = /[wu]/.test(s[1] || ''); else if (s[0] === 'n' && yaz) out.add(s.slice(1));
  return out;
}
const kos = (k, a) => new Promise((ok) => execFile(k, a, { timeout: 5000, maxBuffer: 16 << 20 }, (e, c) => ok(c || '')));
async function klasorler(pidler) {
  const out = new Map(); if (!pidler.length) return out;
  if (process.platform === 'linux') { await Promise.all(pidler.map(async (p) => { try { out.set(p, await fsp.readlink(`/proc/${p}/cwd`)); } catch {} })); return out; }
  let p = 0; for (const s of (await kos('lsof', ['-w', '-a', '-d', 'cwd', '-p', pidler.join(','), '-Fpn'])).split('\n')) if (s[0] === 'p') p = +s.slice(1); else if (s[0] === 'n') out.set(p, s.slice(1));
  return out;
}
async function motorlar() {
  const satirlar = (await kos('ps', ['-axo', 'pid=,ppid=,command='])).split('\n'), l = satirlar.map(islemCoz).filter(Boolean), hepsi = new Set(l.map((x) => x.pid));
  const kok = l.filter((x) => !hepsi.has(x.ust)); if (!kok.length) return [];
  const ata = new Map(satirlar.flatMap((s) => { const m = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(s); return m ? [[+m[1], { ust: +m[2], claude: claudeMu(m[3]) }]] : []; }));
  for (const x of kok) x.claude = baslatan(x.pid, ata);
  const yer = await klasorler([...new Set(kok.flatMap((x) => (x.claude ? [x.pid, x.claude] : [x.pid])))]);   // `codex` kendini ikinci kez başlatır, bir kez sayılır
  return kok.flatMap(({ pid, ust, motor, durum, model, claude }) => (yer.has(pid) ? [{ motor, durum, model, bizim: ust === process.pid, klasor: yer.get(pid), sahip: yer.get(claude) || null }] : []));
}
// alanlar: [{ id, kok, slug }], arka: arka planda süren her komutun proje klasörü (arkaplan.mjs bulur)
// -> { alanlar: { ajan: { motorlar, arka: adet } }, disarda: [{ motor, durum, model, alan, klasor }] }
// motorlar Clue'nun kendi başlattıklarıdır. Dışarıda açılanlar haritada kendi başına birer ajandır, bilinmeyen klasörde olsalar da.
export function dagit(alanlar, motorlar, arka) {
  const out = { alanlar: {}, disarda: [] }, al = (id) => (out.alanlar[id] ??= { motorlar: [], arka: 0 });
  const bul = (k) => k && alanlar.filter((q) => k === q.kok || k.startsWith(q.kok + '/')).sort((p, q) => q.kok.length - p.kok.length)[0];
  for (const { klasor, sahip, bizim, ...x } of motorlar) {
    const alan = bul(klasor) || bul(sahip); if (bizim && !alan) continue;
    const y = bizim ? x : { ...x, alan: alan?.id || null, klasor: ((!bul(klasor) && sahip) || klasor).split('/').at(-1) || '/' }, l = bizim ? al(alan.id).motorlar : out.disarda;
    const eski = l.find((q) => q.motor === y.motor && q.alan === y.alan && (y.alan || q.klasor === y.klasor));
    if (!eski) l.push(y); else if (eski.durum === 'acik' && y.durum === 'calisiyor') Object.assign(eski, y);
  }
  for (const s of arka) { const alan = alanlar.find((x) => x.slug === s); if (alan) al(alan.id).arka++; }
  return out;
}
export const kimCalisiyor = async (alanlar, arka) => (WINDOWS ? { alanlar: {}, disarda: [] } : dagit(alanlar, await motorlar(), arka));
