// Kullanım sayfasının hesabı: Claude Code ve Codex kayıtlarından token, tahmini API karşılığı, skill ve araç kullanımı.
// Kayıtlar yalnız okunur. Mesaj metni, komut ve dosya adı saklanmaz: yalnız sayılar, model, araç adı, klasör ve sohbet başlığı.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from './yol.mjs';

const FIYAT = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fiyatlar.json'), 'utf8'));
export const FIYAT_TARIHI = FIYAT.checked;
const SURUM = 1, PARCA = 4 << 20;
const sayi = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
const sadeModel = (m) => String(m).replace(/\[.*$/, '').replace(/-\d{8}$/, '');

// Bir cevabın kaydı: [mesaj no, saniye, model, girdi, 5 dk yazma, 1 sa yazma, önbellekten okuma, çıktı, çarpan, web araması, araçlar]
const [NO, AN, MODEL, GIRDI, Y5, Y1, OKUMA, CIKTI, CARPAN, WEB, ARAC] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export function maliyet(k) {
  const f = Object.hasOwn(FIYAT.models, k[MODEL]) && FIYAT.models[k[MODEL]]; if (!f) return null;
  const p = f.over && k[GIRDI] + k[Y5] + k[Y1] + k[OKUMA] > f.over ? f.overPrice : f.price;
  return (k[GIRDI] * p[0] + k[Y5] * p[1] + k[Y1] * p[2] + k[OKUMA] * p[3] + k[CIKTI] * p[4]) / 1e6 * k[CARPAN] + k[WEB] * FIYAT.webSearch;
}
export const aile = (m) => /^claude-(opus|sonnet|haiku|fable)/.exec(m)?.[1] || 'diger';

// ---------- satır okuma ----------
// Komutta anahtar olabilir: hook için yalnız programın adı veya eklentinin kısa durum yazısı kalır
export function hookAdi(k) {
  if (typeof k !== 'string') return null;
  if (/^[^/\\=]{1,60}(\.\.\.|…)$/.test(k)) return k;
  const eklenti = /plugins[/\\]cache[/\\][^/\\]+[/\\]([\w.-]+)/.exec(k); if (eklenti) return eklenti[1];
  const s = k.trim().split(/\s+/).find((x) => !x.includes('=')); return s ? s.replace(/["']/g, '').split(/[/\\]/).at(-1).slice(0, 60) || null : null;
}
const aracAdi = (b) => (b.name === 'Skill' ? 's:' + String(b.input?.skill || '?').slice(0, 100) : b.name.startsWith('mcp__') ? 'm:' + b.name.split('__')[1] : 't:' + b.name);
const isler = (o, ad) => { o.i ??= []; const s = Math.floor(Date.parse(ad[1]) / 1000); if (s) o.i.push([ad[0], s, ad[2]]); };

function claudeSatiri(d, s, harita) {
  let o; try { o = JSON.parse(s); } catch { return; }
  if (o.cwd && !d.cwd) d.cwd = o.cwd;
  if (o.customTitle) { d.baslik = String(o.customTitle).slice(0, 90); d.elle = 1; } else if (o.aiTitle && !d.elle) d.baslik = String(o.aiTitle).slice(0, 90);
  if (o.type === 'user' && typeof o.message?.content === 'string') { const m = /<command-name>\/?([\w:.-]+)<\/command-name>/.exec(o.message.content.slice(0, 400)); if (m) isler(d, [o.uuid, o.timestamp, 'k:' + m[1]]); return; }
  if (o.type === 'attachment' && o.attachment?.type === 'hook_success') { const ad = hookAdi(o.attachment.command); if (ad) isler(d, [o.uuid, o.timestamp, 'h:' + ad]); return; }
  const m = o.message, u = m?.usage; if (o.type !== 'assistant' || !u || !m.id || m.model === '<synthetic>') return;
  const yaz = u.cache_creation || {}, y1 = sayi(yaz.ephemeral_1h_input_tokens), an = Math.floor(Date.parse(o.timestamp) / 1000); if (!an) return;
  let k = harita.get(m.id);
  if (!k) {
    const model = sadeModel(m.model), f = Object.hasOwn(FIYAT.models, model) ? FIYAT.models[model] : {};
    k = [m.id, an, model, 0, 0, 0, 0, 0, (u.speed === 'fast' ? f.fast || 1 : 1) * (u.inference_geo === 'us' ? FIYAT.usOnly : 1), 0, 0]; harita.set(m.id, k); d.k.push(k);
  }
  // Bir cevap birkaç satıra bölünür, her satır aynı kullanımı tekrar eder: toplanmaz, en büyüğü alınır
  const en = (i, x) => { k[i] = Math.max(k[i], sayi(x)); };
  en(GIRDI, u.input_tokens); en(Y5, sayi(u.cache_creation_input_tokens) - y1); en(Y1, y1); en(OKUMA, u.cache_read_input_tokens); en(CIKTI, u.output_tokens); en(WEB, u.server_tool_use?.web_search_requests);
  for (const b of Array.isArray(m.content) ? m.content : []) if (b?.type === 'tool_use' && typeof b.name === 'string') { k[ARAC] ||= {}; const ad = aracAdi(b); k[ARAC][ad] = (k[ARAC][ad] || 0) + 1; }
}
function codexSatiri(d, s) {
  let o; try { o = JSON.parse(s); } catch { return; }
  const p = o.payload; if (!p) return;
  if (p.cwd && !d.cwd) d.cwd = p.cwd;
  if (o.type === 'turn_context' && p.model) d.model = sadeModel(p.model);
  const u = p.type === 'token_count' && p.info?.last_token_usage, top = p.info?.total_token_usage?.total_tokens, an = Math.floor(Date.parse(o.timestamp) / 1000);
  if (!u || !an || top === d.top) return; d.top = top;   // aynı sayım arka arkaya yeniden yazılabilir
  const yaz = sayi(u.cache_write_input_tokens), okuma = sayi(u.cached_input_tokens);
  d.k.push([`${d.no}-${top}`, an, d.model || 'gpt', Math.max(0, sayi(u.input_tokens) - okuma - yaz), yaz, 0, okuma, sayi(u.output_tokens), 1, 0, 0]);
}
const IZ = ['"usage"', '"customTitle"', '"aiTitle"', '<command-name>', '"hook_success"', '"cwd"', '"token_count"', '"turn_context"'].map((x) => Buffer.from(x));

// Dosyanın yalnız yeni satırları okunur. Yarım kalan son satır bir sonraki sefere kalır.
export async function dosyaOku(p, d, boy, satir, uygun = (s) => IZ.some((x, i) => (i === 5 ? !d.cwd : true) && s.includes(x))) {
  const f = await fsp.open(p, 'r');
  try {
    let kalan = null, yer = d.boy; const b = Buffer.allocUnsafe(PARCA);
    while (yer < boy) {
      const { bytesRead: n } = await f.read(b, 0, Math.min(PARCA, boy - yer), yer); if (!n) break; yer += n;
      const son = b.lastIndexOf(10, n - 1);
      if (son < 0) { (kalan ||= []).push(Buffer.from(b.subarray(0, n))); continue; }
      const t = kalan ? Buffer.concat([...kalan, b.subarray(0, son + 1)]) : b.subarray(0, son + 1);
      for (let i = 0, j; i < t.length; i = j + 1) {
        j = t.indexOf(10, i); if (j < 0) break;
        const s = t.subarray(i, j);
        if (uygun(s)) satir(s.toString('utf8'));
      }
      kalan = son + 1 < n ? [Buffer.from(b.subarray(son + 1, n))] : null; d.boy = yer - (n - son - 1);
    }
  } finally { await f.close(); }
}

export function kullanimDefteri({ projeler, codex, dosya }) {
  let D = null, is = null; const ilerleme = { biten: 0, toplam: 0 };
  const yukle = () => { try { const j = JSON.parse(fs.readFileSync(dosya, 'utf8')); if (j.v === SURUM) return j.d; } catch {} return {}; };
  const bul = async (kok) => { try { return (await fsp.readdir(kok, { recursive: true })).filter((x) => x.endsWith('.jsonl')).map((x) => path.join(kok, x)); } catch { return []; } };
  async function guncelle() {
    D ??= yukle();
    const l = [];
    for (const [kok, tur] of [[projeler, 'claude'], [codex, 'codex']]) for (const p of kok ? await bul(kok) : []) {
      let s; try { s = await fsp.stat(p); } catch { continue; }
      let d = D[p]; if (d && s.size < d.boy) d = null;           // dosya baştan yazılmış
      if (!d) d = D[p] = { no: path.basename(p, '.jsonl'), tur, dogum: s.birthtimeMs || s.mtimeMs, boy: 0, k: [] };
      const alt = /[/\\]([0-9a-f-]{36})[/\\]subagents[/\\]/.exec(p); if (alt) d.ust = alt[1];   // alt ajan, onu başlatan sohbete sayılır
      if (s.size > d.boy) l.push([p, d, s.size]);
    }
    ilerleme.toplam = l.reduce((t, [, d, b]) => t + b - d.boy, 0); ilerleme.biten = 0;
    const kuyruk = [...l], isci = async () => {
      for (let x; (x = kuyruk.pop());) {
        const [p, d, boy] = x, bas = d.boy, harita = new Map(d.k.map((k) => [k[NO], k]));
        try { await dosyaOku(p, d, boy, d.tur === 'codex' ? (s) => codexSatiri(d, s) : (s) => claudeSatiri(d, s, harita)); } catch {}
        ilerleme.biten += boy - bas;
      }
    };
    await Promise.all([isci(), isci(), isci()]);
    if (l.length) { const g = dosya + '.yeni'; await fsp.writeFile(g, JSON.stringify({ v: SURUM, d: D })); await fsp.rename(g, dosya); }
  }
  return {
    ilerleme, guncelle: () => (is ??= guncelle().finally(() => { is = null; })),
    hazir: () => !!D && !is, dosyalar: () => Object.values(D || {}),
  };
}

// ---------- özet ----------
const gunAdi = (s) => { const t = new Date(s * 1000); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const bosSayi = () => ({ mesaj: 0, girdi: 0, yazma: 0, okuma: 0, cikti: 0, token: 0, maliyet: 0, fiyatsiz: 0 });
// Bağlam boyutu aralıkları (yeni girdi + önbelleğe yazma + önbellekten okuma)
const KOVALAR = [['0-25k', 0, 25000], ['25-50k', 25000, 50000], ['50-100k', 50000, 100000], ['100-200k', 100000, 200000], ['200k+', 200000, Infinity]];
const kovaAdi = (bg) => KOVALAR.find(([, alt, ust]) => bg >= alt && bg < ust)[0];
function ekle(t, k, m) {
  const y = k[Y5] + k[Y1], top = k[GIRDI] + y + k[OKUMA] + k[CIKTI];
  t.mesaj++; t.girdi += k[GIRDI]; t.yazma += y; t.okuma += k[OKUMA]; t.cikti += k[CIKTI]; t.token += top; if (m == null) t.fiyatsiz += top; else t.maliyet += m;
}
// bas: saniye. gun verilirse grafik dışındaki her şey yalnız o günü anlatır.
export function ozetle(dosyalar, { bas = 0, gun = null, alanAdi }) {
  const gorulen = new Set(), gunler = new Map(), modeller = new Map(), alanlar = new Map(), sohbetler = new Map(), araclar = new Map(), baglamlar = new Map(KOVALAR.map(([aralik]) => [aralik, { aralik, ...bosSayi(), baglam: 0, fiyatli: 0 }])), toplam = bosSayi(), ilkler = new Map(), gunluk = new Map(); let ilk = Infinity;
  const al = (h, a, yap) => { let x = h.get(a); if (!x) h.set(a, (x = yap())); return x; };
  const basliklar = new Map(dosyalar.filter((d) => !d.ust).map((d) => [d.no, d]));
  // Çatallanan sohbet eski cevapları kopyalar: her cevap bir kez, ilk yazıldığı dosyada sayılır
  for (const d of [...dosyalar].sort((a, b) => a.dogum - b.dogum)) {
    const no = d.ust || d.no, sahip = basliklar.get(no) || d;
    const ilkGor = (ad, an) => { if (!(ilkler.get(ad) <= an)) ilkler.set(ad, an); };
    const arac = (ad, an, n) => { const x = al(araclar, ad, () => ({ ad, n: 0, son: 0, sohbet: new Set() })); x.n += n; x.son = Math.max(x.son, an); x.sohbet.add(no); };
    for (const k of d.k) {
      if (gorulen.has(k[NO])) continue; gorulen.add(k[NO]); ilk = Math.min(ilk, k[AN]);
      const g = gunAdi(k[AN]), H = al(gunluk, g, () => ({ mesaj: 0, cikti: 0, token: 0 })); H.mesaj++; H.cikti += k[CIKTI]; H.token += k[GIRDI] + k[Y5] + k[Y1] + k[OKUMA] + k[CIKTI];
      for (const ad in k[ARAC] || {}) ilkGor(ad, k[AN]);
      if (k[AN] < bas) continue;
      const m = maliyet(k), a = aile(k[MODEL]), G = al(gunler, g, () => ({ gun: g, ...bosSayi(), aile: {} }));
      ekle(G, k, m); ekle((G.aile[a] ||= bosSayi()), k, m);
      if (gun && g !== gun) continue;
      ekle(toplam, k, m); ekle(al(modeller, k[MODEL], () => ({ model: k[MODEL], aile: a, ...bosSayi() })), k, m);
      const s = al(sohbetler, no, () => ({ id: no, baslik: sahip.baslik || '', tur: d.tur, ...alanAdi(sahip.cwd || d.cwd || ''), son: 0, modeller: {}, ...bosSayi() }));
      ekle(s, k, m); s.son = Math.max(s.son, k[AN]); s.modeller[k[MODEL]] = (s.modeller[k[MODEL]] || 0) + 1;
      ekle(al(alanlar, s.alan || s.klasor, () => ({ alan: s.alan, klasor: s.klasor, ...bosSayi() })), k, m);
      const bg = k[GIRDI] + k[Y5] + k[Y1] + k[OKUMA], B = baglamlar.get(kovaAdi(bg));
      ekle(B, k, m); B.baglam += bg; if (m != null) B.fiyatli++;
      for (const [ad, n] of Object.entries(k[ARAC] || {})) arac(ad, k[AN], n);
    }
    for (const [uid, an, ad] of d.i || []) { if (gorulen.has(uid)) continue; gorulen.add(uid); ilkGor(ad, an); if (an >= bas && (!gun || gunAdi(an) === gun)) arac(ad, an, 1); }
  }
  const sirala = (h) => [...h.values()].sort((a, b) => b.maliyet - a.maliyet || b.token - a.token);
  return {
    gunluk, toplam: { ...toplam, sohbet: sohbetler.size }, ilk: ilk === Infinity ? null : gunAdi(ilk), gunler: [...gunler.values()].sort((a, b) => (a.gun < b.gun ? -1 : 1)), modeller: sirala(modeller), alanlar: sirala(alanlar),
    sohbetler: sirala(sohbetler).slice(0, 200).map(({ modeller: m, ...s }) => ({ ...s, model: Object.entries(m).sort((a, b) => b[1] - a[1])[0][0] })),
    baglamlar: [...baglamlar.values()],
    araclar: [...araclar.values()].map((x) => ({ ...x, ilk: ilkler.get(x.ad), sohbet: x.sohbet.size })).sort((a, b) => b.n - a.n),
  };
}
// Bir araç ilk kez çalışmadan önceki ve sonraki 14 gün: cevap başına çıktı ve toplam token. İki tarafta da yeterli cevap yoksa null.
// Yalnız karşılaştırmadır: aynı günlerde model veya iş de değişmiş olabilir.
export function etki(gunluk, ilk, gun = 14, enAz = 50) {
  const topla = (bas, son) => { const t = { mesaj: 0, cikti: 0, token: 0 }; for (let i = bas; i < son; i++) { const d = new Date(ilk * 1000); d.setHours(12); d.setDate(d.getDate() + i); const g = gunluk.get(gunAdi(d / 1000)); if (g) for (const k in t) t[k] += g[k]; } return t; };
  const o = topla(-gun, 0), s = topla(0, gun); if (o.mesaj < enAz || s.mesaj < enAz) return null;
  return { once: { cikti: Math.round(o.cikti / o.mesaj), token: Math.round(o.token / o.mesaj) }, sonra: { cikti: Math.round(s.cikti / s.mesaj), token: Math.round(s.token / s.mesaj) } };
}
export const baslangic = (aralik, simdi = new Date()) => {
  const g = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  if (aralik === 'hepsi') return 0;
  if (aralik === 'ay') g.setDate(1); else g.setDate(g.getDate() - (aralik === '7' ? 6 : 29));
  return g.getTime() / 1000;
};
