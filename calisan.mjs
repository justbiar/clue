// Şu an kim çalışıyor: Clue'nun dışında açılmış Gemini ve ChatGPT, bir de Claude'un arkada süren komutları.
// Yalnız işlem listesi ve açık dosyalar okunur. Komut satırları istek metni taşıyabildiği için bu dosyadan dışarı çıkmaz.
import fsp from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path, { WINDOWS, duz } from './yol.mjs';

const MOTOR = { agy: 'gemini', gemini: 'gemini', codex: 'codex' };
const HIZMET = /^(app-server|mcp|mcp-server|acp|mic-serve|login|logout|models|help|install|update|plugins?|agents?|changelog|conversations)$/;
const GUN = 864e5, YENI = 8000;   // kısa komutlar sayılmaz, Claude onları beklerken zaten çalışıyor görünür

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
  const l = (await kos('ps', ['-axo', 'pid=,ppid=,command='])).split('\n').map(islemCoz).filter(Boolean), hepsi = new Set(l.map((x) => x.pid));
  const kok = l.filter((x) => !hepsi.has(x.ust)), yer = await klasorler(kok.map((x) => x.pid));   // `codex` kendini ikinci kez başlatır, bir kez sayılır
  return kok.flatMap(({ pid, motor, durum, model }) => (yer.has(pid) ? [{ motor, durum, model, klasor: yer.get(pid) }] : []));
}
// Claude her arka plan komutunun çıktısını <geçici>/<proje>/<sohbet>/tasks/<no>.output dosyasına yazar.
async function arkadakiler(gecici, sluglar) {
  const l = [], ls = (p) => fsp.readdir(p).catch(() => []);
  await Promise.all(sluglar.map(async (s) => { for (const o of await ls(path.join(gecici, s))) for (const f of await ls(path.join(gecici, s, o, 'tasks'))) if (f.endsWith('.output')) {
    const p = path.join(gecici, s, o, 'tasks', f), d = await fsp.lstat(p).catch(() => null), simdi = Date.now();
    if (d?.isFile() && simdi - d.mtimeMs < GUN && simdi - (d.birthtimeMs || 0) > YENI) l.push(p);
  } }));
  if (!l.length) return [];
  return [...yazilanDosyalar(await kos('lsof', ['-w', '-Fan', '--', ...l]))].map((p) => p.split('/').at(-4));
}
// alanlar: [{ id, kok, slug }] -> { ajan: { motorlar: [{ motor, durum, model }], arka: adet } }
export async function kimCalisiyor(alanlar, gecici) {
  if (WINDOWS) return {};
  const out = {}, al = (id) => (out[id] ??= { motorlar: [], arka: 0 }), yer = await fsp.realpath(gecici).catch(() => null);
  const [m, a] = await Promise.all([motorlar(), yer ? arkadakiler(yer, alanlar.map((x) => x.slug)) : []]);
  for (const { klasor, ...x } of m) {
    const alan = alanlar.filter((q) => klasor === q.kok || klasor.startsWith(q.kok + '/')).sort((p, q) => q.kok.length - p.kok.length)[0]; if (!alan) continue;
    const l = al(alan.id).motorlar, eski = l.find((y) => y.motor === x.motor);
    if (!eski) l.push(x); else if (eski.durum === 'acik' && x.durum === 'calisiyor') Object.assign(eski, x);
  }
  for (const s of a) { const alan = alanlar.find((x) => x.slug === s); if (alan) al(alan.id).arka++; }
  return out;
}
