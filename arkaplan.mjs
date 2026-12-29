// Arka plan sayfası: Claude'un arka planda başlattığı komutlar, durumları ve çıktıları.
// Sohbet kayıtları ve çıktı dosyaları yalnız okunur. Hiçbir şey diske yazılmaz, komutlardaki anahtarlar gizlenir.
import fsp from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path, { WINDOWS, duz } from './yol.mjs';
import { dosyaOku } from './kullanim.mjs';
import { gizle } from './devir.mjs';
import { yazilanDosyalar } from './calisan.mjs';

const GUN = 864e5, CIKTI = 24e3;
const IZ = ['"name":"Bash"', '"name":"PowerShell"', '"name":"TaskStop"', '"backgroundTaskId"', '"tool_use_id"', '<task-notification>'].map((x) => Buffer.from(x));
const BLOB = Buffer.from('"api-request-blob"'), [, , , , SONUC] = IZ;
// Kayıttaki büyük istek kopyaları atlanır. Araç sonucu satırı yalnız beklenen bir durdurma varsa okunur.
const uygun = (d) => (s) => !s.subarray(0, 60).includes(BLOB) && IZ.some((x) => (x !== SONUC || d.durdur.size > 0) && s.includes(x));
const DURUM = { completed: 'bitti', failed: 'hata', killed: 'durduruldu', stopped: 'durduruldu' };

function satirOku(d, s) {
  let o; try { o = JSON.parse(s); } catch { return; }
  const z = Date.parse(o.timestamp) || 0, c = o.message?.content;
  if (o.type === 'assistant') {
    for (const b of Array.isArray(c) ? c : []) if (b?.type === 'tool_use') {
      if (b.name === 'TaskStop') d.durdur.set(b.id, String(b.input?.task_id || b.input?.shell_id || ''));
      else if ((b.name === 'Bash' || b.name === 'PowerShell') && typeof b.input?.command === 'string') {
        d.cagri.set(b.id, { z, komut: b.input.command, ne: String(b.input.description || '') });
        if (d.cagri.size > 300) d.cagri.delete(d.cagri.keys().next().value);
      }
    }
    return;
  }
  if (o.type === 'user' && Array.isArray(c)) for (const b of c) if (b?.type === 'tool_result') {
    const metin = typeof b.content === 'string' ? b.content : (b.content || []).map((x) => x?.text || '').join('\n'), id = o.toolUseResult?.backgroundTaskId;
    if (typeof id === 'string' && /^\w+$/.test(id)) {
      const k = d.cagri.get(b.tool_use_id);
      d.isler.set(id, { id, arac: b.tool_use_id, z: k?.z || z, komut: k?.komut || '', ne: k?.ne || '', cikti: o.toolUseResult.backgroundOutputPath || /written to: (.+?\.output)\b/.exec(metin)?.[1] || '' });
    }
    const dur = d.durdur.get(b.tool_use_id);
    if (dur !== undefined) { d.durdur.delete(b.tool_use_id); if (!b.is_error) d.sonlar.set(dur, { durum: 'durduruldu', son: z }); }
  }
  // Bitiş haberi üç yerde durabilir: kuyruk, ek veya kullanıcı satırı. Metnin içinde geçen örnekler sayılmaz.
  const haber = [o.content, o.attachment?.prompt, c].find((x) => typeof x === 'string' && x.startsWith('<task-notification>'));
  for (const [m] of haber ? haber.matchAll(/<task-notification>[\s\S]*?<\/task-notification>/g) : []) {
    const al = (ad) => new RegExp(`<${ad}>([\\s\\S]*?)</${ad}>`).exec(m)?.[1], id = al('task-id'), durum = DURUM[al('status')];
    if (!id || !durum || d.sonlar.has(id)) continue;
    const kod = /exit code (\d+)\)?\s*$/.exec(al('summary') || '')?.[1];
    d.sonlar.set(id, { durum, son: z, kod: kod === undefined ? null : +kod, cikti: al('output-file') || '' });
  }
}

// Çıktı dosyasına hâlâ yazan bir program varsa komut çalışıyordur. Bilinemiyorsa null.
function yazilanlar(yollar) {
  if (!yollar.length) return Promise.resolve(new Set());
  if (WINDOWS) return Promise.resolve(null);
  return new Promise((ok) => execFile('lsof', ['-w', '-Fan', '--', ...yollar], { timeout: 5000, maxBuffer: 4 << 20 }, (e, cikti) => {
    if (e && typeof e.code !== 'number') return ok(null);
    ok(yazilanDosyalar(cikti));
  }));
}
const gercek = (p) => fsp.realpath(p).then(duz, () => null);
const GECERLI = /\/tasks\/\w+\.output$/;

