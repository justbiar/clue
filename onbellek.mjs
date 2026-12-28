// Claude uygulamasındaki normal sohbetler. Bunlar Claude'un sunucusunda durur, uygulama yalnız son listeyi bu bilgisayarda saklar.
// O kopya okunur: ad, tarih, yıldız, proje. Belgelenmemiş iç biçimdir, Claude güncellenince okunamaz hâle gelebilir. O zaman liste boş kalır.
import fs from 'node:fs';
import path from './yol.mjs';
import v8 from 'node:v8';

function snappyAc(b) {
  let i = 0, n = 0, k = 0, c;
  do { c = b[i++]; n += (c & 127) * 2 ** k; k += 7; } while (c > 127);
  if (!(n > 0 && n < 100e6)) throw new Error('boyut');
  const o = Buffer.alloc(n); let p = 0;
  while (i < b.length) {
    const t = b[i++], tur = t & 3; let boy = (t >> 2) + 1, geri;
    if (tur === 0) {
      if (boy > 60) { const s = boy - 60; boy = b.readUIntLE(i, s) + 1; i += s; }
      b.copy(o, p, i, i + boy); i += boy; p += boy; continue;
    }
    if (tur === 1) { boy = ((t >> 2) & 7) + 4; geri = ((t >> 5) << 8) | b[i++]; } else if (tur === 2) { geri = b.readUInt16LE(i); i += 2; } else { geri = b.readUInt32LE(i); i += 4; }
    if (!geri || geri > p) throw new Error('bozuk');
    for (; boy--; p++) o[p] = o[p - geri];
  }
  return o;
}
function coz(b) {
  const o = b[0] === 0xff && b[1] === 0x11 && b[2] === 0x02 ? snappyAc(b.subarray(3)) : b;
  if (!o.includes('chat_conversation_list')) return null;
  if (o[15] !== 0xff) throw new Error('biçim');
  o[16] = Math.min(o[16], 15);                    // Claude'un V8'i bir sürüm ileride, bu alanlar aynı
  const l = new Map();
  for (const q of v8.deserialize(o.subarray(15)).clientState?.queries || []) {
    if (q.queryKey?.[0] !== 'chat_conversation_list') continue;
    for (const s of (q.state?.data?.pages || [q.state?.data]).flatMap((x) => x?.data || [])) {
      if (!/^[0-9a-f-]{36}$/.test(s?.uuid || '') || s.is_temporary || s.is_archived) continue;
      l.set(s.uuid, { id: s.uuid, chat: true, baslik: s.name || '', klasor: s.project?.name || null, sabit: !!s.is_starred, arsiv: null, alan: null, cli: null, mtime: Date.parse(s.updated_at) || 0 });
    }
  }
  return [...l.values()];
}
export function chatDefteri(dir) {
  const bakilan = new Map(); let son = [];        // dosya -> boyut ve tarih: aynı dosya ikinci kez açılmaz
  return () => {
    let l; try { l = fs.readdirSync(dir, { recursive: true }); } catch { return son; }
    const d = l.flatMap((f) => { try { const p = path.join(dir, f), s = fs.statSync(p); return s.isFile() && s.size < 30e6 ? [{ p, m: s.mtimeMs, iz: `${s.size}:${s.mtimeMs}` }] : []; } catch { return []; } }).sort((a, b) => b.m - a.m);
    for (const x of d) {
      if (bakilan.get(x.p)?.iz !== x.iz) { let v = null; try { v = coz(fs.readFileSync(x.p)); } catch {} bakilan.set(x.p, { iz: x.iz, var: !!v }); if (v) return (son = v); } else if (bakilan.get(x.p).var) return son;
    }
    return son;
  };
}
