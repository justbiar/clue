// Clue: yerel sunucu. Yalnız 127.0.0.1'i dinler.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path, { WINDOWS, duz, yolIci } from './yol.mjs';
import { yerler, neYapti, yazarMi, gecmisHareket, eylem, sekmeBekle, sekmeOgren } from './hareket.mjs';
import crypto from 'node:crypto';
import { turIzle } from './tur.mjs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { baglantilariBul, coz, yeniRef, basligiBul, tokenTahmini, ajanDurumu, okumaKurali, okumaYasagi, desenRegex, sluglastir, MOTORLAR, ortakKopruEkle, uyumHesapla } from './cekirdek.mjs';
import { chatDefteri } from './onbellek.mjs';
import { oturumDefteri } from './oturum.mjs';
import { sohbetKayitDefteri } from './sohbetkayit.mjs';
import { araclar, calisanlar, kuruluYerler } from './araclar.mjs';
import { arkaplanDefteri } from './arkaplan.mjs';
import { kullanimDefteri, ozetle, baslangic, hookAdi, etki, FIYAT_TARIHI } from './kullanim.mjs';
import { terminaller, TERMINAL_VAR, ptyAc, ptyKapat, duzYazi } from './terminal.mjs';
import { sesler, SES_VAR, guvenliKlasor } from './ses.mjs';
import { modelleriSor, geminiModelleriSor, geminiModelSec, codexModelleriOku, limitSor, modelGecerli, SEVIYELER } from './modeller.mjs';
import { ARACLAR, HEDEFLER, konusma, anlati, sinirOku, sinirDolu, sinirHatasi, kullanim, sonKullanim, pencere } from './devir.mjs';
import { MAC, EV, VERI_YERI, CLAUDE_UYGULAMASI, copeAt, baglantiAc, baslat, komutBul, komutCoz, altOrtam } from './sistem.mjs';
import { kutular, aciklama } from './detay.mjs';
import { kimCalisiyor } from './calisan.mjs';
import { suruDefteri } from './suru.mjs';
import { kuralListesi, tekrarlar, celiskiler, altKapsam, kuralIzi, soru, cevapCoz, SEMA, YONERGE } from './kurallar.mjs';
import { cevirici } from './public/ceviri.js';

const BURASI = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.DEFTER_PORT || 8791);
const VERI = duz(process.env.DEFTER_VERI) || VERI_YERI;
const TARANAN = duz(process.env.DEFTER_KOK) || path.join(EV, 'Desktop');
const TEK = !!process.env.DEFTER_TEK;   // taranan klasörün kendisi bir projedir
const CLAUDE = duz(process.env.DEFTER_CLAUDE_DIR) || path.join(EV, '.claude');
const GEMINI_DIR = duz(process.env.DEFTER_GEMINI_DIR) || (process.env.DEFTER_CLAUDE_DIR ? path.join(path.dirname(CLAUDE), 'gemini') : path.join(EV, '.gemini'));
const CODEX_DIR = duz(process.env.DEFTER_CODEX_DIR) || (process.env.DEFTER_CLAUDE_DIR ? path.join(path.dirname(CLAUDE), 'codex') : path.join(EV, '.codex'));
const AGENTS_DIR = duz(process.env.DEFTER_AGENTS_DIR) || (process.env.DEFTER_CLAUDE_DIR ? path.join(path.dirname(CLAUDE), 'agents') : path.join(EV, '.agents'));
const GORUNUR_NOKTA = new Set(['.claude', '.gemini', '.agents', '.agent', '.codex']);
const GENEL_DOSYALAR = [
  [path.join(GEMINI_DIR, 'GEMINI.md'), '.gemini/GEMINI.md'],
  [path.join(AGENTS_DIR, 'AGENTS.md'), '.agents/AGENTS.md'],
  [path.join(CODEX_DIR, 'AGENTS.md'), '.codex/AGENTS.md'],
  [path.join(CODEX_DIR, 'AGENTS.override.md'), '.codex/AGENTS.override.md'],
];
const GENEL_KLASORLER = [
  [path.join(GEMINI_DIR, 'config', 'rules'), '.gemini/config/rules'],
  [path.join(GEMINI_DIR, 'rules'), '.gemini/rules'],
  [path.join(AGENTS_DIR, 'rules'), '.agents/rules'],
  [path.join(CODEX_DIR, 'rules'), '.codex/rules'],
];
const GEMINI_PLUGINS_DIR = path.join(GEMINI_DIR, 'config', 'plugins');
const GENEL_SKILL_KLASORLER = [
  [path.join(CLAUDE, 'skills'), 'skills'],
  [path.join(AGENTS_DIR, 'skills'), '.agents/skills'],
  [path.join(GEMINI_DIR, 'config', 'skills'), '.gemini/config/skills'],
  [path.join(GEMINI_DIR, 'skills'), '.gemini/skills'],
  [path.join(CODEX_DIR, 'skills'), '.codex/skills'],
];
function skillDosyalari(dir, on, fn) {
  let l; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const g of l) {
    if (g.name.startsWith('.') || g.isSymbolicLink() || !g.isDirectory()) continue;
    const p = path.join(dir, g.name, 'SKILL.md');
    if (normalDosya(p)) fn(p, `${on}/${g.name}/SKILL.md`);
  }
}
function pluginSkillDosyalari(dir, on, fn) {
  let l; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const g of l) {
    if (g.name.startsWith('.') || g.isSymbolicLink() || !g.isDirectory()) continue;
    skillDosyalari(path.join(dir, g.name, 'skills'), `${on}/${g.name}/skills`, fn);
  }
}
function genelRel(p) {
  for (const [yol, rel] of GENEL_DOSYALAR) if (p === yol) return rel;
  for (const [dir, on] of GENEL_KLASORLER) if (yolIci(p, dir) && p !== dir) return on + '/' + path.relative(dir, p);
  for (const [dir, on] of GENEL_SKILL_KLASORLER) {
    if (yolIci(p, dir) && p !== dir) {
      const parca = path.relative(dir, p).split('/');
      if (parca.length === 2 && !parca[0].startsWith('.') && parca[1] === 'SKILL.md') return `${on}/${parca[0]}/SKILL.md`;
    }
  }
  if (yolIci(p, GEMINI_PLUGINS_DIR) && p !== GEMINI_PLUGINS_DIR) {
    const parca = path.relative(GEMINI_PLUGINS_DIR, p).split('/');
    if (parca.length === 4 && !parca[0].startsWith('.') && parca[1] === 'skills' && !parca[2].startsWith('.') && parca[3] === 'SKILL.md') {
      return `.gemini/plugins/${parca[0]}/skills/${parca[2]}/SKILL.md`;
    }
  }
  return null;
}
const CLAUDE_JSON = process.env.DEFTER_CLAUDE_DIR ? path.join(CLAUDE, '.claude.json') : path.join(EV, '.claude.json');
const PROJELER = process.env.DEFTER_PROJELER || path.join(CLAUDE, 'projects');
const MASAUSTU = process.env.DEFTER_MASAUSTU || path.join(CLAUDE_UYGULAMASI, 'claude-code-sessions');
const ONBELLEK = process.env.DEFTER_ONBELLEK || path.join(CLAUDE_UYGULAMASI, 'IndexedDB/https_claude.ai_0.indexeddb.blob');
const komut = komutBul(process.env.DEFTER_BIN);
const claudeBin = () => komut('claude') || (process.env.DEFTER_BIN ? path.join(process.env.DEFTER_BIN, 'claude') : 'claude');   // testte gerçek Claude asla açılmaz
const ANAHTAR = crypto.randomBytes(24).toString('hex');
const ANAHTAR_BUF = Buffer.from(ANAHTAR);
const anahtarEsit = (k) => {
  if (typeof k !== 'string') return false;
  const b = Buffer.from(k);
  return b.length === ANAHTAR_BUF.length && crypto.timingSafeEqual(b, ANAHTAR_BUF);
};
const IZINLI_ORIGIN = new Set([`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`]);
const ATLA = new Set(['node_modules', 'venv', 'dist', 'build', 'target', '__pycache__', 'site-packages', 'Pods']);
const GENEL = 'genel';
fs.mkdirSync(VERI, { recursive: true, mode: 0o700 });
fs.mkdirSync(path.join(VERI, 'gecmis'), { recursive: true, mode: 0o700 });

const oturumlar = oturumDefteri({ masaustu: MASAUSTU, projeler: PROJELER, veri: VERI, hata: (...a) => hata(...a) });
const chatler = chatDefteri(ONBELLEK);
const sohbetKaydi = sohbetKayitDefteri({ veri: VERI, hata: (...a) => hata(...a) });

