// Kullanım sayfasının hesabı: Claude Code ve Codex kayıtlarından token, tahmini API karşılığı, skill ve araç kullanımı.
// Kayıtlar yalnız okunur. Mesaj metni, komut ve dosya adı saklanmaz: yalnız sayılar, model, araç adı, klasör ve sohbet başlığı.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from './yol.mjs';

const FIYAT = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fiyatlar.json'), 'utf8'));
export const FIYAT_TARIHI = FIYAT.checked;
const SURUM = 2, PARCA = 4 << 20;
const sayi = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
const sadeModel = (m) => {
  const s = String(m).replace(/\[.*$/, '').replace(/-\d{8}$/, '');
  return /^gemini-/i.test(s) ? s.replace(/-(low|medium|high|xhigh|max)$/i, '') : s;
};

// Bir cevabın kaydı: [mesaj no, saniye, model, girdi, 5 dk yazma, 1 sa yazma, önbellekten okuma, çıktı, çarpan, web araması, araçlar]
const [NO, AN, MODEL, GIRDI, Y5, Y1, OKUMA, CIKTI, CARPAN, WEB, ARAC] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export function maliyet(k) {
  const f = Object.hasOwn(FIYAT.models, k[MODEL]) && FIYAT.models[k[MODEL]]; if (!f) return null;
  const p = f.over && k[GIRDI] + k[Y5] + k[Y1] + k[OKUMA] > f.over ? f.overPrice : f.price;
  return (k[GIRDI] * p[0] + k[Y5] * p[1] + k[Y1] * p[2] + k[OKUMA] * p[3] + k[CIKTI] * p[4]) / 1e6 * k[CARPAN] + k[WEB] * FIYAT.webSearch;
}
export const aile = (m) => {
  const c = /^claude-(opus|sonnet|haiku|fable|mythos)/.exec(m)?.[1];
  if (c) return c === 'mythos' ? 'fable' : c;
  if (/^gemini/i.test(m)) return 'gemini';
  if (/^(gpt|o[134]\b|o[134]-|codex)/i.test(m)) return 'codex';
  return 'diger';
};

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
function istekBasligi(icerik) {
  const ham = typeof icerik === 'string' ? icerik : '';
  const ic = /<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/.exec(ham)?.[1] || ham;
  const temiz = ic.replace(/^\s*(?:\/[a-z_-]+\s+|\[[\s\S]*?\]\s*)+/i, '');
  const satir = temiz.split('\n').map((x) => x.trim()).find(Boolean) || '';
  return satir.slice(0, 90);
}
function antigravitySatiri(d, s, harita) {
  let o; try { o = JSON.parse(s); } catch { return; }
  if (o.type === 'USER_INPUT' && !d.baslik && o.content) {
    const b = istekBasligi(o.content);
    if (b) d.baslik = b;
  }
  if (!d.cwd && Array.isArray(o.tool_calls)) {
    for (const c of o.tool_calls) {
      const a = c?.args || {};
      const p = a.Path || a.file_path || a.AbsolutePath;
      if (typeof p === 'string' && /^(?:\/|[A-Za-z]:[\\/])/.test(p) && !/[/\\]\.gemini[/\\]|^\/tmp[/\\]/i.test(p)) {
        d.cwd = path.dirname(p);
        break;
      }
    }
  }
  const hasTok = o.input_tokens != null || o.output_tokens != null || o.cache_read_tokens != null || o.cached_tokens != null;
  if (!o.model || !hasTok) return;
  const an = Math.floor(Date.parse(o.created_at || o.timestamp) / 1000);
  if (!an) return;
  const girdi = sayi(o.input_tokens), okuma = sayi(o.cache_read_tokens ?? o.cached_tokens), yazma = sayi(o.cache_write_tokens), cikti = sayi(o.output_tokens);
  if (!(girdi + okuma + yazma + cikti)) return;
  const id = String(o.response_id || `${d.no}-${o.step_index ?? d.k.length}`);
  if (harita.has(id)) return;
  let arac = 0;
  for (const c of Array.isArray(o.tool_calls) ? o.tool_calls : []) {
    if (typeof c?.name === 'string') { arac ||= {}; const ad = 't:' + c.name; arac[ad] = (arac[ad] || 0) + 1; }
  }
  const k = [id, an, sadeModel(o.model), girdi, yazma, 0, okuma, cikti, 1, 0, arac];
  harita.set(id, k);
  d.k.push(k);
}
async function geminiJsonOku(p, d, boy) {
  let j; try { j = JSON.parse(await fsp.readFile(p, 'utf8')); } catch { return; }
  d.boy = boy;
  d.k = [];
  if (j.sessionId && typeof j.sessionId === 'string') d.no = j.sessionId;
  if (typeof j.cwd === 'string' && !d.cwd) d.cwd = j.cwd;
  const msgs = Array.isArray(j.messages) ? j.messages : [];
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    if (!m || typeof m !== 'object') continue;
    if (!d.baslik && m.type === 'user' && m.content) {
      const metin = typeof m.content === 'string' ? m.content : Array.isArray(m.content) ? m.content.map((x) => x?.text || '').join(' ') : '';
      const b = istekBasligi(metin);
      if (b) d.baslik = b;
    }
    const t = m.tokens;
    if (!t || typeof t !== 'object') continue;
    const an = Math.floor(Date.parse(m.timestamp || j.startTime || j.lastUpdated) / 1000);
    if (!an) continue;
    const okuma = sayi(t.cached), girdi = Math.max(0, sayi(t.input) - okuma), cikti = sayi(t.output) + sayi(t.thoughts);
    if (!(girdi + okuma + cikti)) continue;
    d.k.push([`${d.no}-${m.id || i}`, an, sadeModel(m.model || 'gemini'), girdi, 0, 0, okuma, cikti, 1, 0, 0]);
  }
}
const IZ = ['"usage"', '"customTitle"', '"aiTitle"', '<command-name>', '"hook_success"', '"cwd"', '"token_count"', '"turn_context"', '"input_tokens"', '"output_tokens"', '"USER_INPUT"'].map((x) => Buffer.from(x));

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

