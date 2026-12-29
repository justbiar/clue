// Ajanın skill, hook ve MCP sunucuları. Yalnız okunur.
// Komut, adres, başlık ve ortam değişkenleri anahtar içerebilir: buradan yalnız ad, tür ve yer çıkar.
import fs from 'node:fs';
import path from './yol.mjs';

const json = (p) => { try { const j = JSON.parse(fs.readFileSync(p, 'utf8')); return j && typeof j === 'object' ? j : {}; } catch { return {}; } };
const nesne = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

function skiller(dir, yer) {
  let l; try { l = fs.readdirSync(dir); } catch { return []; }
  return l.filter((x) => !x.startsWith('.') && fs.existsSync(path.join(dir, x, 'SKILL.md'))).sort().map((ad) => ({ ad, yer }));
}
function hooklar(ayar, yer) {
  const say = new Map();
  for (const [olay, l] of Object.entries(nesne(nesne(ayar).hooks))) for (const g of Array.isArray(l) ? l : []) {
    const ek = typeof g?.matcher === 'string' ? g.matcher : '', k = olay + '\0' + ek;
    say.set(k, { ad: olay, ek, yer, adet: (say.get(k)?.adet || 0) + (Array.isArray(g?.hooks) ? g.hooks.length : 0) });
  }
  return [...say.values()].filter((x) => x.adet);
}
const TURLER = ['stdio', 'http', 'sse', 'ws'];
const sunucular = (l, yer) => Object.entries(nesne(l)).map(([ad, s]) => {
  const tur = s?.type === 'streamable-http' ? 'http' : s?.type || (s?.url ? 'http' : 'stdio');
  return { ad, ek: TURLER.includes(tur) ? tur : '', yer };
});