export function arkaplanDefteri({ projeler, sure = 7 * GUN }) {
  const D = new Map(), ilerleme = { biten: 0, toplam: 0 }; let is = null, hazir = false;
  async function guncelle() {
    let l = []; try { l = (await fsp.readdir(projeler, { recursive: true })).filter((x) => x.endsWith('.jsonl')); } catch {}
    const oku = [];
    await Promise.all(l.map(async (x) => {
      const p = path.join(projeler, x); let s; try { s = await fsp.stat(p); } catch { return; }
      let d = D.get(p); if (d && s.size < d.boy) d = null;
      if (!d) {
        if (Date.now() - s.mtimeMs > sure) return;
        const alt = /[/\\]([0-9a-f-]{36})[/\\]subagents[/\\]/.exec(p);
        D.set(p, d = { boy: 0, sohbet: alt ? alt[1] : path.basename(p, '.jsonl'), cagri: new Map(), durdur: new Map(), isler: new Map(), sonlar: new Map() });
      }
      if (s.size > d.boy) oku.push([p, d, s.size]);
    }));
    ilerleme.toplam = oku.reduce((t, [, d, b]) => t + b - d.boy, 0); ilerleme.biten = 0;
    const isci = async () => { for (let x; (x = oku.pop());) { const [p, d, boy] = x, bas = d.boy; try { await dosyaOku(p, d, boy, (s) => satirOku(d, s), uygun(d)); } catch {} ilerleme.biten += boy - bas; } };
    await Promise.all([isci(), isci(), isci()]); hazir = true;
  }
  function topla() {
    const out = new Map();
    // Çatallanan sohbet eski satırları kopyalar: aynı komut bir kez görünür
    for (const d of D.values()) for (const k of d.isler.values()) if (!out.has(k.id)) out.set(k.id, { ...k, sohbet: d.sohbet, durum: null, son: null, kod: null });
    for (const d of D.values()) for (const [id, s] of d.sonlar) { const k = out.get(id); if (k && (!k.durum || k.durum === 'durduruldu')) Object.assign(k, { durum: s.durum, son: s.son, kod: s.kod ?? null, cikti: k.cikti || s.cikti || '' }); }
    return [...out.values()];
  }
  // Durduruldu veya bitti yazan komut geride program bırakabilir: çıktısına yazan varsa hâlâ çalışıyordur
  async function durumlar() {
    const l = topla(), yol = new Map();
    await Promise.all(l.map(async (k) => { const p = GECERLI.test(duz(k.cikti)) && await gercek(k.cikti); if (p) yol.set(k, p); }));
    const canli = await yazilanlar([...new Set(yol.values())]);
    for (const k of l) if (canli?.has(yol.get(k))) Object.assign(k, { durum: 'calisiyor', son: null, kod: null }); else k.durum ??= canli || !yol.has(k) ? 'kayitsiz' : 'bilinmiyor';
    return l;
  }
  // Harita için: süren her komutun proje klasörü, <geçici>/<proje>/<sohbet>/tasks/<no>.output yolundan
  const surenler = async () => (await durumlar()).filter((k) => k.durum === 'calisiyor').map((k) => duz(k.cikti).split('/').at(-4));
  async function liste() {
    return (await durumlar()).filter((k) => k.durum === 'calisiyor' || Date.now() - k.z < sure)
      .sort((a, b) => (b.durum === 'calisiyor') - (a.durum === 'calisiyor') || b.z - a.z)
      .map(({ arac, cikti, ...k }) => ({ ...k, ne: gizle(k.ne).slice(0, 200), komut: gizle(k.komut).slice(0, 4000), ciktiVar: GECERLI.test(duz(cikti)) }));
  }
  // Yol istekten alınmaz, kayıttan bulunur. Yalnız dosyanın sonu okunur.
  async function cikti(id) {
    const k = topla().find((x) => x.id === id), p = k && GECERLI.test(duz(k.cikti)) && await gercek(k.cikti);
    if (!p || !GECERLI.test(p)) return null;
    try {
      const f = await fsp.open(p, 'r');
      try {
        const { size } = await f.stat(), bas = Math.max(0, size - CIKTI), b = Buffer.alloc(size - bas), { bytesRead } = await f.read(b, 0, b.length, bas);
        let m = b.subarray(0, bytesRead).toString('utf8'); if (bas) m = m.slice(m.indexOf('\n') + 1);
        return { metin: gizle(m.replace(/\x1b\[[\d;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/[^\n]*\r(?!\n)/g, '')), kesik: bas > 0 };
      } finally { await f.close(); }
    } catch { return null; }
  }
  return { ilerleme, hazir: () => hazir, guncelle: () => (is ??= guncelle().finally(() => { is = null; })), liste, surenler, cikti };
}
