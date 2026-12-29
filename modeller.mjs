// Model listesi: adlar, sürümler ve seviyeler Claude Code'a sorulur, burada elle yazılmaz. Modele mesaj gitmez, kullanım harcamaz.
import { baslat, altOrtam, EV } from './sistem.mjs';

export const SEVIYELER = ['low', 'medium', 'high', 'xhigh', 'max'];
export const modelGecerli = (m) => typeof m === 'string' && /^[a-z0-9][\w.:@/[\]-]{0,99}$/i.test(m);

export function modelleriSor(bin) {
  return new Promise((ok) => {
    let c, kalan = '', liste = null, uygulanan = null, bitti = false;
    const son = () => { if (bitti) return; bitti = true; clearTimeout(zaman); try { c?.kill(); } catch {} ok(liste && { modeller: liste, varsayilan: uygulanan }); };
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
        if (o?.type !== 'control_response') continue;
        const r = o.response?.response || {};
        if (o.response.request_id === 'modeller') {
          liste = (Array.isArray(r.models) ? r.models : []).filter((m) => m.value !== 'default' && modelGecerli(m.value) && !m.disabled)
            .map((m) => ({ id: m.value, cozum: m.resolvedModel || m.value, ad: String(m.displayName || m.value), seviye: SEVIYELER.filter((x) => m.supportedEffortLevels?.includes(x)) }));
          if (!liste.length) { liste = null; return son(); }
        } else if (o.response.request_id === 'ayar') { uygulanan = r.applied ? { model: r.applied.model || null, seviye: SEVIYELER.includes(r.applied.effort) ? r.applied.effort : null } : null; return son(); }
      }
    });
    for (const [id, subtype] of [['modeller', 'initialize'], ['ayar', 'get_settings']]) c.stdin.write(JSON.stringify({ type: 'control_request', request_id: id, request: { subtype } }) + '\n');
  });
}