// yer: 'proje' (klasörde, paylaşılır), 'yerel' (bu klasör, yalnız sen), 'genel' (her klasörde)
export function araclar({ kok, claude, claudeJson }) {
  const kayit = json(claudeJson);
  return {
    skill: [...skiller(path.join(kok, '.claude/skills'), 'proje'), ...skiller(path.join(claude, 'skills'), 'genel')],
    hook: [...hooklar(json(path.join(kok, '.claude/settings.json')), 'proje'), ...hooklar(json(path.join(kok, '.claude/settings.local.json')), 'yerel'), ...hooklar(json(path.join(claude, 'settings.json')), 'genel')],
    mcp: [...sunucular(json(path.join(kok, '.mcp.json')).mcpServers, 'proje'), ...sunucular(nesne(nesne(kayit.projects)[kok] || nesne(kayit.projects)[kok.replace(/\//g, '\\')]).mcpServers, 'yerel'), ...sunucular(kayit.mcpServers, 'genel')],
  };
}

// Bir aracın kurulu olduğu yerler. Ad diskteki listeyle karşılaştırılır, istekten gelen ad hiçbir yola eklenmez.
export function kuruluYerler({ koklar, claude, claudeJson, tur, ad }) {
  if (tur === 'eklenti') return Object.entries(nesne(json(path.join(claude, 'plugins/installed_plugins.json')).plugins)).filter(([id]) => id.split('@')[0] === ad)
    .flatMap(([id, l]) => (Array.isArray(l) ? l : []).map((x) => ({ yer: { user: 'genel', project: 'proje', local: 'yerel' }[x?.scope], id, kok: typeof x?.projectPath === 'string' ? x.projectPath : null }))).filter((x) => x.yer && (x.yer === 'genel' || x.kok));
  if (tur !== 'skill' && tur !== 'mcp') return [];
  const out = new Map();
  for (const kok of koklar) for (const x of araclar({ kok, claude, claudeJson })[tur]) if (x.ad === ad) {
    const genel = x.yer === 'genel', k = { yer: x.yer, id: ad, kok: genel ? null : kok };
    if (tur === 'skill') k.yol = path.join(genel ? claude : path.join(kok, '.claude'), 'skills', ad);
    out.set(k.yer + '\0' + (k.kok || ''), k);
  }
  return [...out.values()];
}

// ---------- kullanım sayfası: kurulu olan ile gerçekten çalışan ----------
const yolIci = (kok, x) => { const p = path.resolve(kok, String(x)); return p === kok || p.startsWith(kok + '/') ? p : null; };
function eklentiler(claude) {
  const out = [];
  for (const [ad, l] of Object.entries(nesne(json(path.join(claude, 'plugins/installed_plugins.json')).plugins))) {
    const kok = Array.isArray(l) && typeof l[0]?.installPath === 'string' ? path.resolve(l[0].installPath) : null; if (!kok) continue;
    const m = json(path.join(kok, '.claude-plugin/plugin.json')), hooks = nesne(m.hooks).hooks || (typeof m.hooks === 'string' && yolIci(kok, m.hooks) ? json(yolIci(kok, m.hooks)).hooks : m.hooks) || json(path.join(kok, 'hooks/hooks.json')).hooks;
    out.push({ ad: ad.split('@')[0], skill: [m.skills || 'skills'].flat().map((x) => yolIci(kok, x)).filter(Boolean).flatMap((d) => skiller(d, 'genel')).map((x) => x.ad), mcp: Object.keys({ ...nesne(json(path.join(kok, '.mcp.json')).mcpServers), ...nesne(m.mcpServers) }),
      hook: Object.values(nesne(hooks)).flat().flatMap((g) => (Array.isArray(g?.hooks) ? g.hooks : [])).flatMap((x) => [x.statusMessage, x.command]) });
  }
  return out;
}
const ORTAK = new Set(['command', 'node', 'bash', 'sh', 'zsh', 'python', 'python3', 'npx', 'env', 'bun', 'deno', 'uv']);   // bu adlar hangi eklentinin çalıştığını söylemez
// sayim: ozetle().araclar. Her satır bir eklenti, skill, MCP sunucusu veya hook. Sayısı 0 olan kurulu ama kullanılmamış demektir.
export function calisanlar({ koklar, claude, claudeJson, sayim, hookAdi }) {
  const kalan = new Map(sayim.map((x) => [x.ad, x])), satir = (tur, ad) => ({ tur, ad, skill: 0, arac: 0, hook: 0, sohbet: 0, son: 0, ilk: null }), out = [];
  const say = (s, alan, anahtar) => { const x = kalan.get(anahtar); if (!x) return; kalan.delete(anahtar); s[alan] += x.n; s.sohbet = Math.max(s.sohbet, x.sohbet); s.son = Math.max(s.son, x.son); s.ilk = Math.min(s.ilk ?? Infinity, x.ilk); };
  for (const e of eklentiler(claude)) {
    const s = satir('eklenti', e.ad); out.push(s);
    for (const a of [...kalan.keys()]) if (a.startsWith(`s:${e.ad}:`) || a.startsWith(`k:${e.ad}:`) || (a.startsWith('k:') && e.skill.includes(a.slice(2)))) say(s, 'skill', a); else if (a.startsWith(`m:plugin_${e.ad}_`)) say(s, 'arac', a);
    for (const a of new Set([e.ad, ...e.hook.map(hookAdi)])) if (a && !ORTAK.has(a)) say(s, 'hook', 'h:' + a);
  }
  const l = koklar.map((kok) => araclar({ kok, claude, claudeJson }));
  for (const ad of new Set(l.flatMap((x) => x.skill.map((y) => y.ad)))) { const s = satir('skill', ad); say(s, 'skill', 's:' + ad); say(s, 'skill', 'k:' + ad); out.push(s); }
  for (const ad of new Set(l.flatMap((x) => x.mcp.map((y) => y.ad)))) { const s = satir('mcp', ad); say(s, 'arac', 'm:' + ad.replace(/[^\w-]/g, '_')); out.push(s); }
  // Kurulu listesinde olmayanlar: Claude uygulamasının kendi verdikleri veya sonradan kaldırılanlar
  for (const a of [...kalan.keys()]) { const t = { 's:': ['skill', 'skill'], 'm:': ['mcp', 'arac'], 'h:': ['hook', 'hook'] }[a.slice(0, 2)]; if (!t) continue; const s = satir(t[0], a.slice(2)); say(s, t[1], a); out.push(s); }
  return out.sort((a, b) => b.skill + b.arac + b.hook - (a.skill + a.arac + a.hook) || a.ad.localeCompare(b.ad));
}
