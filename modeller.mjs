// Model listesi: adlar, sürümler ve seviyeler Claude Code, Antigravity ve Codex'ten okunur, burada elle yazılmaz. Modele mesaj gitmez, kullanım harcamaz.
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import path from './yol.mjs';
import { baslat, altOrtam, komutCoz, EV } from './sistem.mjs';

export const SEVIYELER = ['low', 'medium', 'high', 'xhigh', 'max'];
export const modelGecerli = (m) => typeof m === 'string' && /^[a-z0-9][\w.:@/[\]-]{0,99}$/i.test(m);
const bas = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const geminiAd = (id) => id.split('-').map(bas).join(' ');

// `agy models` çıktısını aile ve seviyelere ayırır: gemini-4-neon-medium -> { id: 'gemini-4-neon', ad: 'Gemini 4 Neon', seviye: [...], harita: {...} }
export function geminiModelleriCoz(cikti) {
  const gruplar = new Map();
  for (const hamSatir of String(cikti || '').split('\n')) {
    const satir = hamSatir.trim();
    const es = /^((?:gemini|claude)-[a-z0-9._-]+)(?:\s|$)/i.exec(satir);
    if (!es) continue;
    const ham = es[1];
    if (!modelGecerli(ham)) continue;
    const sv = new RegExp(`-(${SEVIYELER.join('|')})$`, 'i').exec(ham);
    const seviye = sv ? sv[1].toLowerCase() : null;
    const kok = seviye ? ham.slice(0, -(seviye.length + 1)) : ham;
    if (!gruplar.has(kok)) gruplar.set(kok, { id: kok, ad: geminiAd(kok), harita: {}, tek: null });
    const g = gruplar.get(kok);
    if (seviye) g.harita[seviye] = ham;
    else g.tek = ham;
  }
  const modeller = [...gruplar.values()].map((g) => {
    const seviye = SEVIYELER.filter((x) => g.harita[x]);
    const cozum = g.harita.medium || g.harita[seviye[0]] || g.tek || g.id;
    return { id: g.id, cozum, ad: g.ad, seviye, ...(seviye.length ? { harita: g.harita } : {}) };
  });
  if (!modeller.length) return null;
  const ilk = modeller[0];
  return { modeller, varsayilan: { model: ilk.id, seviye: ilk.seviye.includes('medium') ? 'medium' : ilk.seviye[0] || null } };
}

// Seçilen aile ve seviyeden agy'ye verilecek kesin model kimliğini bulur
export function geminiModelSec(modeller, model, seviye) {
  if (!modelGecerli(model)) return null;
  const sv = SEVIYELER.includes(seviye) ? seviye : null;
  const m = (modeller || []).find((x) => x.id === model || x.cozum === model || Object.values(x.harita || {}).includes(model));
  if (m) return (sv && m.harita?.[sv]) || (Object.values(m.harita || {}).includes(model) ? model : m.cozum);
  return model;
}

export function codexModelleriCoz(veri) {
  const ham = Array.isArray(veri) ? veri : Array.isArray(veri?.models) ? veri.models : [];
  const gecerli = ham.filter((m) => modelGecerli(m?.slug || m?.id) && m.supported_in_api !== false);
  const gorunur = gecerli.filter((m) => !m.visibility || m.visibility === 'list');
  const liste = (gorunur.length ? gorunur : gecerli).map((m) => {
    const id = String(m.slug || m.id);
    return { id, cozum: id, ad: String(m.display_name || id), seviye: [] };
  });
  if (!liste.length) return null;
  return { modeller: liste, varsayilan: { model: liste[0].id, seviye: null } };
}

export function codexModelleriOku(codexDir = path.join(EV, '.codex')) {
  try { return codexModelleriCoz(JSON.parse(fs.readFileSync(path.join(codexDir, 'models_cache.json'), 'utf8'))); } catch { return null; }
}

export function geminiModelleriSor(bin) {
  return new Promise((ok) => {
    let komut;
    try { komut = komutCoz(bin, ['models']); } catch { return ok(null); }
    const c = execFile(komut[0], komut[1], { timeout: 20e3, windowsHide: true, env: altOrtam(bin) }, (e, out) => {
      ok(geminiModelleriCoz(out));
    });
    c.stdin?.end();
  });
}

// Claude Code'a denetim soruları sorar: { ad: istek } verilir, { ad: cevap } döner. Cevap gelmezse null.
function claudeSor(bin, istekler) {
  return new Promise((ok) => {
    let c, kalan = '', bitti = false; const cevaplar = {}, adlar = Object.keys(istekler);
    const son = () => { if (bitti) return; bitti = true; clearTimeout(zaman); try { c?.kill(); } catch {} ok(cevaplar); };
    const zaman = setTimeout(son, 12e3);
    try {
      c = baslat(bin, ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--strict-mcp-config', '--settings', '{"disableAllHooks":true}'], { cwd: EV, env: { ...altOrtam(bin), CLAUDE_CODE_SKIP_PROMPT_HISTORY: '1' } });
    } catch { return son(); }
    c.on('error', son); c.on('close', son); c.stdin.on('error', () => {}); c.stderr.resume();
    c.stdout.setEncoding('utf8');
    c.stdout.on('data', (d) => {
      const l = (kalan + d).split('\n'); kalan = l.pop();
      for (const s of l) {
        let o; try { o = JSON.parse(s); } catch { continue; }
        if (o?.type !== 'control_response' || !adlar.includes(o.response?.request_id)) continue;
        cevaplar[o.response.request_id] = o.response.response || null;
        if (adlar.every((x) => x in cevaplar)) return son();
      }
    });
    for (const [ad, istek] of Object.entries(istekler)) c.stdin.write(JSON.stringify({ type: 'control_request', request_id: ad, request: istek }) + '\n');
  });
}

export async function modelleriSor(bin) {
  const { modeller: r, ayar } = await claudeSor(bin, { modeller: { subtype: 'initialize' }, ayar: { subtype: 'get_settings' } });
  const liste = (Array.isArray(r?.models) ? r.models : []).filter((m) => m.value !== 'default' && modelGecerli(m.value) && !m.disabled)
    .map((m) => ({ id: m.value, cozum: m.resolvedModel || m.value, ad: String(m.displayName || m.value), seviye: SEVIYELER.filter((x) => m.supportedEffortLevels?.includes(x)) }));
  if (!liste.length) return null;
  const u = ayar?.applied; return { modeller: liste, varsayilan: u ? { model: u.model || null, seviye: SEVIYELER.includes(u.effort) ? u.effort : null } : null };
}

// Planın 5 saatlik ve haftalık sınırı. Yüzdeyi Claude Code verir, burada hesaplanmaz.
export async function limitSor(bin) {
  const { limit: r } = await claudeSor(bin, { acilis: { subtype: 'initialize' }, limit: { subtype: 'get_usage', skip_behaviors: true } });
  if (!r) return null;
  if (!r.rate_limits_available || !r.rate_limits) return { limitler: [] };
  const yuzde = (x) => Math.min(100, Math.max(0, Number(x) || 0)), L = r.rate_limits;
  const l = Array.isArray(L.limits) ? L.limits.map((x) => ({ tur: x.group === 'session' ? 'oturum' : 'hafta', model: String(x.scope?.model?.display_name || ''), yuzde: yuzde(x.percent), biter: x.resets_at || null }))
    : [['oturum', L.five_hour], ['hafta', L.seven_day]].filter(([, x]) => x).map(([tur, x]) => ({ tur, model: '', yuzde: yuzde(x.utilization), biter: x.resets_at || null }));
  return { limitler: l };
}
