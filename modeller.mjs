// Model listesi: adlar, sürümler ve seviyeler Claude Code'a sorulur, burada elle yazılmaz. Modele mesaj gitmez, kullanım harcamaz.
import { baslat, altOrtam, EV } from './sistem.mjs';

export const SEVIYELER = ['low', 'medium', 'high', 'xhigh', 'max'];
export const modelGecerli = (m) => typeof m === 'string' && /^[a-z0-9][\w.:@/[\]-]{0,99}$/i.test(m);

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