const ozet = (s) => crypto.createHash('sha1').update(s).digest('hex');
const oku = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
const normalDosya = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
// Arayüz dili: sayfa her istekte x-dil başlığıyla bildirir. Metinler public/diller içindedir, eksik olan İngilizceden gelir.
const DIL_KLASORU = path.join(BURASI, 'public/diller');
const DILLER = Object.fromEntries(fs.readdirSync(DIL_KLASORU).filter((x) => x.endsWith('.json')).sort().map((x) => [x.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DIL_KLASORU, x), 'utf8'))]));
const istekDili = new AsyncLocalStorage();
const dil = () => istekDili.getStore() || 'en';
const cevir = (anahtar, deger) => cevirici(dil(), DILLER[dil()], DILLER.en)(anahtar, deger);
// Metnin bütün dillerdeki hâllerini tanıyan düzenli ifade parçası: dosyalar başka dilde yazılmış olabilir.
const herDilde = (anahtar, yer = '') => Object.values(DILLER).map((m) => m[anahtar]).filter(Boolean).map((m) => m.split(/\{\w+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(yer)).join('|');
// Yeni ajan şablonları: public/sablonlar/<id>.<dil>.md. İlk satır listedeki addır, kopyalanmaz. İstenen dilde yoksa İngilizcesi.
const SABLON_KLASORU = path.join(BURASI, 'public/sablonlar');
const sablonlar = () => fs.readdirSync(SABLON_KLASORU).filter((x) => x.endsWith('.en.md')).sort().map((x) => {
  const id = x.slice(0, -6), m = (oku(path.join(SABLON_KLASORU, `${id}.${dil()}.md`)) ?? oku(path.join(SABLON_KLASORU, x))).replace(/\r\n/g, '\n');
  const [, ad = id, metin = m] = /^<!-- *(.+?) *-->\n([\s\S]*)$/.exec(m) || [];
  return { id, ad, metin };
});
const hata = (kod, anahtar, ek, deger) => Object.assign(new Error(cevir(anahtar, deger)), { kod, ek });

let alanlar = [];               // { id, ad, kok, hafiza }
const dosyalar = new Map();     // yol -> { yol, alan, rel, hafiza, metin, baslik, satir, token, mtime, baglar }
const klasorSeti = new Set();
let adDizini = new Map();
const kendiYazdigim = new Map(); // yol -> özet

// ---------- tarama ----------
function gez(kok, fn, derinlik = 0) {
  let girdiler;
  try { girdiler = fs.readdirSync(kok, { withFileTypes: true }); } catch { return; }
  klasorSeti.add(kok);
  for (const g of girdiler) {
    if (g.isSymbolicLink()) continue;
    const p = path.join(kok, g.name);
    if (g.isDirectory()) {
      if (ATLA.has(g.name) || (g.name === 'worktrees' && kok.endsWith('/.claude')) || g.name.endsWith('.app') || (g.name.startsWith('.') && !GORUNUR_NOKTA.has(g.name)) || derinlik > 9) continue;
      gez(p, fn, derinlik + 1);
    } else if (g.name.endsWith('.md')) fn(p);
  }
}
const UYGULAMA_DOSYASI = path.join('.claude', 'rules', 'defter.md');
const ORTAK_KLASOR = path.join('.claude', 'rules', 'defter-ortak');   // başka klasördeki kuralların eşitlenen kopyaları

function dosyaOku(p, alan, rel, hafiza) {
  const metin = oku(p);
  if (metin === null) return null;
  return { yol: p, alan: alan.id, rel, hafiza, metin, ara: Object.create(null), baslik: basligiBul(metin, p), satir: metin.split('\n').length - (metin.endsWith('\n') ? 1 : 0), token: tokenTahmini(metin), mtime: fs.statSync(p).mtimeMs, baglar: [] };
}

function alanlariBul() {
  const liste = [], ekle = (kok) => { const ad = path.basename(kok); liste.push({ id: ad, ad, kok, hafiza: path.join(CLAUDE, 'projects', sluglastir(kok), 'memory') }); };
  if (TEK) ekle(TARANAN);
  else for (const g of fs.readdirSync(TARANAN, { withFileTypes: true })) {
    if (!g.isDirectory() || g.name.startsWith('.') || g.name.endsWith('.app')) continue;
    const kok = path.join(TARANAN, g.name);
    if (kok === BURASI) continue;
    ekle(kok);
  }
  liste.push({ id: GENEL, ad: '', kok: CLAUDE, hafiza: null });
  return liste;
}

function tara() {
  dosyalar.clear(); klasorSeti.clear();
  alanlar = alanlariBul().filter((a) => {
    const once = dosyalar.size;
    const ekle = (p, rel, hafiza = false) => { const d = dosyaOku(p, a, rel, hafiza); if (d) dosyalar.set(p, d); };
    if (a.id === GENEL) {
      for (const ad of fs.existsSync(a.kok) ? fs.readdirSync(a.kok) : []) if (ad.endsWith('.md')) ekle(path.join(a.kok, ad), ad);
      for (const alt of ['rules', 'agents', 'commands']) gez(path.join(a.kok, alt), (p) => ekle(p, path.relative(a.kok, p)));
      for (const [p, rel] of GENEL_DOSYALAR) if (normalDosya(p)) ekle(p, rel);
      for (const [dir, on] of GENEL_KLASORLER) gez(dir, (p) => ekle(p, on + '/' + path.relative(dir, p)));
      for (const [dir, on] of GENEL_SKILL_KLASORLER) skillDosyalari(dir, on, (p, rel) => ekle(p, rel));
      pluginSkillDosyalari(GEMINI_PLUGINS_DIR, '.gemini/plugins', (p, rel) => ekle(p, rel));
    } else {
      gez(a.kok, (p) => { const rel = path.relative(a.kok, p); if (rel !== UYGULAMA_DOSYASI && !rel.startsWith(ORTAK_KLASOR + '/')) ekle(p, rel); });
      if (dosyalar.size === once) return false;
      gez(a.hafiza, (p) => ekle(p, path.relative(a.hafiza, p), true));
    }
    return true;
  });
  baglariKur();
}

function baglariKur() {
  adDizini = new Map();
  for (const d of dosyalar.values()) {
    const adlar = new Set([path.basename(d.yol, '.md')]);
    const n = /^---\r?\n[\s\S]*?^name:\s*["']?([^\r\n"']+)/m.exec(d.metin);
    if (n && d.hafiza) adlar.add(n[1].trim());
    for (const ad of adlar) { const k = d.alan + '\0' + ad; if (!adDizini.has(k)) adDizini.set(k, []); adDizini.get(k).push(d.yol); }
  }
  for (const d of dosyalar.values()) {
    const ctx = baglam(d);
    d.baglar = baglantilariBul(d.metin).map((l) => ({ ...l, ...coz(l.ref, l.tur, d.yol, ctx) })).filter((l) => l.hedef !== d.yol);
  }
  ortakEsitle();
}
const alanBul = (id) => alanlar.find((a) => a.id === id);
function baglam(d) {
  const a = alanBul(d.alan) || alanlariBul().find((x) => x.id === d.alan);
  return { kok: d.hafiza ? a.hafiza : a.kok, ev: EV, var: (p) => dosyalar.has(p), diskteVar: normalDosya, klasorVar: (p) => klasorSeti.has(p), sonek: (s) => [...dosyalar.values()].some((x) => x.alan === d.alan && x.rel.endsWith('/' + s)), adla: (ad) => adDizini.get(d.alan + '\0' + ad) || [] };
}

// ---------- geçmiş ----------
const gecmisDizini = (p) => path.join(VERI, 'gecmis', ozet(p));
function surumSakla(p, metin, kim) {
  const dir = gecmisDizini(p);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const var_ = fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort();
  const son = var_.at(-1);
  // peş peşe küçük kayıtlarda yalnız ilk hâli tut
  if (son && kim === 'sen' && son.endsWith('-sen.md') && Date.now() - Number(son.split('-')[0]) < 120e3) return;
  if (son && oku(path.join(dir, son)) === metin) return;
  fs.writeFileSync(path.join(dir, `${Date.now()}-${kim}.md`), metin, { mode: 0o600 });
  for (const eski of var_.slice(0, Math.max(0, var_.length - 99))) fs.rmSync(path.join(dir, eski));
}

function yaz(p, metin, kim = 'sen') {
  const eski = oku(p);
  if (eski !== null && eski !== metin) surumSakla(p, eski, kim);
  kendiYazdigim.set(p, ozet(metin));
  fs.writeFileSync(p, metin);
  dosyaTazele(p);
}
function dosyaTazele(p) {
  const e = dosyalar.get(p);
  if (!fs.existsSync(p)) { dosyalar.delete(p); return; }
  const gRel = genelRel(p);
  const a = e ? alanBul(e.alan) : alanlar.find((x) => p.startsWith(x.kok + '/') || (x.hafiza && p.startsWith(x.hafiza + '/')))
    || (gRel ? alanBul(GENEL) : null);
  if (!a) return;
  const hafiza = !!(a.hafiza && p.startsWith(a.hafiza + '/'));
  const rel = gRel || path.relative(hafiza ? a.hafiza : a.kok, p);
  const d = dosyaOku(p, a, rel, hafiza);
  if (d) dosyalar.set(p, d);
}

// ---------- ajan görünürlüğü ----------
function ayarlar(a) {
  const liste = [
    [path.join(CLAUDE, 'settings.json'), CLAUDE],
    [path.join(a.kok, '.claude/settings.json'), a.kok],
    [path.join(a.kok, '.claude/settings.local.json'), a.kok],
  ];
  const yasak = [], haric = [];
  for (const [p, dir] of liste) {
    let j; try { j = JSON.parse(oku(p) || '{}'); } catch { continue; }
    for (const k of j.permissions?.deny || []) { const r = okumaKurali(k, dir, a.kok, EV); if (r) yasak.push(r); }
    for (const k of j.claudeMdExcludes || []) haric.push(desenRegex(k));
  }
  return { gizliMi: (p) => yasak.some((r) => r.test(p)), haricMi: (p) => haric.some((r) => r.test(p)) };
}
const onYazi = (d) => {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(d.metin);
  return m ? m[1] : '';
};
const kosullu = (d) => {
  const fm = onYazi(d);
  if (!fm) return false;
  if (/^paths:/m.test(fm)) return true;
  const tr = /^trigger:\s*["']?([^\r\n"'#]+)/m.exec(fm);
  return !!(tr && tr[1].trim() && tr[1].trim() !== 'always_on');
};
const rehberYolu = (a) => path.join(a.kok, UYGULAMA_DOSYASI);
function icRehber(a) {
  const m = oku(rehberYolu(a));
  if (!m) return [];
  const dir = path.dirname(rehberYolu(a));
  return m.split('\n').filter((s) => s.startsWith('@')).map((s) => path.resolve(dir, s.slice(1).replace(/\\ /g, ' ')));
}
// Claude, klasör dışındaki bir dosyayı @ ile veya kısayolla baştan yüklemek için onay ister.
// Bu yüzden ortak kuralın kopyası konur. Aslı değişince kopya yenilenir.
const ILK = /^<!-- defter-asil: (.+) -->$/;
const evli = (p) => (p.startsWith(EV + '/') ? '~/' + path.relative(EV, p) : p);
const kopyaMetni = (asil, metin) => `<!-- defter-asil: ${asil} -->\n> ${cevir('sharedRuleNote', { path: evli(asil) })}\n\n${metin}`;
function kopyalar(a) {
  const dir = path.join(a.kok, ORTAK_KLASOR);
  let l; try { l = fs.readdirSync(dir); } catch { return []; }
  return l.filter((x) => x.endsWith('.md')).map((x) => { const p = path.join(dir, x), m = oku(p) || ''; return { p, m, asil: ILK.exec(m.split('\n')[0])?.[1] }; }).filter((x) => x.asil);
}
const kopyaYolu = (a, asil) => path.join(a.kok, ORTAK_KLASOR, `${path.basename(asil, '.md').replace(/[^\p{L}\d_-]+/gu, '-')}-${ozet(asil).slice(0, 6)}.md`);
function ortakEsitle() {
  for (const a of alanlar) for (const k of a.id === GENEL ? [] : kopyalar(a)) {
    const d = dosyalar.get(k.asil); if (!d) continue;
    const m = k.m.split('\n').slice(0, 3).join('\n') + '\n' + d.metin; if (m !== k.m) fs.writeFileSync(k.p, m);
  }
}
const rehberOku = (a) => [...icRehber(a), ...kopyalar(a).map((k) => k.asil)];
// Kullanıcının verdiği okuma sırası, defter.md içinde numaralı liste olarak durur.
function siraOku(a) {
  return [...(oku(rehberYolu(a)) || '').matchAll(/^\d+\. `(.+)`$/gm)].map(([, r]) => (r.startsWith('~/') ? path.join(EV, r.slice(2)) : path.resolve(a.kok, r)));
}
const sirala = (l, sira) => { const n = (p) => { const i = sira.indexOf(p); return i < 0 ? sira.length : i; }; return [...l].sort((x, y) => n(x) - n(y)); };
const bastanlar = (a) => Object.entries(ajan(a)).filter(([, s]) => s.d === 'bastan').map(([p]) => p);
function rehberYaz(a, hepsi, sira = siraOku(a)) {
  const p = rehberYolu(a), ic = (x) => x.startsWith(a.kok + '/');
  const liste = hepsi.filter(ic), dis = new Set(hepsi.filter((x) => !ic(x)));
  for (const k of kopyalar(a)) if (!dis.has(k.asil)) fs.rmSync(k.p);
  for (const x of dis) {
    const d = dosyalar.get(x), k = kopyaYolu(a, x); if (!d) continue;
    fs.mkdirSync(path.dirname(k), { recursive: true }); fs.writeFileSync(k, kopyaMetni(x, d.metin));
  }
  try { fs.rmdirSync(path.join(a.kok, ORTAK_KLASOR)); } catch {}   // yalnız boşsa silinir
  if (!liste.length && !sira.length) { fs.rmSync(p, { force: true }); return; }
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const satirlar = sirala(new Set(liste), sira).map((y) => '@' + path.relative(path.dirname(p), y).replace(/ /g, '\\ '));
  fs.writeFileSync(p, `# Clue\n\n${cevir('ruleListNote')}\n\n${sira.length ? `${cevir('ruleOrderNote')}\n\n${sira.map((y, i) => `${i + 1}. \`${ic(y) ? path.relative(a.kok, y) : evli(y)}\``).join('\n')}\n` : ''}${sira.length && satirlar.length ? '\n' : ''}${satirlar.length ? satirlar.join('\n') + '\n' : ''}`);
}
const KURAL_ONEK = {
  claude: { genel: ['rules/'], proje: ['.claude/rules/'] },
  gemini: {
    genel: ['.gemini/config/rules/', '.gemini/rules/', '.agents/rules/'],
    proje: ['.agents/rules/', '.agent/rules/', '_agents/rules/', '_agent/rules/', '.gemini/rules/'],
  },
  codex: {
    genel: ['.codex/rules/', '.agents/rules/'],
    proje: ['.codex/rules/', '.agents/rules/', '.agent/rules/'],
  },
};
function kuralKlasorunde(d, a, motor) {
  const k = KURAL_ONEK[motor || 'claude'];
  if (!k) return false;
  if (d.alan === GENEL) return k.genel.some((on) => d.rel.startsWith(on));
  return a.id !== GENEL && d.alan === a.id && !d.hafiza && k.proje.some((on) => d.rel.startsWith(on));
}
const SKILL_ONEK = {
  claude: { genel: ['skills/'], proje: ['.claude/skills/'] },
  gemini: {
    genel: ['.agents/skills/', '.gemini/config/skills/', '.gemini/skills/', '.gemini/plugins/'],
    proje: ['.agents/skills/', '.agent/skills/', '_agents/skills/', '_agent/skills/', '.gemini/skills/'],
  },
  codex: {
    genel: ['.codex/skills/', '.agents/skills/'],
    proje: ['.codex/skills/', '.agents/skills/', '.agent/skills/'],
  },
};
function skillKlasorunde(d, a, motor) {
  if (path.basename(d.yol) !== 'SKILL.md') return false;
  const k = SKILL_ONEK[motor || 'claude'];
  if (!k) return false;
  if (d.alan === GENEL) return k.genel.some((on) => d.rel.startsWith(on));
  return a.id !== GENEL && d.alan === a.id && !d.hafiza && k.proje.some((on) => d.rel.startsWith(on));
}
const PROJE_SKILL_RE = /^(?:\.claude|\.agents|\.agent|_agents|_agent|\.gemini|\.codex)\/skills\/[^/]+\/SKILL\.md$/;
const eklentiSkilliMi = (d) => d.alan === GENEL && d.rel.startsWith('.gemini/plugins/');
function silinebilirSkillKlasoru(d) {
  if (path.basename(d.yol) !== 'SKILL.md' || eklentiSkilliMi(d)) return null;
  if (d.alan === GENEL) {
    for (const [dir] of GENEL_SKILL_KLASORLER) {
      if (yolIci(d.yol, dir) && path.relative(dir, d.yol).split('/').length === 2) return path.dirname(d.yol);
    }
    return null;
  }
  return !d.hafiza && PROJE_SKILL_RE.test(d.rel) ? path.dirname(d.yol) : null;
}
function genelMotoruUygun(d, motor) {
  const m = motor || 'claude';
  if (m === 'gemini') return d.rel.startsWith('.gemini/') || d.rel.startsWith('.agents/');
  if (m === 'codex') return d.rel.startsWith('.codex/') || d.rel.startsWith('.agents/');
  return !d.rel.startsWith('.gemini/') && !d.rel.startsWith('.codex/') && !d.rel.startsWith('.agents/');
}
function dogalBaslangic(a, motor = null) {
  const l = [];
  const varsa = (p) => { if (dosyalar.has(p)) { l.push(p); return true; } return false; };
  if (motor === 'gemini') {
    varsa(path.join(GEMINI_DIR, 'GEMINI.md'));
    varsa(path.join(AGENTS_DIR, 'AGENTS.md'));
    if (a.id !== GENEL) ['GEMINI.md', '.gemini/GEMINI.md', 'AGENTS.md'].forEach((x) => varsa(path.join(a.kok, x)));
    for (const d of dosyalar.values()) if (kuralKlasorunde(d, a, 'gemini') && !kosullu(d)) l.push(d.yol);
    return l;
  }
  if (motor === 'codex') {
    varsa(path.join(CODEX_DIR, 'AGENTS.md'));
    varsa(path.join(CODEX_DIR, 'AGENTS.override.md'));
    varsa(path.join(AGENTS_DIR, 'AGENTS.md'));
    if (a.id !== GENEL) ['AGENTS.md', 'AGENTS.override.md', '.codex/AGENTS.md'].forEach((x) => varsa(path.join(a.kok, x)));
    for (const d of dosyalar.values()) if (kuralKlasorunde(d, a, 'codex') && !kosullu(d)) l.push(d.yol);
    return l;
  }
  varsa(path.join(CLAUDE, 'CLAUDE.md'));
  for (const d of dosyalar.values()) if (d.alan === GENEL && d.rel.startsWith('rules/') && !kosullu(d)) l.push(d.yol);
  if (a.id !== GENEL) {
    const claude = ['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md'].map((x) => varsa(path.join(a.kok, x))).some(Boolean);
    if (!claude && motor !== 'claude') ['AGENTS.md', '.claude/AGENTS.md'].forEach((x) => varsa(path.join(a.kok, x)));
    for (const d of dosyalar.values()) if (d.alan === a.id && !d.hafiza && d.rel.startsWith('.claude/rules/') && !kosullu(d)) l.push(d.yol);
    varsa(path.join(a.hafiza, 'MEMORY.md'));
  }
  return l;
}
function motorAjan(a, motor = null) {
  const claudeMu = !motor || motor === 'claude';
  const ay = claudeMu ? ayarlar(a) : { gizliMi: () => false, haricMi: () => false };
  const baslangic = claudeMu ? [...dogalBaslangic(a, motor), ...rehberOku(a)] : dogalBaslangic(a, motor);
  const r = ajanDurumu({ baslangic, dosyalar, ...ay });
  for (const d of dosyalar.values()) {
    if (r.durum[d.yol] || (d.alan !== a.id && d.alan !== GENEL)) continue;
    if (d.alan === GENEL && !genelMotoruUygun(d, motor)) continue;
    r.durum[d.yol] = {
      d: ay.gizliMi(d.yol)
        ? 'gizli'
        : (claudeMu && d.hafiza) || (kuralKlasorunde(d, a, motor) && kosullu(d)) || skillKlasorunde(d, a, motor) || [...r.klasorler].some((k) => d.yol.startsWith(k + '/'))
          ? 'klasor'
          : 'habersiz',
    };
  }
  return r.durum;
}
const ajan = (a) => motorAjan(a);
const motorAjanlarHaritasi = (a) => Object.fromEntries(MOTORLAR.map((m) => [m, motorAjan(a, m)]));
const kuralUyumuAl = (a, motorDurum = motorAjanlarHaritasi(a)) => uyumHesapla({
  kok: a.kok,
  varMi: (p) => dosyalar.has(p),
  oku: (p) => dosyalar.get(p)?.metin ?? oku(p),
  motorDurum,
});
function kuralHizala(a, kip) {
  if (kip !== 'ortak' && kip !== 'ayri') throw hata(400, 'errBadRequest');
  const agentsP = path.join(a.kok, 'AGENTS.md');
  const claudeP = path.join(a.kok, 'CLAUDE.md');
  const geminiP = path.join(a.kok, 'GEMINI.md');
  for (const p of [agentsP, claudeP, geminiP]) {
    if (fs.lstatSync(p, { throwIfNoEntry: false })?.isDirectory()) throw hata(409, 'errRuleSync');
  }
  const olusturulan = [], guncellenen = [];
  if (kip === 'ortak') {
    if (!fs.existsSync(agentsP)) {
      const kaynakAdaylari = ['CLAUDE.md', '.claude/CLAUDE.md', 'GEMINI.md', '.gemini/GEMINI.md', 'CLAUDE.local.md', 'AGENTS.override.md'];
      const kaynak = kaynakAdaylari.map((rel) => oku(path.join(a.kok, rel))).find((m) => typeof m === 'string' && m.trim());
      yaz(agentsP, kaynak ?? `# ${a.ad}\n`);
      olusturulan.push(agentsP);
    }
    for (const p of [claudeP, geminiP]) {
      if (fs.existsSync(p)) {
        const eski = oku(p) ?? '';
        const yeni = ortakKopruEkle(eski, 'AGENTS.md');
        if (yeni !== eski) {
          yaz(p, yeni);
          guncellenen.push(p);
        }
      } else {
        yaz(p, '@AGENTS.md\n');
        olusturulan.push(p);
      }
    }
  } else {
    const varMi = (adaylar) => adaylar.some((rel) => fs.existsSync(path.join(a.kok, rel)));
    const eksikler = [
      [!varMi(['AGENTS.md']), agentsP],
      [!varMi(['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md']), claudeP],
      [!varMi(['GEMINI.md', '.gemini/GEMINI.md']), geminiP],
    ];
    for (const [eksik, p] of eksikler) {
      if (!eksik) continue;
      yaz(p, `# ${a.ad}\n`);
      olusturulan.push(p);
    }
  }
  const degisen = [...olusturulan, ...guncellenen];
  if (degisen.length) {
    tara();
    bildir({ t: 'degisti', yollar: degisen });
  }
  return { kip, olusturulan, guncellenen, uyum: kuralUyumuAl(a) };
}

function gorunurluk(a, p, istenen) {
  const d = dosyalar.get(p);
  if (!d) throw hata(404, 'errFileNotFound');
  if (a.id === GENEL) throw hata(400, 'errPerAgent');
  if (d.hafiza) throw hata(400, 'memoryManaged');
  const yabanci = d.alan !== a.id && d.alan !== GENEL;
  const ap = path.join(a.kok, '.claude/settings.local.json');
  const ham = oku(ap);
  let j;
  try { j = JSON.parse(ham || '{}'); } catch { throw hata(409, 'errBrokenJson', null, { path: ap }); }
  const yasak = okumaYasagi(p);
  const deny = (j.permissions?.deny || []).filter((x) => x !== yasak);
  const haric = (j.claudeMdExcludes || []).filter((x) => x !== p);
  const rehber = rehberOku(a).filter((x) => x !== p);
  if (istenen === 'gizli' && !yabanci) { deny.push(yasak); haric.push(p); }
  const uygula = () => {
    const y = structuredClone(j);
    if (deny.length || y.permissions?.deny) { y.permissions ??= {}; if (deny.length) y.permissions.deny = deny; else delete y.permissions.deny; if (!Object.keys(y.permissions).length) delete y.permissions; }
    if (haric.length) y.claudeMdExcludes = haric; else delete y.claudeMdExcludes;
    if (JSON.stringify(y) !== JSON.stringify(j)) {
      fs.mkdirSync(path.dirname(ap), { recursive: true });
      fs.writeFileSync(ap, JSON.stringify(y, null, 2) + '\n');
      j = y;
    }
    rehberYaz(a, rehber);
  };
  uygula();
  let s = ajan(a)[p]?.d;
  if (istenen === 'bastan' && s !== 'bastan') { rehber.push(p); uygula(); }
  if (istenen === 'gerekince' && s === 'bastan') { haric.push(p); uygula(); }
  if (istenen === 'gizli' && yabanci && s) { deny.push(yasak); uygula(); }   // bir kural hâlâ yolunu söylüyorsa okumayı da kapat
  s = ajan(a)[p]?.d;
  const sira = siraOku(a);
  if (sira.length && sira.includes(p) !== (s === 'bastan')) rehberYaz(a, rehber, s === 'bastan' ? [...sira, p] : sira.filter((x) => x !== p));
  const oldu = istenen === 'gerekince' ? !['bastan', 'gizli'].includes(s) : s === istenen || (istenen === 'gizli' && yabanci && !s);
  if (!oldu) throw hata(409, 'errBlocked');
}

// ---------- simgeler: emoji, "ikon:ad:#renk" veya küçük PNG ----------
const SIMGE_DOSYASI = path.join(VERI, 'simgeler.json');
let simgeler = {}; try { simgeler = JSON.parse(oku(SIMGE_DOSYASI) || '{}'); } catch {}
const simgeYaz = () => { fs.writeFileSync(SIMGE_DOSYASI + '.yeni', JSON.stringify(simgeler), { mode: 0o600 }); fs.renameSync(SIMGE_DOSYASI + '.yeni', SIMGE_DOSYASI); };
const simgeUygun = (s) => typeof s === 'string' && (/^ikon:[a-z]+:#[0-9a-f]{6}$/.test(s) || (s.length < 120e3 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s)) || (s.length <= 24 && /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(s)));

// ---------- durum ----------
function sinirlar() {
  const out = [];
  for (const d of dosyalar.values()) {
    for (const m of d.metin.matchAll(/^\s*\|\s*`([^`]+\.md)`\s*\|.*\|\s*(\d+)\s*(?:satır|lines?)\s*\|\s*$/gm)) {
      const h = coz(m[1], 'kod', d.yol, baglam(d)).hedef;
      if (h && dosyalar.get(h).satir > Number(m[2])) out.push({ yol: h, satir: dosyalar.get(h).satir, sinir: Number(m[2]), kaynak: d.yol });
    }
  }
  return out;
}
const disari = (d) => ({ yol: d.yol, alan: d.alan, rel: d.rel, hafiza: d.hafiza, baslik: d.baslik, satir: d.satir, token: d.token, mtime: d.mtime,
  baglar: d.baglar.filter((l) => l.hedef || l.kirik).map((l) => ({ ref: l.ref, tur: l.tur, hedef: l.hedef, kirik: !!l.kirik })) });
const durum = () => {
  const motorAjanlar = Object.fromEntries(alanlar.map((a) => [a.id, motorAjanlarHaritasi(a)]));
  const uyum = Object.fromEntries(alanlar.filter((a) => a.id !== GENEL).map((a) => [a.id, kuralUyumuAl(a, motorAjanlar[a.id])]));
  return {
    sistem: { kok: path.basename(TARANAN), tek: TEK, claude: MAC || WINDOWS },
    alanlar: alanlar.map((a) => ({ id: a.id, ad: a.id === GENEL ? cevir('allAgents') : a.ad, kok: a.kok })),
    dosyalar: [...dosyalar.values()].map(disari),
    ajanlar: Object.fromEntries(alanlar.map((a) => [a.id, ajan(a)])),
    motorAjanlar,
    uyum,
    sinirlar: sinirlar(),
    sira: Object.fromEntries(alanlar.map((a) => [a.id, sirala(bastanlar(a), siraOku(a))])),
    siraVar: alanlar.filter((a) => a.id !== GENEL && siraOku(a).length).map((a) => a.id),
    simgeler,
    oksuz: alanlar.flatMap((a) => (a.id === GENEL ? [] : kopyalar(a).filter((k) => !dosyalar.has(k.asil)).map((k) => ({ alan: a.id, asil: k.asil })))),
  };
};

// ---------- dosya işlemleri ----------
const dosyaSart = (p) => dosyalar.get(p) || (() => { throw hata(404, 'errFileMoved'); })();
function yeniYol(a, rel) {
  if (typeof rel !== 'string' || !rel.trim()) throw hata(400, 'errNameEmpty');
  if (!rel.endsWith('.md')) rel += '.md';
  const p = path.resolve(a.kok, rel);
  if (!yolIci(p, a.kok) || p === a.kok || rel.split('/').some((x) => x === '..' || ATLA.has(x) || x === '.git')) throw hata(400, 'errPathNotAllowed');
  let ust = path.dirname(p);
  while (!fs.existsSync(ust)) ust = path.dirname(ust);
  if (!yolIci(fs.realpathSync(ust), fs.realpathSync(a.kok))) throw hata(400, 'errPathOutside');
  if (fs.existsSync(p)) throw hata(409, 'errFileExists');
  return p;
}
function tasi(p, rel) {
  const d = dosyaSart(p);
  if (d.hafiza) throw hata(400, 'memoryManaged');
  const a = alanBul(d.alan);
  const y = yeniYol(a, rel);
  const isler = new Map();
  for (const k of dosyalar.values()) {
    const kok = baglam(k).kok;
    const yeniYer = k.yol === p ? y : k.yol;
    const deg = [];
    for (const l of k.baglar) {
      if (!l.hedef) continue;
      if (l.hedef !== p && !(k.yol === p && l.bicim === 'goreli')) continue;
      deg.push([l, yeniRef(l, yeniYer, l.hedef === p ? y : l.hedef, kok, EV)]);
    }
    let m = k.metin;
    for (const [l, r] of deg.sort((x, z) => z[0].bas - x[0].bas)) m = m.slice(0, l.bas) + r + m.slice(l.son);
    if (m !== k.metin) isler.set(k.yol, m);
  }
  // önce yedek, sonra taşıma, en son göndermeler
  const eskiMetin = d.metin;
  const eskiRehber = alanlar.filter((x) => x.id !== GENEL).map((x) => [x, rehberOku(x), siraOku(x)]).filter(([, l, s]) => l.includes(p) || s.includes(p));
  fs.mkdirSync(path.dirname(y), { recursive: true });
  fs.renameSync(p, y);
  dosyalar.delete(p);
  surumSakla(y, eskiMetin, 'sen');
  let n = 0;
  for (const [k, m] of isler) { yaz(k === p ? y : k, m); if (k !== p) n++; }
  for (const x of alanlar) {
    const ap = path.join(x.kok, '.claude/settings.local.json');
    const ham = x.id === GENEL ? null : oku(ap);
    if (!ham || (!ham.includes(p) && !ham.includes(okumaYasagi(p)))) continue;
    try {
      const j = JSON.parse(ham);
      if (j.permissions?.deny) j.permissions.deny = j.permissions.deny.map((q) => (q === okumaYasagi(p) ? okumaYasagi(y) : q));
      if (j.claudeMdExcludes) j.claudeMdExcludes = j.claudeMdExcludes.map((q) => (q === p ? y : q));
      fs.writeFileSync(ap, JSON.stringify(j, null, 2) + '\n');
    } catch {}
  }
  tara();
  const yeniAd = (q) => (q === p ? y : q);
  for (const [x, l, s] of eskiRehber) rehberYaz(x, l.map(yeniAd), s.map(yeniAd));
  if (simgeler[p]) { simgeler[y] = simgeler[p]; delete simgeler[p]; simgeYaz(); }
  return { yol: y, guncellenen: n };
}
function bagla(kimden, kime) {
  const a = dosyaSart(kimden), b = dosyaSart(kime);
  if (kimden === kime) throw hata(400, 'errLinkSelf');
  if (a.baglar.some((l) => l.hedef === kime)) throw hata(409, 'errAlreadyLinked');
  const kok = baglam(a).kok;
  const ref = kime.startsWith(kok + '/') ? path.relative(kok, kime) : '~/' + path.relative(EV, kime);
  const satir = `- \`${ref}\`: ${b.baslik}`;
  let m = a.metin.replace(/\s*$/, '\n');
  const bas = new RegExp(`^## (?:${herDilde('relatedFiles')})[ \\t]*\\n`, 'm').exec(m);
  if (bas) {
    const from = bas.index + bas[0].length;
    const sonraki = m.slice(from).search(/^#{1,2} /m);
    const son = sonraki < 0 ? m.length : from + sonraki;
    m = m.slice(0, son).replace(/\s*$/, '\n') + satir + '\n' + (sonraki < 0 ? '' : '\n' + m.slice(son));
  } else m += `\n## ${cevir('relatedFiles')}\n\n${satir}\n`;
  yaz(kimden, m);
  baglariKur();
}

// ---------- sohbete eklenen görseller: Clue'nun kendi klasöründe durur, 30 gün sonra silinir ----------
const GORSELLER = path.join(VERI, 'gorseller'), GORSEL_ADI = /^[0-9a-f-]{36}\.(png|jpg|gif|webp)$/;
const gorselTuru = (b) => { const s = (x, z) => b.toString('latin1', x, z); return s(0, 4) === '\x89PNG' ? 'png' : s(0, 3) === '\xff\xd8\xff' ? 'jpg' : s(0, 4) === 'GIF8' ? 'gif' : s(0, 4) === 'RIFF' && s(8, 12) === 'WEBP' ? 'webp' : null; };
function gorselSakla(veri) {
  const b = Buffer.from(typeof veri === 'string' ? veri.replace(/^data:[^,]*,/, '') : '', 'base64'), tur = gorselTuru(b);
  if (!tur) throw hata(400, 'errImageType');
  fs.mkdirSync(GORSELLER, { recursive: true, mode: 0o700 });
  for (const x of fs.readdirSync(GORSELLER)) { const p = path.join(GORSELLER, x); try { if (GORSEL_ADI.test(x) && !sohbetKaydi.gorselKullanimda(x) && Date.now() - fs.statSync(p).mtimeMs > 30 * 864e5) fs.rmSync(p); } catch {} }
  const id = `${crypto.randomUUID()}.${tur}`; fs.writeFileSync(path.join(GORSELLER, id), b, { flag: 'wx', mode: 0o600 }); return { id };
}
const gorselYollari = (l) => (Array.isArray(l) ? l : []).filter((x) => typeof x === 'string' && GORSEL_ADI.test(x)).slice(0, 10).map((x) => path.join(GORSELLER, x)).filter((p) => fs.existsSync(p));

// ---------- Claude ----------
const sohbetler = new Map();
const ACIK_DOSYA = new RegExp(`^(?:\\[(?:${herDilde('openFileNote', '[^\\]]*')}|${herDilde('attachedNote', '[^\\]]*')})\\]\\s*)+`);
function sohbet(req, res, g) {
  const a = alanBul(g.alan);
  if (!a) throw hata(400, 'errAgentNotFound');
  const bulut = g.yer === 'bulut' && !g.devir;
  if (g.dal && !dalYolu(a, g.dal)) throw hata(400, 'errBranch');
  if (g.yer === 'dal' && !g.dal && !g.devir && (a.id === GENEL || !gitKok(a.kok))) throw hata(400, 'errBranch');
  if (bulut && !TERMINAL_VAR) throw hata(400, 'errCloudUnsupported');
  if (bulut && a.id === GENEL) throw hata(400, 'errCloudAgent');
  const hedef = g.devir || (g.motor && g.motor !== 'claude' ? g.motor : null);
  if (hedef && (!Object.hasOwn(HEDEFLER, hedef) || a.id === GENEL)) throw hata(400, 'errHandoffTarget');
  const gorseller = g.devir ? [] : gorselYollari(g.gorseller);
  if (gorseller.length && (bulut || (hedef && hedef !== 'gemini'))) throw hata(400, 'imagesClaudeOnly');
  if (!g.devir && (typeof g.mesaj !== 'string' || (!g.mesaj.trim() && !gorseller.length))) throw hata(400, 'errMessageEmpty');
  for (const o of [g.oturum, g.kaynak]) if (o && !/^[0-9a-f-]{36}$/.test(o)) throw hata(400, 'errSession');
  if (hedef && !aracBul(hedef)) throw hata(400, 'errHandoffMissing', null, { name: HEDEFLER[hedef].ad });
  const elle = g.devir ? elleDevir(a, g) : null;
  // Kişi önizlemeye baktıysa yalnız gördüğü metin gider
  if (elle && g.iz && g.iz !== elle.iz) throw hata(409, 'errHandoffChanged');
  const mod = g.mod === 'duzenle' ? 'duzenle' : 'oku';
  const id = crypto.randomUUID(), is = { surec: null, durdu: false };
  let geciciGorsel = null;
  const temizle = () => { if (geciciGorsel) { try { fs.rmSync(geciciGorsel, { recursive: true, force: true }); } catch {} geciciGorsel = null; } };
  // İstek bağlamı (dil) süreç olaylarında da geçerli kalır
  res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' });
  const yolla = (o) => { if (!res.writableEnded) res.write(JSON.stringify(o) + '\n'); };
  const son = (h, token) => { sohbetler.delete(id); temizle(); yolla({ t: 'son', hata: h, token }); res.end(); };
  sohbetler.set(id, { kill: () => { is.durdu = true; is.surec?.kill(); }, izin: (no, evet) => is.izin?.(no, evet) });
  res.on('close', () => sohbetler.get(id)?.kill());
  yolla({ t: 'id', id });
  const devret = (motor, kaynak, { metin, adet }, oto, sohbetsiz = false) => {
    yolla({ t: 'devir', motor, ad: HEDEFLER[motor].ad, oto, kaynak, adet, sohbetsiz, token: tokenTahmini(metin) });
    bildir({ t: 'canli', alan: a.id, oturum: id, e: 'devir', motor, token: tokenTahmini(metin) });
    baskaKos({ a, motor, mesaj: metin, mod, yolla, is, son });
  };
  if (bulut) return bulutKos({ a, mesaj: g.mesaj, yolla, is, son });
  if (elle) return devret(g.devir, g.kaynak || null, elle, false, !!g.sohbetsiz);
  const geri = geriMetni(g.geri);
  const acik = g.dosya && dosyalar.get(g.dosya);
  // Yeni dalda dosyanın kopyadaki hâli verilir, yoksa ajan asıl dosyaya gider
  const repo = g.yer === 'dal' && gitKok(a.kok), yolu = (p) => (repo && p.startsWith(repo + '/') ? p.slice(repo.length + 1) : p);
  const ekler = (Array.isArray(g.ekler) ? g.ekler : []).filter((p) => p !== g.dosya && dosyalar.has(p)).slice(0, 20);
  let gidenGorseller = gorseller;
  if (hedef === 'gemini' && gorseller.length) {
    geciciGorsel = fs.mkdtempSync(path.join(os.tmpdir(), 'clue-img-'));
    gidenGorseller = gorseller.map((p) => { const y = path.join(geciciGorsel, path.basename(p)); fs.copyFileSync(p, y); return y; });
  }
  const ekli = [...ekler.map(yolu), ...gidenGorseller];
  const kisaNot = hedef === 'gemini' && g.kisa === true ? `[${cevir('instructionsShort')}]\n\n` : '';
  const mesaj = kisaNot + (acik ? `[${cevir('openFileNote', { path: yolu(acik.yol) })}]\n\n` : '') + (ekli.length ? `[${cevir('attachedNote', { path: ekli.join(', ') })}]\n\n` : '') + (g.mesaj || '');
  if (hedef) {
    if (hedef === 'gemini' && g.yer === 'dal') {
      if (g.dal) return baskaKos({ a, kok: dalYolu(a, g.dal), motor: hedef, mesaj, mod, oturum: g.oturum, seciliModel: g.model, seviye: g.seviye, yolla, is, son });
      return dalAc(a).then((d) => {
        if (is.durdu) return son(cevir('stopped'));
        if (!d) return son(cevir('errBranch'));
        yolla({ t: 'dal', ad: d.ad, dal: d.dal });
        return baskaKos({ a, kok: d.kopya, motor: hedef, mesaj, mod, oturum: g.oturum, seciliModel: g.model, seviye: g.seviye, yolla, is, son });
      });
    }
    return baskaKos({ a, motor: hedef, mesaj, mod, oturum: g.oturum, seciliModel: g.model, seviye: g.seviye, yolla, is, son });
  }
  const oto = a.id !== GENEL && g.yer !== 'dal' && aracBul(devirAyari.oto) ? devirAyari.oto : null;
  if (oto && sinirDolu(sinir, devirAyari.esik)) return devret(oto, g.oturum || null, devirMetni(a, g.oturum || null, geri + mesaj), true);
  claudeKos({ a, g, mesaj: geri + mesaj, mod, yolla, is, son, oto, devret: (kaynak) => devret(oto, kaynak, devirMetni(a, kaynak, mesaj), true) });
}
// Bulut: `claude --cloud` yeni bir bulut sohbeti açar. Komut terminal ister, çıktısı olduğu gibi sohbete yazılır.
function bulutKos({ a, mesaj, yolla, is, son }) {
  const bin = claudeBin(); let komut; try { komut = komutCoz(bin, ['--cloud=' + mesaj]).flat(); } catch (e) { return son(cevir('errClaudeStart', { reason: e.message })); }
  const p = ptyAc('stty cols 200 rows 40 2>/dev/null; exec "$CLUE_CLAUDE" "--cloud=$CLUE_MESAJ"', { kok: a.kok, komut, env: { ...altOrtam(bin), TERM: 'xterm-256color', DISABLE_AUTOUPDATER: '1', CLUE_CLAUDE: bin, CLUE_MESAJ: mesaj } });
  let ham = '', bitti = false;
  const yazi = () => duzYazi(ham), adres = () => /https:\/\/claude\.ai\/code\/[\w-]+/.exec(yazi())?.[0];
  const bit = (h) => { if (bitti) return; bitti = true; clearTimeout(zaman); ptyKapat(p); son(h); };
  const zaman = setTimeout(() => bit(cevir('errCloud', { detail: yazi().trim().slice(-400) })), 180e3);
  is.surec = { kill: () => bit(cevir('stopped')) };
  const gel = (d) => {
    ham = (ham + d).slice(-64e3);
    if (/trustthisfolder/i.test(yazi().replace(/\s+/g, ''))) bit(cevir('errCloudTrust'));
  };
  p.stdout.setEncoding('utf8'); p.stdout.on('data', gel); p.stderr.on('data', gel); p.stdin.on('error', () => {}); p.on('error', (e) => bit(cevir('errClaudeStart', { reason: e.message })));
  p.on('close', () => { const u = adres(); if (!bitti && u) { yolla({ t: 'yeni' }); yolla({ t: 'metin', s: cevir('cloudStarted', { url: u }) }); } bit(u ? null : cevir('errCloud', { detail: yazi().trim().slice(-400) })); });
}
// acik: girdi yazılır ama stdin kapanmaz, süreç izin yanıtı bekleyebilir. Kapatmak çağırana kalır.
function surecKos(is, bin, arg, a, girdi, isle, kapandi, ek, acik = false) {
  let c; try { c = baslat(bin, arg, { cwd: a.kok, env: { ...altOrtam(bin), ...ek } }); } catch (e) { return kapandi(-1, e.message); }
  is.surec = c;
  let kalan = '', err = '', bitti = false;
  const satir = (s) => { let o; try { o = JSON.parse(s); } catch { return; } if (o && typeof o === 'object') isle(o); };
  const kapan = (...x) => { if (!bitti) { bitti = true; kapandi(...x); } };
  c.stdout.setEncoding('utf8');
  c.stdout.on('data', (d) => { kalan += d; const s = kalan.split('\n'); kalan = s.pop(); s.forEach(satir); });
  c.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
  c.stdin.on('error', () => {});
  c.on('error', (e) => kapan(-1, e.message));
  c.on('close', (kod) => { if (kalan) satir(kalan); kapan(kod, err.trim()); });
  if (acik) c.stdin.write(girdi); else c.stdin.end(girdi);
  if (is.durdu) c.kill();
}
// Yeni dal: Claude Code ajanın reposunda ayrı bir kopya (git worktree) açar, asıl dosyalara dokunmaz
const gitKok = (k) => { for (let p = k; ; p = path.dirname(p)) { if (fs.existsSync(path.join(p, '.git'))) return p; if (path.dirname(p) === p) return null; } };
const DALLAR = '.claude/worktrees';
function dalYolu(a, ad) {
  const k = a.id !== GENEL && /^clue-[a-z0-9]{4,12}$/.test(ad) && gitKok(a.kok), p = k && path.join(k, DALLAR, ad);
  return p && fs.existsSync(p) ? p : null;
}
function dalAdi(a) {
  const k = a.id !== GENEL && gitKok(a.kok); if (!k) return null;
  try {
    let g = path.join(k, '.git'); if (fs.statSync(g).isFile()) g = path.resolve(k, fs.readFileSync(g, 'utf8').replace(/^gitdir:\s*/, '').trim());
    const h = fs.readFileSync(path.join(g, 'HEAD'), 'utf8').trim(); return h.startsWith('ref: refs/heads/') ? h.slice(16) : h.slice(0, 7);
  } catch { return null; }
}
function dalAc(a) {
  const kok = gitKok(a.kok); if (!kok) return Promise.resolve(null);
  const ad = 'clue-' + crypto.randomBytes(4).toString('hex'), kopya = path.join(kok, DALLAR, ad), dal = 'worktree-' + ad;
  fs.mkdirSync(path.dirname(kopya), { recursive: true });
  return new Promise((ok) => execFile('git', ['worktree', 'add', '-b', dal, kopya], { cwd: kok, timeout: 30e3, windowsHide: true }, (e) => ok(e ? null : { ad, dal, kopya })));
}
function claudeKos({ a, g, mesaj, mod, yolla, is, son, oto, devret }) {
  const model = modelGecerli(g.model) ? g.model : null, seviye = SEVIYELER.includes(g.seviye) ? g.seviye : null;
  // Düzenleyebilir modda terminal de açılır: her komut Clue'da kişiye sorulur (stdio izin protokolü), onaysız komut çalışmaz
  const duzenle = mod === 'duzenle';
  const arac = duzenle ? 'Read,Grep,Glob,Edit,Write,Bash' : 'Read,Grep,Glob';
  const arg = ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--tools', arac, '--strict-mcp-config',
    '--permission-mode', duzenle ? 'acceptEdits' : 'manual', ...(duzenle ? ['--permission-prompts', 'host', '--permission-prompt-tool', 'stdio', '--input-format', 'stream-json'] : ['--permission-prompts', 'none']),
    '--append-system-prompt', cevir(duzenle ? 'instructionsEdit' : 'instructionsRead') + (g.kisa === true ? '\n\n' + cevir('instructionsShort') : '')];
  // Görsel klasörü proje dışında: yeni görselde ve eskisi sorulabilecek süren sohbette okumaya açılır
  if (gorselYollari(g.gorseller).length || (g.oturum && fs.existsSync(GORSELLER))) arg.push('--add-dir', GORSELLER);
  if (model) arg.push('--model', model);
  if (seviye) arg.push('--effort', seviye);
  if (g.oturum) arg.push('--resume', g.oturum, ...(g.catalla ? ['--fork-session'] : []));
  let sonuc, oturum = g.oturum || null, dolu = false, birak = false;
  const izle = turIzle(model, yolla);
  const dalda = g.yer === 'dal', yeniDal = dalda && !g.dal ? 'clue-' + crypto.randomBytes(4).toString('hex') : null, dal = dalda ? g.dal || yeniDal : null, kopya = dal && path.join(gitKok(a.kok), DALLAR, dal);
  if (yeniDal) arg.push('--worktree', yeniDal);
  // İzin bekleyen araçlar: kişi Clue'da onaylar veya reddeder, yanıt Claude'un stdin'ine gider
  const izinler = new Map();
  const yanitla = (r) => { if (is.surec?.stdin?.writable) is.surec.stdin.write(JSON.stringify({ type: 'control_response', response: r }) + '\n'); };
  is.izin = (no, evet) => {
    const girdi = izinler.get(no); if (!girdi) return; izinler.delete(no);
    if (!evet) izle.izinReddedildi();
    yanitla({ subtype: 'success', request_id: no, response: evet ? { behavior: 'allow', updatedInput: girdi } : { behavior: 'deny', message: 'The user declined this in Clue.' } });
  };
  const girdi = duzenle ? JSON.stringify({ type: 'user', message: { role: 'user', content: mesaj }, parent_tool_use_id: null, session_id: '' }) + '\n' : mesaj;
  surecKos(is, claudeBin(), arg, dal && !yeniDal ? { ...a, kok: kopya } : a, girdi, (o) => {
    if (o.type === 'control_request') {
      const r = o.request || {};
      if (r.subtype !== 'can_use_tool' || birak) return yanitla({ subtype: 'error', request_id: o.request_id, error: 'Not supported in Clue' });
      izinler.set(o.request_id, r.input || {});
      return yolla({ t: 'izin', no: o.request_id, ad: r.tool_name, komut: String(r.input?.command ?? r.input?.file_path ?? '').slice(0, 2000), not: String(r.input?.description || '').slice(0, 300) });
    }
    // Kopyadaki dosyalar haritada asıl dosyanın üstünde görünür
    if (dal && oturum && (o.type === 'assistant' || o.type === 'user') && !o.parent_tool_use_id) satirIsle(a, oturum, JSON.stringify(o).replaceAll(JSON.stringify(kopya).slice(1, -1), JSON.stringify(gitKok(a.kok)).slice(1, -1)));
    if (yeniDal && o.type === 'system' && o.subtype === 'init') yolla({ t: 'dal', ad: yeniDal, dal: 'worktree-' + yeniDal });
    if (birak) return;
    izle(o);
    if (o.type === 'system' && o.subtype === 'init') { oturum = o.session_id; yolla({ t: 'oturum', oturum, model: o.model }); }
    else if (o.type === 'rate_limit_event') { sinirYaz(sinirOku(o.rate_limit_info)); dolu = sinirDolu(sinir, devirAyari.esik); }
    else if (o.type === 'stream_event' && !o.parent_tool_use_id) {
      const e = o.event;
      if (e.type === 'content_block_start' && e.content_block?.type === 'text') yolla({ t: 'yeni' });
      if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') yolla({ t: 'metin', s: e.delta.text });
    } else if (o.type === 'assistant') {
      if (sinirHatasi(o) || o.error === 'rate_limit') dolu = true;
      for (const b of o.message.content) if (b.type === 'tool_use') yolla({ t: 'arac', ad: b.name, yol: b.input?.file_path || b.input?.path || null, ne: b.input?.pattern || null, ey: eylem(b.name, b.input) });
    } else if (o.type === 'user' && !o.parent_tool_use_id && dolu && oto) { birak = true; is.surec.kill(); }   // başlayan yazma bitti, burada bırakmak güvenli
    else if (o.type === 'result') {
      for (const [m, v] of Object.entries(o.modelUsage || {})) if (v.contextWindow) pencereler[m] = v.contextWindow;
      sonuc = { hata: o.is_error ? String(o.result || o.subtype) : null, token: o.usage?.output_tokens };
      if (duzenle) is.surec?.stdin?.end();   // iş bitti, stdin kapanınca Claude çıkar
    }
  }, (kod, err) => {
    if (oto && dolu && !is.durdu && (birak || !sonuc || sonuc.hata)) return devret(oturum);
    if (sonuc) return son(sonuc.hata, sonuc.token);
    son(is.durdu || kod === null ? cevir('stopped') : kod === -1 ? cevir('errClaudeStart', { reason: err }) : cevir('errClaudeExit', { code: kod, detail: err }));
  }, undefined, duzenle);
}

// ---------- devir ----------
const DEVIR_DOSYASI = path.join(VERI, 'devir.json');
const devirAyari = { oto: '', esik: 99, ...(() => { try { return JSON.parse(oku(DEVIR_DOSYASI)); } catch { return {}; } })() };
const pencereler = {};
let sinir = null;
const sinirYaz = (s) => { if (s) { sinir = s; bildir({ t: 'sinir', sinir }); } };
const aracBul = (motor) => { for (const ad of HEDEFLER[motor]?.araclar || []) { const bin = komut(ARACLAR[ad].komut); if (bin) return { ...ARACLAR[ad], ad, bin }; } return null; };
const devirDurumu = () => ({ ayar: devirAyari, sinir, hedefler: Object.entries(HEDEFLER).map(([id, x]) => ({ id, ad: x.ad, var: !!aracBul(id) })) });
const dokum = (oturum) => { if (!oturum) return null; try { return fs.readdirSync(PROJELER).map((x) => path.join(PROJELER, x, oturum + '.jsonl')).find((p) => fs.existsSync(p)) || null; } catch { return null; } };
const sonOturum = (a) => kayitlar(a).filter((k) => k.boy).sort((x, y) => y.mtime - x.mtime)[0] || null;
const BOS_KONUSMA = { mesajlar: [], yazilan: [], ilk: null, ozet: null };
function devirMetni(a, kaynak, istek, secili, sohbetsiz) {
  const p = sohbetsiz ? null : dokum(kaynak), durumlar = Object.entries(ajan(a));
  const l = bastanlar(a).filter((x) => !secili || secili.includes(x)).map((x) => dosyalar.get(x));
  const gizliler = durumlar.filter(([x, s]) => s.d === 'gizli' && dosyalar.get(x)?.alan === a.id).map(([x]) => x);
  return { metin: anlati({ kok: a.kok, dosyalar: l, gizliler, k: p ? konusma(p) : BOS_KONUSMA, istek }), adet: l.length };
}
const geriMetni = (g) => (typeof g === 'string' && g.trim() ? `[Another assistant continued this job in the meantime. What was said:]\n${g.slice(-24e3)}\n[End. Check the files before you rely on it.]\n\n` : '');
// Kişinin başlattığı devir. Önizleme ve gönderme aynı yerden geçer, gösterilen metin giden metindir.
function elleDevir(a, g) {
  const m = typeof g.mesaj === 'string' ? g.mesaj.trim() : '', geri = g.sohbetsiz ? '' : geriMetni(g.geri);
  const istek = geri ? geri + (m || 'Continue the job from there.') : m || (g.sohbetsiz ? 'The person chose not to send the earlier chat. Ask what to do next.' : '');
  const { metin, adet } = devirMetni(a, g.kaynak, istek, Array.isArray(g.dosyalar) ? g.dosyalar : null, !!g.sohbetsiz), tam = metin + (aracBul(g.devir)?.not || '');
  return { metin, adet, tam, iz: ozet(tam) };
}
function baglamBilgisi(a, oturum) {
  const p = oturum ? dokum(oturum) : sonOturum(a)?.p, k = p && sonKullanim(p);
  return k ? { oturum: path.basename(p, '.jsonl'), model: k.model, token: k.token, pencere: pencere(k.model, k.token, pencereler) } : null;
}
// Antigravity başka modellerle de çalışır, burada Gemini seçilir. Kullanıcı model seçmediyse her aileden bir model sırayla denenir.
async function baskaKos({ a, kok = null, motor, mesaj, mod, oturum, seciliModel = null, seviye = null, yolla, is, son, sira = 0 }) {
  const x = aracBul(motor), ad = HEDEFLER[motor].ad, no = crypto.randomUUID();
  let modeller = [null];
  if (x.ad === 'agy') {
    const gm = await geminiModelDurumu();
    const secili = seciliModel ? geminiModelSec(gm.modeller, seciliModel, seviye) : null;
    modeller = secili ? [secili] : gm.modeller.length ? gm.modeller.map((m) => m.cozum) : [null];
  } else if (x.ad === 'gemini' && modelGecerli(seciliModel)) modeller = [seciliModel];
  const model = modeller[sira];
  if (is.durdu) return son(cevir('stopped'));
  const canli = (e) => bildir({ t: 'canli', alan: a.id, oturum: no, motor, ...e });
  const acikIs = new Set(); let sonuc, basladi = false, yazdi = false;
  const e = {
    adim: null, oturum: (o, m) => o && yolla({ t: 'oturum', oturum: o, model: m || ad }), yeni: () => yolla({ t: 'yeni' }), metin: (s) => { if (s) { basladi = yazdi = true; yolla({ t: 'metin', s }); } },
    basla(id, tur, yol, ne, sil) {
      if (acikIs.has(id)) return; acikIs.add(id); basladi = true;
      const ey = sil ? { ne: 'sil', arti: 0, eksi: 0 } : eylem(tur, { command: ne });
      yolla({ t: 'arac', ad: tur, yol, ne: yol ? null : String(ne || '').slice(0, 80), ey });
      canli({ e: 'basla', id: no + id, ad: tur, ey, yaz: ey.ne !== 'oku', yollar: dokunulan(a, tur, { file_path: yol, command: ne }), d: kutuAl(a, tur, { file_path: yol, command: ne }, yerler(tur, { file_path: yol, command: ne })), ne: String(ne || '').slice(0, 60) });
    },
    bitir: (id) => { if (acikIs.delete(id)) canli({ e: 'bitir', id: no + id }); },
    son: (h, token) => { sonuc = { hata: h, token }; },
  };
  canli({ e: 'istek', ilk: true });
  surecKos(is, x.bin, x.arg({ mod, oturum, model }), kok ? { ...a, kok } : a, x.girdi(mesaj + (oturum ? '' : x.not || '')), (o) => x.isle(o, e), (kod, err) => {
    canli({ e: 'cevap' });
    if (sonuc?.hata && !basladi && !is.durdu && /quota/i.test(sonuc.hata) && sira + 1 < modeller.length) return baskaKos({ a, kok, motor, mesaj, mod, oturum, seciliModel, seviye, yolla, is, son, sira: sira + 1 });
    if (sonuc && !sonuc.hata && !yazdi) return son(cevir('errHandoffSilent', { name: ad }));   // izin reddedilince araç sessizce bitebiliyor
    if (sonuc) return son(sonuc.hata && `${ad}: ${sonuc.hata}`, sonuc.token);
    if (x.ad === 'gemini' && !is.durdu) {
      if (/no longer supported[\s\S]*antigravity/i.test(err)) return son(cevir('errGeminiMoved'));   // Google kişisel hesaplarda Gemini CLI'yi kapattı
      if (kod === 41) return son(cevir('errGeminiSignIn'));
    }
    son(is.durdu || kod === null ? cevir('stopped') : cevir('errHandoffExit', { name: ad, code: kod, detail: err.split('\n').at(-1).slice(0, 400) }));
  }, x.ad === 'gemini' && { NO_BROWSER: 'true' });   // giriş için tarayıcı onayı bekleyip takılmasın
}

// ---------- kural kontrolü ----------
// Çelişkiler ve "bilerek böyle" işaretleri Clue'nun kendi klasöründe durur. Kural metni saklanmaz, yalnız özeti saklanır.
const KURAL_DOSYASI = path.join(VERI, 'kurallar.json');
const kuralKaydi = { kontrol: {}, bilerek: [], ...(() => { try { return JSON.parse(oku(KURAL_DOSYASI)); } catch { return {}; } })() };
const kuralYaz = () => { fs.writeFileSync(KURAL_DOSYASI + '.yeni', JSON.stringify(kuralKaydi), { mode: 0o600 }); fs.renameSync(KURAL_DOSYASI + '.yeni', KURAL_DOSYASI); };
const kuralKosan = new Map();   // ajan klasörü -> { id }
const ajanSart = (id) => { const a = alanBul(id); if (!a || a.id === GENEL) throw hata(400, 'errAgentNotFound'); return a; };
// Birlikte okunanlar: oturum açılınca yüklenenler, alt klasörlerin CLAUDE.md dosyaları ve yalnız bazı dosyalarda geçerli kurallar
function ajanKurallari(a) {
  const { haricMi } = ayarlar(a), var_ = (p) => dosyalar.has(p) && !haricMi(p), bastan = new Set(bastanlar(a)), l = [...bastan].map((p) => dosyalar.get(p));
  for (const [p, s] of Object.entries(ajan(a))) {
    const d = dosyalar.get(p); if (bastan.has(p) || s.d === 'gizli' || haricMi(p) || d.hafiza) continue;
    const kapsam = d.alan === a.id ? altKapsam(p, a.kok, var_) : null, kural = d.rel.startsWith(d.alan === GENEL ? 'rules/' : '.claude/rules/') && kosullu(d);
    if (kapsam || kural) l.push({ ...d, kapsam: kapsam || '?' + p });
  }
  return { dosya: l.length, kurallar: kuralListesi(l) };
}
function kuralDurumu(a) {
  const { dosya, kurallar } = ajanKurallari(a), k = kuralKaydi.kontrol[a.kok], metin = soru(kurallar, a.kok, dil()), bilerek = new Set(kuralKaydi.bilerek);
  const disa = (b) => ({ ...b, bilerek: bilerek.has(b.iz), yerler: b.yerler.map(({ yol, satir, metin, mtime }) => ({ yol, satir, metin, mtime })) });
  return { dosya, kural: kurallar.length, token: metin === null ? null : tokenTahmini(YONERGE + metin), bulgular: [...celiskiler(k?.celiskiler, kurallar), ...tekrarlar(kurallar)].map(disa),
    kontrol: k ? { an: k.an, eski: k.iz !== kuralIzi(kurallar) } : null, kosuyor: kuralKosan.has(a.kok) };
}
// Claude'a yalnız kuralların metni gider. Araç, hook ve proje ayarı yüklenmez, sohbet kaydı bırakılmaz.
function celiskiAra(a) {
  if (kuralKosan.has(a.kok)) throw hata(409, 'errRulesRunning');
  const { kurallar } = ajanKurallari(a), metin = soru(kurallar, a.kok, dil());
  if (kurallar.length < 2) throw hata(400, 'errRulesNone');
  if (metin === null) throw hata(400, 'errRulesTooLong');
  const is = { surec: null, durdu: false }, id = crypto.randomUUID(); let r = null;
  kuralKosan.set(a.kok, id); sohbetler.set(id, { kill: () => { is.durdu = true; is.surec?.kill(); } });
  const arg = ['-p', '--output-format', 'stream-json', '--verbose', '--safe-mode', '--tools', '', '--strict-mcp-config', '--permission-mode', 'manual', '--no-session-persistence', '--system-prompt', YONERGE, '--json-schema', JSON.stringify(SEMA)];
  return new Promise((ok, no) => surecKos(is, claudeBin(), arg, { kok: VERI }, metin, (o) => {
    if (o.type === 'rate_limit_event') sinirYaz(sinirOku(o.rate_limit_info));
    else if (o.type === 'result') r = o;
  }, (kod, err) => {
    if (is.durdu) return no(hata(499, 'stopped'));
    if (kod === -1) return no(hata(500, 'errClaudeStart', null, { reason: err }));
    if (!r) return no(hata(500, 'errClaudeExit', null, { code: kod, detail: err }));
    if (r.is_error) return no(Object.assign(new Error(String(r.result || r.subtype)), { kod: 500 }));
    const l = cevapCoz(r.structured_output ?? r.result, kurallar); if (!l) return no(hata(500, 'errRulesAnswer'));
    kuralKaydi.kontrol[a.kok] = { an: Date.now(), iz: kuralIzi(kurallar), celiskiler: l }; kuralYaz(); ok();
  })).finally(() => { kuralKosan.delete(a.kok); sohbetler.delete(id); });
}

// ---------- canlı izleme ----------
const dinleyenler = new Set();
const bildir = (o) => { for (const r of dinleyenler) r.write(`data: ${JSON.stringify(o)}\n\n`); };
// Kim çalışıyor: sayfa açıkken birkaç saniyede bir bakılır, yalnız değişince haber verilir
let calisan = { alanlar: {}, disarda: [] }, calisanBakiyor = false;
async function calisanBak() {
  if (calisanBakiyor || !dinleyenler.size) return; calisanBakiyor = true;
  try {
    const is = arkaplan.guncelle(); if (arkaplan.hazir()) await is;   // ilk okuma uzun sürebilir, harita onu beklemez
    const y = await kimCalisiyor(alanlar.filter((a) => a.id !== GENEL).map((a) => ({ id: a.id, kok: a.kok, slug: sluglastir(a.kok) })), arkaplan.hazir() ? await arkaplan.surenler() : []);
    if (JSON.stringify(y) !== JSON.stringify(calisan)) { calisan = y; bildir({ t: 'calisan', ...y }); }
  } catch (e) { console.error(e.message); } finally { calisanBakiyor = false; }
}
setInterval(calisanBak, 3000).unref();
const bekleyen = new Set();
let zaman;
function degisti(p) {
  if (birakti) return;
  if (/(^|\/)(node_modules|\.git|\.venv)\//.test(p) || p.includes('/' + ORTAK_KLASOR)) return;
  bekleyen.add(p);
  clearTimeout(zaman);
  zaman = setTimeout(() => {
    const l = [...bekleyen]; bekleyen.clear();
    let tam = false; const degisen = [];
    for (const q of l) {
      if (q.endsWith('.md')) {
        const e = dosyalar.get(q), yeni = oku(q);
        if (e && yeni === e.metin) continue;
        if (e && yeni !== null && kendiYazdigim.get(q) !== ozet(yeni)) surumSakla(q, e.metin, 'ajan');
        if (e && yeni === null) surumSakla(q, e.metin, 'ajan');
        degisen.push(q); tam = true;
      } else if (/settings(\.local)?\.json$/.test(q)) tam = true;
      else if (!path.extname(q) && (klasorSeti.has(q) !== fs.existsSync(q))) tam = true;
    }
    if (tam) { tara(); bildir({ t: 'degisti', yollar: degisen }); }
  }, 200);
}
function izle() {
  const kur = (dir, recursive, suz) => { try { fs.watch(dir, { recursive }, (_, f) => { if (f && (!suz || suz(duz(f)))) degisti(path.join(dir, f)); }).on('error', () => {}); } catch {} };
  kur(TARANAN, true);
  kur(CLAUDE, false, (f) => /\.(md|json)$/.test(f));
  kur(GEMINI_DIR, false, (f) => f === 'GEMINI.md');
  kur(AGENTS_DIR, false, (f) => f === 'AGENTS.md');
  kur(CODEX_DIR, false, (f) => f === 'AGENTS.md' || f === 'AGENTS.override.md');
  for (const [dir] of GENEL_KLASORLER) kur(dir, true);
  for (const [dir] of GENEL_SKILL_KLASORLER) kur(dir, true);
  kur(GEMINI_PLUGINS_DIR, true);
  for (const alt of ['rules', 'agents', 'commands']) kur(path.join(CLAUDE, alt), true);
  for (const a of alanlar) if (a.hafiza) kur(a.hafiza, true);
}

// ---------- açık Claude sohbetleri ----------
// Claude Code her sohbeti ~/.claude/projects altında satır satır yazar. Yalnız yeni eklenen satırlar okunur.
const konumlar = new Map(), bekleyenKayit = new Map(), gorulenArac = new Set(), yeniOturum = new Set();
const slugAlan = () => new Map(alanlar.filter((a) => a.id !== GENEL).map((a) => [sluglastir(a.kok), a]));
const kayitlar = (a) => { const dir = path.join(PROJELER, sluglastir(a.kok)); try { return fs.readdirSync(dir).filter((x) => x.endsWith('.jsonl')).map((x) => { const p = path.join(dir, x), s = fs.statSync(p); return { p, id: x.slice(0, -6), boy: s.size, mtime: s.mtimeMs }; }); } catch { return []; } };
function parcaOku(p, bas, son) { const f = fs.openSync(p, 'r'); try { const b = Buffer.alloc(son - bas); fs.readSync(f, b, 0, b.length, bas); return b; } finally { fs.closeSync(f); } }
const basliklar = new Map();
function sohbetListesi() {
  const l = oturumlar.liste(), bilinen = new Set(l.map((k) => k.cli)), out = [];
  const alanAdi = (cwd) => alanlar.find((a) => a.id !== GENEL && (cwd === a.kok || cwd.startsWith(a.kok + '/')))?.id || null;
  for (const k of l) out.push({ ...k, alan: alanAdi(k.cwd), klasor: path.basename(k.cwd) });
  // Claude'un kenar çubuğunda olmayanlar: terminalden veya buradan açılanlar
  for (const a of alanlar) if (a.id !== GENEL) {
    for (const k of kayitlar(a).filter((k) => !bilinen.has(k.id)).sort((x, y) => y.mtime - x.mtime).slice(0, 30)) out.push(((k) => {
      let e = basliklar.get(k.p);
      if (!e || e.boy !== k.boy) {
        const m = parcaOku(k.p, Math.max(0, k.boy - 400e3), k.boy).toString('utf8');
        const son = (re) => { const l = [...m.matchAll(re)]; try { return l.length ? JSON.parse(`"${l.at(-1)[1]}"`) : null; } catch { return null; } };
        e = { boy: k.boy, baslik: son(/"customTitle":"((?:[^"\\]|\\.)*)"/g) || son(/"aiTitle":"((?:[^"\\]|\\.)*)"/g) || son(/"lastPrompt":"((?:[^"\\]|\\.)*)"/g) || e?.baslik || '' };
        basliklar.set(k.p, e);
      }
      return { id: k.id, cli: k.id, terminal: true, alan: a.id, klasor: a.ad, baslik: e.baslik.replace(ACIK_DOSYA, '').slice(0, 90), mtime: k.mtime };
    })(k));
  }
  // Clue'da taşınanlar. Hedef klasör silinmişse sohbet kendi klasöründe görünür.
  return out.map((s) => { const a = alanBul(oturumlar.tasinan(s.id)); return a && a.id !== GENEL ? { ...s, alan: a.id, klasor: a.ad, tasindi: s.klasor || cevir('noFolder') } : s; });
}
function dokunulan(a, ad, g) {
  const tek = g?.file_path || g?.notebook_path;
  if (tek) return [path.resolve(a.kok, tek)];
  const k = ad === 'Bash' && typeof g?.command === 'string' && g.command.includes('.md') ? g.command.split('<<')[0].replace(/\\ /g, ' ') : null;
  if (!k) return [];
  const gecer = (s) => { const i = k.indexOf(s); return i >= 0 && !/[\w/.-]/.test(k[i - 1] || ' ') && !/[\w-]/.test(k[i + s.length] || ' '); };
  return [...dosyalar.values()].filter((d) => gecer(d.yol) || gecer(evli(d.yol)) || (d.alan === a.id && !d.hafiza && (gecer(d.rel) || gecer('./' + d.rel)))).map((d) => d.yol).slice(0, 12);
}
// Detay haritasının kutuları. Klasörün dışındaki dosya ~/ ile yazılır.
const kutuAl = (a, ad, g, yer) => kutular(ad, g, { yerler: yer, yollar: dokunulan(a, ad, g), goreli: (p) => (p.startsWith(a.kok + '/') ? path.relative(a.kok, p) : evli(p)) });
// Bir ajanın son 24 saati: en yeni yirmi sohbetin sonu okunur. Sığmayan olursa kesik döner, sayfa bunu yazar.
const DETAY_SOHBET = 20, DETAY_BOY = 6e6;
function ajanDetayi(a) {
  const gun = Date.now() - 864e5, k = kayitlar(a).filter((x) => x.mtime > gun).sort((x, y) => y.mtime - x.mtime); let kesik = k.length > DETAY_SOHBET;
  const l = k.slice(0, DETAY_SOHBET).flatMap((x) => {
    let m; try { m = parcaOku(x.p, Math.max(0, x.boy - DETAY_BOY), x.boy).toString('utf8'); } catch { return []; }
    if (x.boy > DETAY_BOY && !(Date.parse(/"timestamp":"([^"]+)"/.exec(m)?.[1]) < gun)) kesik = true;
    return gecmisHareket(m, Date.now(), 864e5, new Map(), (b, yer) => ({ d: kutuAl(a, b.name, b.input, yer), ey: eylem(b.name, b.input), ac: aciklama(b.name, b.input) })).map(({ id, z, ac, d, ey, h }) => ({ id, z, ne: ac, d, ey, h }));
  });
  return { kesik, liste: l.filter((x) => x.d.length).sort((x, y) => x.z - y.z) };
}
const sekmeler = new Map();     // oturum -> tarayıcının son açık sitesi
const yersiz = new Map();       // araç kimliği -> sitesi henüz bilinmeyen tarayıcı işi
function yerDuzelt(a, oturum, yolla) {
  for (const [id, x] of yersiz) if (x.oturum === oturum) { const l = yerler(x.ad, x.g, sekmeAl(oturum)); if (l[0]?.tur !== 'tarayici') { yersiz.delete(id); yolla({ e: 'yer', id, yerler: l, d: kutuAl(a, x.ad, {}, l) }); } }
}
// Clue açılmadan önce gidilen siteler kaydın sonundan öğrenilir
function sekmeAl(oturum, p) {
  if (!sekmeler.has(oturum)) {
    if (sekmeler.size > 200) sekmeler.clear(); const m = new Map(); sekmeler.set(oturum, m);
    if (p) try { const boy = fs.statSync(p).size; gecmisHareket(parcaOku(p, Math.max(0, boy - 1.5e6), boy).toString('utf8'), Date.now(), 864e5, m); } catch {}
  }
  return sekmeler.get(oturum);
}
// Son 24 saatte Claude nerelerdeydi: ajan -> hareketler. Her ajanın son üç sohbetinin sonu okunur.
function sonHareketler() {
  const out = {}, gun = Date.now() - 864e5;
  for (const a of alanlar) if (a.id !== GENEL) {
    const l = kayitlar(a).filter((k) => k.mtime > gun).sort((x, y) => y.mtime - x.mtime).slice(0, 3).flatMap((k) => { try { return gecmisHareket(parcaOku(k.p, Math.max(0, k.boy - 1.5e6), k.boy).toString('utf8')); } catch { return []; } });
    if (l.length) out[a.id] = l.sort((x, y) => x.z - y.z).slice(-400);
  }
  return out;
}
function satirIsle(a, oturum, satir, p) {
  let o; try { o = JSON.parse(satir); } catch { return; }
  if (o.isSidechain || (o.timestamp && Date.now() - Date.parse(o.timestamp) > 20e3)) return;
  const yolla = (e) => bildir({ t: 'canli', alan: a.id, oturum, ...e });
  const arac = (id, ad, g) => {
    if (!id || gorulenArac.has(id)) return; gorulenArac.add(id); if (gorulenArac.size > 5000) gorulenArac.clear();
    const ey = eylem(ad, g), yollar = dokunulan(a, ad, g); sekmeBekle(id, ad, sekmeAl(oturum, p));
    const yer = yerler(ad, g, sekmeAl(oturum, p)); if (yer[0]?.tur === 'tarayici' && g?.tabId != null) { if (yersiz.size > 100) yersiz.clear(); yersiz.set(id, { oturum, ad, g: { tabId: g.tabId } }); }
    yolla({ e: 'basla', id, ad, ey, yaz: yazarMi(ad) || (ey.ne !== 'oku' && yollar.length > 0), yollar, yerler: yer, d: kutuAl(a, ad, g, yer), yapti: neYapti(ad, g), ac: aciklama(ad, g), ne: String(g?.description || g?.pattern || g?.query || '').slice(0, 60) });
  };
  const k = kullanim(o); if (k) yolla({ e: 'baglam', model: k.model, token: k.token, pencere: pencere(k.model, k.token, pencereler) });
  if (sinirHatasi(o)) yolla({ e: 'sinir' });
  if (o.type === 'call-started') arac(o.toolUseId, o.name, o.input);
  else if (o.type === 'assistant') {
    for (const b of o.message?.content || []) if (b.type === 'tool_use') arac(b.id, b.name, b.input);
    if (o.message?.stop_reason === 'end_turn') yolla({ e: 'cevap' });
  } else if (o.type === 'user' && !o.isMeta) {
    const c = o.message?.content, l = Array.isArray(c) ? c : [];
    const sonuc = l.filter((b) => b.type === 'tool_result');
    for (const b of sonuc) { yolla({ e: 'bitir', id: b.tool_use_id, h: b.is_error === true }); if (sekmeOgren(b.tool_use_id, b.content, sekmeAl(oturum, p))) yerDuzelt(a, oturum, yolla); }
    if (!sonuc.length && (typeof c === 'string' || l.some((b) => b.type === 'text'))) { yolla({ e: 'istek', ilk: yeniOturum.has(oturum) }); yeniOturum.delete(oturum); }
  }
}
function kayitOku(a, p) {
  let boy; try { boy = fs.statSync(p).size; } catch { return; }
  if (!konumlar.has(p)) yeniOturum.add(path.basename(p, '.jsonl'));
  let bas = konumlar.get(p) ?? 0;
  if (boy < bas) bas = 0;
  if (boy - bas > 4e6) bas = boy - 4e6;
  if (boy === bas) return;
  const b = parcaOku(p, bas, boy), son = b.lastIndexOf(10);
  if (son < 0) return;
  konumlar.set(p, bas + son + 1);
  for (const s of b.subarray(0, son).toString('utf8').split('\n')) if (s) satirIsle(a, path.basename(p, '.jsonl'), s, p);
}
function sohbetleriIzle() {
  for (const a of alanlar) if (a.id !== GENEL) for (const k of kayitlar(a)) konumlar.set(k.p, k.boy);
  try {
    fs.watch(PROJELER, { recursive: true }, (_, ham) => {
      const f = duz(ham), m = f && /^([^/]+)\/([^/]+\.jsonl)$/.exec(f); if (!m) return;
      const a = slugAlan().get(m[1]); if (birakti || !a || bekleyenKayit.has(f)) return;
      bekleyenKayit.set(f, setTimeout(() => { bekleyenKayit.delete(f); try { kayitOku(a, path.join(PROJELER, f)); } catch (e) { console.error(e.message); } }, 40));
    }).on('error', () => {});
  } catch {}
}

let masaZaman = null;
function masaustunuIzle() {
  try { fs.watch(ONBELLEK, { recursive: true }, () => { if (!masaZaman) masaZaman = setTimeout(() => { masaZaman = null; bildir({ t: 'sohbetler' }); }, 1200); }).on('error', () => {}); } catch {}
  try { fs.watch(MASAUSTU, { recursive: true }, (_, f) => { if (f?.endsWith('.json') && !masaZaman) masaZaman = setTimeout(() => { masaZaman = null; bildir({ t: 'sohbetler' }); }, 1200); }).on('error', () => {}); } catch {}
}

// ---------- güncelleme: kod değiştiyse sunucu yeni kodla yeniden başlar ----------
// İlk süreç açık kalır ve yeni sunucuyu altında çalıştırır: Mac penceresi veya terminal kapanınca ikisi de kapanır.
const BASLANGIC = Date.now(), YENIDEN = 75;
let birakti = false, cocuk = null;
const kodDosyalari = () => [...fs.readdirSync(BURASI).filter((x) => x.endsWith('.mjs') && x !== 'test.mjs'), ...fs.readdirSync(path.join(BURASI, 'public'), { recursive: true }).map((x) => 'public/' + duz(x))].map((x) => path.join(BURASI, x)).filter((p) => /\.(mjs|js|css|html|json)$/.test(p));
const yeniKod = () => kodDosyalari().some((p) => { try { return fs.statSync(p).mtimeMs > BASLANGIC; } catch { return false; } });
const saglamMi = (p) => new Promise((ok) => { if (p.endsWith('.json')) { try { JSON.parse(fs.readFileSync(p, 'utf8')); ok(true); } catch { ok(false); } } else execFile(process.execPath, ['--check', p], { windowsHide: true, timeout: 20e3 }, (e) => ok(!e)); });
function cocukAc() {
  cocuk = baslat(process.execPath, [path.join(BURASI, 'server.mjs')], { env: { ...process.env, DEFTER_COCUK: '1' }, stdio: 'inherit' });
  cocuk.on('error', (e) => { console.error(e.message); process.exit(1); });
  cocuk.on('close', (kod) => (kod === YENIDEN ? cocukAc() : process.exit(kod ?? 0)));
}
async function guncelle() {
  const bos = () => { if (sohbetler.size || suru.aktifMi()) throw hata(409, 'errUpdateBusy'); };
  bos();
  // Yarım kalmış kodla başlatılmaz, yoksa uygulama kapanır
  const l = kodDosyalari().filter((p) => /\.(mjs|js|json)$/.test(p)), s = await Promise.all(l.map(saglamMi)), bozuk = l.find((p, i) => !s[i]);
  if (bozuk) throw hata(409, 'errUpdateCode', null, { file: path.relative(BURASI, bozuk) });
  bos();
  setTimeout(() => {
    suru.hepsiniDurdur();
    for (const c of sohbetler.values()) c.kill();
    terminal.hepsiniKapat(); ses.kapat();
    if (process.env.DEFTER_COCUK) process.exit(YENIDEN);
    birakti = true; clearTimeout(zaman); sunucu.close(cocukAc); sunucu.closeAllConnections();
  }, 150);
  return {};
}

// ---------- http ----------
const TURLER = { '.json': 'application/json; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
const govde = (req) => new Promise((ok, no) => {
  let s = ''; req.setEncoding('utf8');
  req.on('data', (d) => { s += d; if (s.length > 5e6) { no(hata(413, 'errTooLarge')); req.destroy(); } });
  req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { no(hata(400, 'errBadRequest')); } });
});
// Swarm POST gövdeleri doğrudan suru.mjs'e gitmeden önce biçimsel olarak doğrulanır.
// Böylece null/dizi gibi JSON değerleri TypeError ile 500'e dönüşmez; istemci her zaman 4xx alır.
const SURU_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const nesneGirdi = (g) => {
  if (!g || typeof g !== 'object' || Array.isArray(g)) throw hata(400, 'errBadRequest');
  return g;
};
const suruIdGirdi = (g) => {
  nesneGirdi(g);
  if (typeof g.id !== 'string' || !SURU_ID.test(g.id)) throw hata(400, 'errSwarmNotFound');
  return g;
};
const suruBaslaGirdi = (g) => {
  nesneGirdi(g);
  if (typeof g.hedef !== 'string' || !g.hedef.trim()) throw hata(400, 'errSwarmGoal');
  if (!Array.isArray(g.uyeler) || !g.uyeler.length) throw hata(400, 'errSwarmAgents');
  if (g.uyeler.length > 24 || g.uyeler.some((u) => !u || typeof u !== 'object' || Array.isArray(u))) throw hata(400, 'errSwarmAgents');
  if (g.ayar !== undefined && (!g.ayar || typeof g.ayar !== 'object' || Array.isArray(g.ayar))) throw hata(400, 'errBadRequest');
  return g;
};
const suruYonGirdi = (g) => {
  suruIdGirdi(g);
  if (typeof g.metin !== 'string' || !g.metin.trim()) throw hata(400, 'errMessageEmpty');
  return g;
};
const suruUyeGirdi = (g) => {
  suruIdGirdi(g);
  if (typeof g.alan !== 'string' || !g.alan.trim()) throw hata(400, 'errAgentNotFound');
  return g;
};
const YOLLAR = {
  'GET /api/durum': () => durum(),
  'GET /api/araclar': (q) => { const a = alanBul(q.get('a')); if (!a || a.id === GENEL) throw hata(400, 'errAgentNotFound'); return araclar({ kok: a.kok, claude: CLAUDE, claudeJson: CLAUDE_JSON, gemini: GEMINI_DIR, codex: CODEX_DIR, agents: AGENTS_DIR }); },
  'GET /api/kurallar': (q) => kuralDurumu(ajanSart(q.get('a'))),
  'POST /api/kural-celiski': async (q, g) => { const a = ajanSart(g.alan); await celiskiAra(a); return kuralDurumu(a); },
  'POST /api/kural-dur': (q, g) => { sohbetler.get(kuralKosan.get(ajanSart(g.alan).kok))?.kill(); return {}; },
  'POST /api/kural-bilerek': (q, g) => {
    const a = ajanSart(g.alan); if (!kuralDurumu(a).bulgular.some((b) => b.iz === g.iz)) throw hata(404, 'errRulesChanged');
    kuralKaydi.bilerek = [...kuralKaydi.bilerek.filter((x) => x !== g.iz), ...(g.bilerek ? [g.iz] : [])].slice(-2000); kuralYaz(); return kuralDurumu(a);
  },
  'POST /api/kural-hizala': (q, g) => {
    nesneGirdi(g);
    if (typeof g.alan !== 'string' || !g.alan.trim() || g.alan === GENEL) throw hata(400, 'errAgentNotFound');
    const a = alanBul(g.alan);
    if (!a) throw hata(404, 'errAgentNotFound');
    return kuralHizala(a, g.kip);
  },
  'GET /api/dosya': (q) => { const d = dosyaSart(q.get('p')); return { metin: d.metin, ozet: ozet(d.metin) }; },
  'POST /api/dosya': (q, g) => {
    const d = dosyaSart(g.p);
    if (typeof g.metin !== 'string') throw hata(400, 'errNoText');
    const disk = oku(g.p);
    if (disk !== null && ozet(disk) !== g.ozet) throw hata(409, 'errChangedWhileWriting', { metin: disk, ozet: ozet(disk) });
    yaz(d.yol, g.metin); baglariKur();
    bildir({ t: 'degisti', yollar: [d.yol], kaynak: g.istemci });
    return { ozet: ozet(g.metin) };
  },
  'POST /api/yeni': (q, g) => {
    const a = alanBul(g.alan); if (!a) throw hata(400, 'errFolderNotFound');
    const p = yeniYol(a, g.rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, `# ${path.basename(p, '.md')}\n`, { flag: 'wx' });
    tara(); bildir({ t: 'degisti', yollar: [p] });
    return { yol: p };
  },
  'GET /api/sablonlar': () => sablonlar().map(({ id, ad }) => ({ id, ad })),
  // Yeni ajan: masaüstünde klasör + AGENTS.md, istenirse şablonla. Klasör var ama içinde MD yoksa yalnız dosya eklenir.
  'POST /api/yeni-klasor': (q, g) => {
    if (TEK) throw hata(400, 'errPathNotAllowed');
    const ad = typeof g.ad === 'string' ? g.ad.trim() : '', kok = path.join(TARANAN, ad);
    if (!ad || ad.length > 100 || /[\/\\:\0]/.test(ad) || ad.startsWith('.') || ad.endsWith('.app') || ad === GENEL || kok === BURASI) throw hata(400, 'errFolderName');
    if (alanlar.some((a) => a.id.toLowerCase() === ad.toLowerCase())) throw hata(409, 'errFolderExists');
    const sablon = g.sablon ? sablonlar().find((x) => x.id === g.sablon) : null;
    if (sablon === undefined) throw hata(400, 'errTemplate');
    const st = fs.lstatSync(kok, { throwIfNoEntry: false });
    if (st && !st.isDirectory()) throw hata(409, 'errNameTaken', null, { folder: path.basename(TARANAN) });
    fs.mkdirSync(kok, { recursive: true });
    const p = path.join(kok, 'AGENTS.md');
    if (!fs.existsSync(p)) fs.writeFileSync(p, `# ${ad}\n${sablon ? '\n' + sablon.metin : ''}`, { flag: 'wx' });
    tara(); bildir({ t: 'degisti', yollar: [p] });
    return { alan: ad };
  },
  'POST /api/tasi': (q, g) => { const r = tasi(g.p, g.rel); bildir({ t: 'degisti', yollar: [r.yol] }); return r; },
  'POST /api/bagla': (q, g) => { bagla(g.kimden, g.kime); bildir({ t: 'degisti', yollar: [g.kimden] }); return {}; },
  'POST /api/cop': async (q, g) => {
    const d = dosyaSart(g.p);
    if (eklentiSkilliMi(d)) throw hata(400, 'errPathNotAllowed');
    surumSakla(d.yol, d.metin, 'sen');
    const hedef = silinebilirSkillKlasoru(d) || d.yol;
    try { await copeAt(hedef); } catch { throw hata(500, 'errTrash'); }
    for (const x of alanlar) if (x.id !== GENEL) { const l = rehberOku(x), s = siraOku(x), f = (q) => q !== d.yol; if (l.includes(d.yol) || s.includes(d.yol)) rehberYaz(x, l.filter(f), s.filter(f)); }
    tara(); bildir({ t: 'degisti', yollar: [d.yol] }); return {};
  },
  'POST /api/gorunurluk': (q, g) => {
    const a = alanBul(g.alan); if (!a) throw hata(400, 'errAgentNotFound');
    if (!['bastan', 'gerekince', 'gizli'].includes(g.durum)) throw hata(400, 'errState');
    for (const p of g.yollar || [g.p]) gorunurluk(a, p, g.durum);
    bildir({ t: 'degisti', yollar: [] }); return {};
  },
  'POST /api/sira': (q, g) => {
    const a = alanBul(g.alan); if (!a || a.id === GENEL) throw hata(400, 'errAgentNotFound');
    if (!Array.isArray(g.yollar)) throw hata(400, 'errOrder');
    const b = new Set(bastanlar(a)), l = [...new Set(g.yollar)].filter((p) => b.has(p));
    rehberYaz(a, rehberOku(a), l.length ? [...l, ...sirala(b, siraOku(a)).filter((p) => !l.includes(p))] : []);
    bildir({ t: 'degisti', yollar: [] }); return {};
  },
  'POST /api/simge': (q, g) => {
    if (typeof g.k !== 'string' || !alanlar.some((a) => yolIci(g.k, a.kok) || (a.hafiza && yolIci(g.k, a.hafiza)))) throw hata(400, 'errIconPath');
    if (g.s && !simgeUygun(g.s)) throw hata(400, 'errIcon');
    if (g.s) simgeler[g.k] = g.s; else delete simgeler[g.k];
    simgeYaz(); bildir({ t: 'degisti', yollar: [] }); return {};
  },
  'GET /api/gecmis': (q) => {
    const dir = gecmisDizini(dosyaSart(q.get('p')).yol);
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort().reverse().map((x) => { const [z, k] = x.slice(0, -3).split('-'); return { id: x, zaman: Number(z), kim: k, metin: oku(path.join(dir, x)) }; }) : [];
  },
  'GET /api/ara': (q) => {
    const l = dil(), s = (q.get('q') || '').toLocaleLowerCase(l); if (s.length < 2) return [];
    const out = [];
    for (const d of dosyalar.values()) {
      const i = (d.ara[l] ??= d.metin.toLocaleLowerCase(l)).indexOf(s);
      if (i >= 0) { const b = d.metin.lastIndexOf('\n', i) + 1, e = d.metin.indexOf('\n', i); out.push({ yol: d.yol, satir: d.metin.slice(b, e < 0 ? undefined : e).trim().slice(0, 160) }); }
      if (out.length >= 40) break;
    }
    return out;
  },
  'GET /api/hareket': () => sonHareketler(),
  'GET /api/detay': (q) => ajanDetayi(ajanSart(q.get('a'))),
  'GET /api/sohbetler': () => [...sohbetListesi(), ...chatler()].map((s) => (s.baslik ? s : { ...s, baslik: cevir('untitledChat') })),
  'POST /api/kopya-sil': (q, g) => { const a = alanBul(g.alan); for (const k of a ? kopyalar(a) : []) if (k.asil === g.asil) fs.rmSync(k.p); bildir({ t: 'degisti', yollar: [] }); return {}; },
  'POST /api/arsiv': (q, g) => { if (!['defter', 'claude', 'cikar'].includes(g.nerede)) throw hata(400, 'errArchive'); oturumlar.arsivle(g.id, g.nerede); bildir({ t: 'sohbetler' }); return {}; },
  'POST /api/sohbet-tasi': (q, g) => {
    const s = sohbetListesi().find((x) => x.id === g.id);
    if (!s) throw hata(404, 'errChatNotFound');
    if (g.alan !== null && (g.alan === GENEL || !alanBul(g.alan))) throw hata(400, 'errFolderNotFound');
    oturumlar.tasi(s.id, g.alan); bildir({ t: 'sohbetler' }); return {};
  },
  'POST /api/claude-ac': async (q, g) => {
    if (!/^(local_)?[0-9a-f-]{36}$/.test(g.id || '')) throw hata(400, 'errChat');
    try { await baglantiAc(`claude://claude.ai/${g.id.startsWith('local_') ? 'epitaxy' : 'chat'}/${g.id}`); } catch { throw hata(500, 'errClaudeApp'); } return {};
  },
  'GET /api/devir': () => devirDurumu(),
  'POST /api/devir': (q, g) => {
    if (g.oto && !Object.hasOwn(HEDEFLER, g.oto)) throw hata(400, 'errHandoffTarget');
    if (g.oto && !aracBul(g.oto)) throw hata(400, 'errHandoffMissing', null, { name: HEDEFLER[g.oto].ad });
    const esik = Math.round(Number(g.esik)); if (!(esik >= 50 && esik <= 100)) throw hata(400, 'errHandoffLimit');
    Object.assign(devirAyari, { oto: g.oto || '', esik }); fs.writeFileSync(DEVIR_DOSYASI + '.yeni', JSON.stringify(devirAyari), { mode: 0o600 }); fs.renameSync(DEVIR_DOSYASI + '.yeni', DEVIR_DOSYASI); bildir({ t: 'sinir', sinir }); return devirDurumu();
  },
  'GET /api/baglam': (q) => {
    const a = alanBul(q.get('a')); if (!a || a.id === GENEL) throw hata(400, 'errAgentNotFound');
    const b = baglamBilgisi(a, q.get('o')), k = b && q.get('tam') ? konusma(dokum(b.oturum)) : null;
    return { baglam: b, konusma: k ? tokenTahmini(anlati({ kok: a.kok, dosyalar: [], k })) : 0, dosyalar: bastanlar(a).map((p) => ({ yol: p, token: dosyalar.get(p).token })) };
  },
  'POST /api/devir-onizle': (q, g) => {
    const a = alanBul(g.alan); if (!a || a.id === GENEL) throw hata(400, 'errAgentNotFound');
    if (!Object.hasOwn(HEDEFLER, g.devir)) throw hata(400, 'errHandoffTarget');
    if (g.kaynak && !/^[0-9a-f-]{36}$/.test(g.kaynak)) throw hata(400, 'errSession');
    const { tam, iz } = elleDevir(a, g); return { metin: tam, iz, token: tokenTahmini(tam) };
  },
  'GET /api/surum': () => ({ yeni: yeniKod() }),
  'POST /api/guncelle': () => guncelle(),
  'POST /api/gorsel':(q, g) => gorselSakla(g.veri),
  'POST /api/dur':(q, g) => { sohbetler.get(g.id)?.kill(); return {}; },
  'POST /api/izin':(q, g) => { if (typeof g.no === 'string') sohbetler.get(g.id)?.izin(g.no, g.evet === true); return {}; },
  'GET /api/suru': () => suru.durum(),
  'POST /api/suru-basla': (q, g) => suru.basla(suruBaslaGirdi(g)),
  'POST /api/suru-duraklat': (q, g) => suru.duraklat(suruIdGirdi(g).id),
  'POST /api/suru-devam': (q, g) => suru.devam(suruIdGirdi(g).id),
  'POST /api/suru-dur': (q, g) => suru.dur(suruIdGirdi(g).id),
  'POST /api/suru-yonlendir': (q, g) => { const x = suruYonGirdi(g); return suru.yonlendir(x.id, x.metin); },
  'POST /api/suru-uye-ekle': (q, g) => suru.uyeEkle(suruUyeGirdi(g).id, g),
  'POST /api/suru-uye-cikar': (q, g) => { const x = suruIdGirdi(g); if (typeof x.uyeId !== 'string' || !SURU_ID.test(x.uyeId)) throw hata(400, 'errAgentNotFound'); return suru.uyeCikar(x.id, x.uyeId); },
  'POST /api/suru-izin': (q, g) => { nesneGirdi(g); if (typeof g.no !== 'string' || !g.no.trim()) throw hata(400, 'errBadRequest'); return suru.izin(g.no, g.evet === true); },
  'POST /api/suru-sil': (q, g) => suru.sil(suruIdGirdi(g).id),
  // Terminal: var olan oturum verilirse ona bağlanılır (sayfa yenilendiğinde), yoksa yeni kabuk açılır.
  'POST /api/terminal': (q, g) => {
    if (!TERMINAL_VAR) throw hata(400, 'errTerminalUnsupported');
    const eski = typeof g.id === 'string' && terminal.bul(g.id);
    if (eski) { terminal.boyut(eski.id, g.sutun, g.satir); return terminal.bilgi(eski); }
    const a = alanBul(g.alan);
    return terminal.bilgi(terminal.ac({ kok: a && a.id !== GENEL ? a.kok : TARANAN, sutun: g.sutun, satir: g.satir }));
  },
  'GET /api/kayitli-sohbetler': () => sohbetKaydi.liste(),
  'GET /api/kayitli-sohbet': (q) => sohbetKaydi.oku(q.get('id')),
  'POST /api/kayitli-sohbet': (q, g) => sohbetKaydi.kaydet(g),
  'POST /api/kayitli-sohbet-aktif': (q, g) => sohbetKaydi.aktifSec(g.yer, g.id ?? null),
  'POST /api/kayitli-sohbet-sil': (q, g) => sohbetKaydi.sil(g.id),
  'GET /api/dal': (q) => {
    const a = alanBul(q.get('a')), kopya = q.get('kopya');
    return { dal: a ? dalAdi(a) : null, ...(kopya ? { kopyaVar: !!(a && dalYolu(a, kopya)) } : {}) };
  },
  // İlk okuma uzun sürebilir: o sırada ne kadarının bittiği döner, sayfa yeniden sorar
  'GET /api/kullanim': async (q) => {
    const is = kullanim_.guncelle().then(() => true), bitti = await Promise.race([is, new Promise((ok) => setTimeout(ok, 700, false))]);
    if (!bitti) return { bekle: kullanim_.ilerleme.toplam ? Math.min(.99, kullanim_.ilerleme.biten / kullanim_.ilerleme.toplam) : 0 };
    const aralik = ['7', '30', 'ay', 'hepsi'].includes(q.get('aralik')) ? q.get('aralik') : '30', gun = /^\d{4}-\d\d-\d\d$/.test(q.get('gun') || '') ? q.get('gun') : null;
    const kaynak = ['claude', 'gemini', 'codex'].includes(q.get('kaynak')) ? q.get('kaynak') : null;
    const alanAdi = (cwd) => { const c = duz(cwd).replace(/\/\.claude\/worktrees\/.*$/, ''), a = alanlar.find((x) => x.id !== GENEL && (c === x.kok || c.startsWith(x.kok + '/'))); return { alan: a?.id || null, klasor: a?.ad || path.basename(c) || cevir('noFolder') }; };
    const { gunluk, ...o } = ozetle(kullanim_.dosyalar(), { bas: baslangic(aralik), gun, kaynak, alanAdi });
    return { ...o, fiyatTarihi: FIYAT_TARIHI, araclar: calisanlar({ koklar: alanlar.filter((a) => a.id !== GENEL).map((a) => a.kok), claude: CLAUDE, claudeJson: CLAUDE_JSON, sayim: o.araclar, hookAdi }).map((x) => ({ ...x, etki: x.ilk ? etki(gunluk, x.ilk) : null })) };
  },
  'GET /api/arkaplan': async () => {
    const is = arkaplan.guncelle().then(() => true);
    if (!await Promise.race([is, new Promise((ok) => setTimeout(ok, arkaplan.hazir() ? 5000 : 700, false))])) return { bekle: arkaplan.ilerleme.toplam ? Math.min(.99, arkaplan.ilerleme.biten / arkaplan.ilerleme.toplam) : 0 };
    const ad = new Map(sohbetListesi().map((s) => [s.cli, s]));
    return { liste: (await arkaplan.liste()).map((k) => ({ ...k, baslik: ad.get(k.sohbet)?.baslik || '', klasor: ad.get(k.sohbet)?.klasor || '' })) };
  },
  'GET /api/arkaplan-cikti': async (q) => (await arkaplan.cikti(q.get('id'))) || { metin: null },
  // Kullanılmayan aracı kaldırma: önce nerede kurulu olduğu ve son kullanımı sorulur, onaydan sonra kaldırılır
  'GET /api/arac-yeri': async (q) => {
    const l = aracYerleri(q.get('tur'), q.get('ad')); await kullanim_.guncelle();
    const x = calisanlar({ ...aracKoku(), sayim: ozetle(kullanim_.dosyalar(), { bas: baslangic('hepsi'), alanAdi: () => ({ alan: null, klasor: '' }) }).araclar, hookAdi }).find((x) => x.tur === q.get('tur') && x.ad === q.get('ad'));
    return { yerler: l.map((y) => ({ yer: y.yer, klasor: y.kok ? path.basename(duz(y.kok)) : '' })), son: x?.son || null };
  },
  'POST /api/arac-kaldir': async (q, g) => { await aracKaldir(g.tur, g.ad); return {}; },
  'GET /api/limit': async () => (await limitDurumu()) || { okunamadi: true },
  'GET /api/modeller': async () => {
    const [c, g] = await Promise.all([modelDurumu(), geminiModelDurumu()]);
    return { ...c, ses: SES_VAR, bulut: TERMINAL_VAR, gemini: g, codex: codexModelDurumu() };
  },
  // Sesle yazma: basla kayıt başlayınca, bitir yazı hazır olunca döner
  'POST /api/ses-basla': async (q, g) => {
    if (!SES_VAR) throw hata(400, 'errVoiceUnsupported');
    const a = alanBul(g.alan), bin = claudeBin();
    return sesHata(ses.basla({ bin, env: altOrtam(bin), kok: guvenliKlasor(CLAUDE_JSON, a && a.id !== GENEL ? a.kok : TARANAN), dil: g.dil }));
  },
  'POST /api/ses-bitir': (q, g) => sesHata(ses.bitir(g.id)),
  'POST /api/ses-iptal': (q, g) => { if (g.id) ses.iptal(g.id); else ses.kapat(); return {}; },
  'POST /api/terminal-yaz': (q, g) => ({ var: terminal.yaz(g.id, g.s) }),
  'POST /api/terminal-boyut': (q, g) => ({ var: terminal.boyut(g.id, g.sutun, g.satir) }),
  'POST /api/terminal-kapat': (q, g) => ({ var: terminal.kapat(g.id) }),
};
const ses = sesler(), sesHata = (is) => is.catch((e) => { throw hata(400, /^errVoice/.test(e.message) ? e.message : 'errVoiceStart'); });
const kullanim_ = kullanimDefteri({
  projeler: PROJELER,
  codex: process.env.DEFTER_CODEX || path.join(EV, '.codex/sessions'),
  gemini: process.env.DEFTER_GEMINI
    ? [duz(process.env.DEFTER_GEMINI)]
    : [
        path.join(EV, '.gemini/antigravity-cli/brain'),
        path.join(EV, '.gemini/antigravity/brain'),
        path.join(EV, '.gemini/antigravity-ide/brain'),
        path.join(EV, '.gemini/tmp'),
      ],
  dosya: path.join(VERI, 'kullanim.json'),
});
const arkaplan = arkaplanDefteri({ projeler: PROJELER });
const aracKoku = () => ({ koklar: alanlar.filter((a) => a.id !== GENEL).map((a) => a.kok), claude: CLAUDE, claudeJson: CLAUDE_JSON });
const aracYerleri = (tur, ad) => { const l = kuruluYerler({ ...aracKoku(), tur, ad }); if (!l.length) throw hata(404, 'errToolNotFound'); return l; };
// Skill klasörü Çöp Sepeti'ne gider. Eklenti ve MCP için Claude Code'un kendi komutu çalışır: ayar dosyalarına Clue yazmaz.
async function aracKaldir(tur, ad) {
  const bin = claudeBin(), ortam = { ...altOrtam(bin), ...(process.env.DEFTER_CLAUDE_DIR && { CLAUDE_CONFIG_DIR: CLAUDE }) };
  for (const y of aracYerleri(tur, ad)) {
    if (tur === 'skill') { try { await copeAt(y.yol); } catch { throw hata(500, 'errTrash'); } continue; }
    const kapsam = { genel: 'user', proje: 'project', yerel: 'local' }[y.yer], arg = tur === 'eklenti' ? ['plugin', 'uninstall', '--keep-data', '--scope', kapsam, '--', y.id] : ['mcp', 'remove', '--scope', kapsam, '--', y.id];
    await new Promise((ok, no) => { const [b, a] = komutCoz(bin, arg); execFile(b, a, { cwd: y.kok || EV, env: ortam, timeout: 6e4, windowsHide: true }, (e) => (e ? no(hata(500, 'errToolRemove')) : ok())); });
  }
  if (kuruluYerler({ ...aracKoku(), tur, ad }).length) throw hata(500, 'errToolRemove');
  tara(); bildir({ t: 'degisti', yollar: [] });
}
let limitSoz = null;
const limitDurumu = async () => {
  if (!limitSoz || Date.now() - limitSoz.an > 3e4) limitSoz = { an: Date.now(), is: limitSor(claudeBin()) };
  const r = await limitSoz.is; if (!r) limitSoz = null; return r;
};
// Dış CLI çıktısı bozuk olsa bile hem API hem de suru.mjs aynı kararlı şekli görür.
const modelCevabi = (r) => {
  const x = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const varsayilan = typeof x.varsayilan === 'string' || (x.varsayilan && typeof x.varsayilan === 'object' && !Array.isArray(x.varsayilan))
    ? x.varsayilan
    : null;
  return { ...x, modeller: Array.isArray(x.modeller) ? x.modeller : [], varsayilan };
};
let modelSoz = null;
// On dakikada bir yeniden sorulur, cevap gelmezse saklanmaz
const modelDurumu = async () => {
  if (!modelSoz || Date.now() - modelSoz.an > 6e5) {
    try { modelSoz = { an: Date.now(), is: modelleriSor(claudeBin()) }; }
    catch { modelSoz = null; return modelCevabi(); }
  }
  let r;
  try { r = await modelSoz.is; } catch { modelSoz = null; return modelCevabi(); }
  if (!r) modelSoz = null;
  return modelCevabi(r);
};
let geminiModelSoz = null;
const geminiModelDurumu = async () => {
  const x = aracBul('gemini');
  if (!x) { geminiModelSoz = null; return { var: false, arac: null, modeller: [], varsayilan: null }; }
  if (x.ad !== 'agy') return { var: true, arac: x.ad, modeller: [], varsayilan: null };
  let mt = 0; try { mt = fs.statSync(x.bin).mtimeMs; } catch {}
  if (!geminiModelSoz || geminiModelSoz.bin !== x.bin || geminiModelSoz.mt !== mt || Date.now() - geminiModelSoz.an > 6e5) {
    try { geminiModelSoz = { an: Date.now(), bin: x.bin, mt, is: geminiModelleriSor(x.bin) }; }
    catch { geminiModelSoz = null; return modelCevabi({ var: true, arac: x.ad }); }
  }
  let r;
  try { r = await geminiModelSoz.is; } catch { geminiModelSoz = null; return modelCevabi({ var: true, arac: x.ad }); }
  if (!r) geminiModelSoz = null;
  return modelCevabi({ var: true, arac: x.ad, ...(r || {}) });
};
const codexModelDurumu = () => {
  const x = aracBul('codex');
  if (!x) return { var: false, arac: null, modeller: [], varsayilan: null };
  let r;
  try { r = codexModelleriOku(process.env.DEFTER_CODEX ? path.dirname(process.env.DEFTER_CODEX) : undefined); }
  catch { return modelCevabi({ var: true, arac: x.ad }); }
  return modelCevabi({ var: true, arac: x.ad, ...(r || {}) });
};
const terminal = terminaller((id, o) => bildir({ t: 'terminal', id, ...o }));
const suru = suruDefteri({
  veri: VERI, alanBul, claudeBin, aracBul, geminiModelDurumu, geminiModelSec, surecKos,
  gitKok, dalAc, dalYolu, eylem, dokunulan, kutuAl, yerler, bildir, hata, cevir,
  sinirYaz, sinirOku, sinirDolu, sinirHatasi, sinirAl: () => sinir, devirAyari,
  modelGecerli, SEVIYELER,
});

const istek = async (req, res) => {
  const json = (kod, o) => { res.writeHead(kod, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  try {
    if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return json(403, { hata: cevir('errForbidden') });
    const u = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === 'POST' && u.pathname.startsWith('/api/')) {
      const origin = req.headers.origin;
      if (origin !== undefined && !IZINLI_ORIGIN.has(origin)) return json(403, { hata: cevir('errForbidden') });
      const sfs = req.headers['sec-fetch-site'];
      if (sfs !== undefined && String(sfs).toLowerCase() !== 'same-origin') return json(403, { hata: cevir('errForbidden') });
    }
    if (u.pathname.startsWith('/api/') || u.pathname === '/resim' || u.pathname === '/gorsel') {
      const k = req.headers['x-anahtar'] || (req.method === 'GET' ? u.searchParams.get('k') : null);
      if (!anahtarEsit(k)) return json(403, { hata: cevir('errReload') });
    }
    if (u.pathname === '/api/olay') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      res.write(': merhaba\n\n'); dinleyenler.add(res); res.write(`data: ${JSON.stringify({ t: 'calisan', ...calisan })}\n\n`); calisanBak(); res.on('close', () => dinleyenler.delete(res)); return;
    }
    if (u.pathname === '/resim') {
      const d = dosyaSart(u.searchParams.get('d')), p = path.resolve(path.dirname(d.yol), u.searchParams.get('p') || '');
      const tur = TURLER[path.extname(p).toLowerCase()];
      if (!tur?.startsWith('image/') || !yolIci(p, TARANAN)) return json(404, { hata: cevir('errNoImage') });
      let gercek, kok;
      try {
        gercek = duz(fs.realpathSync(p));
        kok = duz(fs.realpathSync(TARANAN));
        if (!fs.statSync(gercek).isFile()) return json(404, { hata: cevir('errNoImage') });
      } catch { return json(404, { hata: cevir('errNoImage') }); }
      const gercekTur = TURLER[path.extname(gercek).toLowerCase()];
      if (!yolIci(gercek, kok) || !gercekTur?.startsWith('image/')) return json(404, { hata: cevir('errNoImage') });
      res.writeHead(200, { 'content-type': gercekTur, 'x-content-type-options': 'nosniff' });
      return void fs.createReadStream(gercek).on('error', () => res.destroy()).pipe(res);
    }
    if (u.pathname === '/gorsel') {
      const id = u.searchParams.get('id') || '', p = GORSEL_ADI.test(id) ? path.join(GORSELLER, id) : null;
      const tur = p && TURLER[path.extname(p).toLowerCase()];
      if (!tur?.startsWith('image/')) return json(404, { hata: cevir('errNoImage') });
      let gercek, kok;
      try {
        gercek = duz(fs.realpathSync(p));
        kok = duz(fs.realpathSync(GORSELLER));
        if (!fs.statSync(gercek).isFile()) return json(404, { hata: cevir('errNoImage') });
      } catch { return json(404, { hata: cevir('errNoImage') }); }
      if (!yolIci(gercek, kok)) return json(404, { hata: cevir('errNoImage') });
      res.writeHead(200, { 'content-type': tur, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' });
      return void fs.createReadStream(gercek).on('error', () => res.destroy()).pipe(res);
    }
    if (u.pathname.startsWith('/api/')) {
      const g = req.method === 'POST' ? await govde(req) : null;
      if (u.pathname === '/api/sohbet' && g) return sohbet(req, res, g);
      const f = YOLLAR[`${req.method} ${u.pathname}`];
      if (!f) return json(404, { hata: cevir('errNone') });
      return json(200, await f(u.searchParams, g));
    }
    const pub = path.join(BURASI, 'public');
    let altYol; try { altYol = u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname); } catch { return json(404, { hata: cevir('errNone') }); }
    const p = path.join(pub, altYol);
    if (!yolIci(p, pub) || !fs.existsSync(p) || !TURLER[path.extname(p)]) return json(404, { hata: cevir('errNone') });
    const bas = { 'content-type': TURLER[path.extname(p)], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
      'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'" };
    const ic = await fsp.readFile(p);
    res.writeHead(200, bas); res.end(p.endsWith('index.html') ? ic.toString().replace('__ANAHTAR__', ANAHTAR).replace('__DILLER__', Object.keys(DILLER).join(',')) : ic);
  } catch (e) {
    if (!e.kod) console.error(e);
    if (!res.headersSent) json(typeof e.kod === 'number' ? e.kod : 500, { hata: e.kod ? e.message : cevir('errUnexpected') + e.message, ...(e.ek || {}) }); else res.end();
  }
};
const sunucu = http.createServer((req, res) => istekDili.run(Object.hasOwn(DILLER, req.headers['x-dil'] || '') ? req.headers['x-dil'] : 'en', () => istek(req, res)));
const kapat = () => { cocuk?.kill(); suru.hepsiniDurdur(); for (const c of sohbetler.values()) c.kill(); terminal.hepsiniKapat(); ses.kapat(); process.exit(0); };
process.on('SIGTERM', kapat); process.on('SIGINT', kapat);
tara(); izle(); sohbetleriIzle(); masaustunuIzle();
sunucu.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Choose another one with DEFTER_PORT.` : e.message); process.exit(1); });
export const hazir = new Promise((ok) => sunucu.listen(PORT, '127.0.0.1', () => { console.log(`Clue: http://localhost:${PORT}`); ok(); }));
