// Devir: Claude'un sohbetini başka bir araca (ChatGPT için Codex, Gemini için Antigravity veya Gemini CLI) taşır.
// Burada yalnız okuma ve çeviri var. Süreci server.mjs başlatır.
import fs from 'node:fs';
import path from 'node:path';

// ---------- bağlam: sohbet ne kadar dolu ----------
// Claude Code belgesi: Fable, Opus 4.7+, Sonnet 5+ ve Haiku 5.5 1M pencereyle açılır, eskiler 200K. Claude'un kendi bildirdiği değer varsa o geçer.
export const pencere = (model, token = 0, bilinen = {}) => bilinen[model] || (token > 200e3 || /fable|(opus|sonnet)-([5-9]|\d\d)(-|$)|opus-4-[7-9]|haiku-5-5/.test(model || '') ? 1e6 : 200e3);
export const kullanim = (o) => {
  const u = o?.type === 'assistant' && !o.isSidechain && o.message?.model !== '<synthetic>' && o.message?.usage;
  return u ? { model: o.message.model, token: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.output_tokens || 0) } : null;
};
function parca(p, enCok) {
  const boy = fs.statSync(p).size, bas = Math.max(0, boy - enCok), f = fs.openSync(p, 'r');
  try { const b = Buffer.alloc(boy - bas); fs.readSync(f, b, 0, b.length, bas); return b.toString('utf8').split('\n').slice(bas ? 1 : 0); } finally { fs.closeSync(f); }
}
const coz = (s) => { try { return JSON.parse(s); } catch { return null; } };
export function sonKullanim(p) {
  let l; try { l = parca(p, 1e6); } catch { return null; }
  for (let i = l.length - 1; i >= 0; i--) { const k = l[i].includes('"usage"') && kullanim(coz(l[i])); if (k) return k; }
  return null;
}
// Claude Code sınıra takılınca sohbete 429'lu bir hata satırı yazar
export const sinirHatasi = (o) => !!o?.isApiErrorMessage && o.error === 'rate_limit';

