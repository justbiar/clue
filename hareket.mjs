// Claude'un bir aracı nerede kullandığını bulur: site, bağlı uygulama, Terminal, dosyalar.
// Komut, tam adres ve yazılan metin anahtar içerebilir: buradan yalnız yerin adı ve kısa bir açıklama çıkar.
const TAKMA = { 'twitter.com': 'x.com', 't.co': 'x.com', 'twimg.com': 'x.com', 'discord.gg': 'discord.com', 'youtu.be': 'youtube.com', 'googlevideo.com': 'youtube.com', 'githubusercontent.com': 'github.com', 'ghcr.io': 'github.com', 'redd.it': 'reddit.com', 'npmjs.org': 'npmjs.com', 'notion.so': 'notion.com', 'notion.site': 'notion.com' };
const BARINDIRAN = /\.(github\.io|vercel\.app|netlify\.app|pages\.dev|workers\.dev|web\.app|herokuapp\.com)$/;   // burada her alt ad başka bir sitedir
const AYRI = new Set(['gemini.google.com', 'copilot.microsoft.com']);   // ana sitesinden ayrı görünen yapay zekalar
const IKILI = /^(com?|org|net|gov|edu|ac|gen)$/;

// Adresin sitesi: gist.github.com -> github.com, bbc.co.uk olduğu gibi. Bu bilgisayardaki sayfa için 'yerel', okunamazsa null.
export function siteBul(adres) {
  if (typeof adres !== 'string' || !adres.trim()) return null;
  let u; try { u = new URL(/^[a-z][a-z\d+.-]*:/i.test(adres) && !/^[\w.-]+:\d/.test(adres) ? adres : 'https://' + adres); } catch { return null; }
  if (u.protocol === 'file:') return 'yerel';
  if (!/^(https?|wss?):$/.test(u.protocol)) return null;
  const s = u.hostname.toLowerCase().replace(/\.$/, '');
  if (/^(localhost|.*\.localhost|.*\.local|0\.0\.0\.0|127\.[\d.]+|10\.[\d.]+|192\.168\.[\d.]+|\[::1?\])$/.test(s)) return 'yerel';
  if (/^[\d.]+$/.test(s) || s.startsWith('[')) return s;
  if (!/^[^.]+(\.[^.]+)+$/.test(s)) return null;
  if (BARINDIRAN.test(s) || AYRI.has(s)) return s;
  const p = s.split('.'), kok = p.slice(p.length > 2 && p.at(-1).length === 2 && IKILI.test(p.at(-2)) ? -3 : -2).join('.');
  return TAKMA[kok] || kok;
}
const siteYeri = (adres) => { const s = siteBul(adres); return s && (s === 'yerel' ? { tur: 'yerel' } : { tur: 'site', ad: s }); };

