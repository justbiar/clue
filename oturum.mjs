// Claude uygulamasındaki Code sohbetleri: liste, sabitleme ve arşiv. Uygulamanın kendi kayıtları yalnız okunur.
import fs from 'node:fs';
import path, { duz } from './yol.mjs';

const json = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const alt = (p) => { try { return fs.readdirSync(p); } catch { return []; } };

export function oturumDefteri({ masaustu, projeler, veri, hata }) {
  const bellek = new Map(), arsivDosyasi = path.join(veri, 'arsiv.json'), tasimaDosyasi = path.join(veri, 'tasima.json');
  const arsiv = json(arsivDosyasi) || {};          // kayıt kimliği -> 'defter' | 'claude' (Claude'un uygulaması bekleniyor)
  const tasima = json(tasimaDosyasi) || {};        // sohbet kimliği -> ajan. Yalnız Clue bilir, Claude'daki klasör değişmez
  const yaz = (p, o) => { fs.writeFileSync(p + '.yeni', JSON.stringify(o)); fs.renameSync(p + '.yeni', p); };
  const sakla = () => yaz(arsivDosyasi, arsiv);

  function kayitlar() {
    const out = [];
    for (const h of alt(masaustu)) for (const o of alt(path.join(masaustu, h))) for (const f of alt(path.join(masaustu, h, o))) {
      if (!/^local_[\w-]+\.json$/.test(f)) continue;
      const p = path.join(masaustu, h, o, f); let m; try { m = fs.statSync(p).mtimeMs; } catch { continue; }
      let e = bellek.get(p);
      if (!e || e.m !== m) {
        const j = json(p); if (!j?.sessionId) { if (e) out.push(e.k); continue; }   // yazılırken yakalandıysa eskisi kalır
        e = { m, k: { id: j.sessionId, cli: j.cliSessionId || null, baslik: j.title || '', cwd: duz(j.originCwd || j.cwd || ''), sabit: !!j.isStarred, claudeArsiv: !!j.isArchived || j.archivedInTerminalAtMs !== undefined, mtime: j.lastActivityAt || j.createdAt || 0, hesap: h + '/' + o } };
        bellek.set(p, e);
      }
      out.push(e.k);
    }
    return out;
  }
  function liste() {
    const l = kayitlar(); let degisti = false;
    const hesap = l.reduce((a, b) => (b.mtime > (a?.mtime ?? -1) ? b : a), null)?.hesap;
    for (const k of l) if (arsiv[k.id] === 'claude' && k.claudeArsiv) { delete arsiv[k.id]; degisti = true; }   // Claude uyguladı, artık onun kaydı geçerli
    if (degisti) sakla();
    return l.map(({ hesap: h, claudeArsiv, ...k }) => ({ ...k, baskaHesap: h !== hesap, arsiv: claudeArsiv ? 'claude' : arsiv[k.id] === 'claude' ? 'bekliyor' : arsiv[k.id] || null })).sort((a, b) => b.mtime - a.mtime);
  }
  // Claude Code'un kendi arşiv işareti: dökümün yanındaki <oturum>/archived.json. Claude uygulaması bunu okuyup kenar çubuğuna yansıtır.
  function isaretle(k, archived) {
    if (!k.cli || !/^[0-9a-f-]{36}$/.test(k.cli)) return false;
    const dir = alt(projeler).map((x) => path.join(projeler, x)).find((x) => fs.existsSync(path.join(x, k.cli + '.jsonl')));
    if (!dir) return false;
    const p = path.join(dir, k.cli, 'archived.json');
    fs.mkdirSync(path.dirname(p), { recursive: true, mode: 0o700 });
    fs.writeFileSync(p + '.yeni', JSON.stringify({ archived, at: new Date().toISOString(), by: 'clue' }), { mode: 0o600 }); fs.renameSync(p + '.yeni', p);
    return true;
  }
  function arsivle(id, nerede) {
    const k = liste().find((x) => x.id === id);
    if (!k) throw hata(404, 'errChatNotFound');
    const olmadi = () => { throw hata(409, 'errNoTranscript'); };
    if (nerede === 'claude') { if (k.arsiv !== 'claude') { if (!isaretle(k, true)) olmadi(); arsiv[id] = 'claude'; } }
    else if (nerede === 'defter') { if (!k.arsiv) arsiv[id] = 'defter'; }
    else { if (['claude', 'bekliyor'].includes(k.arsiv) && !isaretle(k, false)) olmadi(); delete arsiv[id]; }
    sakla();
  }
  const tasi = (id, alan) => { if (alan) tasima[id] = alan; else delete tasima[id]; yaz(tasimaDosyasi, tasima); };
  return { liste, arsivle, tasi, tasinan: (id) => (Object.hasOwn(tasima, id) ? tasima[id] : null) };
}