// ---------- anlatı: konuşmanın taşınan hâli ----------
// Bilinen anahtar biçimleri başka şirkete gitmesin. Kesin bir koruma değildir, sık görülenleri yakalar.
export const gizle = (s) => s
  .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g, '[hidden]')
  .replace(/\b(sk-[\w-]{16,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AIza[\w-]{30,}|AKIA[A-Z0-9]{16}|xox[abprs]-[\w-]{10,}|glpat-[\w-]{16,}|eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]+)/g, '[hidden]')
  .replace(/((?:api[_-]?key|token|secret|password|passwd|şifre|parola)["']?\s*[:=]\s*["']?)[^\s"',;]{6,}/gi, '$1[hidden]');
const yazi = (c) => (typeof c === 'string' ? c : (c || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n'))
  .replace(/<(system-reminder|local-command-\w+|command-\w+|ide_\w+|task-notification)\b[\s\S]*?<\/\1>/g, '').trim();
const kisalt = (s, n) => (s.length <= n ? s : s.slice(0, n * .7) + '\n[...]\n' + s.slice(-n * .3));
export function konusma(p, sinir = 60e3) {
  const mesajlar = [], yazilan = new Set(); let ilk = null, ozet = null, boy = 0, l;
  try { l = parca(p, 8e6); } catch { return { mesajlar, yazilan: [], ilk, ozet }; }
  for (let i = l.length - 1; i >= 0; i--) {
    const o = coz(l[i]); if (!o || o.isSidechain || !o.message || sinirHatasi(o)) continue;
    if (o.isCompactSummary) { ozet = kisalt(yazi(o.message.content), 24e3); break; }   // öncesi zaten bu özetin içinde
    if (o.type === 'assistant') for (const b of o.message.content || []) if (b.type === 'tool_use' && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(b.name)) yazilan.add(b.input?.file_path || b.input?.notebook_path);
    if (o.isMeta || !['user', 'assistant'].includes(o.type)) continue;
    const m = yazi(o.message.content); if (!m) continue;
    if (o.type === 'user') ilk = m;
    if (boy > sinir) continue;
    const k = kisalt(m, 6000); boy += k.length; mesajlar.unshift({ kim: o.type, m: k });
  }
  yazilan.delete(undefined);
  return { mesajlar, yazilan: [...yazilan].slice(0, 40), ilk: ilk && !mesajlar.some((x) => x.kim === 'user' && ilk.startsWith(x.m.slice(0, 200))) ? kisalt(ilk, 4000) : null, ozet };
}
// dosyalar: [{ yol, metin }], gizliler: Claude'a kapatılmış dosyaların yolları
export function anlati({ kok, dosyalar, gizliler = [], k, istek }) {
  const s = [`You are taking over a job from Claude Code, which reached its usage limit or was handed to you by the person. Continue in this folder: ${kok}`,
    'Do not start over. Check the current state of the files first, because work may be half done. Reply in the same language as the messages marked [person].'];
  if (gizliler.length) s.push('The person has switched these files off. Do not open them:\n' + gizliler.map((p) => `- ${p}`).join('\n'));
  if (dosyalar.length) s.push('# Instructions the previous agent always had\n\n' + dosyalar.map((d) => `<file path="${d.yol}">\n${d.metin.trim()}\n</file>`).join('\n\n'));
  if (k.ilk) s.push('# First request of the chat\n\n' + k.ilk);
  if (k.ozet) s.push('# Summary of the earlier part\n\n' + k.ozet);
  if (k.mesajlar.length) s.push('# Conversation so far\n\n' + k.mesajlar.map((x) => `[${x.kim === 'user' ? 'person' : 'Claude'}] ${x.m}`).join('\n\n'));
  if (k.yazilan.length) s.push('# Files changed so far, newest first\n\n' + k.yazilan.map((p) => `- ${path.isAbsolute(p) ? path.relative(kok, p) || p : p}`).join('\n'));
  s.push('# Now\n\n' + (istek || 'Continue the job from where it stopped. If nothing is left to do, say so in one or two sentences.'));
  return gizle(s.join('\n\n'));
}

// ---------- araçlar ----------
// Her araç: arg (komut satırı), girdi (stdin), isle (bir JSON satırını sohbetin ortak olaylarına çevirir).
const tur = (ad) => (/read|view/i.test(ad) ? 'Read' : /write|replace|edit|sed_file/i.test(ad) ? 'Edit' : /grep|search|find|glob|list/i.test(ad) ? 'Grep' : 'Bash');
const yolBul = (g) => { for (const [k, v] of Object.entries(g || {})) if (typeof v === 'string' && /^(file_?path|absolute_?path|path|target_?file)$/i.test(k)) return v; return null; };
// Bu araçlar sormadan kabuk açamaz. İzin reddi işi yarıda kestiği için baştan söylenir.
const KABUK_YOK = '\n\n[Read, search and edit files with your file tools. Shell commands are refused here, so do not run any.]';
export const ARACLAR = {
  codex: {
    motor: 'codex', komut: 'codex',
    // Kullanıcının Codex ayarı yüklenmez: oradaki MCP sunucuları sormadan dışarıda iş yapabilir
    arg: ({ mod, oturum }) => ['exec', '--json', '--skip-git-repo-check', '--ignore-user-config', '--disable', 'apps', '--disable', 'plugins', '-s', mod === 'duzenle' ? 'workspace-write' : 'read-only', ...(oturum ? ['resume', oturum] : []), '-'],
    girdi: (m) => m,
    isle(o, e) {
      const i = o.item;
      if (o.type === 'thread.started') e.oturum(o.thread_id);
      else if (o.type === 'item.started' && i?.type === 'command_execution') e.basla(i.id, 'Bash', null, i.command);
      else if (o.type === 'item.completed' && i?.type === 'command_execution') e.bitir(i.id);
      else if (o.type === 'item.completed' && i?.type === 'file_change') (i.changes || []).forEach((c, n) => { e.basla(`${i.id}-${n}`, 'Edit', c.path); e.bitir(`${i.id}-${n}`); });
      else if (o.type === 'item.completed' && i?.type === 'agent_message') { e.yeni(); e.metin(i.text); }
      else if (o.type === 'turn.failed') e.son(o.error?.message || 'turn.failed');
      else if (o.type === 'turn.completed') e.son(null);
    },
  },
  agy: {
    motor: 'gemini', komut: 'agy', not: KABUK_YOK,
    arg: ({ mod, oturum, model }) => ['-p', '', '--input-format', 'stream-json', '--output-format', 'stream-json', '--sandbox', '--mode', mod === 'duzenle' ? 'accept-edits' : 'plan', ...(model ? ['--model', model] : []), ...(oturum ? ['--conversation', oturum] : [])],
    girdi: (m) => JSON.stringify({ event: 'user', message: { content: m } }) + '\n',
    isle(o, e) {
      const s = o.step_update, id = s && `${s.conversation_id}-${s.step_index}`;
      if (o.event === 'init') e.oturum(o.conversation_id, o.init?.model);
      else if (s?.step_type === 'agent_response' && s.text_delta) { if (e.adim !== id) { e.adim = id; e.yeni(); } e.metin(s.text_delta); }
      else if (s?.step_type === 'tool') { if (s.state === 'ACTIVE') e.basla(id, tur(s.tool_name || ''), yolBul(s.tool_info?.parameters), s.tool_name); else e.bitir(id); }
      else if (o.event === 'result') e.son(o.result?.status === 'SUCCESS' ? null : o.result?.error || o.result?.status || 'error');
    },
  },
  gemini: {
    motor: 'gemini', komut: 'gemini', not: KABUK_YOK,
    arg: ({ mod, oturum }) => ['-p', '', '--output-format', 'stream-json', '--skip-trust', '--approval-mode', mod === 'duzenle' ? 'auto_edit' : 'plan', ...(oturum ? ['--resume', oturum] : [])],
    girdi: (m) => m,
    isle(o, e) {
      if (o.type === 'init') e.oturum(o.session_id, o.model);
      else if (o.type === 'message' && o.role === 'assistant') { if (e.adim !== 'metin') { e.adim = 'metin'; e.yeni(); } e.metin(o.content); }
      else if (o.type === 'tool_use') { e.adim = null; e.basla(o.tool_id, tur(o.tool_name || ''), yolBul(o.parameters), o.tool_name); }
      else if (o.type === 'tool_result') e.bitir(o.tool_id);
      else if (o.type === 'result') e.son(o.status === 'success' ? null : o.error?.message || 'error');
    },
  },
};
export const HEDEFLER = { codex: { ad: 'ChatGPT', araclar: ['codex'] }, gemini: { ad: 'Gemini', araclar: ['agy', 'gemini'] } };

// Komutu bilinen yerlerde arar: Mac uygulaması kabuğun PATH'ini görmez
export function komutBul(ev, tek) {
  const alt = (p) => { try { return fs.readdirSync(p); } catch { return []; } }, nvm = path.join(ev, '.nvm/versions/node');
  const yerler = tek ? [tek] : [path.join(ev, '.local/bin'), '/opt/homebrew/bin', '/usr/local/bin', path.join(ev, '.npm-global/bin'), path.join(ev, '.bun/bin'), ...alt(nvm).sort().reverse().map((v) => path.join(nvm, v, 'bin'))];
  return (ad) => yerler.map((y) => path.join(y, ad)).find((p) => { try { fs.accessSync(p, fs.constants.X_OK); return true; } catch { return false; } }) || null;
}

// ---------- sınır ----------
// Claude her yanıtta 5 saatlik ve haftalık pencerenin ne kadarının kullanıldığını bildirir. En dolu olan esas alınır.
export function sinirOku(i) {
  if (!i) return null;
  const l = Object.entries(i.unifiedWindows || {}).map(([ne, w]) => ({ ne, yuzde: (w.utilization ?? 0) * 100, biter: w.resetsAt || 0, dolu: w.status === 'rejected' }));
  if (!l.length) l.push({ ne: i.rateLimitType || '', yuzde: (i.utilization ?? 0) * 100, biter: i.resetsAt || 0, dolu: false });
  const m = l.reduce((a, b) => (b.yuzde > a.yuzde ? b : a));
  return { ne: m.ne, yuzde: Math.round((i.status === 'rejected' || m.dolu ? Math.max(100, m.yuzde) : m.yuzde) * 10) / 10, biter: m.biter };
}
export const sinirDolu = (s, esik) => !!s && s.yuzde >= esik && (!s.biter || s.biter * 1000 > Date.now());