export function kullanimDefteri({ projeler, codex, gemini = [], dosya }) {
  let D = null, is = null; const ilerleme = { biten: 0, toplam: 0 };
  const yukle = () => { try { const j = JSON.parse(fs.readFileSync(dosya, 'utf8')); if (j.v === SURUM) return j.d; } catch {} return {}; };
  const taraDosya = async (kok, uygun) => { try { return (await fsp.readdir(kok, { recursive: true })).filter(uygun).map((x) => path.join(kok, x)); } catch { return []; } };
  const geminiKoklar = Array.isArray(gemini) ? gemini : gemini ? [gemini] : [];
  async function guncelle() {
    D ??= yukle();
    const l = [];
    const ekleKaynak = (p, tur, bicim, no, boyOk = true) => {
      let s; try { s = fs.statSync(p); } catch { return; }
      let d = D[p];
      if (d && (bicim === 'gcli' ? s.size !== d.boy : s.size < d.boy)) d = null;
      if (!d) d = D[p] = { no, tur, bicim, dogum: s.birthtimeMs || s.mtimeMs, boy: 0, k: [] };
      const alt = /[/\\]([0-9a-f-]{36})[/\\]subagents[/\\]/.exec(p); if (alt) d.ust = alt[1];
      if (boyOk && s.size > d.boy) l.push([p, d, s.size]);
      else if (!boyOk && s.size !== d.boy) l.push([p, d, s.size]);
    };
    for (const [kok, tur] of [[projeler, 'claude'], [codex, 'codex']]) for (const p of kok ? await taraDosya(kok, (x) => x.endsWith('.jsonl')) : []) {
      ekleKaynak(p, tur, tur, path.basename(p, '.jsonl'));
    }
    for (const kok of geminiKoklar) {
      if (!kok) continue;
      for (const p of await taraDosya(kok, (x) => x.endsWith('transcript_full.jsonl') || /[/\\]chats[/\\][^/\\]+\.json$/i.test(x))) {
        const gcli = /[/\\]chats[/\\][^/\\]+\.json$/i.test(p);
        const conv = /[/\\]brain[/\\]([0-9a-f-]{36})[/\\]/i.exec(p)?.[1];
        ekleKaynak(p, 'gemini', gcli ? 'gcli' : 'agy', conv || path.basename(p, path.extname(p)), !gcli);
      }
    }
    ilerleme.toplam = l.reduce((t, [, d, b]) => t + Math.max(0, b - d.boy), 0); ilerleme.biten = 0;
    const kuyruk = [...l], isci = async () => {
      for (let x; (x = kuyruk.pop());) {
        const [p, d, boy] = x, bas = d.boy, harita = new Map(d.k.map((k) => [k[NO], k]));
        try {
          if (d.bicim === 'gcli') await geminiJsonOku(p, d, boy);
          else {
            const fn = d.tur === 'codex' ? (s) => codexSatiri(d, s) : d.tur === 'gemini' ? (s) => antigravitySatiri(d, s, harita) : (s) => claudeSatiri(d, s, harita);
            await dosyaOku(p, d, boy, fn);
          }
        } catch {}
        ilerleme.biten += Math.max(0, boy - bas);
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
function ekle(t, k, m) {
  const y = k[Y5] + k[Y1], top = k[GIRDI] + y + k[OKUMA] + k[CIKTI];
  t.mesaj++; t.girdi += k[GIRDI]; t.yazma += y; t.okuma += k[OKUMA]; t.cikti += k[CIKTI]; t.token += top; if (m == null) t.fiyatsiz += top; else t.maliyet += m;
}
// bas: saniye. gun verilirse grafik dışındaki her şey yalnız o günü anlatır.
export function ozetle(dosyalar, { bas = 0, gun = null, kaynak = null, alanAdi }) {
  const gorulen = new Set(), kaynakSet = new Set(), gunler = new Map(), modeller = new Map(), alanlar = new Map(), sohbetler = new Map(), araclar = new Map(), toplam = bosSayi(), ilkler = new Map(), gunluk = new Map(); let ilk = Infinity;
  const al = (h, a, yap) => { let x = h.get(a); if (!x) h.set(a, (x = yap())); return x; };
  const basliklar = new Map(dosyalar.filter((d) => !d.ust).map((d) => [d.no, d]));
  // Çatallanan sohbet eski cevapları kopyalar: her cevap bir kez, ilk yazıldığı dosyada sayılır
  for (const d of [...dosyalar].sort((a, b) => a.dogum - b.dogum)) {
    const no = d.ust || d.no, sahip = basliklar.get(no) || d;
    const ilkGor = (ad, an) => { if (!(ilkler.get(ad) <= an)) ilkler.set(ad, an); };
    const arac = (ad, an, n) => { const x = al(araclar, ad, () => ({ ad, n: 0, son: 0, sohbet: new Set() })); x.n += n; x.son = Math.max(x.son, an); x.sohbet.add(no); };
    for (const k of d.k) {
      if (gorulen.has(k[NO])) continue; gorulen.add(k[NO]); ilk = Math.min(ilk, k[AN]);
      if (k[AN] >= bas && d.tur) kaynakSet.add(d.tur);
      if (kaynak && d.tur !== kaynak) continue;
      const g = gunAdi(k[AN]), H = al(gunluk, g, () => ({ mesaj: 0, cikti: 0, token: 0 })); H.mesaj++; H.cikti += k[CIKTI]; H.token += k[GIRDI] + k[Y5] + k[Y1] + k[OKUMA] + k[CIKTI];
      for (const ad in k[ARAC] || {}) ilkGor(ad, k[AN]);
      if (k[AN] < bas) continue;
      const m = maliyet(k), a = aile(k[MODEL]), G = al(gunler, g, () => ({ gun: g, ...bosSayi(), aile: {} }));
      ekle(G, k, m); ekle((G.aile[a] ||= bosSayi()), k, m);
      if (gun && g !== gun) continue;
      ekle(toplam, k, m); ekle(al(modeller, k[MODEL], () => ({ model: k[MODEL], aile: a, tur: d.tur, ...bosSayi() })), k, m);
      const s = al(sohbetler, no, () => ({ id: no, baslik: sahip.baslik || '', tur: d.tur, ...alanAdi(sahip.cwd || d.cwd || ''), son: 0, modeller: {}, ...bosSayi() }));
      ekle(s, k, m); s.son = Math.max(s.son, k[AN]); s.modeller[k[MODEL]] = (s.modeller[k[MODEL]] || 0) + 1;
      ekle(al(alanlar, s.alan || s.klasor, () => ({ alan: s.alan, klasor: s.klasor, ...bosSayi() })), k, m);
      for (const [ad, n] of Object.entries(k[ARAC] || {})) arac(ad, k[AN], n);
    }
    if (kaynak && d.tur !== kaynak) continue;
    for (const [uid, an, ad] of d.i || []) { if (gorulen.has(uid)) continue; gorulen.add(uid); ilkGor(ad, an); if (an >= bas && (!gun || gunAdi(an) === gun)) arac(ad, an, 1); }
  }
  const sirala = (h) => [...h.values()].sort((a, b) => b.maliyet - a.maliyet || b.token - a.token);
  return {
    gunluk, kaynaklar: [...kaynakSet].sort(), toplam: { ...toplam, sohbet: sohbetler.size }, ilk: ilk === Infinity ? null : gunAdi(ilk), gunler: [...gunler.values()].sort((a, b) => (a.gun < b.gun ? -1 : 1)), modeller: sirala(modeller), alanlar: sirala(alanlar),
    sohbetler: sirala(sohbetler).slice(0, 200).map(({ modeller: m, ...s }) => ({ ...s, model: Object.entries(m).sort((a, b) => b[1] - a[1])[0][0] })),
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
