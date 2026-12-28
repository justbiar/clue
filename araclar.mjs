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