const AG = /(?:^|[\n;|&(`]|\$\()\s*(?:\w+=\S*\s+)*(?:(?:sudo|nohup|time|timeout\s+\S+)\s+)*(curl|wget|yt-dlp|open|xdg-open|gh|git\s+clone)\b/g;
function komutSiteleri(komut) {
  const k = komut.split('<<')[0], ag = new Set([...k.matchAll(AG)].map((m) => m[1].split(/\s/)[0])), l = [];
  if (ag.delete('gh')) l.push({ tur: 'site', ad: 'github.com' });
  if (ag.size) for (const [a] of k.matchAll(/https?:\/\/[^\s"'`<>()\\]+/g)) l.push(siteYeri(a));
  return l;
}
export const program = (komut) => /^\s*(?:\w+=\S*\s+)*(?:cd\s+(?:"[^"]*"|'[^']*'|\S+)\s*(?:&&|;)\s*)?([\w./-]+)/.exec(komut)?.[1].split('/').at(-1) || '';

// Claude uygulamasının bağlantıları kayıtta adla değil kimlikle durur. Tanınanlar araç adından bulunur.
const BAGLANTI = [[/^notion-/, 'Notion'], [/^vidiq_/, 'vidIQ'], [/^(creative|agents|voices)_/, 'ElevenLabs'], [/^(search_threads|get_thread|list_drafts|create_draft|send_message|get_message)$/, 'Gmail'], [/^(create|delete|get|update|respond_to|search|list)_(event|events|calendars)$/, 'Google Calendar'], [/^(read_file_content|download_file_content|search_files|list_recent_files|get_file_metadata)$/, 'Google Drive']];
const KIMLIK = /^[0-9a-f]{8}-[0-9a-f-]{27}$/;
const IC = /^(ccd_|visualize$|mcp-registry$|scheduled-tasks$|easel$)/;      // Claude uygulamasının kendi işleri
const TARAYICI = /^(claude[_-]browser|claude-in-chrome)$|chrome|playwright|puppeteer|browser/i;
const baglantiAdi = (sunucu, arac) => (KIMLIK.test(sunucu) ? BAGLANTI.find(([r]) => r.test(arac))?.[1] || '' : sunucu.replace(/^(plugin|claude_ai)_/, '').replace(/[_-]+/g, ' ').trim());

// sekmeler: tarayıcının son açık sitesi. Tıklama ve okuma adres taşımaz, o yüzden son gidilen site sayılır.
function tarayici(sunucu, arac, g, sekmeler) {
  if (arac.endsWith('browser_batch')) return (Array.isArray(g.actions) ? g.actions : []).flatMap((x) => (typeof x?.name === 'string' ? tarayici(sunucu, x.name, x.input || {}, sekmeler) : []));
  if (/tabs_(context|close|select)|preview_(stop|logs|list)|resize/.test(arac)) return [];
  const sekme = g.tabId == null ? sunucu : `${sunucu}:${g.tabId}`;
  let y = /^(back|forward)$/.test(g.url) ? null : siteYeri(g.url) || (arac === 'preview_start' && g.name ? { tur: 'yerel' } : null);
  if (y) { sekmeler.set(sekme, y); sekmeler.set(sunucu, y); } else y = sekmeler.get(sekme) || sekmeler.get(sunucu) || { tur: 'tarayici' };
  return [y];
}
// Önceden açık sekmelerin sitesi yalnız sekme listesinin sonucunda yazar. Çağrı beklemeye alınır, sonucu gelince sekmeler öğrenilir.
export function sekmeBekle(id, ad, sekmeler) { const m = /^mcp__(.+?)__tabs_(?:context|create)/.exec(ad); if (id && m && TARAYICI.test(m[1])) sekmeler.set('sonuc:' + id, m[1]); }
export function sekmeOgren(id, icerik, sekmeler) {
  const sunucu = sekmeler.get('sonuc:' + id); if (!sunucu) return false; sekmeler.delete('sonuc:' + id);
  const metin = typeof icerik === 'string' ? icerik : Array.isArray(icerik) ? icerik.map((x) => x?.text || '').join('\n') : '';
  for (const [s] of metin.matchAll(/\{[^{}]*"tabId"[^{}]*\}/g)) { let o; try { o = JSON.parse(s); } catch { continue; } const y = siteYeri(o.url || o.origin); if (y) sekmeler.set(`${sunucu}:${o.tabId}`, y); }
  return true;
}
// 'com.google.Chrome' ve '/Applications/Chrome.app' -> 'Chrome'
const uygulamaAdi = (a) => { if (typeof a !== 'string') return ''; const s = a.split('/').at(-1).replace(/\.app$/, ''); return (/^[a-z]+(\.[\w-]+){2,}$/.test(s) ? s.split('.').at(-1) : s).slice(0, 40); };
function yerBul(ad, g, sekmeler) {
  if (ad === 'Bash' || ad === 'PowerShell') return [{ tur: 'terminal' }, ...komutSiteleri(String(g.command || ''))];
  if (/^(Read|Edit|Write|MultiEdit|NotebookEdit)$/.test(ad)) return [{ tur: 'dosya' }];
  if (/^(Grep|Glob|LS)$/.test(ad)) return [{ tur: 'dosyaara' }];
  if (ad === 'WebFetch') return [siteYeri(g.url)];
  if (ad === 'WebSearch') return [{ tur: 'arama' }];
  if (ad === 'Agent' || ad === 'Task') return [{ tur: 'yardimci' }];
  const m = /^mcp__(.+?)__(.+)$/.exec(ad); if (!m || IC.test(m[1])) return [];
  if (m[1] === 'terminal') return [{ tur: 'terminal' }];
  if (m[1] === 'computer-use') return [{ tur: 'uygulama', ad: uygulamaAdi(g.app) }];
  return TARAYICI.test(m[1]) ? tarayici(m[1], m[2], g, sekmeler) : [{ tur: 'baglanti', ad: baglantiAdi(m[1], m[2]).slice(0, 40) }];
}
// Bir araç çağrısının yerleri, en çok altı: [{ tur, ad }]
export function yerler(ad, g, sekmeler = new Map()) {
  const l = new Map();
  for (const y of yerBul(String(ad), g && typeof g === 'object' ? g : {}, sekmeler)) if (y) l.set(y.tur + ':' + (y.ad || ''), { tur: y.tur, ad: y.ad || '' });
  return [...l.values()].slice(0, 6);
}
export function neYapti(ad, g) {
  const o = g && typeof g === 'object' ? g : {}, yol = o.file_path || o.notebook_path;
  const m = typeof yol === 'string' ? yol.split(/[\\/]/).at(-1) : o.description || o.action_summary || (ad === 'WebSearch' && o.query) || (/^(Grep|Glob)$/.test(ad) && o.pattern) || (typeof o.command === 'string' && program(o.command)) || '';
  return String(m).slice(0, 80);
}
export const yazarMi = (ad) => /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(ad);

// Dosyaya ne yapılıyor: oku, yaz veya sil. Sayılar değişen satırlardır.
export function eylem(ad, g) {
  const o = g && typeof g === 'object' ? g : {}, bol = (s) => (typeof s === 'string' && s ? s.replace(/\n$/, '').split('\n') : []);
  if (ad === 'Bash') {
    const k = typeof o.command === 'string' ? o.command.split('<<')[0] : '';
    return { ne: /(^|[;&|]\s*)(rm|trash|unlink)\s/.test(k) ? 'sil' : /\bsed\s+-i|>\s*\S*\.md\b|\btee\b/.test(k) ? 'yaz' : 'oku', arti: 0, eksi: 0 };
  }
  if (!yazarMi(ad)) return { ne: 'oku', arti: 0, eksi: 0 };
  const l = Array.isArray(o.edits) ? o.edits : typeof o.old_string === 'string' ? [o] : null;
  if (!l) return { ne: o.edit_mode === 'delete' ? 'sil' : 'yaz', arti: bol(o.content ?? o.new_source).length, eksi: 0 };
  let arti = 0, eksi = 0, yalnizSil = l.length > 0;
  for (const e of l) {
    const x = String(e?.old_string ?? ''), y = String(e?.new_string ?? ''); let b = 0, s = 0;
    while (b < x.length && b < y.length && x[b] === y[b]) b++;
    while (s < x.length - b && s < y.length - b && x[x.length - 1 - s] === y[y.length - 1 - s]) s++;
    if (y.slice(b, y.length - s).trim() || x.length <= y.length) yalnizSil = false;
    const p = bol(x), q = bol(y);
    while (p.length && q.length && p[0] === q[0]) { p.shift(); q.shift(); }
    while (p.length && q.length && p.at(-1) === q.at(-1)) { p.pop(); q.pop(); }
    arti += q.length; eksi += p.length;
  }
  return { ne: yalnizSil ? 'sil' : 'yaz', arti, eksi };
}

// Kaydın sonundaki satırlardan son hareketler
// ek(çağrı, yerler): harekete eklenecek alanlar. Verilirse hata dönen çağrılar h ile işaretlenir.
export function gecmisHareket(metin, simdi = Date.now(), sure = 864e5, sekmeler = new Map(), ek = null) {
  const out = [], cagrilar = [], hatali = new Set();
  for (const s of metin.split('\n')) {
    const sonuc = !s.includes('"tool_use"') && s.includes('"tool_result"') && (s.includes('tabId') || (ek && s.includes('"is_error":true'))); if (!sonuc && !s.includes('"tool_use"')) continue;
    let o; try { o = JSON.parse(s); } catch { continue; }
    if (o?.type === 'user' && !o.isSidechain) { for (const b of Array.isArray(o.message?.content) ? o.message.content : []) if (b?.type === 'tool_result') { if (b.is_error) hatali.add(b.tool_use_id); sekmeOgren(b.tool_use_id, b.content, sekmeler); } continue; }
    const z = Date.parse(o?.timestamp); if (o?.type !== 'assistant' || o.isSidechain || !(simdi - z < sure)) continue;
    for (const b of Array.isArray(o.message?.content) ? o.message.content : []) if (b?.type === 'tool_use') {
      sekmeBekle(b.id, b.name, sekmeler); cagrilar.push([b, z]);
    }
  }
  // Yerler en sonda bulunur: sekme listesi, onunla aynı anda istenen sayfadan sonra gelebilir
  for (const [b, z] of cagrilar) { const l = yerler(b.name, b.input, sekmeler); if (l.length) out.push({ id: b.id, z, yerler: l, ne: neYapti(b.name, b.input), yaz: yazarMi(b.name), ...ek?.(b, l), ...(hatali.has(b.id) && { h: true }) }); }
  return out;
}
