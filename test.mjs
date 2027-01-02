// Gerçek dosyalara dokunmaz: her şey geçici klasörde. Çalıştır: npm test
import test from 'node:test';
import { turIzle } from './tur.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import nodePath from 'node:path';
import path, { WINDOWS, duz, yolYap } from './yol.mjs';
import { komutCoz, copeAt, MAC } from './sistem.mjs';
import v8 from 'node:v8';
import { spawn, spawnSync } from 'node:child_process';
import { cevirici, dilBul } from './public/ceviri.js';
import { tokenTahmini, baglantilariBul, okumaYasagi, ortakKopruVarMi, ortakKopruEkle, uyumHesapla } from './cekirdek.mjs';
import { siteBul, yerler, neYapti, gecmisHareket, eylem, sekmeBekle, sekmeOgren } from './hareket.mjs';
import { guvenliKlasor } from './ses.mjs';
import { duzYazi } from './terminal.mjs';
import { arkaplanDefteri } from './arkaplan.mjs';
import { kutular, dosyaGrubu, aciklama } from './detay.mjs';
import { kurallaraBol, kuralListesi, tekrarlar, altKapsam, cevapCoz, soru } from './kurallar.mjs';
import { kullanimDefteri, ozetle, maliyet, aile, hookAdi, etki } from './kullanim.mjs';
import { calisanlar, kuruluYerler } from './araclar.mjs';
import { ARACLAR, gizle, kullanim, pencere, sinirOku, sinirDolu } from './devir.mjs';
import { geminiModelleriCoz, geminiModelSec, codexModelleriCoz } from './modeller.mjs';
import { dagit, islemCoz, kimCalisiyor, yazilanDosyalar, baslatan, claudeMu, claudeMuWin, antigravityAcikMi, antigravityDurumu } from './calisan.mjs';
import { ustDuzelt } from './win.mjs';
import { sohbetKayitDefteri } from './sohbetkayit.mjs';
import { hedefTamamMi, turIstegi, ozetCikar, etkilesimOzeti, hedefUrlBul, htmlOzetCikar, dosyaDogrula, suruDefteri } from './suru.mjs';

const T = duz(fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'defter-'))));   // native: Windows'un kısa adını da açar (RUNNER~1)
const y = (p, m) => { fs.mkdirSync(path.dirname(path.join(T, p)), { recursive: true }); fs.writeFileSync(path.join(T, p), m); return path.join(T, p); };
const oku = (p) => fs.readFileSync(path.join(T, p), 'utf8');
const A = y('kok/Ajan Bir/AGENTS.md', '# Harita\n\nKurgu: `kurallar/kurgu.md`, notlar `notlar/`.\nKopuk: `kurallar/yok.md`. Örnek: `videolar/<ad>/x.md`\n@kurallar/dil.md\n\n```\n`kurallar/kod-icinde.md`\n```\n');
const KURGU = y('kok/Ajan Bir/kurallar/kurgu.md', '# Kurgu\n\nBkz. [dil](dil.md) ve `kurallar/dil.md`.\n');
const DIL = y('kok/Ajan Bir/kurallar/dil.md', '# Dil\n');
const NOT = y('kok/Ajan Bir/notlar/bir.md', '# Not\n');
const YALNIZ = y('kok/Ajan Bir/baska/yalniz.md', '# Yalnız\n');
const ILKI = y('kok/Ajan Bir/baska/ilk.md', '# İlk\n');
y('kok/Ajan Bir/.claude/settings.local.json', '{"permissions":{"allow":["Bash(ls *)"]}}');
const STIL = y('kok/Ajan İki/STIL.md', '# Stil\n\nKısa yaz.\n');
const KAYIT = path.join('claude/projects', path.join(T, 'kok/Ajan Bir').replace(/[^a-zA-Z0-9]/g, '-'));
y(KAYIT + '/eski.jsonl', '');
const CLI = '11111111-1111-4111-8111-111111111111', KAYITLI = 'masa/h1/o1/local_a.json';
const kayit = (id, ek) => JSON.stringify({ sessionId: id, cliSessionId: CLI, title: 'Baş', cwd: path.join(T, 'kok/Ajan Bir'), lastActivityAt: 5000, isArchived: false, ...ek });
y(KAYITLI, kayit('local_a', { isStarred: true })); y('masa/h1/o1/local_b.json', kayit('local_b', { isArchived: true, cliSessionId: null })); y('masa/h2/o2/local_c.json', kayit('local_c', { lastActivityAt: 9 }));
y(KAYIT + '/' + CLI + '.jsonl', '');
const GENELK = y('claude/rules/genel.md', '# Genel\n');
const PORT = 8800 + (process.pid % 500);
const s = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, DEFTER_PORT: PORT, DEFTER_VERI: path.join(T, 'veri'), DEFTER_BIN: path.join(T, 'bin'), DEFTER_KOK: path.join(T, 'kok'), DEFTER_CLAUDE_DIR: path.join(T, 'claude'), DEFTER_MASAUSTU: path.join(T, 'masa'), DEFTER_ONBELLEK: path.join(T, 'onbellek') } });
await new Promise((ok, no) => { s.stdout.once('data', ok); s.stderr.once('data', (d) => no(new Error(String(d)))); });
// Windows, kapanmakta olan programın klasörünü bir an bırakmaz
test.after(async () => { s.kill(); for (let i = 0; ; i++) try { return fs.rmSync(T, { recursive: true, force: true }); } catch (e) { if (i > 50) throw e; await new Promise((ok) => setTimeout(ok, 100)); } });
const U = `http://127.0.0.1:${PORT}`;
const { yolIci } = await import('./yol.mjs');
const K = /name="anahtar" content="(\w+)"/.exec(await (await fetch(U)).text())[1];
const api = async (p, g, h = { 'x-anahtar': K }) => { const r = await fetch(`${U}/api/${p}`, g ? { method: 'POST', headers: h, body: JSON.stringify(g) } : { headers: h }); return { kod: r.status, j: await r.json() }; };
const hal = async (p) => (await api('durum')).j.ajanlar['Ajan Bir'][p]?.d;
const AYAR = 'kok/Ajan Bir/.claude/settings.local.json', REHBER = 'kok/Ajan Bir/.claude/rules/defter.md';

test('anahtarsız istek ve klasör dışı yol reddedilir', async () => {
  assert.equal((await api('durum', null, {})).kod, 403);
  assert.equal((await api('dosya?p=/etc/passwd')).kod, 404);
  assert.equal((await api('yeni', { alan: 'Ajan Bir', rel: '../../kacak' })).kod, 400);
  assert.equal((await fetch(U + '/..%2fserver.mjs')).status, 404);
});
test('POST API yabancı Origin isteğini reddeder', async () => {
  const r = await fetch(`${U}/api/suru-yonlendir`, {
    method: 'POST',
    headers: { 'x-anahtar': K, origin: 'https://yabanci.example', 'content-type': 'application/json' },
    body: JSON.stringify({ id: 'yok', metin: 'deneme' }),
  });
  assert.equal(r.status, 403);
});
test('duzenleyici CRLF frontmatter bloğunu kaybetmez', async () => {
  const kutular = new Map([
    ['meta[name=diller]', { content: 'en,tr' }], ['meta[name=anahtar]', { content: 'test' }],
    ['#cubuk', { setAttribute() {} }], ['#yan', { setAttribute() {} }],
  ]);
  const adlar = ['document', 'localStorage', 'navigator', 'fetch'];
  const once = Object.fromEntries(adlar.map((ad) => [ad, Object.getOwnPropertyDescriptor(globalThis, ad)]));
  const koy = (ad, value) => Object.defineProperty(globalThis, ad, { value, configurable: true, writable: true });
  koy('document', { querySelector: (s) => kutular.get(s), documentElement: {}, createElement: () => ({ setAttribute() {}, append() {}, addEventListener() {} }) });
  koy('localStorage', { getItem: () => null });
  koy('navigator', { languages: ['en'], platform: '' });
  koy('fetch', async (url) => ({ json: async () => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'public', String(url)), 'utf8')) }));
  const { bol } = await import('./public/duzenleyici.js?crlf-test');
  const metin = '---\r\nname: deneme\r\n---\r\n# Başlık\r\n\r\nİçerik\r\n';
  const bloklar = bol(metin);
  assert.ok(bloklar);
  assert.equal(bloklar[0].tur, 'on');
  assert.equal(bloklar[0].raw, '---\r\nname: deneme\r\n---\r\n');
  assert.equal(bloklar.map((x) => x.raw).join(''), metin);
  for (const ad of adlar) {
    if (once[ad]) Object.defineProperty(globalThis, ad, once[ad]);
    else delete globalThis[ad];
  }
});
test('yolIci varsa Windows yollarını büyük-küçük harf duyarsız denetler', () => {
  if (typeof yolIci !== 'function') return;
  if (WINDOWS) {
    assert.equal(yolIci('C:/Proje/Dosya.md', 'c:/proje'), true);
    assert.equal(yolIci('C:/Proje/Dosya.md', 'c:/projeler'), false);
  } else {
    assert.equal(yolIci('/tmp/Proje/Dosya.md', '/tmp/Proje'), true);
    assert.equal(yolIci('/tmp/Proje/Dosya.md', '/tmp/Projeler'), false);
  }
});
test('görünürlük doğru hesaplanır', async () => {
  assert.deepEqual(await Promise.all([A, DIL, GENELK, KURGU, NOT, YALNIZ].map(hal)), ['bastan', 'bastan', 'bastan', 'yol', 'klasor', 'habersiz']);
  const b = (await api('durum')).j.dosyalar.find((d) => d.yol === A).baglar;
  assert.deepEqual(b.filter((l) => l.kirik).map((l) => l.ref), ['kurallar/yok.md']);
  assert.ok(!b.some((l) => l.ref.includes('kod-icinde')));
});
test('code fences close only on a matching fence with no trailing text', () => {
  const cases = [
    '```md\n```not a closing fence\n@inside.md\n```\n@outside.md',
    '~~~md\n~~~~ trailing text\n@inside.md\n~~~~\n@outside.md',
    '````\n```\n@inside.md\n`````\n@outside.md',
    '~~~\r\n```\r\n@inside.md\r\n~~~\r\n@outside.md',
  ];
  for (const text of cases) {
    const refs = baglantilariBul(text);
    assert.deepEqual(refs.map((l) => l.ref), ['outside.md']);
    assert.equal(text.slice(refs[0].bas, refs[0].son), 'outside.md');
  }
  assert.deepEqual(baglantilariBul('```md\n@inside.md'), []);
});
test('token tahmini karakter sayısından hesaplanır ve dosyayla birlikte gelir', async () => {
  assert.deepEqual(['', 'abcd', 'abcde', 'şğıü', '🎬🎬🎬🎬'].map(tokenTahmini), [0, 1, 2, 1, 1]);
  const d = (await api('durum')).j.dosyalar.find((x) => x.yol === KURGU);
  assert.equal(d.token, tokenTahmini(oku('kok/Ajan Bir/kurallar/kurgu.md')));
});
test('baştan, gizli ve geri alma ayar dosyasını bozmaz', async () => {
  const once = JSON.parse(oku(AYAR));
  assert.equal((await api('gorunurluk', { alan: 'Ajan Bir', p: YALNIZ, durum: 'bastan' })).kod, 200);
  assert.equal(await hal(YALNIZ), 'bastan'); assert.match(oku(REHBER), /@\.\.\/\.\.\/baska\/yalniz\.md/);
  await api('gorunurluk', { alan: 'Ajan Bir', p: YALNIZ, durum: 'gizli' });
  assert.equal(await hal(YALNIZ), 'gizli'); assert.ok(JSON.parse(oku(AYAR)).permissions.deny.includes(okumaYasagi(YALNIZ)));
  await api('gorunurluk', { alan: 'Ajan Bir', p: YALNIZ, durum: 'gerekince' });
  assert.equal(await hal(YALNIZ), 'habersiz'); assert.deepEqual(JSON.parse(oku(AYAR)), once); assert.ok(!fs.existsSync(path.join(T, REHBER)));
  for (const p of [A, GENELK]) { await api('gorunurluk', { alan: 'Ajan Bir', p, durum: 'gerekince' }); assert.notEqual(await hal(p), 'bastan'); await api('gorunurluk', { alan: 'Ajan Bir', p, durum: 'bastan' }); assert.equal(await hal(p), 'bastan'); }
  assert.deepEqual(JSON.parse(oku(AYAR)), once);
});
test('görünürlük değişirken yerel proje kancaları korunur', async () => {
  const ham = oku(AYAR), rehber = path.join(T, REHBER);
  const eski = fs.existsSync(rehber) ? oku(REHBER) : null;
  const hooks = { UserPromptSubmit: [{ hooks: [{ type: 'command', command: 'python context.py', timeout: 20 }] }] };
  const ayar = { ...JSON.parse(ham), hooks };
  try {
    y(AYAR, JSON.stringify(ayar));
    for (const durum of ['gizli', 'bastan', 'gerekince']) {
      assert.equal((await api('gorunurluk', { alan: 'Ajan Bir', p: YALNIZ, durum })).kod, 200);
      assert.deepEqual(JSON.parse(oku(AYAR)).hooks, hooks);
    }
    assert.deepEqual(JSON.parse(oku(AYAR)), ayar);
  } finally {
    y(AYAR, ham);
    if (eski === null) fs.rmSync(rehber, { force: true }); else y(REHBER, eski);
  }
});
test('okuma sırası yazılır, değişikliği izler, kaldırılınca iz kalmaz', async () => {
  const sira = async () => (await api('durum')).j.sira['Ajan Bir'], once = await sira();
  assert.ok(!(await api('durum')).j.siraVar.length);
  await api('gorunurluk', { alan: 'Ajan Bir', p: ILKI, durum: 'bastan' });
  assert.equal((await api('sira', { alan: 'Ajan Bir', yollar: [ILKI, GENELK, KURGU] })).kod, 200);
  assert.deepEqual(await sira(), [ILKI, GENELK, ...once.filter((p) => p !== GENELK)]);
  assert.match(oku(REHBER), /^1\. `baska\/ilk\.md`$/m); assert.match(oku(REHBER), /^@\.\.\/\.\.\/baska\/ilk\.md$/m);
  const y = (await api('tasi', { p: ILKI, rel: 'baska/tek.md' })).j.yol; assert.equal((await sira())[0], y);
  await api('tasi', { p: y, rel: 'baska/ilk.md' }); assert.equal((await sira())[0], ILKI);
  await api('gorunurluk', { alan: 'Ajan Bir', p: ILKI, durum: 'gerekince' });
  assert.equal((await sira())[0], GENELK); assert.doesNotMatch(oku(REHBER), /ilk/);
  await api('sira', { alan: 'Ajan Bir', yollar: [] }); assert.deepEqual(await sira(), once); assert.ok(!fs.existsSync(path.join(T, REHBER)));
});
test('simge kaydedilir, geçersizi ve dışarıdaki yol reddedilir', async () => {
  for (const s of ['🎬', '❗️', 'ikon:yildiz:#d97757', 'data:image/png;base64,AAAA']) { assert.equal((await api('simge', { k: NOT, s })).kod, 200); assert.equal((await api('durum')).j.simgeler[NOT], s); }
  for (const s of ['<b>', 'abc', 'data:image/svg+xml;base64,AAAA', 'ikon:x:red']) assert.equal((await api('simge', { k: NOT, s })).kod, 400);
  assert.equal((await api('simge', { k: '/etc/passwd', s: '🎬' })).kod, 400);
  await api('simge', { k: NOT, s: null }); assert.deepEqual((await api('durum')).j.simgeler, {});
});
test('kayıt çakışmayı yakalar, geçmiş eski hâli tutar', async () => {
  const d = (await api('dosya?p=' + encodeURIComponent(NOT))).j;
  assert.equal((await api('dosya', { p: NOT, metin: '# Not 2\n', ozet: d.ozet })).kod, 200);
  assert.equal((await api('dosya', { p: NOT, metin: '# Ezme\n', ozet: d.ozet })).kod, 409);
  assert.equal(oku('kok/Ajan Bir/notlar/bir.md'), '# Not 2\n');
  assert.equal((await api('gecmis?p=' + encodeURIComponent(NOT))).j[0].metin, '# Not\n');
});
test('taşıma bütün göndermeleri düzeltir', async () => {
  await api('gorunurluk', { alan: 'Ajan Bir', p: KURGU, durum: 'gizli' });
  const r = await api('tasi', { p: DIL, rel: 'temel/dil.md' }); assert.equal(r.kod, 200);
  assert.equal(oku('kok/Ajan Bir/kurallar/kurgu.md'), '# Kurgu\n\nBkz. [dil](../temel/dil.md) ve `temel/dil.md`.\n');
  assert.match(oku('kok/Ajan Bir/AGENTS.md'), /^@temel\/dil\.md$/m);
  const k = (await api('tasi', { p: KURGU, rel: 'kurallar/alt/kurgu.md' })).j.yol;
  assert.match(oku('kok/Ajan Bir/kurallar/alt/kurgu.md'), /\]\(\.\.\/\.\.\/temel\/dil\.md\)/); assert.equal(await hal(k), 'gizli');
});
test('links with URL-encoded paths resolve and stay valid Markdown after a move', async () => {
  const text = '[a](my%20file.md) [b](<my file.md>) [c](100%.md)', refs = baglantilariBul(text);
  assert.deepEqual(refs.map((l) => l.ref), ['my file.md', 'my file.md', '100%.md']);
  assert.deepEqual(refs.map((l) => text.slice(l.bas, l.son)), ['my%20file.md', 'my file.md', '100%.md']);
  const add = async (rel, metin) => {
    const r = await api('yeni', { alan: 'Ajan Bir', rel }); assert.equal(r.kod, 200);
    const p = path.join(T, 'kok/Ajan Bir', rel), { ozet } = (await api('dosya?p=' + encodeURIComponent(p))).j;
    assert.equal((await api('dosya', { p, metin, ozet })).kod, 200);
    return p;
  };
  const target = await add('kodlu/yeni çizim.md', '# Hedef\n');
  const source = await add('kodlu/kaynak.md', '[a](yeni%20%C3%A7izim.md#x) [b](<yeni çizim.md>) `kodlu/yeni çizim.md`\n');
  const links = async () => (await api('durum')).j.dosyalar.find((d) => d.yol === source).baglar;
  assert.deepEqual((await links()).map((l) => [l.hedef, l.kirik]), Array(3).fill([target, false]));
  const moved = await api('tasi', { p: target, rel: 'kodlu/plan (son hâl).md' }); assert.equal(moved.kod, 200);
  assert.equal(oku('kok/Ajan Bir/kodlu/kaynak.md'), '[a](plan%20%28son%20hâl%29.md#x) [b](<plan%20%28son%20hâl%29.md>) `kodlu/plan (son hâl).md`\n');
  assert.deepEqual((await links()).map((l) => l.hedef), Array(3).fill(moved.j.yol));
  for (const p of [source, moved.j.yol]) fs.rmSync(p);
});
test('bağlama bir kez ekler', async () => {
  assert.equal((await api('bagla', { kimden: A, kime: YALNIZ })).kod, 200);
  assert.match(oku('kok/Ajan Bir/AGENTS.md'), /## Related files\n\n- `baska\/yalniz\.md`: Yalnız\n$/);
  assert.equal(await hal(YALNIZ), 'yol'); assert.equal((await api('bagla', { kimden: A, kime: YALNIZ })).kod, 409);
});
test('dışarıdan değişen dosyanın eski hâli saklanır', async () => {
  fs.writeFileSync(YALNIZ, '# Ajan yazdı\n');
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 100)); const g = (await api('gecmis?p=' + encodeURIComponent(YALNIZ))).j; if (g.length) { assert.equal(g[0].kim, 'ajan'); assert.equal(g[0].metin, '# Yalnız\n'); return; } }
  assert.fail('değişiklik görülmedi');
});

test('ortak kural iki ajana bağlanır, aslı değişince kopya yenilenir, kesilince gider', async () => {
  const dir = path.join(T, 'kok/Ajan Bir/.claude/rules/defter-ortak'), kopya = () => fs.readFileSync(path.join(dir, fs.readdirSync(dir)[0]), 'utf8');
  assert.equal((await api('gorunurluk', { alan: 'Ajan Bir', p: STIL, durum: 'bastan' })).kod, 200);
  assert.equal(await hal(STIL), 'bastan'); assert.match(kopya(), /Kısa yaz\./);
  assert.equal((await api('durum')).j.dosyalar.filter((d) => d.baslik === 'Stil').length, 1);
  const d = (await api('dosya?p=' + encodeURIComponent(STIL))).j;
  await api('dosya', { p: STIL, metin: '# Stil\n\nUzun yaz.\n', ozet: d.ozet }); assert.match(kopya(), /Uzun yaz\./);
  const yeni = (await api('tasi', { p: STIL, rel: 'kural/stil.md' })).j.yol;
  assert.equal(await hal(yeni), 'bastan'); assert.equal(fs.readdirSync(dir).length, 1); assert.match(kopya(), /kural\/stil\.md/);
  assert.equal((await api('gorunurluk', { alan: 'Ajan Bir', p: yeni, durum: 'gizli' })).kod, 200);
  assert.equal(await hal(yeni), undefined); assert.ok(!fs.existsSync(dir));
});
test('açık sohbetin okuduğu dosya canlı bildirilir, eski satırlar yok sayılır', async () => {
  const r = await fetch(`${U}/api/olay?k=${K}`), o = r.body.getReader(), c = new TextDecoder();
  const yaz = (x) => fs.appendFileSync(path.join(T, KAYIT, 'eski.jsonl'), JSON.stringify(x) + '\n');
  const simdi = new Date().toISOString(), arac = (id, input, timestamp, name = 'Read') => ({ type: 'assistant', timestamp, message: { content: [{ type: 'tool_use', id, name, input }] } });
  await new Promise((r) => setTimeout(r, 200));
  yaz(arac('eski', { file_path: A }, '2020-01-01T00:00:00Z')); yaz(arac('a1', { file_path: A }, simdi)); yaz(arac('a2', { command: 'cat baska/yalniz.md', description: 'x' }, simdi, 'Bash'));
  yaz({ type: 'user', timestamp: simdi, message: { content: [{ type: 'tool_result', tool_use_id: 'a1' }] } });
  let s = ''; const bitis = Date.now() + 5000;
  while (!s.includes('"bitir"') && Date.now() < bitis) s += c.decode((await Promise.race([o.read(), new Promise((r) => setTimeout(() => r({}), 5000))])).value || new Uint8Array());
  o.cancel();
  const l = s.split('\n').filter((x) => x.startsWith('data:')).map((x) => JSON.parse(x.slice(5))).filter((x) => x.t === 'canli');
  assert.deepEqual(l.map((x) => [x.e, x.id, x.yollar?.[0]]), [['basla', 'a1', A], ['basla', 'a2', YALNIZ], ['bitir', 'a1', undefined]]);
});
test('terminal ajanın klasöründe açılır, boyu değişir, çıkınca kapanır', async () => {
  const r = await fetch(`${U}/api/olay?k=${K}`), o = r.body.getReader(), c = new TextDecoder();
  const t = (await api('terminal', { alan: 'Ajan Bir', sutun: 100, satir: 30 })).j;
  assert.match(t.id, /^\w+$/);
  await new Promise((ok) => setTimeout(ok, 800));   // kabuk tty adını yazsın
  assert.equal((await api('terminal-boyut', { id: t.id, sutun: 120, satir: 40 })).j.var, true);
  await new Promise((ok) => setTimeout(ok, 300));
  await api('terminal-yaz', { id: t.id, s: WINDOWS ? '"$([Console]::WindowHeight) $([Console]::WindowWidth)"; $PWD.Path; exit 7\r' : 'stty size; pwd; exit 7\r' });
  let s = ''; const bitis = Date.now() + 15000;
  while (!s.includes('"son"') && Date.now() < bitis) s += c.decode((await Promise.race([o.read(), new Promise((ok) => setTimeout(() => ok({}), 15000))])).value || new Uint8Array());
  o.cancel();
  const l = s.split('\n').filter((x) => x.startsWith('data:')).map((x) => JSON.parse(x.slice(5))).filter((x) => x.t === 'terminal' && x.id === t.id);
  const cikti = l.map((x) => x.s || '').join('');
  assert.match(duzYazi(cikti), /\b40 120\b/); assert.ok(duz(duzYazi(cikti)).includes(path.join(T, 'kok/Ajan Bir')), cikti); assert.ok(!cikti.includes('\x1b]7777;'));
  assert.ok(l.some((x) => (WINDOWS ? x.son === 7 : x.son != null)));
  assert.equal((await api('terminal-yaz', { id: t.id, s: 'x' })).j.var, false);
});
test('terminal kapatılınca içinde çalışan program da kapanır', async () => {
  const p = path.join(T, 'terminal.pid'), bekle = async (f) => { for (const son = Date.now() + 15000; Date.now() < son;) { if (f()) return true; await new Promise((ok) => setTimeout(ok, 50)); } return false; };
  const t = (await api('terminal', { alan: 'Ajan Bir' })).j, betik = y('bekleyen.js', "require('fs').writeFileSync(process.argv[2],String(process.pid));setInterval(()=>{},1000)");
  await api('terminal-yaz', { id: t.id, s: `${WINDOWS ? '& ' : ''}'${process.execPath}' '${betik}' '${p}'\r` });
  assert.ok(await bekle(() => fs.existsSync(p) && fs.readFileSync(p, 'utf8'))); const pid = Number(fs.readFileSync(p, 'utf8')), acik = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
  assert.ok(acik()); assert.equal((await api('terminal-kapat', { id: t.id })).j.var, true); assert.ok(await bekle(() => !acik()));
});
test('sohbetler Claude ile aynı, iki arşiv ayrı çalışır', async () => {
  const bul = async (id) => (await api('sohbetler')).j.find((x) => x.id === id), ISARET = path.join(T, KAYIT, CLI, 'archived.json');
  const a = await bul('local_a'); assert.deepEqual([a.sabit, a.arsiv, a.alan, a.baskaHesap], [true, null, 'Ajan Bir', false]);
  assert.equal((await bul('local_b')).arsiv, 'claude'); assert.equal((await bul('local_c')).baskaHesap, true); assert.equal((await bul('eski')).terminal, true);
  const once = oku(KAYITLI);
  await api('arsiv', { id: 'local_a', nerede: 'defter' }); assert.equal((await bul('local_a')).arsiv, 'defter'); assert.ok(!fs.existsSync(ISARET));
  await api('arsiv', { id: 'local_a', nerede: 'cikar' }); assert.equal((await bul('local_a')).arsiv, null); assert.ok(!fs.existsSync(ISARET));
  await api('arsiv', { id: 'local_a', nerede: 'claude' }); assert.equal((await bul('local_a')).arsiv, 'bekliyor'); assert.equal(JSON.parse(fs.readFileSync(ISARET)).archived, true); assert.equal(oku(KAYITLI), once);
  y(KAYITLI, kayit('local_a', { archivedInTerminalAtMs: 6000 })); assert.equal((await bul('local_a')).arsiv, 'claude');
  await api('arsiv', { id: 'local_a', nerede: 'cikar' }); assert.equal(JSON.parse(fs.readFileSync(ISARET)).archived, false);
  y(KAYITLI, kayit('local_a')); assert.equal((await bul('local_a')).arsiv, null);
  assert.equal((await api('arsiv', { id: 'local_b', nerede: 'cikar' })).kod, 409); assert.equal((await api('arsiv', { id: 'yok', nerede: 'defter' })).kod, 404);
  assert.equal((await api('claude-ac', { id: '../x' })).kod, 400);
});
test('sohbet başka klasöre taşınır, geri alınır, Claude kaydı değişmez', async () => {
  const bul = async (id) => (await api('sohbetler')).j.find((x) => x.id === id), once = oku(KAYITLI);
  for (const id of ['local_a', 'eski']) {
    assert.equal((await api('sohbet-tasi', { id, alan: 'Ajan İki' })).kod, 200);
    let a = await bul(id); assert.deepEqual([a.alan, a.klasor, a.tasindi], ['Ajan İki', 'Ajan İki', 'Ajan Bir']);
    await api('sohbet-tasi', { id, alan: null }); a = await bul(id); assert.deepEqual([a.alan, a.tasindi], ['Ajan Bir', undefined]);
  }
  assert.equal(oku(KAYITLI), once);
  assert.equal((await api('sohbet-tasi', { id: 'local_a', alan: 'yok' })).kod, 400); assert.equal((await api('sohbet-tasi', { id: 'local_a', alan: 'genel' })).kod, 400);
  assert.equal((await api('sohbet-tasi', { id: 'yok', alan: 'Ajan İki' })).kod, 404);
});
test('yeni klasör açılır, sohbet oraya taşınabilir, bozuk ad reddedilir', async () => {
  fs.mkdirSync(path.join(T, 'kok/Boş')); y('kok/dosya', 'x');
  for (const ad of ['Yeni Ajan ', 'Boş']) assert.equal((await api('yeni-klasor', { ad })).kod, 200);
  assert.equal(oku('kok/Yeni Ajan/AGENTS.md'), '# Yeni Ajan\n'); assert.equal(oku('kok/Boş/AGENTS.md'), '# Boş\n');
  assert.equal((await api('sohbet-tasi', { id: 'local_a', alan: 'Yeni Ajan' })).kod, 200);
  for (const ad of ['', '../kacak', '.gizli', 'x.app', 'genel', 5]) assert.equal((await api('yeni-klasor', { ad })).kod, 400);
  for (const ad of ['yeni ajan', 'dosya']) assert.equal((await api('yeni-klasor', { ad })).kod, 409);
});
test('yeni klasör şablonla başlar, var olan AGENTS.md değişmez, bilinmeyen şablon reddedilir', async () => {
  const SABLON = path.join(import.meta.dirname, 'public/sablonlar'), dosyaOku = (x) => fs.readFileSync(path.join(SABLON, x), 'utf8').replace(/\r\n/g, '\n');
  const tr = { 'x-anahtar': K, 'x-dil': 'tr' }, govde = (x) => dosyaOku(x).split('\n').slice(1).join('\n');
  assert.deepEqual((await api('sablonlar')).j, [{ id: 'code', ad: 'Code project' }, { id: 'research', ad: 'Research' }, { id: 'writing', ad: 'Writing' }]);
  assert.equal((await api('sablonlar', null, tr)).j[0].ad, 'Kod projesi');
  assert.equal((await api('yeni-klasor', { ad: 'Kod', sablon: 'code' })).kod, 200); assert.equal(oku('kok/Kod/AGENTS.md'), '# Kod\n\n' + govde('code.en.md'));
  assert.equal((await api('yeni-klasor', { ad: 'Yazı', sablon: 'writing' }, tr)).kod, 200); assert.equal(oku('kok/Yazı/AGENTS.md'), '# Yazı\n\n' + govde('writing.tr.md'));
  assert.equal((await api('yeni-klasor', { ad: 'Şablonsuz', sablon: '' })).kod, 200); assert.equal(oku('kok/Şablonsuz/AGENTS.md'), '# Şablonsuz\n');
  y('kok/Kod/AGENTS.md', 'benim'); assert.equal((await api('yeni-klasor', { ad: 'Kod', sablon: 'research' })).kod, 409); assert.equal(oku('kok/Kod/AGENTS.md'), 'benim');
  for (const sablon of ['yok', '../../package', 'code.en', 5, ['code'], {}]) assert.equal((await api('yeni-klasor', { ad: 'Olmaz', sablon })).kod, 400);
  assert.ok(!fs.existsSync(path.join(T, 'kok/Olmaz')));
  // Bir şablon eklemek dosya eklemektir: ad satırı, İngilizcesi ve ## başlıkları olmalı
  const l = fs.readdirSync(SABLON);
  for (const x of l) {
    const [, id, k] = /^([\w-]+)\.([\w-]+)\.md$/.exec(x) || []; assert.ok(id && k in METIN, `${x}: name it <id>.<language>.md`); assert.ok(l.includes(id + '.en.md'), `${id}: needs ${id}.en.md`);
    assert.match(dosyaOku(x), /^<!-- .+ -->\n(?!\n)/, `${x}: the first line must be <!-- name -->`); assert.ok(!/^# /m.test(dosyaOku(x)), `${x}: start headings at ##`);
  }
});
test('normal sohbetler Claude\'un önbelleğinden okunur, bozuk kayıt listeyi silmez', async () => {
  const id = (n) => `${n}`.repeat(8) + '-1111-4111-8111-111111111111', sohbet = (n, ek) => ({ uuid: id(n), name: 'Sohbet ' + n, updated_at: '2026-12-01T10:00:00Z', is_starred: false, is_temporary: false, is_archived: false, project: null, ...ek });
  const ham = Buffer.concat([Buffer.from([0xff, 0x15, 0xfe]), Buffer.alloc(12), v8.serialize({ clientState: { queries: [
    { queryKey: ['chat_conversation_list', {}, 'infinite'], state: { data: { pages: [{ data: [sohbet(1), sohbet(2, { is_temporary: true })] }] } } },
    { queryKey: ['chat_conversation_list', {}], state: { data: { data: [sohbet(3, { is_starred: true, project: { name: 'Proje' } })] } } },
    { queryKey: ['current_account'], state: { data: { gizli: 'sizmasin' } } }] } })]);
  const boy = []; for (let n = ham.length; ; n = Math.floor(n / 128)) { boy.push((n % 128) | (n > 127 ? 128 : 0)); if (n < 128) break; }
  fs.mkdirSync(path.join(T, 'onbellek/1/00'), { recursive: true });
  fs.writeFileSync(path.join(T, 'onbellek/1/00/a'), Buffer.concat([Buffer.from([0xff, 0x11, 2, ...boy, 61 << 2, (ham.length - 1) & 255, (ham.length - 1) >> 8]), ham]));
  const al = async () => (await api('sohbetler')).j.filter((x) => x.chat);
  const l = await al(); assert.deepEqual(l.map((x) => [x.id, x.baslik, x.sabit, x.klasor]), [[id(1), 'Sohbet 1', false, null], [id(3), 'Sohbet 3', true, 'Proje']]); assert.ok(!JSON.stringify(l).includes('sizmasin'));
  fs.writeFileSync(path.join(T, 'onbellek/1/00/b'), Buffer.from([0xff, 0x11, 2, 5, 9, 9])); assert.equal((await al()).length, 2);
  assert.equal((await api('sohbet-tasi', { id: id(1), alan: 'Ajan İki' })).kod, 404);
});

const DILDIR = path.join(import.meta.dirname, 'public/diller');
const METIN = Object.fromEntries(fs.readdirSync(DILDIR).map((x) => [x.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DILDIR, x), 'utf8'))]));
const parcalar = (m) => [...new Set((typeof m === 'object' ? Object.values(m).join(' ') : m).match(/\{\w+\}/g) || [])].sort();
test('dil dosyaları tutarlı: İngilizce ve Türkçe tam, diğerlerinde fazladan anahtar yok', () => {
  assert.deepEqual(Object.keys(METIN.tr).sort(), Object.keys(METIN.en).sort());
  for (const [d, m] of Object.entries(METIN)) {
    assert.equal(Intl.getCanonicalLocales(d)[0], d, `${d}.json: not a language code`);
    for (const [k, v] of Object.entries(m)) {
      assert.ok(k in METIN.en, `${d}.json: unknown key ${k}`);
      assert.deepEqual(parcalar(v), parcalar(METIN.en[k]), `${d}.json: ${k} must keep the same {placeholders}`);
      if (typeof v === 'object') assert.ok(v.other, `${d}.json: ${k} needs "other"`);
    }
  }
});
test('koddaki her metin anahtarı var, kullanılmayan anahtar yok', () => {
  const kod = ['server.mjs', 'suru.mjs', 'oturum.mjs', 'ses.mjs', 'mac/main.swift', ...['public', 'public/stiller'].flatMap((k) => fs.readdirSync(path.join(import.meta.dirname, k)).filter((x) => x.endsWith('.js')).map((x) => k + '/' + x))].map((x) => fs.readFileSync(path.join(import.meta.dirname, x), 'utf8')).join('\n');
  for (const [, k] of kod.matchAll(/(?:\bcevir\(|\bhata\(\d+, )['"](\w+)['"]/g)) assert.ok(k in METIN.en, `missing in en.json: ${k}`);
  for (const x of fs.readdirSync(path.join(import.meta.dirname, 'public')).filter((f) => /\.js$/.test(f) && f !== 'dil.js')) {
    const m = fs.readFileSync(path.join(import.meta.dirname, 'public', x), 'utf8'), al = /import \{([^}]*)\} from '\.\/dil\.js'/.exec(m)?.[1] || '';
    for (const ad of ['cevir', 'LOKAL', 'DIL']) assert.ok(!new RegExp(`\\b${ad}\\b`).test(m.replace(/^import .*$/gm, '')) || new RegExp(`\\b${ad}\\b`).test(al), `${x}: ${ad} is not imported from dil.js`);
  }
  for (const k of Object.keys(METIN.en)) assert.ok(new RegExp(`['"]${k}['"]`).test(kod), `not used in the code: ${k}`);
});
test('harita stilleri: her stilin adı, css dosyası ve çizimleri tam', async () => {
  const { STILLER } = await import('./public/stiller/index.js'), kl = path.join(import.meta.dirname, 'public/stiller');
  assert.equal(new Set(STILLER.map((s) => s.id)).size, STILLER.length, 'two styles share an id');
  for (const s of STILLER) {
    assert.ok(s.ad in METIN.en, `${s.id}: "ad" must be a key in en.json`); if (!s.id) continue;
    assert.match(s.id, /^[a-z][a-z0-9-]*$/);
    const css = fs.readFileSync(path.join(kl, s.id + '.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(css.includes(`[data-stil=${s.id}]`), `${s.id}.css: rules must start with [data-stil=${s.id}]`);
    for (const p of ['class="sivi"', 'class="yuzde', '{id}']) assert.ok(s.kazan.includes(p), `${s.id}: kazan needs ${p}`);
    for (const p of ['ust', 'kagit']) assert.ok(s.gezgin.includes(`class="${p}"`), `${s.id}: gezgin needs class="${p}"`);
    assert.equal(s.dolum.length, 2); assert.ok(s.dolum[0] > s.dolum[1], `${s.id}: dolum is [empty, full], full is higher`);
    for (const x of s.susler || []) assert.ok(x.en > 0 && (x.ciz || x.gezgin), `${s.id}: a decoration needs "en" and "ciz" or "gezgin"`);
    const hepsi = [s.kazan, s.gezgin, ...(s.susler || []).map((x) => x.ciz || ''), css].join('\n');
    assert.ok(!/<script|\son\w+=|javascript:|<image|<foreignObject|url\(\s*["']?(https?:)?\/\/|@import|undefined/i.test(hepsi), `${s.id}: no scripts, no outside files, no unknown colors`);
  }
});
test('eksik metin İngilizceye düşer, sayı ve tercih sırası doğru işler', () => {
  const c = cevirici('tr', { a: 'Merhaba {ad}' }, { a: 'Hello {ad}', b: 'Only English', n: { one: '{n} file', other: '{n} files' } });
  assert.deepEqual([c('a', { ad: 'Clue' }), c('b'), c('yok')], ['Merhaba Clue', 'Only English', 'yok']);
  const e = cevirici('en', METIN.en, METIN.en); assert.deepEqual([e('fileCount', { n: 1 }), e('fileCount', { n: 2 })], ['1 file', '2 files']);
  assert.deepEqual([dilBul(['en-TR', 'tr-TR'], ['en', 'tr']), dilBul(['ja', 'tr-TR'], ['en', 'tr']), dilBul(['ja'], ['en', 'tr'])], ['en', 'tr', 'en']);
});
test('sunucu sayfanın dilinde yanıt verir, bilinmeyen dilde İngilizce', async () => {
  const de = async (d, yol = 'dosya?p=/yok') => (await api(yol, null, { 'x-anahtar': K, 'x-dil': d })).j;
  for (const [d, m] of [['tr', METIN.tr], ['en', METIN.en], ['xx', METIN.en], ['constructor', METIN.en]]) assert.equal((await de(d)).hata, m.errFileMoved);
  assert.equal((await de('tr', 'durum')).alanlar.find((a) => a.id === 'genel').ad, METIN.tr.allAgents);
});
test('başka dilde yazılmış bağlantı bölümü tanınır', async () => {
  const a = y('kok/Ajan Bir/baska/eski-dil.md', '# Eski\n\n## İlgili dosyalar\n\n- `baska/x.md`: X\n'); await new Promise((r) => setTimeout(r, 900));
  assert.equal((await api('bagla', { kimden: a, kime: NOT })).kod, 200);
  const m = fs.readFileSync(a, 'utf8'); assert.ok(!m.includes('## Related files'), m); assert.match(m, /baska\/x\.md`: X\n- `/);
});
test('satır sınırı Türkçe ve İngilizce tabloda okunur', async () => {
  y('kok/Ajan Bir/baska/uzun.md', '# Uzun\n\na\nb\n'); y('kok/Ajan Bir/baska/kisa.md', '# Kısa\n\na\nb\n');
  y('kok/Ajan Bir/baska/sinir.md', '| File | Job | Limit |\n|---|---|---|\n| `uzun.md` | x | 2 lines |\n| `kisa.md` | x | 3 satır |\n'); await new Promise((r) => setTimeout(r, 900));
  assert.deepEqual((await api('durum')).j.sinirlar.map((s) => [path.basename(s.yol), s.sinir]).sort(), [['kisa.md', 3], ['uzun.md', 2]]);
});
test('skill, hook ve MCP listelenir, gizli değerler sayfaya gitmez', async () => {
  const A1 = path.join(T, 'kok/Ajan Bir'), G = 'GIZLI-DEGER';
  y('kok/Ajan Bir/.claude/skills/yayin/SKILL.md', '# Yayın\n'); y('claude/skills/ozetle/SKILL.md', '# Özetle\n'); y('claude/skills/bos/not.txt', '');
  y('kok/Ajan Bir/.claude/settings.json', JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: `curl -H ${G}` }, { type: 'command', command: 'x' }] }] } }));
  y('claude/settings.json', JSON.stringify({ env: { K: G }, hooks: { Stop: [{ hooks: [{ type: 'command', command: G }] }] } }));
  y('kok/Ajan Bir/.mcp.json', JSON.stringify({ mcpServers: { depo: { command: 'npx', args: [G], env: { TOKEN: G } } } }));
  y('claude/.claude.json', JSON.stringify({ mcpServers: { takvim: { type: 'streamable-http', url: `https://x/?k=${G}`, headers: { a: G } }, tuhaf: { type: G } }, projects: { [A1]: { mcpServers: { benim: { type: 'sse', url: G } } } } }));
  const r = await api('araclar?a=' + encodeURIComponent('Ajan Bir'));
  assert.deepEqual(r.j, {
    skill: [{ ad: 'yayin', yer: 'proje' }, { ad: 'ozetle', yer: 'genel' }],
    hook: [{ ad: 'PreToolUse', ek: 'Bash', yer: 'proje', adet: 2 }, { ad: 'Stop', ek: '', yer: 'genel', adet: 1 }],
    mcp: [{ ad: 'depo', ek: 'stdio', yer: 'proje' }, { ad: 'benim', ek: 'sse', yer: 'yerel' }, { ad: 'takvim', ek: 'http', yer: 'genel' }, { ad: 'tuhaf', ek: '', yer: 'genel' }],
  });
  y('kok/Ajan Bir/.mcp.json', '{bozuk'); assert.equal((await api('araclar?a=' + encodeURIComponent('Ajan Bir'))).j.mcp.length, 3);
  assert.equal((await api('araclar?a=yok')).kod, 400);
});

// ---------- devir: gerçek Claude, Codex ve Gemini yerine sahte komutlar ----------
// Windows'ta npm'in yazdığı gibi: çalışan betik ve onu gösteren .cmd
const komutYaz = (ad, govde) => { if (WINDOWS) y(`bin/${ad}.cmd`, `@ECHO off\r\n"%_prog%"  "%dp0%\\${ad}.js" %*\r\n`); fs.chmodSync(y('bin/' + ad + (WINDOWS ? '.js' : ''), `#!/usr/bin/env node\nconst fs=require('fs'),T=${JSON.stringify(T)},m=fs.readFileSync(0,'utf8'),yaz=(o)=>process.stdout.write(JSON.stringify(o)+'\\n');fs.writeFileSync(T+'/${ad}.girdi',m);fs.writeFileSync(T+'/${ad}.arg',JSON.stringify(process.argv.slice(2)));\n${govde}`), 0o755); };
const DEVIRID = '22222222-2222-4222-8222-222222222222', KOD = '33333333-3333-4333-8333-333333333333';
const sohbetEt = async (g) => (await (await fetch(U + '/api/sohbet', { method: 'POST', headers: { 'x-anahtar': K }, body: JSON.stringify({ alan: 'Ajan Bir', ...g }) })).text()).trim().split('\n').map((x) => JSON.parse(x));
const satir = (o) => JSON.stringify(o) + '\n';
function devirKur(oran) {
  y(`${KAYIT}/${DEVIRID}.jsonl`, satir({ type: 'user', message: { role: 'user', content: 'Eski istek' } }) + satir({ type: 'user', isCompactSummary: true, message: { content: 'OZET-BURADA' } })
    + satir({ type: 'user', message: { content: 'Giriş sayfasını yap, api_' + 'key=' + 'cok-gizli-deger-123' } }) + satir({ type: 'user', isMeta: true, message: { content: 'META-METIN' } })
    + satir({ type: 'assistant', message: { model: 'claude-opus-5-6', content: [{ type: 'text', text: 'Başladım.' }, { type: 'tool_use', name: 'Edit', id: 'x', input: { file_path: path.join(T, 'kok/Ajan Bir/giris.js') } }], usage: { input_tokens: 10, cache_read_input_tokens: 249990, output_tokens: 0 } } }));
  komutYaz('codex', `yaz({type:'thread.started',thread_id:'${KOD}'});yaz({type:'item.started',item:{id:'i0',type:'command_execution',command:'cat kurallar/kurgu.md'}});yaz({type:'item.completed',item:{id:'i0',type:'command_execution'}});yaz({type:'item.completed',item:{id:'i1',type:'agent_message',text:'Devraldım'}});yaz({type:'turn.completed'});`);
  komutYaz('claude', `yaz({type:'system',subtype:'init',session_id:'${DEVIRID}',model:'claude-opus-5-6'});yaz({type:'rate_limit_event',rate_limit_info:{status:'allowed_warning',unifiedWindows:{five_hour:{utilization:${oran},resetsAt:4e9},seven_day:{utilization:.5,resetsAt:4e9}}}});
yaz({type:'assistant',message:{content:[{type:'tool_use',name:'Read',input:{file_path:'a'}}]}});yaz({type:'user',message:{content:[{type:'tool_result'}]}});setTimeout(()=>{yaz({type:'result',is_error:false});},1500);`);
}
test('devir: sohbet ve baştan okunan dosyalar gider, gizli dosya ve anahtar gitmez', async () => {
  devirKur(.2); await api('gorunurluk', { alan: 'Ajan Bir', p: KURGU, durum: 'gizli' });
  const b = (await api(`baglam?tam=1&a=${encodeURIComponent('Ajan Bir')}&o=${DEVIRID}`)).j;
  assert.deepEqual([b.baglam.token, b.baglam.pencere], [250000, 1e6]); assert.ok(b.konusma > 0); assert.ok(b.dosyalar.some((x) => x.yol === A)); assert.ok(!b.dosyalar.some((x) => x.yol === KURGU));
  const o = await sohbetEt({ devir: 'codex', kaynak: DEVIRID, dosyalar: [A], mod: 'duzenle' }), m = oku('codex.girdi');
  assert.deepEqual(o.filter((x) => ['devir', 'oturum', 'metin', 'son'].includes(x.t)).map((x) => [x.t, x.motor ?? x.oturum ?? x.s ?? x.hata]), [['devir', 'codex'], ['oturum', KOD], ['metin', 'Devraldım'], ['son', null]]);
  for (const x of ['# Harita', 'OZET-BURADA', 'Giriş sayfasını yap', 'Başladım.', 'giris.js', 'Continue the job']) assert.ok(m.includes(x), x);
  for (const x of ['cok-gizli-deger', 'META-METIN', 'Eski istek', '# Kurgu', '# Dil']) assert.ok(!m.includes(x), x);
  assert.match(m, /Do not open them:\n- .*kurgu\.md/); assert.ok(JSON.parse(oku('codex.arg')).includes('workspace-write'));
  await sohbetEt({ motor: 'codex', oturum: KOD, mesaj: 'Devam' }); const r = JSON.parse(oku('codex.arg'));
  assert.deepEqual([oku('codex.girdi'), r.slice(-3), r.includes('read-only')], ['Devam', ['resume', KOD, '-'], true]);
  assert.equal((await api('sohbet', { alan: 'Ajan Bir', devir: 'gemini' })).kod, 400); assert.equal((await api('sohbet', { alan: 'Ajan Bir', devir: 'constructor' })).kod, 400);
  await api('gorunurluk', { alan: 'Ajan Bir', p: KURGU, durum: 'gerekince' });
});
// Sahte Claude: terminalde ve ekransız modda gerçek Claude Code'un verdiği yanıtları verir
const claudeYaz = (govde) => { if (WINDOWS) y('bin/claude.cmd', '@ECHO off\r\n"%_prog%"  "%dp0%\\claude.js" %*\r\n'); fs.chmodSync(y('bin/claude' + (WINDOWS ? '.js' : ''), `#!/usr/bin/env node\nconst fs=require('fs'),T=${JSON.stringify(T)},arg=process.argv.slice(2);\n${govde}`), 0o755); };
const komutOlayi = (id, command = 'npm test', name = 'Bash') => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input: { command } }] } });
const sonuc = (id, hata = true, content = '') => ({
  type: 'user',
  message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: hata, content }] },
});

test('aynı komutun üçüncü hatasında tek uyarı gelir, komut ve çıktı uyarıya girmez', async () => {
  const olaylar = [{ type: 'system', subtype: 'init', model: 'claude-sonnet-4', session_id: CLI }];
  for (const id of ['a', 'b', 'c', 'd']) olaylar.push(komutOlayi(id, 'echo SAMPLE_VALUE'), sonuc(id, true, 'SAMPLE_OUTPUT'));
  olaylar.push({ type: 'result', is_error: false });
  claudeYaz('for (const o of ' + JSON.stringify(olaylar) + ') console.log(JSON.stringify(o));');
  const akis = await sohbetEt({ mesaj: 'test', model: 'opus' });
  assert.deepEqual(akis.filter(x => x.t === 'uyari'), [
    { t: 'uyari', neden: 'model', once: 'opus', sonra: 'claude-sonnet-4', kaynak: 'secim', yeniKaynak: 'oturum' },
    { t: 'uyari', neden: 'tekrar' },
  ]);
  assert.doesNotMatch(JSON.stringify(akis), /SAMPLE_VALUE|SAMPLE_OUTPUT/);
});

test('boş, uzun, paralel veya yinelenen kayıtlar yanlış döngü uyarısı vermez', () => {
  const uyarilar = [], izle = turIzle(null, x => uyarilar.push(x));
  izle({});
  for (let i = 0; i < 90; i++) {
    izle(komutOlayi(String(i)));
    izle(sonuc(String(i), i % 3 !== 2));
  }
  for (const id of ['a', 'b', 'c']) izle(komutOlayi(id));
  for (const id of ['a', 'b', 'c']) izle(sonuc(id));
  for (const id of ['d', 'd', 'd', 'e', 'f']) {
    izle(komutOlayi(id, id === 'f' ? 'npm run build' : 'npm test'));
    izle(sonuc(id));
  }
  assert.deepEqual(uyarilar, []);
});

test('araya giren düzenleme sayacı sıfırlar, PowerShell de izlenir', () => {
  const uyarilar = [], izle = turIzle(null, x => uyarilar.push(x));
  for (const id of ['a', 'b', 'edit', 'c', 'd']) {
    izle(komutOlayi(id, 'npm test', id === 'edit' ? 'Edit' : 'PowerShell'));
    izle(sonuc(id, id !== 'edit'));
  }
  assert.deepEqual(uyarilar, []);
  izle(komutOlayi('e', 'npm test', 'PowerShell'));
  izle(sonuc('e'));
  assert.deepEqual(uyarilar, [{ t: 'uyari', neden: 'tekrar' }]);
});

test('Clue içinde reddedilen komut hata dizisini keser, sonraki hatalar yine sayılır', () => {
  const uyarilar = [], izle = turIzle(null, x => uyarilar.push(x));
  for (const id of ['a', 'b', 'ret', 'c', 'd', 'e']) {
    izle(komutOlayi(id));
    if (id === 'ret') izle.izinReddedildi();
    izle(sonuc(id));
    assert.equal(uyarilar.length, id === 'e' ? 1 : 0);
  }
});

test('kısa model adının sürüme açılması ve varsayılan seçim uyarı üretmez', () => {
  for (const secim of ['default', 'fable', null]) {
    const izle = turIzle(secim, () => assert.fail('beklenmeyen model uyarısı'));
    izle({ type: 'system', subtype: 'init', model: 'claude-fable-5-2' });
    izle({ type: 'assistant', message: { model: 'claude-fable-5-2@20260101' } });
  }
});

test('opusplan model geçişi beklenir, komut hataları yine izlenir', () => {
  for (const secim of ['opusplan', 'default']) {
    const uyarilar = [], izle = turIzle(secim, x => uyarilar.push(x));
    izle({ type: 'system', subtype: 'init', model: secim === 'default' ? 'opusplan' : 'claude-opus-4' });
    for (const model of ['claude-opus-4', 'claude-sonnet-4']) {
      izle({ type: 'assistant', message: { model, content: [] } });
    }
    for (const id of ['a', 'b', 'c']) {
      izle(komutOlayi(id));
      izle(sonuc(id));
    }
    assert.deepEqual(uyarilar, [{ t: 'uyari', neden: 'tekrar' }]);
  }
});

test('sağlayıcının bölge ve tarih ekleri aynı model için uyarı üretmez', () => {
  const izle = turIzle('claude-opus-4', () => assert.fail('beklenmeyen model uyarısı'));
  for (const model of ['anthropic.claude-opus-4-20250514-v1:0', 'us.anthropic.claude-opus-4-20250514-v1:0']) {
    izle({ type: 'assistant', message: { model, content: [] } });
  }
});

test('model takma adı ve alt ajan atlanır, ana yanıttaki model değişimi gösterilir', () => {
  const uyarilar = [], izle = turIzle('opus', x => uyarilar.push(x));
  const cevap = (model) => ({ type: 'assistant', message: { model, content: [] } });
  izle({ type: 'system', subtype: 'init', model: 'claude-opus-4[1m]' });
  izle(cevap('claude-opus-4-20260101'));
  izle({ ...cevap('claude-haiku-4'), parent_tool_use_id: 'alt' });
  izle(cevap('<synthetic>'));
  izle(cevap('claude-sonnet-4'));
  izle(cevap('claude-sonnet-4'));
  izle(cevap('claude-opus-4'));
  assert.deepEqual(uyarilar, [{ t: 'uyari', neden: 'model', once: 'claude-opus-4-20260101', sonra: 'claude-sonnet-4', kaynak: 'yanit', yeniKaynak: 'yanit' }]);
});

test('model listesi, sürüm ve seviyeler Claude Code\'dan gelir, seçim komuta gider', async () => {
  claudeYaz(`require('readline').createInterface({input:process.stdin}).on('line',(l)=>{const o=JSON.parse(l),y=(r)=>console.log(JSON.stringify({type:'control_response',response:{subtype:'success',request_id:o.request_id,response:r}}));
    if(o.request.subtype==='initialize')y({account:{email:'gizli'},models:[{value:'default',resolvedModel:'claude-opus-5-5',displayName:'Default'},{value:'opus',resolvedModel:'claude-opus-5-5',displayName:'Opus 5.5',supportedEffortLevels:['low','high','uydurma']},{value:'--kotu',displayName:'x'},{value:'claude-haiku-4-5',displayName:'Haiku 4.5'}]});
    else y({applied:{model:'claude-opus-5-5',effort:'high'}});});`);
  const r = (await api('modeller')).j;
  assert.deepEqual(r.modeller, [{ id: 'opus', cozum: 'claude-opus-5-5', ad: 'Opus 5.5', seviye: ['low', 'high'] }, { id: 'claude-haiku-4-5', cozum: 'claude-haiku-4-5', ad: 'Haiku 4.5', seviye: [] }]);
  assert.deepEqual(r.varsayilan, { model: 'claude-opus-5-5', seviye: 'high' }); assert.ok(!JSON.stringify(r).includes('gizli'));
  devirKur(.1); const arg = async (g) => { await sohbetEt({ mesaj: 'x', ...g }); return JSON.parse(oku('claude.arg')); };
  const a = await arg({ model: 'claude-opus-5-6', seviye: 'xhigh' }); assert.equal(a[a.indexOf('--model') + 1], 'claude-opus-5-6'); assert.equal(a[a.indexOf('--effort') + 1], 'xhigh');
  const b = await arg({ model: '--dangerously-skip-permissions', seviye: 'yok' }); assert.ok(!b.includes('--model') && !b.includes('--effort') && !b.includes('--dangerously-skip-permissions'));
});
test('sesle yazma Claude\'un kendi ses özelliğini açar, yazı modele gitmeden döner', async () => {
  const sahte = (mesaj) => claudeYaz(`fs.writeFileSync(T+'/ses.arg',JSON.stringify({arg,cwd:process.cwd()}));const ayar=JSON.parse(arg[arg.indexOf('--settings')+1]);process.stdin.setRawMode(true);
    let kayit=false;process.stdout.write('\\x1b[2m❯ \\x1b[0m\\r\\nhold space\\x1b[1Cto speak');process.stdin.on('data',(d)=>{for(const c of String(d)){if(c===' '&&!kayit){kayit=true;process.stdout.write(${JSON.stringify(mesaj || '\r\n● REC · tap to send')});}else if(c===' '||c==='\\r'){
    const k=ayar.hooks.UserPromptSubmit[0].hooks[0];require('child_process').spawnSync(...(k.args?[k.command,k.args]:['/bin/sh',['-c',k.command]]),{input:JSON.stringify({prompt:'uçurtma dosyasını düzelt'})});}}});`);
  sahte(); const r = await api('ses-basla', { alan: 'Ajan Bir', dil: 'tr' }); assert.equal(r.kod, 200, JSON.stringify(r.j));
  const g = JSON.parse(oku('ses.arg')), ayar = JSON.parse(g.arg[g.arg.indexOf('--settings') + 1]);
  assert.deepEqual([ayar.language, ayar.voice, g.arg[g.arg.indexOf('--tools') + 1]], ['tr', { enabled: true, mode: 'tap' }, '']);
  assert.deepEqual((await api('ses-bitir', { id: r.j.id })).j, { metin: 'uçurtma dosyasını düzelt' });
  assert.equal((await api('ses-bitir', { id: r.j.id })).kod, 400); assert.ok(!fs.existsSync(path.join(os.tmpdir(), r.j.id)));
  sahte('\r\nMicrophone access is denied'); assert.match((await api('ses-basla', { alan: 'Ajan Bir', dil: 'tr' })).j.hata, /microphone could not be used/);
  claudeYaz("process.stdout.write('Yes, I trust this folder');setInterval(()=>{},1e3);"); assert.match((await api('ses-basla', {})).j.hata, /has not been used in this folder/);
  claudeYaz("process.stdout.write('Choose the text style that looks best with your terminal');setInterval(()=>{},1e3);"); assert.match((await api('ses-basla', {})).j.hata, /run claude once/);   // Claude yalnız uygulamada kullanılmış, komutun ilk kurulumu yapılmamış
});
test('sesle yazma yalnız kişinin Claude\'da onayladığı klasörde açılır', () => {
  const j = y('guven.json', JSON.stringify({ projects: { [T]: { hasTrustDialogAccepted: true }, '/yok': { hasTrustDialogAccepted: true }, [path.join(T, 'kok')]: {} } }));
  assert.deepEqual([guvenliKlasor(j, path.join(T, 'kok/Ajan Bir')), guvenliKlasor(j, '/baska'), guvenliKlasor(path.join(T, 'yok.json'), '/baska')], [path.join(T, 'kok/Ajan Bir'), T, '/baska']);
  if (WINDOWS) assert.equal(guvenliKlasor(y('guven2.json', JSON.stringify({ projects: { [T.replace(/\//g, '\\')]: { hasTrustDialogAccepted: true } } })), path.join(T, 'kok')), path.join(T, 'kok'));   // Claude Code klasörü ters bölüyle de yazabiliyor
  if (WINDOWS) assert.equal(guvenliKlasor(path.join(T, 'guven2.json'), 'C:/baska'), T);
});
test('eylem: okuma, yazma ve silme ayrılır, değişen satırlar sayılır', () => {
  const e = (ad, g) => { const x = eylem(ad, g); return `${x.ne} ${x.arti} ${x.eksi}`; };
  assert.deepEqual([e('Read', {}), e('Write', { content: 'a\nb\n' }), e('Edit', { old_string: 'a\nb\nc', new_string: 'a\nc' }), e('Edit', { old_string: 'a\nc', new_string: 'a\nb\nd\nc' }), e('Edit', { old_string: 'uzun bir söz', new_string: 'uzun söz' }), e('Edit', { old_string: 'eski uzun cümle', new_string: 'yeni' })],
    ['oku 0 0', 'yaz 2 0', 'sil 0 1', 'yaz 2 0', 'sil 1 1', 'yaz 1 1']);
  assert.deepEqual([e('Bash', { command: 'cd x && rm notlar.md' }), e('Bash', { command: 'echo a >> notlar.md' }), e('Bash', { command: 'cat notlar.md 2>/dev/null' }), e('Bash', { command: 'npm run format notlar.md' }), e('MultiEdit', { edits: [{ old_string: 'a\n', new_string: '' }, { old_string: 'b', new_string: 'c' }] }), e('Edit', null)],
    ['sil 0 0', 'yaz 0 0', 'oku 0 0', 'oku 0 0', 'yaz 1 2', 'yaz 0 0']);
});
test('yeni dal: Claude ayrı kopyada başlar, sonraki mesaj aynı kopyada sürer', async () => {
  const kok = path.join(T, 'kok/Ajan Bir'), arg = () => JSON.parse(oku('claude.arg')); devirKur(.1);
  assert.equal((await api('dal?a=Ajan%20Bir')).j.dal, null);
  assert.equal((await api('sohbet', { alan: 'Ajan Bir', mesaj: 'x', yer: 'dal' })).kod, 400);
  y('kok/Ajan Bir/.git/HEAD', 'ref: refs/heads/ozellik/deneme\n');
  try {
    assert.equal((await api('dal?a=Ajan%20Bir')).j.dal, 'ozellik/deneme');
    const o = await sohbetEt({ mesaj: 'x', yer: 'dal' }), d = o.find((x) => x.t === 'dal'); assert.match(d.ad, /^clue-[0-9a-f]{8}$/); assert.equal(arg()[arg().indexOf('--worktree') + 1], d.ad);
    assert.equal((await api('sohbet', { alan: 'Ajan Bir', mesaj: 'x', yer: 'dal', dal: d.ad })).kod, 400);   // kopya yok
    assert.equal((await api('sohbet', { alan: 'Ajan Bir', mesaj: 'x', yer: 'dal', dal: '../../..' })).kod, 400);
    fs.mkdirSync(path.join(kok, '.claude/worktrees', d.ad), { recursive: true });
    y(`kok/Ajan Bir/.claude/worktrees/${d.ad}/kopya.md`, '# Kopya\n');
    await sohbetEt({ mesaj: 'x', yer: 'dal', dal: d.ad, oturum: DEVIRID, ekler: [NOT] }); assert.equal(oku('claude.girdi'), '[Attached files, read them: notlar/bir.md]\n\nx');
    await new Promise((ok) => setTimeout(ok, 600)); assert.ok(!(await api('durum')).j.dosyalar.some((x) => x.yol.includes('worktrees'))); assert.ok(!arg().includes('--worktree') && arg().includes('--resume'));
  } finally { fs.rmSync(path.join(kok, '.git'), { recursive: true }); fs.rmSync(path.join(kok, '.claude/worktrees'), { recursive: true, force: true }); }
});
test('eklenen dosyalar mesajın başında gider, bilinmeyen yol gitmez', async () => {
  devirKur(.1); await sohbetEt({ mesaj: 'bak', ekler: [NOT, '/etc/passwd'] }); const m = oku('claude.girdi');
  assert.equal(m, `[Attached files, read them: ${NOT}]\n\nbak`);
});
test('görsel: Clue klasörüne kaydedilir, Claude\'a yolu gider, başka dosya görsel sayılmaz', async () => {
  devirKur(.1); const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const { kod, j } = await api('gorsel', { veri: png }), dizin = path.join(T, 'veri/gorseller'); assert.equal(kod, 200); assert.match(j.id, /^[0-9a-f-]{36}\.png$/); assert.ok(fs.existsSync(path.join(dizin, j.id)));
  for (const veri of ['data:image/png;base64,' + Buffer.from('<svg/>').toString('base64'), '', null]) assert.equal((await api('gorsel', { veri })).kod, 400);
  await sohbetEt({ mesaj: '', gorseller: [j.id, '../devir.json', 5] }); const arg = JSON.parse(oku('claude.arg'));
  assert.equal(oku('claude.girdi'), `[Attached files, read them: ${path.join(dizin, j.id)}]\n\n`); assert.equal(arg[arg.indexOf('--add-dir') + 1], dizin);
  assert.equal((await api('sohbet', { alan: 'Ajan Bir', mesaj: '', gorseller: ['../devir.json'] })).kod, 400);
  assert.equal((await api('sohbet', { alan: 'Ajan Bir', mesaj: 'x', motor: 'codex', gorseller: [j.id] })).kod, 400);
  await sohbetEt({ mesaj: 'x' }); assert.ok(!JSON.parse(oku('claude.arg')).includes('--add-dir'));
});
test('güncelle: sunucu aynı adreste yeniden başlar, ana süreç kapanınca o da kapanır', async () => {
  assert.equal(typeof (await api('surum')).j.yeni, 'boolean');
  if (WINDOWS) return;
  const port = PORT + 600, adres = `http://127.0.0.1:${port}`, bekle = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const p = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, stdio: 'ignore', env: { ...process.env, DEFTER_PORT: port, DEFTER_VERI: path.join(T, 'veri3'), DEFTER_BIN: path.join(T, 'bin'), DEFTER_KOK: path.join(T, 'kok'), DEFTER_CLAUDE_DIR: path.join(T, 'claude'), DEFTER_MASAUSTU: path.join(T, 'yok1'), DEFTER_ONBELLEK: path.join(T, 'yok2') } });
  const anahtar = async () => { try { return /name="anahtar" content="(\w+)"/.exec(await (await fetch(adres)).text())[1]; } catch { return null; } };
  const yeni = async (eski) => { for (let i = 0; i < 150; i++) { const k = await anahtar(); if (k && k !== eski) return k; await bekle(100); } throw new Error('server did not come back'); };
  try {
    let k = await yeni(null);
    for (let i = 0; i < 2; i++) { const r = await fetch(adres + '/api/guncelle', { method: 'POST', headers: { 'x-anahtar': k }, body: '{}' }); assert.equal(r.status, 200, await r.text()); k = await yeni(k); }   // ikincisinde alttaki süreç yenilenir
    assert.equal(p.exitCode, null);
  } finally { p.kill(); }
  for (let i = 0; i < 50 && await anahtar(); i++) await bekle(100);
  assert.equal(await anahtar(), null);
});
test('kısa mod: talimat yalnız açıkken gider, çıktı token sayısı döner', async () => {
  komutYaz('claude', `yaz({type:'result',is_error:false,usage:{output_tokens:42}});`);
  const dene = async (g) => { const o = await sohbetEt({ mesaj: 'x', ...g }), a = JSON.parse(oku('claude.arg')); return [a[a.indexOf('--append-system-prompt') + 1].includes('Short answer mode is on'), o.at(-1).token]; };
  assert.deepEqual([await dene({ kisa: true }), await dene({ kisa: false }), await dene({})], [[true, 42], [false, 42], [false, 42]]);
});
test('düzenleme modunda komut kişiye sorulur, yanıt Claude\'a gider, okuma modunda terminal yok', async () => {
  claudeYaz(`fs.writeFileSync(T+'/claude.arg',JSON.stringify(arg));const yaz=(o)=>process.stdout.write(JSON.stringify(o)+'\\n');let n=0;
require('readline').createInterface({input:process.stdin}).on('line',(l)=>{const o=JSON.parse(l);
if(o.type==='user'){fs.writeFileSync(T+'/claude.girdi',o.message.content);for(const c of ['git status','rm -rf x'])yaz({type:'control_request',request_id:'r'+(++n),request:{subtype:'can_use_tool',tool_name:'Bash',input:{command:c,description:'Neden'}}});}
else if(o.type==='control_response'){fs.writeFileSync(T+'/claude.izin'+o.response.request_id,JSON.stringify(o.response.response));if(fs.existsSync(T+'/claude.izinr1')&&fs.existsSync(T+'/claude.izinr2'))yaz({type:'result',is_error:false});}}).on('close',()=>process.exit(0));`);
  const r = await fetch(U + '/api/sohbet', { method: 'POST', headers: { 'x-anahtar': K }, body: JSON.stringify({ alan: 'Ajan Bir', mesaj: 'durum', mod: 'duzenle' }) });
  const o = r.body.getReader(), c = new TextDecoder(), l = []; let ham = '', id;
  for (;;) {
    const { done, value } = await o.read(); if (done) break;
    ham += c.decode(value, { stream: true }); const s = ham.split('\n'); ham = s.pop();
    for (const x of s.filter(Boolean).map(JSON.parse)) {
      l.push(x); if (x.t === 'id') id = x.id;
      if (x.t === 'izin') { assert.equal((await api('izin', { id, no: 'yok', evet: true })).kod, 200); await api('izin', { id, no: x.no, evet: x.komut === 'git status' }); }
    }
  }
  assert.deepEqual(l.filter((x) => x.t === 'izin').map((x) => [x.ad, x.komut, x.not]), [['Bash', 'git status', 'Neden'], ['Bash', 'rm -rf x', 'Neden']]);
  assert.deepEqual(JSON.parse(oku('claude.izinr1')), { behavior: 'allow', updatedInput: { command: 'git status', description: 'Neden' } });
  assert.equal(JSON.parse(oku('claude.izinr2')).behavior, 'deny');
  const a = JSON.parse(oku('claude.arg'));
  assert.equal(oku('claude.girdi'), 'durum'); assert.equal(l.at(-1).hata, null);
  assert.ok(a[a.indexOf('--tools') + 1].split(',').includes('Bash')); assert.equal(a[a.indexOf('--permission-prompt-tool') + 1], 'stdio'); assert.equal(a[a.indexOf('--permission-prompts') + 1], 'host');
  komutYaz('claude', `yaz({type:'result',is_error:false});`); await sohbetEt({ mesaj: 'x' }); const b = JSON.parse(oku('claude.arg'));
  assert.ok(!b[b.indexOf('--tools') + 1].includes('Bash') && !b.includes('--permission-prompt-tool')); assert.equal(b[b.indexOf('--permission-prompts') + 1], 'none');
});
test('bulut: yeni bulut sohbeti ajanın klasöründen açılır, mesaj komut sayılmaz', async () => {
  const mesaj = '"; touch kotu; echo "$(id) düzelt', son = async () => { const o = await sohbetEt({ mesaj, yer: 'bulut' }); return [o.filter((x) => x.t === 'metin').map((x) => x.s).join(''), o.at(-1).hata]; };
  claudeYaz("fs.writeFileSync(T+'/bulut.arg',JSON.stringify([arg,process.cwd()]));console.log('Created cloud session\\r\\nView: https://claude.ai/code/session_01AbC?m=0');");
  assert.deepEqual(await son(), ['The cloud session is running. [Open it in Claude](https://claude.ai/code/session_01AbC)', null]);
  assert.deepEqual(JSON.parse(oku('bulut.arg')), [['--cloud=' + mesaj], fs.realpathSync(path.join(T, 'kok/Ajan Bir'))]); assert.ok(!fs.existsSync(path.join(T, 'kok/Ajan Bir/kotu')));
  claudeYaz("console.log('Not a git repository');process.exit(1);"); assert.match((await son())[1], /did not start\. Not a git repository/);
});
test('Gemini: Antigravity önce gelir, Gemini CLI giriş hatasında ne yapılacağı yazar', async () => {
  const dene = async () => { const o = await sohbetEt({ devir: 'gemini', dosyalar: [A], mesaj: 'Sür' }); return [o.filter((x) => x.t === 'metin').map((x) => x.s).join(''), o.at(-1).hata]; };
  const cik = (kod, s) => komutYaz('gemini', `if(process.env.NO_BROWSER!=='true')process.exit(9);console.error(${JSON.stringify(s)});process.exit(${kod});`);
  cik(41, 'Please set an Auth method'); assert.match((await dene())[1], /not signed in/);
  cik(1, 'This client is no longer supported for individuals. Please migrate to the Antigravity suite.\n\nIf you are using an Enterprise account, see the docs'); assert.match((await dene())[1], /Install Antigravity/);
  cik(1, 'Başka hata'); assert.match((await dene())[1], /stopped \(1\)\. Başka hata/);
  komutYaz('agy', `yaz({event:'init',conversation_id:'${KOD}',init:{model:'a'}});yaz({event:'step_update',step_update:{conversation_id:'${KOD}',step_index:1,step_type:'agent_response',text_delta:'AGY'}});yaz({event:'result',result:{status:'SUCCESS'}});`);
  assert.deepEqual(await dene(), ['AGY', null]);
  for (const x of ['gemini', 'agy'].flatMap((x) => [x, x + '.js', x + '.cmd'])) fs.rmSync(path.join(T, 'bin', x), { force: true });
});
test('Gemini paneli: modeller ve seviyeler ayrılır, doğrudan sohbet, kısa mod ve görsel çalışır', async () => {
  const c = geminiModelleriCoz('Model\ngemini-4-neon-low  Low\ngemini-4-neon-medium  Medium\ngemini-4-neon-high  High\ngemini-4-helium-medium\nclaude-opus\n');
  assert.deepEqual(c.modeller.map((m) => [m.id, m.ad, m.seviye, m.cozum]), [
    ['gemini-4-neon', 'Gemini 4 Neon', ['low', 'medium', 'high'], 'gemini-4-neon-medium'],
    ['gemini-4-helium', 'Gemini 4 Helium', ['medium'], 'gemini-4-helium-medium'],
    ['claude-opus', 'Claude Opus', [], 'claude-opus'],
  ]);
  assert.deepEqual(c.varsayilan, { model: 'gemini-4-neon', seviye: 'medium' });
  assert.equal(geminiModelSec(c.modeller, 'gemini-4-neon', 'high'), 'gemini-4-neon-high');
  assert.equal(geminiModelSec(c.modeller, 'gemini-4-neon', 'yok'), 'gemini-4-neon-medium');
  assert.equal(geminiModelSec(c.modeller, '--kotu', 'high'), null);
  const cx = codexModelleriCoz({ models: [{ slug: 'gpt-5.6-luna', display_name: 'GPT-5.6-Luna', visibility: 'list', supported_in_api: true }, { slug: 'hidden-m', visibility: 'hide', supported_in_api: true }] });
  assert.deepEqual(cx.modeller.map((m) => [m.id, m.ad]), [['gpt-5.6-luna', 'GPT-5.6-Luna']]);
  try {
    komutYaz('agy', `if(process.argv[2]==='models'){process.stdout.write('gemini-4-neon-low\\ngemini-4-neon-medium\\ngemini-4-neon-high\\ngemini-4-helium-medium\\n');process.exit(0);}
yaz({event:'init',conversation_id:'${KOD}',init:{model:'gemini-4-neon-high'}});yaz({event:'step_update',step_update:{conversation_id:'${KOD}',step_index:1,step_type:'agent_response',text_delta:'Tamam'}});yaz({event:'result',result:{status:'SUCCESS',usage:{output_tokens:17}}});`);
    const m = (await api('modeller')).j.gemini;
    assert.equal(m.var, true); assert.equal(m.arac, 'agy');
    assert.deepEqual(m.modeller.map((x) => [x.id, x.seviye]), [['gemini-4-neon', ['low', 'medium', 'high']], ['gemini-4-helium', ['medium']]]);
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const { j: g } = await api('gorsel', { veri: png });
    const o = await sohbetEt({ motor: 'gemini', model: 'gemini-4-neon', seviye: 'high', kisa: true, gorseller: [g.id], mesaj: 'Bak' });
    const arg = JSON.parse(oku('agy.arg')), girdi = JSON.parse(oku('agy.girdi')).message.content;
    assert.equal(arg[arg.indexOf('--model') + 1], 'gemini-4-neon-high');
    assert.ok(girdi.includes('Short answer mode is on'));
    assert.ok(girdi.includes(g.id));
    assert.equal(o.filter((x) => x.t === 'metin').map((x) => x.s).join(''), 'Tamam');
    assert.equal(o.at(-1).token, 17); assert.equal(o.at(-1).hata, null);
  } finally {
    for (const x of ['gemini', 'agy'].flatMap((x) => [x, x + '.js', x + '.cmd'])) fs.rmSync(path.join(T, 'bin', x), { force: true });
  }
});
test('devir önizlemesi giden metnin aynısı, sohbet çıkarılabilir, değişen metin gönderilmez', async () => {
  devirKur(.2); const g = { alan: 'Ajan Bir', devir: 'codex', kaynak: DEVIRID, dosyalar: [A], mesaj: 'Buradan sür', geri: '[person] ARADA-DENEN' };
  const o = (await api('devir-onizle', g)).j; for (const x of ['# Harita', 'Başladım.', 'Buradan sür', 'ARADA-DENEN']) assert.ok(o.metin.includes(x), x);
  assert.ok(!o.metin.includes('cok-gizli-deger')); await sohbetEt({ ...g, iz: o.iz }); assert.equal(oku('codex.girdi'), o.metin);
  const s = (await api('devir-onizle', { ...g, sohbetsiz: true })).j.metin; assert.ok(s.includes('# Harita') && s.includes('Buradan sür'));
  for (const x of ['OZET-BURADA', 'Giriş sayfasını yap', 'Başladım.', 'giris.js', 'ARADA-DENEN']) assert.ok(!s.includes(x), x);
  await sohbetEt({ ...g, sohbetsiz: true }); assert.equal(oku('codex.girdi'), s);
  fs.rmSync(path.join(T, 'codex.girdi')); assert.equal((await api('sohbet', { ...g, mesaj: 'Başka', iz: o.iz })).kod, 409); assert.ok(!fs.existsSync(path.join(T, 'codex.girdi')));
  assert.equal((await api('devir-onizle', { ...g, devir: 'constructor' })).kod, 400); assert.equal((await api('devir-onizle', { ...g, kaynak: '../x' })).kod, 400);
});
test('otomatik devir: kapalıyken Claude sürer, açıkken sınırda iş ortasında el değişir', async () => {
  devirKur(.99); fs.rmSync(path.join(T, 'codex.girdi'), { force: true });
  assert.ok(!(await sohbetEt({ mesaj: 'İşi yap' })).some((x) => x.t === 'devir')); assert.ok(!fs.existsSync(path.join(T, 'codex.girdi')));
  assert.equal((await api('devir', { oto: 'gemini', esik: 99 })).kod, 400); assert.equal((await api('devir', { oto: 'codex', esik: 20 })).kod, 400);
  assert.equal((await api('devir', { oto: 'codex', esik: 99 })).j.sinir.yuzde, 99);
  const d = await sohbetEt({ mesaj: 'İkinci iş' }); assert.equal(d.find((x) => x.t === 'devir')?.oto, true); assert.equal(d.at(-1).hata, null); assert.ok(oku('codex.girdi').includes('İkinci iş'));   // sınır zaten dolu: Claude hiç açılmaz
  devirKur(.3); await api('devir', { oto: '', esik: 99 }); await sohbetEt({ mesaj: 'x' }); await api('devir', { oto: 'codex', esik: 99 });   // sınır yenilendi
  devirKur(1); const t = Date.now(), o = await sohbetEt({ mesaj: 'Üçüncü iş' });
  assert.deepEqual(o.filter((x) => ['arac', 'devir', 'son'].includes(x.t)).map((x) => x.t), ['arac', 'devir', 'arac', 'son']); assert.ok(Date.now() - t < 1450, 'Claude sınırda durmalı');
  assert.ok(oku('codex.girdi').includes('Üçüncü iş')); await api('devir', { oto: '', esik: 99 });
});
test('devir: sınır, pencere, anahtar gizleme ve Gemini olayları doğru okunur', () => {
  const s = sinirOku({ status: 'allowed', unifiedWindows: { five_hour: { utilization: .04, resetsAt: 4e9 }, seven_day: { utilization: .53, resetsAt: 4e9 } } });
  assert.deepEqual([s.ne, s.yuzde, sinirDolu(s, 53), sinirDolu(s, 54), sinirDolu({ ...s, biter: 5 }, 50), sinirDolu(null, 1)], ['seven_day', 53, true, false, false, false]);
  assert.equal(sinirOku({ status: 'rejected', rateLimitType: 'five_hour' }).yuzde, 100);
  assert.deepEqual([pencere('claude-opus-5-6'), pencere('claude-sonnet-4-5'), pencere('claude-sonnet-4-6', 3e5), pencere('x', 0, { x: 5 })], [1e6, 2e5, 1e6, 5]);
  assert.equal(kullanim({ type: 'assistant', isSidechain: true, message: { usage: {} } }), null);
  assert.ok(!/abcdef|hunter22/.test(gizle('sk-' + 'abcdefabcdefabcdef1 ve ghp_' + 'abcdefabcdefabcdefabcdef "pass' + 'word": "hunter22"'))); assert.equal(gizle('token sayısı 12, skill'), 'token sayısı 12, skill');
  const topla = (a, l) => { const o = [], e = { adim: null, oturum: (x) => o.push('o:' + x), yeni: () => o.push('yeni'), metin: (x) => o.push(x), basla: (i, t, p) => o.push(t + ':' + p), bitir: () => o.push('bitti'), son: (h) => o.push('son:' + h) }; for (const x of l) ARACLAR[a].isle(x, e); return o; };
  const adim = (x) => ({ event: 'step_update', step_update: { conversation_id: 'c', step_index: 1, ...x } });
  assert.deepEqual(topla('agy', [{ event: 'init', conversation_id: 'c' }, adim({ state: 'ACTIVE', step_type: 'tool', tool_name: 'read_file', tool_info: { parameters: { StartLine: 1, Path: '/a.md' } } }), adim({ state: 'DONE', step_type: 'tool' }), adim({ step_index: 2, step_type: 'agent_response', text_delta: 'ta' }), adim({ step_index: 2, step_type: 'agent_response', text_delta: 'mam' }), { event: 'result', result: { status: 'ERROR', error: 'kota' } }]), ['o:c', 'Read:/a.md', 'bitti', 'yeni', 'ta', 'mam', 'son:kota']);
  assert.deepEqual(topla('gemini', [{ type: 'init', session_id: 's' }, { type: 'message', role: 'user', content: 'x' }, { type: 'message', role: 'assistant', content: 'ok' }, { type: 'tool_use', tool_id: 't', tool_name: 'write_file', parameters: { file_path: 'b.md' } }, { type: 'tool_result', tool_id: 't' }, { type: 'result', status: 'success' }]), ['o:s', 'yeni', 'ok', 'Edit:b.md', 'bitti', 'son:null']);
});
test('Windows yolları / ile yazılır, izin kuralı Claude Code biçimindedir', () => {
  const w = yolYap(nodePath.win32);
  assert.deepEqual([w.join('C:\\a', 'b', 'c.md'), w.relative('C:/a', 'C:/a/b/c.md'), w.dirname('C:\\a\\b.md'), w.resolve('C:/a', '../d')], ['C:/a/b/c.md', 'b/c.md', 'C:/a', 'C:/d']);
  assert.deepEqual([okumaYasagi('C:/Users/x/a.md'), okumaYasagi('/home/x/a.md')], ['Read(//c/Users/x/a.md)', 'Read(//home/x/a.md)']);
});
test('npm .cmd dosyasındaki asıl program bulunur, kabuk açılmaz', () => {
  const bas = '@ECHO off\r\nIF EXIST "%dp0%\\node.exe" (\r\n  SET "_prog=%dp0%\\node.exe"\r\n)\r\n', c = (ad, ic) => komutCoz(y(`kabuk/${ad}.cmd`, bas + ic), ['-p', 'a & b']);
  assert.deepEqual(c('codex', '"%_prog%"  "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*'), [process.execPath, [path.join(T, 'kabuk/node_modules/@openai/codex/bin/codex.js'), '-p', 'a & b']]);
  assert.deepEqual(c('claude', '"%dp0%\\node_modules\\x\\claude.exe"   %*'), [path.join(T, 'kabuk/node_modules/x/claude.exe'), ['-p', 'a & b']]);
  assert.throws(() => c('bos', 'echo x')); assert.deepEqual(komutCoz('/bin/x', ['1']), ['/bin/x', ['1']]);
});
test('tek komut: proje klasöründe yalnız o proje, üst klasörde hepsi, dolu porttan sonraki boş port', async () => {
  y('bos-ev/x', ''); const ortam = { ...process.env, DEFTER_VERI: path.join(T, 'veri2'), DEFTER_BIN: path.join(T, 'bin'), DEFTER_CLAUDE_DIR: path.join(T, 'olmayan-claude'), DEFTER_MASAUSTU: path.join(T, 'yok1'), DEFTER_ONBELLEK: path.join(T, 'yok2') };
  const ac = async (arg, cwd) => {
    const c = spawn(process.execPath, [path.join(import.meta.dirname, 'bin/clue.mjs'), '--no-open', ...arg], { cwd, env: ortam }); let s = '';
    try {
      await new Promise((ok, no) => { c.stdout.on('data', (d) => { s += d; if (s.includes('Ctrl+C')) ok(); }); c.on('close', () => no(new Error(s))); c.stderr.on('data', (d) => { s += d; }); });
      const u = /http:\S+/.exec(s)[0], k = /name="anahtar" content="(\w+)"/.exec(await (await fetch(u)).text())[1];
      return { port: Number(u.split(':').at(-1)), d: await (await fetch(u + '/api/durum', { headers: { 'x-anahtar': k } })).json() };
    } finally { c.kill(); }
  };
  const [bir, hepsi] = [await ac([], path.join(T, 'kok/Ajan Bir')), await ac([path.join(T, 'kok')], T)];
  assert.deepEqual([bir.d.sistem.tek, bir.d.alanlar.map((a) => a.id)], [true, ['Ajan Bir', 'genel']]); assert.ok(bir.d.dosyalar.some((x) => x.rel === 'AGENTS.md'));
  assert.equal(hepsi.d.sistem.tek, false); assert.ok(hepsi.d.alanlar.some((a) => a.id === 'Ajan İki'));
  await assert.rejects(ac(['--port', String(PORT)], T), /in use/); await assert.rejects(ac(['yok-klasor'], T), /not found/);
});
test('bilgisayar modu: araçların yeri bulunur, komut ve tam adres sızmaz', async () => {
  assert.deepEqual(['https://gist.github.com/a?token=gizli', 'mobile.twitter.com/x', 'https://youtu.be/1', 'https://www.bbc.co.uk/a', 'http://localhost:3000', 'localhost:3000/a', 'https://a.vercel.app', 'file:///a', 'chrome://x', 'back', ''].map(siteBul),
    ['github.com', 'x.com', 'youtube.com', 'bbc.co.uk', 'yerel', 'yerel', 'a.vercel.app', 'yerel', null, null, null]);
  const ad = (...a) => yerler(...a).map((x) => x.tur + ':' + x.ad), s = new Map(), T_ = 'mcp__claude-in-chrome__';
  assert.deepEqual(ad('Bash', { command: 'curl -H "Authorization: gizli" https://api.x.com/2?k=gizli | jq . && gh pr list' }), ['terminal:', 'site:github.com', 'site:x.com']);
  assert.deepEqual(ad('Bash', { command: 'echo https://x.com' }), ['terminal:']); assert.deepEqual(ad('Read', { file_path: '/a/b.md' }), ['dosya:']);
  assert.deepEqual(ad(T_ + 'computer', { action: 'screenshot' }, s), ['tarayici:']); assert.deepEqual(ad(T_ + 'navigate', { url: 'x.com/home', tabId: 1 }, s), ['site:x.com']); assert.deepEqual(ad(T_ + 'navigate', { url: 'https://youtube.com', tabId: 2 }, s), ['site:youtube.com']);
  assert.deepEqual(ad(T_ + 'computer', { action: 'left_click', tabId: 1 }, s), ['site:x.com']); assert.deepEqual(ad(T_ + 'navigate', { url: 'back', tabId: 1 }, s), ['site:x.com']);
  assert.deepEqual(ad('mcp__Claude_Browser__browser_batch', { actions: [{ name: 'navigate', input: { url: 'https://reddit.com' } }, { name: 'computer', input: {} }] }, s), ['site:reddit.com']);
  assert.deepEqual([ad('mcp__fb410cf3-83b9-41b0-8a64-6bc25809863c__notion-search', {}), ad('mcp__ccd_turn__wrap_up', {}), ad('mcp__computer-use__app_click', { app: 'com.apple.Finder' }), ad('ToolSearch', null)], [['baglanti:Notion'], [], ['uygulama:Finder'], []]);
  assert.deepEqual([neYapti('Bash', { command: 'KEY=gizli curl https://a.b/gizli' }), neYapti('Edit', { file_path: 'C:\\a\\b.js' })], ['curl', 'b.js']);
  const satir_ = (id, z, ek) => JSON.stringify({ type: 'assistant', timestamp: new Date(z).toISOString(), message: { content: [{ type: 'tool_use', id, name: 'WebFetch', input: { url: 'https://x.com/gizli' } }] }, ...ek });
  const simdi = Date.now(), g = gecmisHareket([satir_('1', simdi - 1000), satir_('2', simdi - 2 * 864e5), satir_('3', simdi, { isSidechain: true }), '{"tool_use" bozuk'].join('\n'));
  assert.deepEqual(g.map((x) => x.id), ['1']); assert.ok(!JSON.stringify(g).includes('gizli'));
  fs.appendFileSync(path.join(T, KAYIT, 'eski.jsonl'), satir_('h1', simdi) + '\n');
  const r = (await api('hareket')).j['Ajan Bir']; assert.ok(r.some((x) => x.id === 'h1' && x.yerler[0].ad === 'x.com')); assert.ok(r.some((x) => x.yerler[0].tur === 'dosya'));
});

// ---------- kullanım ----------
const cevapSatiri = (id, ek = {}, u = {}, icerik = []) => JSON.stringify({ type: 'assistant', cwd: '/x/Proje', timestamp: '2026-12-01T10:00:00Z', message: { id, model: 'claude-opus-5-6', content: icerik, usage: { input_tokens: 1000, cache_creation_input_tokens: 3000, cache_creation: { ephemeral_1h_input_tokens: 2000 }, cache_read_input_tokens: 10000, output_tokens: 500, ...u } }, ...ek }) + '\n';
const defter = (ad) => kullanimDefteri({ projeler: path.join(T, ad, 'projeler'), codex: path.join(T, ad, 'codex'), dosya: path.join(T, ad, 'onbellek.json') });
const ozet_ = (k, ek) => ozetle(k.dosyalar(), { alanAdi: (c) => ({ alan: null, klasor: path.basename(c) }), ...ek });
const SOHBET = '22222222-2222-4222-8222-222222222222';
test('kullanım: tekrar eden satır bir kez sayılır, fiyat doğru hesaplanır, alt ajan başlatana yazılır', async () => {
  y(`ku1/projeler/p/${SOHBET}.jsonl`, JSON.stringify({ type: 'ai-title', aiTitle: 'Deneme' }) + '\n' + cevapSatiri('a', {}, { output_tokens: 1 }) + 'bozuk "usage" satırı\n' + cevapSatiri('a', {}, {}, [{ type: 'tool_use', name: 'Skill', input: { skill: 'kisa' } }]));
  y(`ku1/projeler/p/${SOHBET}/subagents/agent-1.jsonl`, cevapSatiri('b', { isSidechain: true }));
  y('ku1/projeler/p/33333333-3333-4333-8333-333333333333.jsonl', cevapSatiri('a'));   // çatallanan sohbet eski cevabı kopyalar
  const k = defter('ku1'); await k.guncelle(); const o = ozet_(k);
  const bir = (1000 * 4 + 1000 * 5 + 2000 * 8 + 10000 * .2 + 500 * 20) / 1e6;
  assert.equal(o.toplam.mesaj, 2); assert.equal(o.toplam.cikti, 1000); assert.ok(Math.abs(o.toplam.maliyet - 2 * bir) < 1e-9);
  assert.deepEqual(o.sohbetler.map((s) => [s.id, s.baslik, s.mesaj, s.klasor]), [[SOHBET, 'Deneme', 2, 'Proje']]);
  assert.deepEqual(o.araclar.map((x) => [x.ad, x.n]), [['s:kisa', 1]]);
});
test('kullanım: yalnız yeni satırlar okunur, yarım satır bekler, önbellek mesaj metni tutmaz', async () => {
  const p = `ku2/projeler/p/${SOHBET}.jsonl`, tam = cevapSatiri('c', {}, {}, [{ type: 'text', text: 'gizli metin' }]);
  y(p, cevapSatiri('a') + tam.slice(0, 80)); const k = defter('ku2'); await k.guncelle(); assert.equal(ozet_(k).toplam.mesaj, 1);
  fs.appendFileSync(path.join(T, p), tam.slice(80)); await k.guncelle(); assert.equal(ozet_(k).toplam.mesaj, 2);
  assert.ok(!oku('ku2/onbellek.json').includes('gizli metin'));
  const yeni = defter('ku2'); await yeni.guncelle(); assert.equal(ozet_(yeni).toplam.mesaj, 2);
  y(p, cevapSatiri('z')); await k.guncelle(); assert.equal(ozet_(k).toplam.mesaj, 1);   // dosya baştan yazıldı
});
test('kullanım: bilinmeyen modelin token\'ı görünür, fiyatı uydurulmaz. Boş kayıt hata vermez', async () => {
  y('ku3/projeler/p/bos.jsonl', ''); const k = defter('ku3'); await k.guncelle(); let o = ozet_(k);
  assert.deepEqual([o.toplam.mesaj, o.gunler, o.ilk], [0, [], null]);
  y('ku3/projeler/p/yeni.jsonl', cevapSatiri('a').replace('claude-opus-5-6', 'constructor')); await k.guncelle(); o = ozet_(k);
  assert.deepEqual([o.toplam.token, o.toplam.maliyet, o.toplam.fiyatsiz], [14500, 0, 14500]);
  const say = (n) => ['x', 1, 'claude-haiku-5-5', n, 0, 0, 0, 0, 1, 0, 0]; assert.ok(Math.abs(maliyet(say(1e5)) - .01) < 1e-9); assert.ok(Math.abs(maliyet(say(100001)) - .0500005) < 1e-9);
});
test('kullanım: Codex sayımı bir kez alınır, önbellek girdiden ayrılır', async () => {
  const s = (t) => JSON.stringify({ timestamp: '2026-12-01T10:00:00Z', type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { total_tokens: t }, last_token_usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 7 } } } }) + '\n';
  y('ku4/codex/2026/12/rollout.jsonl', JSON.stringify({ type: 'turn_context', payload: { cwd: '/x/P', model: 'gpt-5' } }) + '\n' + s(107) + s(107) + s(214));
  const k = defter('ku4'); await k.guncelle(); const m = ozet_(k).modeller; assert.deepEqual(m.map((x) => [x.model, x.mesaj, x.girdi, x.okuma, x.cikti]), [['gpt-5', 2, 120, 80, 14]]);
});
test('kullanım: Gemini Antigravity ve Gemini CLI kayıtları okunur, aile ve kaynak süzgeci çalışır', async () => {
  assert.deepEqual(['claude-opus-5-6', 'claude-mythos-5', 'gemini-4-neon', 'gpt-5', 'o3', 'codex-mini-latest', 'baska'].map(aile), ['opus', 'fable', 'gemini', 'codex', 'codex', 'codex', 'diger']);
  const gid = '88888888-8888-4888-8888-888888888888';
  const agy = [
    JSON.stringify({ step_index: 0, type: 'USER_INPUT', created_at: '2026-12-02T10:00:00Z', content: '<USER_REQUEST>\n/plan [Short answer mode is on.]\n\nGemini usage ekle\n</USER_REQUEST>' }),
    JSON.stringify({ step_index: 1, model: 'gemini-4-neon-high', response_id: 'r1', created_at: '2026-12-02T10:00:05Z', input_tokens: 1000, cache_read_tokens: 400, output_tokens: 200, tool_calls: [{ name: 'read_file', args: { Path: '/Users/demo/Proje/a.js' } }] }),
    JSON.stringify({ step_index: 2, model: 'gemini-4-neon-high', response_id: 'r1', created_at: '2026-12-02T10:00:06Z', input_tokens: 1000, cache_read_tokens: 400, output_tokens: 200 }),
  ].join('\n') + '\n';
  y(`ku6/gemini/brain/${gid}/.system_generated/logs/transcript_full.jsonl`, agy);
  y('ku6/gemini/tmp/proj/chats/session-1.json', JSON.stringify({
    sessionId: 'gcli-1',
    cwd: '/Users/demo/Gcli',
    messages: [
      { id: 'u1', type: 'user', content: 'Merhaba Gemini' },
      { id: 'm1', type: 'gemini', model: 'gemini-2.5-pro', timestamp: '2026-12-02T11:00:00Z', tokens: { input: 100000, cached: 20000, output: 1000, thoughts: 500 } },
    ],
  }));
  const k = kullanimDefteri({ projeler: path.join(T, 'ku6/projeler'), codex: path.join(T, 'ku6/codex'), gemini: [path.join(T, 'ku6/gemini/brain'), path.join(T, 'ku6/gemini/tmp')], dosya: path.join(T, 'ku6/onbellek.json') });
  await k.guncelle();
  const o = ozetle(k.dosyalar(), { alanAdi: (c) => ({ alan: null, klasor: path.basename(c) }) });
  assert.deepEqual(o.kaynaklar, ['gemini']);
  const neon = o.modeller.find((x) => x.model === 'gemini-4-neon');
  assert.deepEqual([neon.aile, neon.tur, neon.mesaj, neon.girdi, neon.okuma, neon.cikti, neon.maliyet], ['gemini', 'gemini', 1, 1000, 400, 200, 0]);
  const pro = o.modeller.find((x) => x.model === 'gemini-2.5-pro');
  const beklenen = (80000 * 1.25 + 20000 * 0.3125 + 1500 * 10) / 1e6;
  assert.deepEqual([pro.girdi, pro.okuma, pro.cikti], [80000, 20000, 1500]);
  assert.ok(Math.abs(pro.maliyet - beklenen) < 1e-9);
  assert.equal(o.sohbetler.find((s) => s.id === gid).baslik, 'Gemini usage ekle');
  assert.equal(o.sohbetler.find((s) => s.id === gid).klasor, 'Proje');
  assert.equal(ozetle(k.dosyalar(), { kaynak: 'claude', alanAdi: () => ({ alan: null, klasor: '' }) }).toplam.mesaj, 0);
  assert.equal(ozetle(k.dosyalar(), { kaynak: 'gemini', alanAdi: () => ({ alan: null, klasor: '' }) }).toplam.mesaj, 2);
});
test('kurulu ile çalışan ayrılır, hook komutundan yalnız program adı kalır', () => {
  assert.deepEqual(['TOKEN=gizli /a/b/kontrol.sh --anahtar gizli', 'node "/x/plugins/cache/pazar/eklenti/1.0/a.js"', 'Loading caveman mode...', 'TOKEN=gizli', null].map(hookAdi), ['kontrol.sh', 'eklenti', 'Loading caveman mode...', null, null]);
  const kok = path.join(T, 'ku5/claude/plugins/e'); y('ku5/claude/plugins/installed_plugins.json', JSON.stringify({ plugins: { 'e@p': [{ installPath: kok }], 'bos@p': [{ installPath: path.join(T, 'ku5/yok') }] } }));
  y('ku5/claude/plugins/e/.claude-plugin/plugin.json', JSON.stringify({ hooks: { Stop: [{ hooks: [{ command: 'node x.js', statusMessage: 'E çalışıyor...' }] }] } })); y('ku5/claude/skills/hic/SKILL.md', '# hic\n');
  const s = (ad, n) => ({ ad, n, sohbet: 1, son: 9, ilk: 5 });
  const l = calisanlar({ koklar: [path.join(T, 'ku5/kok')], claude: path.join(T, 'ku5/claude'), claudeJson: path.join(T, 'ku5/yok.json'), hookAdi, sayim: [s('h:E çalışıyor...', 3), s('s:e:yaz', 2), s('m:plugin_e_sunucu', 4), s('m:baska', 1), s('t:Bash', 50)] });
  assert.deepEqual(l.map((x) => [x.tur, x.ad, x.skill, x.arac, x.hook]), [['eklenti', 'e', 2, 4, 3], ['mcp', 'baska', 0, 1, 0], ['eklenti', 'bos', 0, 0, 0], ['skill', 'hic', 0, 0, 0]]);
});
test('kullanılmayan eklenti ve MCP Claude Code komutuyla kaldırılır, bilinmeyen ad reddedilir', async () => {
  const kayit = path.join(T, 'claude/plugins/installed_plugins.json'), ayar = path.join(T, 'claude/.claude.json'), eski = fs.existsSync(ayar) ? fs.readFileSync(ayar) : null, claudeler = ['bin/claude', 'bin/claude.js', 'bin/claude.cmd'].map((x) => path.join(T, x)), onceki = claudeler.map((p) => (fs.existsSync(p) ? fs.readFileSync(p) : null));
  y('claude/plugins/installed_plugins.json', JSON.stringify({ plugins: { 'bosta@pazar': [{ scope: 'user', installPath: path.join(T, 'yok') }] } }));
  y('claude/.claude.json', JSON.stringify({ mcpServers: { bosta: { command: 'x' }, direnen: { command: 'x' } } }));
  claudeYaz(`fs.appendFileSync(T+'/kaldir.arg',JSON.stringify([arg,process.env.CLAUDE_CONFIG_DIR])+'\\n');if(arg.includes('direnen'))process.exit(1);
    if(arg[0]==='plugin')fs.writeFileSync(${JSON.stringify(kayit)},'{"plugins":{}}');else fs.writeFileSync(${JSON.stringify(ayar)},'{"mcpServers":{"direnen":{}}}');`);
  try {
    assert.deepEqual((await api('arac-yeri?tur=eklenti&ad=bosta')).j, { yerler: [{ yer: 'genel', klasor: '' }], son: null });
    for (const tur of ['eklenti', 'mcp']) assert.equal((await api('arac-kaldir', { tur, ad: 'bosta' })).kod, 200);
    const l = oku('kaldir.arg').trim().split('\n').map((x) => JSON.parse(x));
    assert.deepEqual(l.map((x) => x[0]), [['plugin', 'uninstall', '--keep-data', '--scope', 'user', '--', 'bosta@pazar'], ['mcp', 'remove', '--scope', 'user', '--', 'bosta']]);
    assert.ok(l.every((x) => x[1] === path.join(T, 'claude')));   // gerçek ayar klasörüne dokunulmaz
    assert.equal((await api('arac-kaldir', { tur: 'mcp', ad: 'direnen' })).kod, 500);
    for (const g of [{ tur: 'eklenti', ad: 'bosta' }, { tur: 'skill', ad: '../../kok' }, { tur: 'hook', ad: 'Stop' }]) assert.equal((await api('arac-kaldir', g)).kod, 404);
  } finally { fs.rmSync(kayit, { force: true }); if (eski) fs.writeFileSync(ayar, eski); claudeler.forEach((p, i) => { if (onceki[i]) { fs.writeFileSync(p, onceki[i]); fs.chmodSync(p, 0o755); } else fs.rmSync(p, { force: true }); }); }
});
// Çöp kutusundaki kayıt ($I...) klasörün eski yolunu taşır. Test yalnız kendi koyduğunu bulur ve geri alır.
function coptenAl(yol) {
  const kok = path.join(path.parse(yol).root, '$Recycle.Bin'), ara = Buffer.from(yol.replace(/\//g, '\\') + '\0', 'utf16le'), alt = (p) => { try { return fs.readdirSync(p); } catch { return []; } };
  for (const k of alt(kok)) for (const ad of alt(path.join(kok, k))) if (ad.startsWith('$I')) {
    const p = path.join(kok, k, ad); let b; try { b = fs.readFileSync(p); } catch { continue; }
    if (b.includes(ara)) { fs.rmSync(p); fs.rmSync(path.join(kok, k, '$R' + ad.slice(2)), { recursive: true }); return true; }
  }
  return false;
}
test('kullanılmayan skill klasörü Windows\'ta Geri Dönüşüm Kutusu\'na gider', { skip: !WINDOWS }, async () => {
  const p = path.dirname(y('claude/skills/boşta skill/SKILL.md', '# Boşta\n')); y('claude/skills/boşta skill/ek/not.md', 'x');
  const r = await api('arac-kaldir', { tur: 'skill', ad: 'boşta skill' });
  assert.equal(r.kod, 200, JSON.stringify(r.j)); assert.ok(!fs.existsSync(p)); assert.ok(coptenAl(p));
});
test('macOS 15 öncesi: /usr/bin/trash yoksa dosya Çöp Kutusu\'na gider', { skip: !MAC }, async () => {
  const ad = `clue-cop-test-${process.pid}`, p = path.join(T, ad), cop = path.join(os.homedir(), '.Trash', ad);
  y(`${ad}/deneme dosya/SKILL.md`, '# x');
  await copeAt(p, '/usr/bin/olmayan-trash');
  assert.ok(!fs.existsSync(p));
  assert.ok(fs.existsSync(cop));
  spawnSync('/usr/bin/osascript', ['-l', 'JavaScript', '-e', 'ObjC.import("Foundation"); $.NSFileManager.defaultManager.removeItemAtPathError($.NSProcessInfo.processInfo.environment.objectForKey("CLUE_COP").js, null)'], { env: { ...process.env, CLUE_COP: cop } });
  assert.ok(!fs.existsSync(cop));
});
test('önce ve sonra karşılaştırması az veriyle sonuç vermez', () => {
  const g = new Map([['2026-12-01', { mesaj: 100, cikti: 90000, token: 1e6 }], ['2026-12-10', { mesaj: 100, cikti: 60000, token: 5e5 }]]), an = new Date(2026, 11, 10, 9) / 1000;
  assert.deepEqual(etki(g, an), { once: { cikti: 900, token: 10000 }, sonra: { cikti: 600, token: 5000 } });
  g.get('2026-12-01').mesaj = 10; assert.equal(etki(g, an), null);
});

// ---------- arka plan ----------
test('arka plan: çalışan, biten, hatalı ve durdurulan ayrılır, anahtar görünmez', async () => {
  const S = (o) => JSON.stringify({ timestamp: new Date().toISOString(), ...o }) + '\n', cik = (id) => path.join(T, `ap/tasks/${id}.output`);
  const cagri = (n, ad, input) => S({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'c' + n, name: ad, input }] } });
  const sonuc = (n, id) => S({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'c' + n, content: 'ok' }] }, toolUseResult: id && { backgroundTaskId: id, backgroundOutputPath: cik(id) } });
  const haber = (id, durum, ozet) => `<task-notification>\n<task-id>${id}</task-id>\n<status>${durum}</status>\n<summary>${ozet}</summary>\n</task-notification>`;
  for (const id of ['canli', 'biten', 'bozuk', 'duran', 'sahipsiz']) y(`ap/tasks/${id}.output`, 'TOKEN=abcdefghijk\n\x1b[32mhazır\x1b[0m\n');
  const p = `ap/projeler/p/${SOHBET}.jsonl`;
  y(p, ['canli', 'biten', 'bozuk', 'duran', 'sahipsiz'].map((id, i) => cagri(i, 'Bash', { command: 'API_KEY=cokgizli123 calistir ' + id, description: 'İş ' + id }) + sonuc(i, id)).join('')
    + S({ type: 'queue-operation', operation: 'enqueue', content: haber('biten', 'completed', 'Background command "x" completed (exit code 0)') })
    + S({ type: 'attachment', attachment: { prompt: haber('bozuk', 'failed', 'Background command "x" failed with exit code 144') } })
    + S({ type: 'user', message: { content: 'örnek: ' + haber('canli', 'completed', 'x') } })   // metnin içindeki örnek sayılmaz
    + cagri(9, 'TaskStop', { task_id: 'duran' }) + sonuc(9));
  const bakilir = WINDOWS || !spawnSync('lsof', ['-v']).error; let yazan = fs.openSync(cik('canli'), 'a');
  try {
    const a = arkaplanDefteri({ projeler: path.join(T, 'ap/projeler') }); await a.guncelle();
    const l = await a.liste(), bul = (id) => l.find((k) => k.id === id);
    assert.equal(l.length, 5); assert.deepEqual(['biten', 'bozuk', 'duran'].map((id) => [bul(id).durum, bul(id).kod]), [['bitti', 0], ['hata', 144], ['durduruldu', null]]);
    if (!bakilir) assert.equal(bul('canli').durum, 'bilinmiyor');
    else assert.deepEqual([l[0].id, l[0].durum, bul('sahipsiz').durum], ['canli', 'calisiyor', 'kayitsiz']);
    assert.ok(!JSON.stringify(l).includes('cokgizli')); assert.equal(bul('biten').sohbet, SOHBET);
    assert.deepEqual(await a.cikti('biten'), { metin: 'TOKEN=[hidden]\nhazır\n', kesik: false });
    assert.equal(await a.cikti('../../x'), null);
    fs.appendFileSync(path.join(T, p), S({ type: 'user', message: { content: haber('canli', 'completed', 'x (exit code 0)') } }));
    await a.guncelle(); const durum = async () => (await a.liste()).find((k) => k.id === 'canli').durum;
    // Bitti yazsa da çıktısına yazan program varsa sürüyordur. Kaydı olmayan (ön plandaki) komut haritada sayılmaz.
    const on = bakilir && (y('ap/tasks/onplan.output', 'x'), fs.openSync(cik('onplan'), 'a'));
    // Proje, sohbet kaydının klasöründen bilinir: çıktı yolunda her zaman yazmaz
    try { assert.equal(await durum(), bakilir ? 'calisiyor' : 'bitti'); assert.deepEqual(await a.surenler(), bakilir ? ['p'] : []); } finally { if (on) fs.closeSync(on); }
    if (yazan) { fs.closeSync(yazan); yazan = null; } assert.equal(await durum(), 'bitti'); assert.deepEqual(await a.surenler(), []);
  } finally { if (yazan) fs.closeSync(yazan); }
});
// Windows'ta bakmak dosyayı bir an tek başına açar: o anda Claude Code aynı dosyayı açamaz
test('arka plan: Windows\'ta bitişi yazılmamış kapalı çıktıya dakikada bir bakılır', { skip: !WINDOWS }, async (t) => {
  const p = y('ap2/tasks/sessiz.output', 'x'), S = (type, b, o) => JSON.stringify({ type, timestamp: new Date().toISOString(), message: { content: [b] }, ...o }) + '\n';
  y(`ap2/projeler/p/${SOHBET}.jsonl`, S('assistant', { type: 'tool_use', id: 'c', name: 'Bash', input: { command: 'bekle' } }) + S('user', { type: 'tool_result', tool_use_id: 'c', content: 'ok' }, { toolUseResult: { backgroundTaskId: 'sessiz', backgroundOutputPath: p } }));
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const a = arkaplanDefteri({ projeler: path.join(T, 'ap2/projeler') }), durum = async () => (await a.liste())[0].durum; await a.guncelle();
  assert.equal(await durum(), 'kayitsiz'); const yazan = fs.openSync(p, 'a');
  try { t.mock.timers.tick(55e3); assert.equal(await durum(), 'kayitsiz'); t.mock.timers.tick(10e3); assert.equal(await durum(), 'calisiyor'); } finally { fs.closeSync(yazan); }
  assert.equal(await durum(), 'kayitsiz');   // süren komuta her seferinde bakılır: açma isteği reddedilir, kimseyi engellemez
});
test('arka plan: API listeyi verir, bilinmeyen komutun çıktısı boş döner', async () => {
  const r = await api('arkaplan'); assert.equal(r.kod, 200); assert.ok(Array.isArray(r.j.liste) || 'bekle' in r.j);
  assert.deepEqual((await api('arkaplan-cikti?id=yok')).j, { metin: null });
});
test('dışarıda çalışan Gemini ve ChatGPT işlem listesinden tanınır, istek metni taşınmaz', () => {
  const c = (s) => { const x = islemCoz(s); return x && [x.motor, x.durum, x.model]; };
  assert.deepEqual(c(' 12 1 /a/b/agy -p  --input-format stream-json --model gemini-4-neon-medium'), ['gemini', 'calisiyor', 'gemini-4-neon-medium']);
  assert.deepEqual(c('12 1 node /usr/bin/gemini.js'), ['gemini', 'acik', null]); assert.deepEqual(c('12 1 codex exec --json -'), ['codex', 'calisiyor', null]); assert.deepEqual(c('12 1 codex'), ['codex', 'acik', null]);
  for (const s of ['12 1 codex app-server', '12 1 agy --hub', '12 1 vim gemini', '12 1 /bin/zsh -c agy -p x', '12 1 constructor', '']) assert.equal(c(s), null);
  assert.deepEqual(Object.keys(islemCoz('12 1 agy -p gizli istek')).sort(), ['durum', 'model', 'motor', 'pid', 'ust']);
  assert.deepEqual([...yazilanDosyalar('p1\nf1\naw\nn/a.output\nf3\nar\nn/b.output\n')], ['/a.output']);
});
test('Claude\'un geçici klasörde başlattığı Gemini, o Claude\'un ajanında görünür', () => {
  assert.deepEqual(['claude --resume x', '/a/Application Support/Claude/claude.app/Contents/MacOS/claude --x', 'node /usr/bin/claude -p x', '/usr/local/bin/node /usr/bin/claude', '/bin/zsh -c /x/claude y', '/a/claude/bin/agy -p x', '/A/Claude.app/Contents/MacOS/Claude', 'vim claude'].map(claudeMu), [true, true, true, true, false, false, false, false]);
  const ata = new Map([[5, { ust: 4 }], [4, { ust: 3 }], [3, { ust: 2, claude: true }], [2, { ust: 1, claude: true }], [9, { ust: 8 }], [8, { ust: 9 }]]);
  assert.deepEqual([baslatan(5, ata), baslatan(3, ata), baslatan(2, ata), baslatan(9, ata), baslatan(77, ata)], [3, 2, null, null, null]);
  const al = [{ id: 'A', kok: '/yok/a', slug: '-yok-a' }, { id: 'B', kok: '/yok/b', slug: '-yok-b' }], g = (klasor, sahip) => dagit(al, [{ motor: 'gemini', durum: 'calisiyor', model: null, bizim: false, klasor, sahip }], []).disarda.map((x) => [x.alan, x.klasor]);
  assert.deepEqual(g('/tmp/g1', '/yok/a'), [['A', 'a']]); assert.deepEqual(g('/yok/b', '/yok/a'), [['B', 'b']]); assert.deepEqual(g('/tmp/g1', '/baska/yer'), [[null, 'yer']]); assert.deepEqual(g('/tmp/g1', null), [[null, 'g1']]);
});
test('Windows\'ta çalışan ajan klasörüyle ve modeliyle bulunur, istek metni taşınmaz', { skip: !WINDOWS }, async () => {
  const kok = path.join(T, 'çalışan ajan/alt klasör'), betik = y('çalışan ajan/bin dir/gemini.js', 'setInterval(()=>{},1000)'); fs.mkdirSync(kok, { recursive: true });
  const c = spawn(process.execPath, [betik, '-p', 'gizli "istek" --model yanlis', '--model', 'gemini-4-neon'], { cwd: kok.replace('alt klasör', 'ALT klasör'), stdio: 'ignore' });   // Windows'ta büyük küçük harf aynı klasördür
  try {
    await new Promise((ok) => c.on('spawn', ok));
    const r = await kimCalisiyor([{ id: 'A', kok, slug: 'a' }], ['a']);
    assert.deepEqual(r.alanlar, { A: { motorlar: [{ motor: 'gemini', durum: 'calisiyor', model: 'gemini-4-neon' }], arka: 1 } }); assert.ok(!JSON.stringify(r).includes('gizli'));
  } finally { c.kill(); }
});
test('Windows\'ta Claude Code tanınır, Claude masaüstü uygulaması sayılmaz', () => {
  const c = (...l) => claudeMuWin(l);
  for (const l of [['claude'], ['claude.exe', '-p', 'x'], ['C:\\Users\\a b\\.local\\bin\\claude.exe'], ['C:\\Users\\x\\AppData\\Roaming\\Claude\\claude-code\\2.1.358\\ab\\claude.exe'], ['C:\\Program Files\\nodejs\\node.exe', 'C:\\x\\node_modules\\@anthropic-ai\\claude-code\\cli.js', '-p']]) assert.equal(c(...l), true, l[0]);
  for (const l of [['C:\\Program Files\\WindowsApps\\Claude_20.1_x64__p\\app\\claude.exe'], ['C:\\Users\\x\\AppData\\Local\\AnthropicClaude\\app-1.0.1\\claude.exe'], ['claude.exe', '--type=renderer'], ['node.exe', 'C:\\x\\claude\\gemini.js'], ['node.exe'], ['gemini.exe', 'claude']]) assert.equal(c(...l), false, l.join(' '));
});
test('Windows\'ta numarası yeniden kullanılan işlem üst işlem sayılmaz', () => {
  // 5'i başlatan kapanmış, numarasını (4) sonradan açılan bir Claude almış
  assert.deepEqual(ustDuzelt([{ pid: 4, ust: 1, basla: 900 }, { pid: 5, ust: 4, basla: 500 }, { pid: 6, ust: 5, basla: 500 }, { pid: 7, ust: 3, basla: 600 }]).map((x) => x.ust), [1, 0, 5, 3]);
});
test('Windows\'ta Claude\'un geçici klasörde başlattığı Gemini, o Claude\'un ajanında görünür', { skip: !WINDOWS }, async () => {
  const kok = path.join(T, 'sahip ajan'), gecici = path.join(T, 'gecici is'), betik = y('gecici is/gemini.js', 'setInterval(()=>{},1000)'), claude = path.join(T, 'sahip bin/claude.exe');
  for (const p of [kok, path.dirname(claude)]) fs.mkdirSync(p, { recursive: true }); fs.copyFileSync(process.execPath, claude);
  // Claude komutu bir kabukla açar: arada başka bir işlem durur
  const ana = y('sahip bin/ana.js', "require('child_process').spawn('cmd.exe',['/d','/c','node','gemini.js','-p','gizli'],{cwd:process.argv[2],stdio:'ignore',env:{...process.env,Path:process.argv[3]+';'+(process.env.Path||process.env.PATH)}});setInterval(()=>{},1000)");
  const c = spawn(claude, [ana, path.dirname(betik), path.dirname(process.execPath)], { cwd: kok, stdio: 'ignore' }), al = [{ id: 'A', kok, slug: 'a' }];
  try {
    let r; for (const son = Date.now() + 15000; Date.now() < son;) { r = (await kimCalisiyor(al, [])).disarda.filter((x) => ['sahip ajan', 'gecici is'].includes(x.klasor)); if (r.length) break; await new Promise((ok) => setTimeout(ok, 100)); }
    assert.deepEqual(r, [{ motor: 'gemini', durum: 'calisiyor', model: null, alan: 'A', klasor: 'sahip ajan' }]); assert.ok(fs.existsSync(gecici));
  } finally { spawnSync('taskkill', ['/pid', String(c.pid), '/t', '/f']); }
});
test('dışarıda açılan Gemini ayrı ajandır, Clue\'nun başlattığı klasörün kazanında kalır', () => {
  const al = [{ id: 'A', kok: '/yok/a', slug: '-yok-a' }], m = (klasor, ek) => ({ motor: 'gemini', durum: 'calisiyor', model: null, bizim: false, klasor, ...ek });
  const r = dagit(al, [m('/yok/a', { durum: 'acik' }), m('/yok/a/alt'), m('/baska/yer', { motor: 'codex' }), m('/yok/a', { bizim: true }), m('/yok/ab', { bizim: true })], ['-yok-a', '-yok-a', '-yok-b']);
  assert.deepEqual(r.alanlar, { A: { motorlar: [{ motor: 'gemini', durum: 'calisiyor', model: null }], arka: 2 } });
  assert.deepEqual(r.disarda.map((x) => [x.motor, x.durum, x.alan, x.klasor]), [['gemini', 'calisiyor', 'A', 'alt'], ['codex', 'calisiyor', null, 'yer']]);
});
test('bilgisayar modu: önceden açık sekmenin sitesi sekme listesinden öğrenilir', () => {
  const s = new Map(), T_ = 'mcp__claude-in-chrome__', oku = (tabId) => yerler(T_ + 'get_page_text', { tabId }, s)[0];
  assert.equal(siteBul('https://gemini.google.com/app/1'), 'gemini.google.com'); assert.equal(siteBul('https://docs.google.com/a'), 'google.com'); assert.equal(oku(1).tur, 'tarayici');
  sekmeOgren('b', '{"tabId":1,"url":"https://x.com"}', s); assert.equal(oku(1).tur, 'tarayici');   // beklenmeyen sonuç okunmaz
  sekmeBekle('a', T_ + 'tabs_context_mcp', s); sekmeOgren('a', [{ type: 'text', text: '{"availableTabs":[{"tabId":1,"title":"a","url":"https://grok.com/c/1"},{"tabId":2,"title":"b","url":"https://gemini.google.com/app"}]}' }], s);
  assert.deepEqual([oku(1).ad, oku(2).ad], ['grok.com', 'gemini.google.com']);
  // liste ile sayfa aynı anda istenirse de geçmişte site bulunur
  const z = new Date().toISOString(), cag = (id, name, input) => ({ type: 'tool_use', id, name: T_ + name, input });
  const g = gecmisHareket([{ type: 'assistant', timestamp: z, message: { content: [cag('l', 'tabs_context_mcp', {}), cag('o', 'get_page_text', { tabId: 7 })] } }, { type: 'user', timestamp: z, message: { content: [{ type: 'tool_result', tool_use_id: 'l', content: '{"availableTabs":[{"tabId":7,"title":"a","url":"https://chatgpt.com/c/1"}]}' }] } }].map((x) => JSON.stringify(x)).join('\n'));
  assert.deepEqual(g.map((x) => [x.id, x.yerler[0].ad]), [['o', 'chatgpt.com']]);
});
test('kural kontrolü: dosya kurallara doğru satırlarla bölünür, kod ve başlık kural sayılmaz', () => {
  const l = kurallaraBol('---\nname: x\n---\n# Başlık\n\nİlk paragraf\ndevamı.\n\n- bir `kod`\n  devam\n- [ ] iki madde\n```sh\n- kod içi\n```\n<!-- gizli\nnot -->\n| Ad | İş |\n|---|---|\n| a1 | bbb |\n@kurallar/dil.md\n> alıntı\n1. üç madde\n');
  assert.deepEqual(l.map((k) => [k.satir, k.metin]), [[6, 'İlk paragraf devamı.'], [9, 'bir `kod` devam'], [11, 'iki madde'], [19, '| a1 | bbb |'], [22, 'üç madde']]); assert.equal(l[0].baslik, 'Başlık');
  assert.deepEqual(kurallaraBol('Bir kural\r\n\r\n- iki kural\r\n').map((k) => [k.satir, k.metin]), [[1, 'Bir kural'], [3, 'iki kural']]);
});
test('kural kontrolü: tekrar yalnız birlikte okunan dosyalarda aranır, tek kelimelik fark tekrar değildir', () => {
  const d = (yol, metin, kapsam) => ({ yol, metin, mtime: 1, kapsam }), bul = (...l) => tekrarlar(kuralListesi(l)).map((b) => b.yerler.map((y) => y.yol + ':' + y.satir));
  const K = '- Always use **pnpm** here.\n';
  assert.deepEqual(bul(d('/a/CLAUDE.md', K), d('/a/x/CLAUDE.md', '\nalways use pnpm here\n', '/a/x')), [['/a/CLAUDE.md:1', '/a/x/CLAUDE.md:2']]);
  assert.deepEqual(bul(d('/a/x/CLAUDE.md', K, '/a/x'), d('/a/y/CLAUDE.md', K, '/a/y')), []);
  assert.deepEqual(bul(d('/a/CLAUDE.md', K + '- Never use pnpm here.\n- Kısa yaz\n- Kısa yaz\n')), []);
  assert.equal(altKapsam('/a/x/CLAUDE.md', '/a', () => false), '/a/x'); assert.equal(altKapsam('/a/CLAUDE.md', '/a', () => false), null); assert.equal(altKapsam('/a/x/README.md', '/a', () => false), null);
  assert.equal(altKapsam('/a/x/AGENTS.md', '/a', () => false), '/a/x'); assert.equal(altKapsam('/a/x/AGENTS.md', '/a', (p) => p === '/a/x/CLAUDE.md'), null);
});
test('kural kontrolü: Claude\'un cevabından yalnız gerçek ve birlikte okunan çiftler alınır', () => {
  const l = kuralListesi([{ yol: '/a/CLAUDE.md', metin: 'Use pnpm.\n\nUse tabs.', mtime: 1 }, { yol: '/a/x/CLAUDE.md', metin: 'Use npm.', mtime: 1, kapsam: '/a/x' }, { yol: '/a/y/CLAUDE.md', metin: 'Use yarn.', mtime: 1, kapsam: '/a/y' }]);
  const c = (...conflicts) => cevapCoz({ conflicts }, l), x = (a, b) => ({ a, b, why: 'n' });
  assert.equal(c(x(1, 3), x(3, 1), x(1, 1), x(1, 9), x(0, 1), x(3, 4), x('1', 3)).length, 1);
  assert.equal(cevapCoz('İşte:\n```json\n{"conflicts":[{"a":1,"b":4,"why":"iki\\nsatır"}]}\n```', l)[0].neden, 'iki satır');
  for (const b of ['yok', null, {}, '{"a":1}']) assert.equal(cevapCoz(b, l), null);
  assert.ok(!soru(l, '/a', 'en').includes('/a/')); assert.equal(soru([{ ...l[0], metin: 'x'.repeat(3e5) }], '/a', 'en'), null);
});
test('kural kontrolü: çelişkiyi Claude bulur, "bilerek böyle" kural değişince düşer', async () => {
  const KOK = y('kok/Kurallı/CLAUDE.md', '# Kurallar\n\n- Always use pnpm in this repo.\n- Write tests for every change.\n'), ALT = y('kok/Kurallı/paket/CLAUDE.md', '- Use npm for this package.\n- Write tests for every change.\n');
  const al = async () => (await api('kurallar?a=' + encodeURIComponent('Kurallı'))).j, tur = (r, t) => r.bulgular.filter((b) => b.tur === t), sor = () => api('kural-celiski', { alan: 'Kurallı' });
  const bekle = async (f) => { for (let i = 0; i < 100; i++) { const r = await al().catch(() => null); if (r?.bulgular && f(r)) return r; await new Promise((ok) => setTimeout(ok, 100)); } assert.fail('durum gelmedi'); };
  let r = await bekle((r) => r.dosya >= 2 && tur(r, 'tekrar').length === 1);
  assert.deepEqual(tur(r, 'tekrar')[0].yerler.map((x) => [x.yol, x.satir]), [[KOK, 4], [ALT, 2]]); assert.equal(r.kontrol, null);
  claudeYaz(`let g='';process.stdin.on('data',(d)=>g+=d).on('end',()=>{fs.writeFileSync(T+'/kural.arg',JSON.stringify({arg,g}));
    const no=(s)=>Number(new RegExp('^(\\\\d+)\\\\. .*'+s,'m').exec(g)[1]);console.log(JSON.stringify({type:'result',is_error:false,structured_output:{conflicts:[{a:no('pnpm'),b:no('npm for'),why:'pnpm and npm'}]}}))});`);
  let s = await sor(); assert.equal(s.kod, 200, JSON.stringify(s.j)); r = s.j;
  const { arg, g } = JSON.parse(oku('kural.arg')); assert.equal(arg[arg.indexOf('--tools') + 1], ''); for (const x of ['--safe-mode', '--no-session-persistence', '--strict-mcp-config']) assert.ok(arg.includes(x)); assert.ok(!g.includes(T) && g.includes('File: paket/CLAUDE.md (only with paket/)'));
  const c = tur(r, 'celiski')[0]; assert.deepEqual([c.neden, c.bilerek, c.yerler.map((x) => x.satir)], ['pnpm and npm', false, [3, 1]]); assert.equal(r.kontrol.eski, false);
  assert.ok(!oku('veri/kurallar.json').includes('Always use'));   // kural metni saklanmaz
  assert.equal(tur((await api('kural-bilerek', { alan: 'Kurallı', iz: c.iz, bilerek: true })).j, 'celiski')[0].bilerek, true);
  assert.equal((await api('kural-bilerek', { alan: 'Kurallı', iz: 'yok', bilerek: true })).kod, 404);
  // Satır kayması işareti bozmaz, kuralın değişmesi bozar
  fs.writeFileSync(ALT, '# Paket\n\n- Use npm for this package.\n'); r = await bekle((r) => !tur(r, 'tekrar').length); assert.deepEqual([tur(r, 'celiski')[0].bilerek, tur(r, 'celiski')[0].yerler[1].satir, r.kontrol.eski], [true, 3, true]);
  fs.writeFileSync(ALT, '- Use npm for this package only.\n'); r = await bekle((r) => !tur(r, 'celiski').length);
  r = (await sor()).j; assert.equal(tur(r, 'celiski')[0].bilerek, false);
  claudeYaz(`console.log(JSON.stringify({type:'result',is_error:false,result:'sorry'}))`); s = await sor(); assert.equal(s.kod, 500); assert.match(s.j.hata, /could not be read/);
  assert.equal(tur(await al(), 'celiski').length, 1);   // başarısız kontrol öncekini silmez
  claudeYaz(`setInterval(()=>{},1e3)`); const is = sor(); await bekle((r) => r.kosuyor); assert.equal((await sor()).kod, 409);
  await api('kural-dur', { alan: 'Kurallı' }); assert.equal((await is).j.hata, 'Stopped.'); assert.equal((await al()).kosuyor, false);
  for (const a of ['genel', 'yok']) assert.equal((await api('kurallar?a=' + a)).kod, 400);
  fs.rmSync(path.join(T, 'kok/Kurallı'), { recursive: true });
});
test('detay haritası: çağrı doğru kutulara düşer, komutun kendisi taşınmaz', () => {
  const k = (ad, g, yollar = []) => kutular(ad, g, { yerler: yerler(ad, g), yollar, goreli: (p) => p.replace('/a/', '') }).map((x) => `${x.g}:${x.ad}`);
  assert.deepEqual(['/a/x.MD', '/a/b.tsx', '/a/Dockerfile', '/a/.gitignore', '/a/f.png', '/a/dosya'].map(dosyaGrubu), ['md', 'kod', 'kod', 'kod', 'diger', 'diger']);
  assert.deepEqual(k('Edit', { file_path: '/a/s/b.js' }, ['/a/s/b.js']), ['kod:s/b.js']);
  assert.deepEqual(k('Bash', { command: 'KEY=cokgizli gh pr list --token cokgizli' }), ['terminal:gh', 'site:github.com']);
  assert.deepEqual(k('Bash', { command: 'cd /a && npm test' }), ['terminal:npm']);
  for (const command of ['for x in 1; do y; done', 'P="/a/gizli not.md"; cat "$P"', '"$BIN" x']) assert.deepEqual(k('Bash', { command }), ['terminal:']);
  assert.deepEqual(k('Grep', { pattern: 'x' }), ['terminal:']); assert.deepEqual(k('WebFetch', { url: 'https://x.com/a?k=gizli' }), ['site:x.com']); assert.deepEqual(k('ToolSearch', {}), []);
  assert.deepEqual([aciklama('Bash', { command: 'cat x' }), aciklama('Bash', { command: 'cat x', description: 'Oku' }), aciklama('Bash', null), aciklama('Grep', { pattern: 'x' }), aciklama('Read', { file_path: '/a/b.md' })], ['', 'Oku', '', 'x', 'b.md']);
});
test('detay haritası: ajanın son 24 saati, olmayan iş işaretli ve canlı olay kutularıyla gelir', async () => {
  const simdi = Date.now(), dosya = KAYIT + '/' + '22222222-2222-4222-8222-222222222222.jsonl', satir_ = (type, content, z = simdi) => JSON.stringify({ type, timestamp: new Date(z).toISOString(), message: { content } }) + '\n';
  const cagri = (id, name, input, z) => satir_('assistant', [{ type: 'tool_use', id, name, input }], z), kod = path.join(T, 'kok/Ajan Bir/src/a.js');
  y(dosya, cagri('d0', 'Read', { file_path: kod }, simdi - 2 * 864e5) + cagri('d1', 'Edit', { file_path: kod, old_string: 'a', new_string: 'a\nb' }) + cagri('d2', 'Edit', { file_path: kod, old_string: 'yok', new_string: 'x' })
    + satir_('user', [{ type: 'tool_result', tool_use_id: 'd2', is_error: true, content: 'x' }]) + cagri('d3', 'Bash', { command: 'git push https://cokgizli@github.com/a/b', description: 'Gönder' }) + cagri('d4', 'Read', { file_path: DIL }));
  const { kod: durum_, j } = await api('detay?a=' + encodeURIComponent('Ajan Bir')); assert.equal(durum_, 200); assert.equal(j.kesik, false); assert.ok(!JSON.stringify(j).includes('cokgizli'));
  const bul = (id) => j.liste.find((x) => x.id === id); assert.equal(bul('d0'), undefined);
  assert.deepEqual([bul('d1').d, bul('d1').ey, bul('d1').h], [[{ g: 'kod', tur: 'dosya', ad: 'src/a.js' }], { ne: 'yaz', arti: 1, eksi: 0 }, undefined]); assert.equal(bul('d2').h, true);
  assert.deepEqual([bul('d3').ne, bul('d3').d[0].ad], ['Gönder', 'git']); assert.deepEqual(bul('d4').d, [{ g: 'md', tur: 'dosya', ad: 'kurallar/dil.md', yol: DIL }]);
  assert.equal((await api('detay?a=yok')).kod, 400);
  const r = await fetch(`${U}/api/olay?k=${K}`), o = r.body.getReader(), c = new TextDecoder(); let s = ''; const son = setTimeout(() => o.cancel(), 10e3);
  fs.appendFileSync(path.join(T, dosya), cagri('d5', 'Write', { file_path: kod, content: 'x\n' }) + satir_('user', [{ type: 'tool_result', tool_use_id: 'd5', is_error: true, content: 'x' }]));
  while (!/"e":"bitir","id":"d5"/.test(s)) { const { value, done } = await o.read(); if (done) break; s += c.decode(value, { stream: true }); }
  clearTimeout(son); await o.cancel(); const olay = s.split('\n').filter((x) => x.startsWith('data: ')).map((x) => JSON.parse(x.slice(6)));
  assert.deepEqual(olay.find((x) => x.e === 'basla' && x.id === 'd5').d, [{ g: 'kod', tur: 'dosya', ad: 'src/a.js' }]); assert.equal(olay.find((x) => x.e === 'bitir' && x.id === 'd5').h, true);
  fs.rmSync(path.join(T, dosya));
});
test('kayıtlı sohbetler: diske yazılır, yeniden açılışta okunur, bozuk dosya ve geçersiz yol atlanır', () => {
  const veri = path.join(T, 'sk-veri'), hata = (kod, msg) => Object.assign(new Error(msg), { kod });
  const id1 = '44444444-4444-4444-8444-444444444444', id2 = '55555555-5555-4555-8555-555555555555';
  const d = sohbetKayitDefteri({ veri, hata });
  d.kaydet({ id: id1, yer: 'panel', alan: 'Ajan Bir', motor: 'claude', oturum: SOHBET, kayit: [{ t: 'ben', metin: 'İlk sohbet' }, { t: 'o', metin: 'Yanıt' }] });
  d.kaydet({ id: id2, yer: 'ajan:Ajan Bir', alan: 'Ajan Bir', motor: 'gemini', kayit: [{ t: 'ben', metin: 'Harita notu' }, { t: 'bilinmeyen', metin: 'x' }] });
  assert.throws(() => d.kaydet({ id: '../kacak', yer: 'panel', kayit: [] }), (e) => e.kod === 400);
  assert.throws(() => d.kaydet({ id: id1, yer: 'ajan:__proto__', kayit: [] }), (e) => e.kod === 400);
  assert.throws(() => d.oku('yok'), (e) => e.kod === 400);
  fs.writeFileSync(path.join(veri, 'sohbetler', '66666666-6666-4666-8666-666666666666.json'), '{bozuk');
  const d2 = sohbetKayitDefteri({ veri, hata });
  const l = d2.liste();
  assert.deepEqual(l.acik, { panel: id1, 'ajan:Ajan Bir': id2 });
  assert.equal(l.liste.length, 2);
  assert.deepEqual(d2.oku(id2).kayit, [{ t: 'ben', metin: 'Harita notu' }]);
  assert.equal(d2.oku(id1).baslik, 'İlk sohbet');
  d2.aktifSec('panel', null);
  assert.equal(d2.liste().acik.panel, undefined);
  assert.equal(d2.liste().liste.length, 2);
  d2.sil(id1);
  assert.equal(d2.liste().liste.length, 1);
  assert.throws(() => d2.oku(id1), (e) => e.kod === 404);
});
test('kayıtlı sohbetler API: /gorsel sunar, kullanılan görsel 30 gün sonra da silinmez, dal kopyası kontrol edilir', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const g1 = (await api('gorsel', { veri: png })).j.id, id = '77777777-7777-4777-8777-777777777777';
  const img = await fetch(`${U}/gorsel?k=${K}&id=${g1}`);
  assert.equal(img.status, 200); assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal((await fetch(`${U}/gorsel?id=${g1}`)).status, 403);
  assert.equal((await fetch(`${U}/gorsel?k=${K}&id=../devir.json`)).status, 404);
  assert.equal((await fetch(`${U}/gorsel?k=${K}&id=yok.png`)).status, 404);
  assert.equal((await api('kayitli-sohbet', { id, yer: 'panel', alan: 'Ajan Bir', kayit: [{ t: 'ben', metin: 'Foto', gorseller: [{ id: g1, ad: 'a.png' }] }] })).kod, 200);
  const p1 = path.join(T, 'veri/gorseller', g1), eski = new Date(Date.now() - 35 * 864e5);
  fs.utimesSync(p1, eski, eski);
  await api('gorsel', { veri: png });
  assert.ok(fs.existsSync(p1));
  assert.equal((await api('kayitli-sohbet-sil', { id })).kod, 200);
  await api('gorsel', { veri: png });
  assert.ok(!fs.existsSync(p1));
  assert.deepEqual((await api('dal?a=Ajan%20Bir&kopya=clue-12345678')).j, { dal: null, kopyaVar: false });
});

// ---------- kızıl elma / swarm ----------
test('sürü yardımcıları: hedef tamamlama işareti ve tur isteği doğru üretilir', () => {
  assert.deepEqual(hedefTamamMi('İş bitti.\n[GOAL_REACHED]'), { tamam: true, temiz: 'İş bitti.' });
  assert.deepEqual(hedefTamamMi('Tamamlandı\n  [hedef_tamam]  '), { tamam: true, temiz: 'Tamamlandı' });
  assert.deepEqual(hedefTamamMi('Hâlâ sürüyor, sonra [GOAL_REACHED] yazılır'), { tamam: false, temiz: 'Hâlâ sürüyor, sonra [GOAL_REACHED] yazılır' });
  assert.equal(ozetCikar('Satır 1\n\n\nSatır 2\n[GOAL_REACHED]', 100), 'Satır 1\nSatır 2');
  const p = turIstegi({
    gorev: { hedef: 'API testlerini tamamla', ayar: { turSiniri: 5, mod: 'duzenle' }, uyeler: [{ id: '1', ad: 'Ajan Bir', rol: 'Builder', motor: 'claude' }, { id: '2', ad: 'Ajan İki', rol: 'Reviewer', motor: 'claude' }] },
    uye: { id: '1', ad: 'Ajan Bir', rol: 'Builder' },
    tur: 2,
    pano: [{ tur: 1, ad: 'Ajan İki', rol: 'Reviewer', ozet: 'İlk tur kontrol edildi', dosyalar: ['/x/a.js'], hedefTamam: false, hata: false }],
    yonlendirmeler: [{ tur: 2, metin: 'Hızlandır' }, { tur: 3, metin: 'Gelecek tur' }],
    kisa: true,
  });
  for (const parca of ['API testlerini tamamla', 'Round 2 of 5', 'Builder', 'Reviewer', 'İlk tur kontrol edildi', 'Hızlandır', '[GOAL_REACHED]', '5 short bullets']) assert.ok(p.includes(parca), parca);
  assert.ok(!p.includes('Gelecek tur'));
});

test('sürü etkileşim özeti: markdown gürültüsünü temizler ve aynı turda aynı çifti tekilleştirir', () => {
  const ham = '```js\n```\n## Başlık\n- **Kalın** ve _eğik_ `kod` [bağlantı](https://ornek.test)\n> Alıntı   satırı\n[GOAL_REACHED]';
  assert.equal(etkilesimOzeti(ham), 'Başlık Kalın ve eğik kod bağlantı Alıntı satırı');
  assert.equal(etkilesimOzeti('   ###   \n-  '), '');
  assert.equal(etkilesimOzeti('Uzun   metin   örneği', 10), 'Uzun meti…');

  const veri = path.join(T, 'suru-tekil-veri');
  fs.mkdirSync(veri, { recursive: true });
  const gid = '88888888-8888-4888-8888-888888888888';
  fs.writeFileSync(path.join(veri, 'suru.json'), JSON.stringify({
    gorevler: [{
      id: gid,
      durum: 'tamam',
      tur: 3,
      uyeler: [],
      etkilesimler: [
        { id: 'e0', tur: 2, kaynakId: 'u1', hedefId: 'u1', ozet: 'Kendine mesaj' },
        { id: 'e1', tur: 2, kaynakId: 'u1', hedefId: 'u2', ozet: '###   ' },
        { id: 'e2', tur: 2, kaynakId: 'u1', hedefId: 'u2', ozet: '**İlk**   mesaj' },
        { id: 'e3', tur: 2, kaynakId: 'u2', hedefId: 'u1', ozet: 'Aynı tur ters yön' },
        { id: 'e4', tur: 3, kaynakId: 'u2', hedefId: 'u1', ozet: '- Yeni tur mesajı' },
      ],
    }],
  }));

  const d = suruDefteri({ veri });
  const liste = d.durum().gorevler[0].etkilesimler;
  assert.deepEqual(liste.map((x) => ({ id: x.id, tur: x.tur, ozet: x.ozet })), [
    { id: 'e2', tur: 2, ozet: 'İlk mesaj' },
    { id: 'e4', tur: 3, ozet: 'Yeni tur mesajı' },
  ]);
  const diskteki = JSON.parse(fs.readFileSync(path.join(veri, 'suru.json'), 'utf8'));
  assert.equal(diskteki.gorevler[0].etkilesimler.length, 2);
  assert.equal(diskteki.gorevler[0].etkilesimler[0].ozet, 'İlk mesaj');
});

test('sürü API: doğrulama, iki turlu ortak pano, canlı SSE ve durdur/sil akışı', async () => {
  const hataKod = async (g) => (await api('suru-basla', g)).kod;
  assert.equal(await hataKod({ hedef: '', uyeler: [{ alan: 'Ajan Bir' }] }), 400);
  assert.equal(await hataKod({ hedef: 'X', uyeler: [] }), 400);
  assert.equal(await hataKod({ hedef: 'X', uyeler: [{ alan: 'genel' }] }), 400);
  assert.equal(await hataKod({ hedef: 'X', uyeler: [{ alan: 'olmayan' }] }), 400);

  const claudeler = ['bin/claude', 'bin/claude.js', 'bin/claude.cmd'].map((x) => path.join(T, x));
  const onceki = claudeler.map((p) => (fs.existsSync(p) ? fs.readFileSync(p) : null));
  const sayacDosya = path.join(T, 'suru-prompt.log');
  fs.rmSync(sayacDosya, { force: true });

  claudeYaz(`let g='';process.stdin.on('data',(d)=>g+=d).on('end',()=>{
    const yaz=(o)=>process.stdout.write(JSON.stringify(o)+'\\n');
    if(g.includes('SLOW-SWARM')){setInterval(()=>{},1e3);return;}
    const round2=g.includes('ROUND-1-DONE');
    fs.appendFileSync(${JSON.stringify(sayacDosya)}, JSON.stringify({round2, hasBoard:g.includes('Shared board')})+'\\n');
    yaz({type:'system',subtype:'init',session_id:'${SOHBET}'});
    const metin=round2?'Round 2 finished\\n[GOAL_REACHED]':'ROUND-1-DONE by '+process.cwd().split(/[\\\\/]/).pop();
    yaz({type:'assistant',message:{content:[{type:'tool_use',id:'t1',name:'Edit',input:{file_path:${JSON.stringify(NOT)},old_string:'a',new_string:'b'}}]}});
    yaz({type:'stream_event',parent_tool_use_id:null,event:{type:'content_block_delta',delta:{type:'text_delta',text:metin}}});
    yaz({type:'result',is_error:false,result:metin});
  });`);

  const rOlay = await fetch(`${U}/api/olay?k=${K}`);
  const reader = rOlay.body.getReader(), dec = new TextDecoder();
  let sseBuf = '';
  const olayOkuma = (async () => {
    const bitis = Date.now() + 12000;
    while (Date.now() < bitis && !sseBuf.includes('"e":"etkilesim"')) {
      const { value, done } = await Promise.race([reader.read(), new Promise((ok) => setTimeout(() => ok({ done: true }), 12000))]);
      if (done) break;
      sseBuf += dec.decode(value, { stream: true });
    }
  })();

  try {
    const b = await api('suru-basla', {
      hedef: 'Hedefe ilerle',
      uyeler: [{ alan: 'Ajan Bir', rol: 'Builder', motor: 'claude' }, { alan: 'Ajan İki', rol: 'Reviewer', motor: 'claude' }],
      ayar: { mod: 'duzenle', calisma: 'paralel', turSiniri: 5, bekleme: 0 },
    });
    assert.equal(b.kod, 200, JSON.stringify(b.j));
    const gid = b.j.gorev.id;

    let son = null;
    for (let i = 0; i < 120; i++) {
      const d = (await api('suru')).j;
      son = d.gorevler.find((x) => x.id === gid);
      if (son && son.durum === 'tamam' && !d.aktifId) break;
      await new Promise((ok) => setTimeout(ok, 100));
    }
    await olayOkuma;
    assert.ok(sseBuf.includes('"t":"suru"'), 'SSE suru olayi bekleniyordu');
    assert.ok(sseBuf.includes('"e":"etkilesim"'), 'SSE etkilesim olayi bekleniyordu');
    const etkilesimOlaylari = sseBuf.split('\n')
      .filter((x) => x.startsWith('data:'))
      .map((x) => JSON.parse(x.slice(5)))
      .filter((x) => x.t === 'suru' && x.e === 'etkilesim');
    assert.ok(etkilesimOlaylari.some((x) => x.id === gid && x.kayit?.kaynakId !== x.kayit?.hedefId && x.kayit?.ozet), 'SSE etkilesim kaydı geçerli olmalı');
    assert.equal(son.durum, 'tamam');
    assert.equal(son.tur, 2);
    assert.equal(son.pano.length, 4);
    assert.ok(Array.isArray(son.etkilesimler) && son.etkilesimler.length > 0, 'gorev.etkilesimler dolu olmalı');
    assert.ok(son.etkilesimler.every((x) => x.kaynakId !== x.hedefId && x.ozet), 'etkileşim kaynağı, hedefi ve özeti geçerli olmalı');
    assert.ok(son.uyeler.every((u) => u.hedefTamam));
    const log = fs.readFileSync(sayacDosya, 'utf8').trim().split('\n').map((x) => JSON.parse(x));
    assert.ok(log.some((x) => x.round2 && x.hasBoard), 'Round 2 must receive Round 1 shared board');
    assert.equal((await api('suru-uye-ekle', { id: gid, alan: 'Ajan Bir' })).kod, 409);
    assert.equal((await api('suru-sil', { id: gid })).kod, 200);

    // Sürekli mod: çakışma (409), yönlendirme, canlı ajan ekleme/çıkarma ve durdurma
    const b2 = await api('suru-basla', {
      hedef: 'SLOW-SWARM test',
      uyeler: [{ alan: 'Ajan Bir', motor: 'claude' }],
      ayar: { mod: 'oku', calisma: 'paralel', turSiniri: 0, bekleme: 10 },
    });
    assert.equal(b2.kod, 200);
    const gid2 = b2.j.gorev.id;
    const ilkUye = b2.j.gorev.uyeler[0].id;
    assert.equal(await hataKod({ hedef: 'Baska', uyeler: [{ alan: 'Ajan Bir' }] }), 409);
    assert.equal((await api('suru-uye-ekle', { id: gid2, alan: 'genel' })).kod, 400);
    const eklenen = await api('suru-uye-ekle', { id: gid2, alan: 'Ajan İki', rol: 'Tester', motor: 'claude', model: 'claude-sonnet-4-6' });
    assert.equal(eklenen.kod, 200);
    assert.equal(eklenen.j.uye.model, 'claude-sonnet-4-6');
    assert.equal(eklenen.j.gorev.uyeler.length, 2);
    assert.ok(eklenen.j.gorev.akis.some((x) => x.t === 'uyeEkle'));
    const cikarilan = await api('suru-uye-cikar', { id: gid2, uyeId: eklenen.j.uye.id });
    assert.equal(cikarilan.kod, 200);
    assert.equal(cikarilan.j.gorev.uyeler.length, 1);
    assert.equal((await api('suru-uye-cikar', { id: gid2, uyeId: ilkUye })).kod, 400);
    assert.equal((await api('suru-yonlendir', { id: gid2, metin: 'Test notu' })).kod, 200);
    assert.equal((await api('suru-dur', { id: gid2 })).kod, 200);
    const g2 = (await api('suru')).j.gorevler.find((x) => x.id === gid2);
    assert.equal(g2.durum, 'durdu');
    assert.equal(g2.yonlendirmeler[0].metin, 'Test notu');
    assert.equal((await api('suru-sil', { id: gid2 })).kod, 200);
    assert.ok(!(await api('suru')).j.gorevler.some((x) => x.id === gid2));
  } finally {
    await reader.cancel();
    fs.rmSync(sayacDosya, { force: true });
    claudeler.forEach((p, i) => { if (onceki[i]) { fs.writeFileSync(p, onceki[i]); fs.chmodSync(p, 0o755); } else fs.rmSync(p, { force: true }); });
  }
});

test('sürü duraklatılıp devam eder, tamamlanan sürü yeniden başlatılabilir', async () => {
  const claudeler = ['bin/claude', 'bin/claude.js', 'bin/claude.cmd'].map((x) => path.join(T, x));
  const onceki = claudeler.map((p) => (fs.existsSync(p) ? fs.readFileSync(p) : null));
  claudeYaz(`let g='';process.stdin.on('data',(d)=>g+=d).on('end',()=>{
    const yaz=(o)=>process.stdout.write(JSON.stringify(o)+'\\n');
    yaz({type:'system',subtype:'init',session_id:'${SOHBET}'});
    if(g.includes('PAUSE-SWARM')){
      setTimeout(()=>{
        const m='ROUND-1-PAUSE';
        yaz({type:'stream_event',parent_tool_use_id:null,event:{type:'content_block_delta',delta:{type:'text_delta',text:m}}});
        yaz({type:'result',is_error:false,result:m});
      },120);
      return;
    }
    const metin='FAST-SWARM-DONE\\n[GOAL_REACHED]';
    yaz({type:'stream_event',parent_tool_use_id:null,event:{type:'content_block_delta',delta:{type:'text_delta',text:metin}}});
    yaz({type:'result',is_error:false,result:metin});
  });`);
  const bekle = async (f) => { for (let i = 0; i < 120; i++) { const x = await f(); if (x) return x; await new Promise((ok) => setTimeout(ok, 50)); } assert.fail('sürü durumu zamanında değişmedi'); };
  try {
    const basla = async (hedef, turSiniri = 0) => (await api('suru-basla', {
      hedef, uyeler: [{ alan: 'Ajan Bir', rol: 'Tester', motor: 'claude' }],
      ayar: { mod: 'oku', calisma: 'paralel', turSiniri, bekleme: 0 },
    })).j.gorev;
    const durumu = async (id) => (await api('suru')).j.gorevler.find((x) => x.id === id);

    const duraklayan = await basla('PAUSE-SWARM');
    assert.equal((await api('suru-duraklat', { id: duraklayan.id })).kod, 200);
    assert.equal((await durumu(duraklayan.id)).durum, 'duraklatildi');
    await bekle(async () => !(await api('suru')).j.aktifId);
    assert.equal((await api('suru-devam', { id: duraklayan.id })).kod, 200);
    assert.equal((await durumu(duraklayan.id)).durum, 'calisiyor');
    assert.equal((await api('suru-dur', { id: duraklayan.id })).kod, 200);
    assert.equal((await api('suru-sil', { id: duraklayan.id })).kod, 200);

    const tamamlanan = await basla('FAST-SWARM', 1);
    await bekle(async () => { const x = await durumu(tamamlanan.id); return x?.durum === 'tamam' ? x : null; });
    assert.equal((await api('suru-devam', { id: tamamlanan.id })).kod, 200);
    await bekle(async () => { const d = (await api('suru')).j; const x = d.gorevler.find((g) => g.id === tamamlanan.id); return !d.aktifId && x?.durum === 'tamam' && x.pano.length >= 2 ? x : null; });
    assert.equal((await api('suru-sil', { id: tamamlanan.id })).kod, 200);
  } finally {
    const a = (await api('suru')).j.aktifId;
    if (a) await api('suru-dur', { id: a });
    claudeler.forEach((p, i) => { if (onceki[i]) { fs.writeFileSync(p, onceki[i]); fs.chmodSync(p, 0o755); } else fs.rmSync(p, { force: true }); });
  }
});

test('masaüstü Antigravity: aktif oturum eşleşen ajanın klasöründe Gemini olarak görünür', async () => {
  assert.equal(antigravityAcikMi(['73508 1 /Applications/Antigravity.app/Contents/MacOS/Antigravity']), true);
  assert.equal(antigravityAcikMi(['73849 73508 /Applications/Antigravity.app/Contents/Resources/bin/language_server --override_ide_name antigravity']), true);
  assert.equal(antigravityAcikMi(['100 1 /usr/bin/vim antigravity']), false);

  const brain = path.join(T, 'agy-brain');
  const logDir = path.join(brain, 'conv-1', '.system_generated', 'logs');
  fs.mkdirSync(logDir, { recursive: true });
  const trFile = path.join(logDir, 'transcript.jsonl');
  fs.writeFileSync(trFile, JSON.stringify({ model: 'gemini-4-neon-medium', content: `gizli not ${path.join(T, 'Ajan Bir', 'README.md')}` }) + '\n');
  const alanlar = [{ id: 'Ajan Bir', kok: path.join(T, 'Ajan Bir') }, { id: 'genel', kok: path.join(T, 'claude') }];
  const bulunan = await antigravityDurumu(brain, alanlar, Date.now());
  assert.equal(bulunan.length, 1);
  assert.deepEqual(bulunan[0], { motor: 'gemini', durum: 'calisiyor', model: 'gemini-4-neon-medium', bizim: false, klasor: path.join(T, 'Ajan Bir'), sahip: null });
  const dag = dagit(alanlar, bulunan, []);
  assert.equal(dag.disarda.length, 1);
  assert.equal(dag.disarda[0].alan, 'Ajan Bir');
  assert.equal(dag.disarda[0].motor, 'gemini');
  // 20 dakika önceki oturum yok sayılır
  assert.deepEqual(await antigravityDurumu(brain, alanlar, Date.now() + 20 * 60e3), []);
});

test('sürü otomatik devir: Claude limite takılınca aynı turda kurulu Gemini motoruna geçer', async () => {
  const claudeler = ['bin/claude', 'bin/claude.js', 'bin/claude.cmd'].map((x) => path.join(T, x));
  const onceki = claudeler.map((p) => (fs.existsSync(p) ? fs.readFileSync(p) : null));
  const agySil = () => { for (const x of ['agy', 'agy.js', 'agy.cmd']) fs.rmSync(path.join(T, 'bin', x), { force: true }); };
  claudeYaz(`process.stdin.resume();process.stdin.on('end',()=>{
    process.stdout.write(JSON.stringify({type:'result',is_error:true,result:"You've hit your weekly limit · out of usage credits"})+'\\n');
  });`);
  komutYaz('agy', `if(process.argv[2]==='models'){process.stdout.write('gemini-4-neon-medium\\n');process.exit(0);}
    yaz({event:'init',conversation_id:'${SOHBET}',init:{model:'gemini-4-neon-medium'}});
    yaz({event:'step_update',step_update:{conversation_id:'${SOHBET}',step_index:1,step_type:'agent_response',text_delta:'Gemini devraldı\\n[GOAL_REACHED]'}});
    yaz({event:'result',result:{status:'SUCCESS'}});`);
  try {
    const b = await api('suru-basla', {
      hedef: 'Limit devir testi',
      uyeler: [{ alan: 'Ajan Bir', rol: 'Builder', motor: 'claude', model: 'opus' }],
      ayar: { mod: 'oku', calisma: 'paralel', turSiniri: 2, bekleme: 0 },
    });
    assert.equal(b.kod, 200, JSON.stringify(b.j));
    const gid = b.j.gorev.id;
    let son = null;
    for (let i = 0; i < 120; i++) {
      const d = (await api('suru')).j;
      son = d.gorevler.find((x) => x.id === gid);
      if (son && son.durum !== 'calisiyor' && !d.aktifId) break;
      await new Promise((ok) => setTimeout(ok, 100));
    }
    assert.equal(son.durum, 'tamam');
    assert.equal(son.tur, 1);
    assert.equal(son.uyeler[0].motor, 'gemini');
    assert.equal(son.uyeler[0].hedefTamam, true);
    assert.ok(son.akis.some((x) => x.t === 'devir'), 'devir olayi bekleniyordu');
    assert.equal((await api('suru-sil', { id: gid })).kod, 200);
  } finally {
    agySil();
    claudeler.forEach((p, i) => { if (onceki[i]) { fs.writeFileSync(p, onceki[i]); fs.chmodSync(p, 0o755); } else fs.rmSync(p, { force: true }); });
  }
});
test('sürü API geçersiz gövdelerde 500 yerine 400 JSON döner', async () => {
  for (const yol of ['suru-basla', 'suru-dur', 'suru-duraklat', 'suru-devam', 'suru-yonlendir', 'suru-uye-ekle', 'suru-sil']) {
    const res = await fetch(`${U}/api/${yol}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-anahtar': K },
      body: 'null',
    });
    assert.equal(res.status, 400, `${yol} null gövdede 400 dönmeli`);
    const j = await res.json();
    assert.equal(typeof j?.hata, 'string');
  }
  assert.equal((await api('suru-dur', { id: 'gecersiz-id' })).kod, 400);
  assert.equal((await api('suru-basla', { hedef: '   ', uyeler: [{ alan: 'Ajan Bir' }] })).kod, 400);
  assert.equal((await api('suru-basla', { hedef: 'Deneme', uyeler: [] })).kod, 400);
});

test('çeviri sözlükleri en ve tr birebir aynı anahtarlara ve yer tutuculara sahiptir', () => {
  const okuJson = (p) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, p), 'utf8'));
  const en = okuJson('public/diller/en.json');
  const tr = okuJson('public/diller/tr.json');
  assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort());
  const yerTutucular = (v) => {
    const metinler = typeof v === 'string' ? [v] : [v?.one, v?.other].filter(Boolean);
    return [...new Set(metinler.flatMap((m) => [...m.matchAll(/\{(\w+)\}/g)].map((x) => x[1])))].sort();
  };
  for (const [k, ev] of Object.entries(en)) {
    const tv = tr[k];
    for (const v of [ev, tv]) {
      if (typeof v === 'string') assert.ok(v.length > 0, `boş çeviri: ${k}`);
      else {
        assert.equal(typeof v, 'object', `geçersiz çeviri tipi: ${k}`);
        assert.ok(typeof v.one === 'string' && v.one.length > 0, `eksik one: ${k}`);
        assert.ok(typeof v.other === 'string' && v.other.length > 0, `eksik other: ${k}`);
      }
    }
    assert.deepEqual(yerTutucular(ev), yerTutucular(tv), `yer tutucu uyumsuzluğu: ${k}`);
  }
});

test('uygulama kodundaki statik çeviri anahtarları her iki sözlükte de bulunur', () => {
  const okuJson = (p) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, p), 'utf8'));
  const en = okuJson('public/diller/en.json');
  const tr = okuJson('public/diller/tr.json');
  const dosyalar = [];
  const gez = (d) => {
    for (const g of fs.readdirSync(d, { withFileTypes: true })) {
      const tam = path.join(d, g.name);
      if (g.isDirectory() && g.name !== 'vendor' && g.name !== 'diller') gez(tam);
      else if (g.isFile() && /\.(?:js|mjs)$/.test(g.name) && g.name !== 'test.mjs') dosyalar.push(tam);
    }
  };
  gez(path.join(import.meta.dirname, 'public'));
  for (const g of fs.readdirSync(import.meta.dirname, { withFileTypes: true })) {
    if (g.isFile() && g.name.endsWith('.mjs') && g.name !== 'test.mjs') dosyalar.push(path.join(import.meta.dirname, g.name));
  }
  const kaynak = dosyalar.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const anahtarlar = new Set([...kaynak.matchAll(/\bcevir\s*\(\s*['"]([a-zA-Z0-9_]+)['"]/g)].map((m) => m[1]));
  for (const k of anahtarlar) {
    assert.ok(Object.hasOwn(en, k), `en.json içinde eksik anahtar: ${k}`);
    assert.ok(Object.hasOwn(tr, k), `tr.json içinde eksik anahtar: ${k}`);
  }
});

test('sıfır npm bağımlılığı ve ReactBits tasarım/erişilebilirlik kontratı korunur', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8'));
  assert.equal(Object.keys(pkg.dependencies || {}).length, 0);
  assert.equal(Object.keys(pkg.devDependencies || {}).length, 0);
  const ortak = fs.readFileSync(path.join(import.meta.dirname, 'public/ortak.js'), 'utf8');
  for (const ad of ['hareketAz', 'isikBagla', 'kademeVer', 'sayiSay', 'sekmeHapKur']) {
    assert.match(ortak, new RegExp(`export\\s+(?:const|function)\\s+${ad}\\b`), `ortak.js ${ad} dışa aktarmalı`);
  }
  assert.match(ortak, /prefers-reduced-motion:\s*reduce/);
  assert.match(ortak, /'aria-hidden':\s*'true'/);
});

test('erişilebilirlik landmark ve sekme ARIA nitelikleri korunur', () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, 'public/index.html'), 'utf8');
  assert.match(html, /id="cubuk"[^>]*role="toolbar"/);
  assert.match(html, /id="tost"[^>]*role="status"[^>]*aria-live="polite"/);
  for (const dosya of ['public/app.js', 'public/kullanim.js', 'public/suru.js']) {
    const src = fs.readFileSync(path.join(import.meta.dirname, dosya), 'utf8');
    assert.match(src, /aria-pressed/, `${dosya} aria-pressed kullanmalı`);
  }
});
test('canlı harita, ayarlar, navigasyon ve sürü iletişim erişilebilirliği korunur', () => {
  const canli = fs.readFileSync(path.join(import.meta.dirname, 'public/canli.js'), 'utf8');
  for (const token of ["role: 'region'", 'aria-expanded', 'aria-controls', 'aria-labelledby', 'aria-description', 'canli-agents-toggle', 'canli-handoff-toggle', 'canli-handoff-body', "closest('.tepsi,.kpencere,.raf')", 'keydown', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape']) {
    assert.ok(canli.includes(token), `canli.js ${token} niteliğini korumalı`);
  }
  const ayarlar = fs.readFileSync(path.join(import.meta.dirname, 'public/ayarlar.js'), 'utf8');
  assert.ok(ayarlar.includes("cevir('mapStyle')"), 'ayarlar.js Harita stili erişilebilirlik etiketini korumalı');
  assert.ok(ayarlar.includes("cevir('settingsAppearance')"), 'ayarlar.js Harita stilini Görünüm bölümünde tutmalı');

  const app = fs.readFileSync(path.join(import.meta.dirname, 'public/app.js'), 'utf8');
  assert.ok(!app.includes('stilSecici()'), 'app.js Genel Bakış üzerinde yinelenen Harita stili seçicisi içermemeli');
  for (const token of ['yan-agents-toggle', 'yan-agents-list', 'surudenDetay', 'detayDonus', "if (yer.g !== 'detay') detayDonus = null"]) {
    assert.ok(app.includes(token), `app.js ${token} navigasyon/panel desteğini korumalı`);
  }

  const suru = fs.readFileSync(path.join(import.meta.dirname, 'public/suru.js'), 'utf8');
  for (const token of ['tabIndex: 0', "'aria-pressed'", "'aria-expanded'", 'etkilesimGrupla', 'sekmeKapYenile', 'data-panel-odak', 'article.surupanokart[tabindex]', 'hataRozeti', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'swLinkFromTo', 'swLinkCount', 'swLinksEmpty', 'swAllMembers']) {
    assert.ok(suru.includes(token), `suru.js ${token} iletişim/erişilebilirlik desteğini korumalı`);
  }

  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  for (const bad of ['var(--panel)', 'var(--border)', 'var(--text)', 'var(--muted)', 'var(--muted-surface)', 'var(--accent)']) {
    assert.ok(!stil.includes(bad), `stil.css tanımsız tema değişkeni içermemeli: ${bad}`);
  }
  assert.ok(stil.includes('.rafic{display:flex;flex-direction:column'), 'stil.css .rafic dikey akışını korumalı');
  assert.ok(stil.includes('.raf.dar,.raf.kapali'), 'stil.css daralmış Handoff panel stilini korumalı');
  assert.ok(stil.includes('.suruog .suruhizli button'), 'stil.css birleşik Swarm alıcı çip stilini korumalı');
});

test('turUyarisi canlı model ve tekrar döngüsü uyarılarını doğru oluşturur ve kapatır', async () => {
  const kutular = new Map([
    ['meta[name=diller]', { content: 'en,tr' }], ['meta[name=anahtar]', { content: 'test' }],
    ['#cubuk', { setAttribute() {} }], ['#yan', { setAttribute() {} }],
  ]);
  const adlar = ['document', 'localStorage', 'navigator', 'fetch', 'addEventListener'];
  const once = Object.fromEntries(adlar.map((ad) => [ad, Object.getOwnPropertyDescriptor(globalThis, ad)]));
  const koy = (ad, value) => Object.defineProperty(globalThis, ad, { value, configurable: true, writable: true });
  const elYap = (tag) => ({
    tagName: String(tag).toUpperCase(), className: '', _text: null, type: '', children: [], attrs: {}, listeners: {}, removed: false,
    get textContent() { return this._text !== null ? this._text : this.children.map((c) => c.textContent).join(''); },
    set textContent(v) { this._text = String(v); },
    setAttribute(k, v) { this.attrs[k] = v; },
    append(...nodes) { for (const n of nodes) this.children.push(typeof n === 'string' || typeof n === 'number' ? { textContent: String(n), children: [] } : n); },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    remove() { this.removed = true; },
  });
  koy('document', { querySelector: (sel) => kutular.get(sel), documentElement: {}, createElement: elYap });
  koy('localStorage', { getItem: () => null });
  koy('navigator', { languages: ['en'], platform: '' });
  koy('fetch', async (url) => ({ json: async () => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'public', String(url)), 'utf8')) }));
  koy('addEventListener', () => {});
  try {
    const { turUyarisi } = await import('./public/sohbet.js?tur-uyari-test');
    const u1 = turUyarisi({ neden: 'model', once: 'opus', sonra: 'claude-sonnet-4', kaynak: 'secim', yeniKaynak: 'oturum' }, 'opus');
    assert.equal(u1.attrs.role, 'status');
    assert.equal(u1.children[0].textContent, METIN.en.selectedModelMismatch);
    const kapat = u1.children.at(-1);
    assert.equal(kapat.textContent, METIN.en.dismissTurnNotice);
    kapat.listeners.click();
    assert.equal(u1.removed, true);

    const u2 = turUyarisi({ neden: 'model', once: 'claude-opus-4', sonra: 'claude-sonnet-4', kaynak: 'yanit', yeniKaynak: 'yanit' }, 'default');
    assert.equal(u2.children[0].textContent, METIN.en.reportedModelChange);

    const u3 = turUyarisi({ neden: 'tekrar' }, 'opus');
    assert.equal(u3.children[0].textContent, METIN.en.possibleRetryLoop);
    assert.equal(u3.children[1].textContent, METIN.en.retryEvidence);
  } finally {
    for (const ad of adlar) {
      if (once[ad]) Object.defineProperty(globalThis, ad, once[ad]);
      else delete globalThis[ad];
    }
  }
});

test('motor bazlı kural hizalama çeviri anahtarları her iki sözlükte bulunur', () => {
  const okuJson = (p) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, p), 'utf8'));
  const en = okuJson('public/diller/en.json');
  const tr = okuJson('public/diller/tr.json');
  const anahtarlar = [
    'engineClaude', 'engineGemini', 'engineCodex', 'engineSelectLabel',
    'engineRulesFor', 'readsFile', 'sharedViaAgents',
    'ruleSyncTitle', 'ruleSyncDesc', 'ruleSyncMissing', 'ruleSyncUnlinked',
    'ruleSyncConnect', 'ruleSyncSeparate', 'ruleSyncDoneShared',
    'ruleSyncDoneSeparate', 'ruleSyncAllGood', 'errRuleSync',
  ];
  const appKaynak = fs.readFileSync(path.join(import.meta.dirname, 'public/app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(import.meta.dirname, 'public/canli.js'), 'utf8');
  for (const k of anahtarlar) {
    assert.equal(typeof en[k], 'string', `en.json eksik: ${k}`);
    assert.equal(typeof tr[k], 'string', `tr.json eksik: ${k}`);
    assert.ok(en[k].length > 0 && tr[k].length > 0, `boş çeviri: ${k}`);
    assert.ok(appKaynak.includes(`'${k}'`) || appKaynak.includes(`"${k}"`), `kullanılmayan yeni anahtar: ${k}`);
  }
});

test('ortakKopruVarMi, ortakKopruEkle ve uyumHesapla motor uyumunu doğru hesaplar', () => {
  assert.equal(ortakKopruVarMi('@AGENTS.md\n'), true);
  assert.equal(ortakKopruVarMi('@./AGENTS.md\n'), true);
  assert.equal(ortakKopruVarMi('```\n@AGENTS.md\n```\n'), false);
  assert.equal(ortakKopruEkle('# Kural\n'), '# Kural\n\n@AGENTS.md\n');
  assert.equal(ortakKopruEkle('# Kural\r\n'), '# Kural\r\n\n@AGENTS.md\n');
  assert.equal(ortakKopruEkle('# Kural\r\n\r\n'), '# Kural\r\n\r\n@AGENTS.md\n');
  assert.equal(ortakKopruEkle('# Kural\n\n@AGENTS.md\n'), '# Kural\n\n@AGENTS.md\n');
  assert.equal(ortakKopruEkle(''), '@AGENTS.md\n');

  const kok = path.join(T, 'uyum-birim');
  const dosyalar = {
    [path.join(kok, 'AGENTS.md')]: '# Ortak\n',
    [path.join(kok, 'CLAUDE.md')]: '# Claude\n',
    [path.join(kok, 'GEMINI.md')]: '# Gemini\n\n@AGENTS.md\n',
  };
  const kopuk = uyumHesapla({
    kok,
    varMi: (p) => Object.hasOwn(dosyalar, p),
    oku: (p) => dosyalar[p] ?? null,
    motorDurum: {
      claude: { [path.join(kok, 'CLAUDE.md')]: { d: 'bastan' } },
      gemini: { [path.join(kok, 'GEMINI.md')]: { d: 'bastan' }, [path.join(kok, 'AGENTS.md')]: { d: 'bastan' } },
      codex: { [path.join(kok, 'AGENTS.md')]: { d: 'bastan' } },
    },
  });
  assert.equal(kopuk.durum, 'kopuk');
  assert.equal(kopuk.uyari, true);
  assert.deepEqual(kopuk.kopukMotorlar, ['claude']);

  dosyalar[path.join(kok, 'CLAUDE.md')] = '# Claude\n\n@AGENTS.md\n';
  const ortak = uyumHesapla({
    kok,
    varMi: (p) => Object.hasOwn(dosyalar, p),
    oku: (p) => dosyalar[p] ?? null,
    motorDurum: {
      claude: { [path.join(kok, 'CLAUDE.md')]: { d: 'bastan' }, [path.join(kok, 'AGENTS.md')]: { d: 'bastan' } },
      gemini: { [path.join(kok, 'GEMINI.md')]: { d: 'bastan' }, [path.join(kok, 'AGENTS.md')]: { d: 'bastan' } },
      codex: { [path.join(kok, 'AGENTS.md')]: { d: 'bastan' } },
    },
  });
  assert.equal(ortak.durum, 'ortak');
  assert.equal(ortak.uyari, false);
});

test('durum motorAjanlar/uyum döner ve POST /api/kural-hizala ortak/ayri kiplerini uygular', async () => {
  assert.equal((await api('yeni-klasor', { ad: 'MotorTest' })).kod, 200);
  const kok = path.join(T, 'kok/MotorTest');
  const agentsP = path.join(kok, 'AGENTS.md');
  const claudeP = path.join(kok, 'CLAUDE.md');
  const geminiP = path.join(kok, 'GEMINI.md');

  let d = (await api('durum')).j;
  assert.equal(d.ajanlar.MotorTest[agentsP]?.d, 'bastan');
  assert.equal(d.motorAjanlar.MotorTest.codex[agentsP]?.d, 'bastan');
  assert.equal(d.motorAjanlar.MotorTest.gemini[agentsP]?.d, 'bastan');
  assert.notEqual(d.motorAjanlar.MotorTest.claude[agentsP]?.d, 'bastan');
  assert.equal(d.uyum.MotorTest.uyari, true);
  assert.deepEqual(d.uyum.MotorTest.eksikDosyalar, ['CLAUDE.md', 'GEMINI.md']);

  const ayri = await api('kural-hizala', { alan: 'MotorTest', kip: 'ayri' });
  assert.equal(ayri.kod, 200);
  assert.ok(fs.existsSync(claudeP) && fs.existsSync(geminiP));
  assert.equal(ayri.j.uyum.durum, 'kopuk');

  d = (await api('durum')).j;
  assert.equal(d.motorAjanlar.MotorTest.claude[claudeP]?.d, 'bastan');
  assert.equal(d.motorAjanlar.MotorTest.gemini[geminiP]?.d, 'bastan');
  assert.equal(d.motorAjanlar.MotorTest.codex[claudeP]?.d, 'habersiz');

  const eskiClaude = oku('kok/MotorTest/CLAUDE.md');
  const ortak = await api('kural-hizala', { alan: 'MotorTest', kip: 'ortak' });
  assert.equal(ortak.kod, 200);
  assert.equal(ortak.j.uyum.durum, 'ortak');
  assert.equal(ortak.j.uyum.uyari, false);
  assert.ok(oku('kok/MotorTest/CLAUDE.md').startsWith(eskiClaude));
  assert.match(oku('kok/MotorTest/CLAUDE.md'), /^@AGENTS\.md$/m);
  assert.match(oku('kok/MotorTest/GEMINI.md'), /^@AGENTS\.md$/m);

  const tekrar = await api('kural-hizala', { alan: 'MotorTest', kip: 'ortak' });
  assert.equal(tekrar.kod, 200);
  assert.deepEqual(tekrar.j.olusturulan, []);
  assert.deepEqual(tekrar.j.guncellenen, []);

  assert.equal((await api('kural-hizala', { alan: 'MotorTest', kip: 'gecersiz' })).kod, 400);
  assert.equal((await api('kural-hizala', { alan: 'genel', kip: 'ortak' })).kod, 400);
  assert.equal((await api('kural-hizala', { alan: 'YokOyle', kip: 'ortak' })).kod, 404);

  assert.equal((await api('yeni-klasor', { ad: 'MotorOrtak' })).kod, 200);
  const ortakKok = path.join(T, 'kok/MotorOrtak');
  fs.rmSync(path.join(ortakKok, 'AGENTS.md'), { force: true });
  y('kok/MotorOrtak/CLAUDE.md', '# Ozel Kural\n');
  const ortakYeni = await api('kural-hizala', { alan: 'MotorOrtak', kip: 'ortak' });
  assert.equal(ortakYeni.kod, 200);
  assert.equal(ortakYeni.j.uyum.durum, 'ortak');
  assert.equal(oku('kok/MotorOrtak/AGENTS.md'), '# Ozel Kural\n');
  assert.match(oku('kok/MotorOrtak/CLAUDE.md'), /^# Ozel Kural\n\n@AGENTS\.md\n$/);
  assert.equal(oku('kok/MotorOrtak/GEMINI.md'), '@AGENTS.md\n');
});

test('motor bazlı UI, canlı harita ve stil kontratları korunur', () => {
  const app = fs.readFileSync(path.join(import.meta.dirname, 'public/app.js'), 'utf8');
  for (const token of ['motorSecici', 'motorRozetleri', 'uyumKarti', 'kural-hizala', 'D.motorAjanlar', "'data-kip': 'ortak'", "'data-kip': 'ayri'", 'ArrowRight', 'ArrowLeft', 'Home', 'End']) {
    assert.ok(app.includes(token), `app.js ${token} içermeli`);
  }
  const canli = fs.readFileSync(path.join(import.meta.dirname, 'public/canli.js'), 'utf8');
  for (const token of ['motorHaritasi', 'D().motorAjanlar', 'ajanAktifMotor', 'hubMotor']) {
    assert.ok(canli.includes(token), `canli.js ${token} içermeli`);
  }
  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  for (const token of ['.motorrozetler', '.motorrozet', '.ajan-motorsec', '.uyumkart', '.ip.m-gemini', '.ip.m-codex']) {
    assert.ok(stil.includes(token), `stil.css ${token} stilini içermeli`);
  }
});

test('sıfır bağımlılık, tema, prefers-reduced-motion, klavye/ARIA ve kapanır panel kontratları korunur', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined, 'package.json dependencies içermemeli');
  assert.equal(pkg.devDependencies, undefined, 'package.json devDependencies içermemeli');

  const html = fs.readFileSync(path.join(import.meta.dirname, 'public/index.html'), 'utf8');
  for (const token of ['id="cubuk" role="toolbar"', 'id="ana" tabindex="-1"', 'id="tost" role="status" aria-live="polite"']) {
    assert.ok(html.includes(token), `index.html ${token} içermeli`);
  }
  assert.ok(!/https?:\/\/|unpkg|jsdelivr|esm\.sh/i.test(html), 'index.html dış CDN içermemeli');

  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  assert.ok(stil.includes('[data-tema=dark]'), 'stil.css koyu tema kuralını korumalı');
  assert.ok(stil.includes('@media (prefers-reduced-motion:reduce)') || stil.includes('@media (prefers-reduced-motion: reduce)'), 'stil.css prefers-reduced-motion kuralını korumalı');

  const ortak = fs.readFileSync(path.join(import.meta.dirname, 'public/ortak.js'), 'utf8');
  for (const token of ['hareketAz', 'sekmeHapKur', "e.setAttribute('aria-hidden', 'true')"]) {
    assert.ok(ortak.includes(token), `ortak.js ${token} içermeli`);
  }

  const app = fs.readFileSync(path.join(import.meta.dirname, 'public/app.js'), 'utf8');
  for (const token of ["'aria-expanded'", "'aria-controls'", "'aria-pressed'", "'aria-current'", 'yan-agents-toggle', 'yan-agents-list']) {
    assert.ok(app.includes(token), `app.js ${token} içermeli`);
  }

  const ayarlar = fs.readFileSync(path.join(import.meta.dirname, 'public/ayarlar.js'), 'utf8');
  for (const token of ["role: 'switch'", "h('fieldset'", "h('legend'"]) {
    assert.ok(ayarlar.includes(token), `ayarlar.js ${token} içermeli`);
  }
});

test('2. tur: kullanım grafikleri ARIA/etkileşim, tasarım tokenları ve aktif sürü önceliği korunur', () => {
  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  for (const token of ['--r-xs', '--t-hizli', '--egri-akis', '--kenar-ince', '--golge-duz']) {
    assert.ok(stil.includes(token), `stil.css ${token} tokenını içermeli`);
  }

  const kullanimJs = fs.readFileSync(path.join(import.meta.dirname, 'public/kullanim.js'), 'utf8');
  for (const token of ["role: 'meter'", "'aria-valuenow'", "'aria-pressed'", "'aria-sort'", "'aria-live': 'polite'", 'kulipucu', 'kulgrafik', 'kullimit']) {
    assert.ok(kullanimJs.includes(token), `kullanim.js ${token} içermeli`);
  }

  const suruJs = fs.readFileSync(path.join(import.meta.dirname, 'public/suru.js'), 'utf8');
  for (const token of ['function gorevSec(', 's.aktifId', 'seciliGorevIdAyarla(s.aktifId)', 'durumNokta']) {
    assert.ok(suruJs.includes(token), `suru.js ${token} içermeli`);
  }

  const ortakJs = fs.readFileSync(path.join(import.meta.dirname, 'public/ortak.js'), 'utf8');
  for (const token of ['export function durumNokta(', 'export function sayiSay(', 'export function bosDurum(', 'export function grafikIpucuKonumla(', 'ui-nokta', 'rb-sayac']) {
    assert.ok(ortakJs.includes(token), `ortak.js ${token} içermeli`);
  }

  const tur2Anahtarlar = [
    'usageTitle', 'perDay', 'apiCost', 'totalTokens', 'chatCount', 'cacheRead',
    'swStatusRunning', 'swStatusDone', 'swStatusPausedError', 'swStatusStopped', 'swStatusIdle',
  ];
  for (const k of tur2Anahtarlar) {
    for (const [dil, sozluk] of [['en', METIN.en], ['tr', METIN.tr], ['az', METIN.az]]) {
      assert.ok(typeof sozluk[k] === 'string' && sozluk[k].length > 0, `${dil}.json: ${k} boş olmamalı`);
    }
  }
});

test('3. tur: Kızıl Elma, uyumkart, kapanır tepsi/raf, turuyari, diyalog geçişi ve kısa etiketler korunur', () => {
  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  for (const token of ['.kizilelma', '.uyumkart', '.tepsi', '.raf.dar,.raf.kapali', '.turuyari', 'dialog[open]', '@keyframes ac']) {
    assert.ok(stil.includes(token), `stil.css ${token} kuralını içermeli`);
  }

  const canli = fs.readFileSync(path.join(import.meta.dirname, 'public/canli.js'), 'utf8');
  for (const token of ['aside.tepsi', 'aside.raf', 'canli-agents-list', 'canli-handoff-body', "'aria-expanded'", "'aria-controls'"]) {
    assert.ok(canli.includes(token), `canli.js ${token} içermeli`);
  }

  const app = fs.readFileSync(path.join(import.meta.dirname, 'public/app.js'), 'utf8');
  for (const token of ['function uyumKarti(', "role: 'region'", "role: 'status'", "'data-kip': 'ortak'", "'data-kip': 'ayri'"]) {
    assert.ok(app.includes(token), `app.js ${token} içermeli`);
  }

  const sohbet = fs.readFileSync(path.join(import.meta.dirname, 'public/sohbet.js'), 'utf8');
  for (const token of ['aside.turuyari', "role: 'status'", "'aria-live': 'polite'"]) {
    assert.ok(sohbet.includes(token), `sohbet.js ${token} içermeli`);
  }

  const tur3Anahtarlar = [
    'dismissTurnNotice', 'close', 'expandList', 'collapseList', 'handOff',
    'ruleSyncTitle', 'ruleSyncConnect', 'ruleSyncSeparate', 'ruleSyncAllGood', 'errRuleSync',
  ];
  for (const k of tur3Anahtarlar) {
    for (const [dil, sozluk] of [['en', METIN.en], ['tr', METIN.tr], ['az', METIN.az]]) {
      assert.ok(typeof sozluk[k] === 'string' && sozluk[k].length > 0, `${dil}.json: ${k} boş olmamalı`);
    }
  }
  assert.ok(METIN.en.close.length <= 8 && METIN.tr.close.length <= 8 && METIN.az.close.length <= 8, 'close etiketi kısa kalmalı');
  assert.ok(METIN.en.dismissTurnNotice.length <= 12 && METIN.tr.dismissTurnNotice.length <= 12 && METIN.az.dismissTurnNotice.length <= 12, 'dismissTurnNotice etiketi kısa kalmalı');
});

test('4. tur: .ui-nokta durumları, açık/koyu tema kontrastı, hareket azaltma ve sözlük tutarlılığı korunur', () => {
  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  for (const token of [
    '.ui-nokta', '.ui-nokta-calisiyor', '.ui-nokta-bekliyor', '.ui-nokta-tamam', '.ui-nokta-hata', '.ui-nokta-bosta',
    ':root:where([data-tema=dark])', '@media (prefers-contrast:more)', '@media (prefers-reduced-motion:reduce)',
  ]) {
    assert.ok(stil.includes(token), `stil.css ${token} kuralını içermeli`);
  }

  const ortak = fs.readFileSync(path.join(import.meta.dirname, 'public/ortak.js'), 'utf8');
  for (const token of ['export function durumNokta(', 'ui-nokta-${sinif}', 'export const hareketAz']) {
    assert.ok(ortak.includes(token), `ortak.js ${token} içermeli`);
  }

  for (const [k, v] of Object.entries(METIN.en)) {
    assert.ok(k in METIN.tr, `tr.json eksik anahtar: ${k}`);
    assert.deepEqual(parcalar(METIN.tr[k]), parcalar(v), `tr.json yer tutucu uyumu: ${k}`);
    if (k in METIN.az) assert.deepEqual(parcalar(METIN.az[k]), parcalar(v), `az.json yer tutucu uyumu: ${k}`);
  }
});

test('1. tur: ayarlar erişilebilirliği, tasarım sınıfları ve en/tr/az sözlük uyumu korunur', () => {
  const ayarlar = fs.readFileSync(path.join(import.meta.dirname, 'public/ayarlar.js'), 'utf8');
  for (const token of ['ayarlist', 'div.ayar', 'label.ayar', 'div.sekme', 'select.dilsec', 'button.dugme', "'aria-checked'", "'aria-describedby'", "'aria-pressed'"]) {
    assert.ok(ayarlar.includes(token), `ayarlar.js ${token} içermeli`);
  }

  const stil = fs.readFileSync(path.join(import.meta.dirname, 'public/stil.css'), 'utf8');
  for (const token of ['.sekme', '.dugme', '.dilsec', '.kart', '.uyumkart']) {
    assert.ok(stil.includes(token), `stil.css ${token} sınıfını içermeli`);
  }

  const yeniAzAnahtarlar = [
    'mapStyleUnderwater', 'usageProvider', 'usageAll',
    'swLinkTitle', 'swLinkFromTo', 'swLinkCount', 'swLinksEmpty',
    'engineClaude', 'engineGemini', 'engineCodex', 'engineSelectLabel',
    'engineRulesFor', 'readsFile', 'sharedViaAgents',
    'ruleSyncTitle', 'ruleSyncDesc', 'ruleSyncMissing', 'ruleSyncUnlinked',
    'ruleSyncConnect', 'ruleSyncSeparate', 'ruleSyncDoneShared',
    'ruleSyncDoneSeparate', 'ruleSyncAllGood', 'errRuleSync',
  ];
  for (const k of yeniAzAnahtarlar) {
    assert.ok(k in METIN.en && k in METIN.tr && k in METIN.az, `${k} en/tr/az sözlüklerinin üçünde de bulunmalı`);
    assert.deepEqual(parcalar(METIN.az[k]), parcalar(METIN.en[k]), `az.json: ${k} yer tutucuları eşleşmeli`);
  }
});

test('hedefUrlBul yalnızca güvenli herkese açık https adreslerini benzersiz olarak ayıklar', () => {
  const metin = [
    'İncele: https://reactbits.dev/, [coss](https://coss.com/ui).',
    'Tekrar: https://reactbits.dev/ ve güvensiz http://example.com/a',
    'Engelli: https://localhost:8791/api https://127.0.0.1/test https://192.168.1.1/x https://10.0.0.1/y https://169.254.169.254/latest https://[::1]/z https://ic.local/a https://kullanici:sifre@example.com/',
  ].join('\n');
  assert.deepEqual(hedefUrlBul(metin), ['https://reactbits.dev/', 'https://coss.com/ui']);
});

test('htmlOzetCikar script/style temizler ve turIstegi kaynakları + gerçek kodlama kurallarını ekler', () => {
  const ozet = htmlOzetCikar(
    '<html><head><title>Örnek &amp; UI</title><meta name="description" content="Temiz &quot;bileşenler&quot;"><script>alert(1)</script><style>.x{}</style></head><body><h1>Başlık 1</h1><h2>Bölüm 2</h2><p>Açıklama metni burada.</p></body></html>',
    'https://ornek.test/ui'
  );
  assert.equal(ozet.baslik, 'Örnek & UI');
  assert.equal(ozet.aciklama, 'Temiz "bileşenler"');
  assert.deepEqual(ozet.basliklar, ['Başlık 1', 'Bölüm 2']);
  assert.ok(!ozet.ozet.includes('alert(1)'));

  const prompt = turIstegi({
    gorev: { hedef: 'Arayüzü geliştir', ayar: { mod: 'duzenle', turSiniri: 3 }, uyeler: [], kaynaklar: [ozet] },
    uye: { id: 'u1', ad: 'Tasarım', rol: 'CSS' },
    tur: 1,
  });
  assert.ok(prompt.includes('## Reference pages (auto-fetched from goal)'));
  assert.ok(prompt.includes('https://ornek.test/ui'));
  assert.ok(prompt.includes('Örnek & UI'));
  assert.ok(prompt.includes('Headings: Başlık 1 / Bölüm 2'));
  assert.ok(prompt.includes('Never invent unused CSS classes'));
});

test('dosyaDogrula geçerli JS/JSON/CSS dosyalarını geçirir, bozuk sözdizimini yakalar', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clue-dogrula-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
    const okJs = path.join(tmp, 'ok.js');
    const badJs = path.join(tmp, 'bad.js');
    const okJson = path.join(tmp, 'ok.json');
    const badJson = path.join(tmp, 'bad.json');
    const okCss = path.join(tmp, 'ok.css');
    const badCss = path.join(tmp, 'bad.css');
    fs.writeFileSync(okJs, 'export const a = 1;\n');
    fs.writeFileSync(badJs, 'export const a = ;\n');
    fs.writeFileSync(okJson, '{"ok":true}\n');
    fs.writeFileSync(badJson, '{"ok":}\n');
    fs.writeFileSync(okCss, '/* } */ .a { content: "{"; }\n');
    fs.writeFileSync(badCss, '.a { color: red;\n');

    const gecerli = await dosyaDogrula([okJs, okJson, okCss], tmp);
    assert.equal(gecerli.tamam, true);
    assert.equal(gecerli.hatalar.length, 0);

    const hatali = await dosyaDogrula([badJs, badJson, badCss], tmp);
    assert.equal(hatali.tamam, false);
    assert.equal(hatali.hatalar.length, 3);
    assert.deepEqual(hatali.hatalar.map((x) => x.dosya).sort(), ['bad.css', 'bad.js', 'bad.json']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('çok motorlu kural keşfi: gizli/global klasörler ve trigger alanları doğru sınıflanır', async () => {
  const ad = 'CokMotorKural';
  const projeKok = path.join(T, 'kok', ad);
  const olusturulan = [
    y(`kok/${ad}/.agents/rules/always.md`, '---\ntrigger: always_on\n---\n# Always\n'),
    y(`kok/${ad}/.agents/rules/ondemand.md`, '---\ntrigger: model_decision\ndescription: On demand\n---\n# OnDemand\n'),
    y(`kok/${ad}/.agent/rules/legacy.md`, '# Legacy\n'),
    y(`kok/${ad}/_agents/rules/alt.md`, '# Alt\n'),
    y(`kok/${ad}/.gemini/rules/gem.md`, '# Gem\n'),
    y(`kok/${ad}/.codex/rules/cdx.md`, '# Cdx\n'),
    y(`kok/${ad}/.codex/AGENTS.md`, '# Codex Agents\n'),
    y('gemini/config/rules/g-always.md', '---\ntrigger: always_on\n---\n# G Always\n'),
    y('gemini/config/rules/g-glob.md', '---\ntrigger: glob\nglobs: "*.js"\n---\n# G Glob\n'),
    y('agents/AGENTS.md', '# Global Agents\n'),
    y('agents/rules/a-rule.md', '# Global A Rule\n'),
    y('codex/AGENTS.override.md', '# Codex Override\n'),
    y('codex/rules/c-rule.md', '# Codex Rule\n'),
    y('agents/skills/g-ag/SKILL.md', '# Global AG Skill\n'),
    y('gemini/config/plugins/notion/skills/n-skill/SKILL.md', '# Notion Plugin Skill\n'),
    y('codex/skills/g-cdx/SKILL.md', '# Global Codex Skill\n'),
  ];
  const [pAlways, pOnDemand, pLegacy, pAlt, pGem, pCdx, pCdxAgents, gAlways, gGlob, gAgents, gARule, gOverride, gCRule, gAgSkill, gPluginSkill, gCdxSkill] = olusturulan;
  try {
    const bekle = async () => {
      for (let i = 0; i < 60; i++) {
        const d = (await api('durum')).j;
        const yollar = new Set(d.dosyalar.map((x) => x.yol));
        if (olusturulan.every((p) => yollar.has(p)) && d.motorAjanlar?.[ad]) return d;
        await new Promise((ok) => setTimeout(ok, 100));
      }
      assert.fail('yeni kural dosyaları taranmadı');
    };
    const d = await bekle();
    const yollar = new Set(d.dosyalar.map((x) => x.yol));
    for (const p of olusturulan) assert.ok(yollar.has(p), `eksik dosya: ${p}`);

    const gm = d.motorAjanlar[ad].gemini;
    for (const p of [pAlways, pLegacy, pAlt, pGem, gAlways, gAgents, gARule]) {
      assert.equal(gm[p]?.d, 'bastan', `gemini bastan olmalı: ${p}`);
    }
    for (const p of [pOnDemand, gGlob, gAgSkill, gPluginSkill]) {
      assert.equal(gm[p]?.d, 'klasor', `gemini koşullu/klasor olmalı: ${p}`);
    }
    assert.equal(gm[gCdxSkill], undefined, 'gemini codex skillini görmemeli');

    const cm = d.motorAjanlar[ad].codex;
    for (const p of [pCdxAgents, pCdx, pAlways, pLegacy, gOverride, gCRule, gAgents, gARule]) {
      assert.equal(cm[p]?.d, 'bastan', `codex bastan olmalı: ${p}`);
    }
    for (const p of [pOnDemand, gAgSkill, gCdxSkill]) {
      assert.equal(cm[p]?.d, 'klasor', `codex koşullu/klasor olmalı: ${p}`);
    }
    assert.equal(cm[gPluginSkill], undefined, 'codex gemini plugin skillini görmemeli');

    const cl = d.motorAjanlar[ad].claude;
    assert.notEqual(cl[pAlways]?.d, 'bastan', 'claude .agents/rules/always.md dosyasını bastan okumamalı');
    assert.notEqual(cl[pCdxAgents]?.d, 'bastan', 'claude .codex/AGENTS.md dosyasını bastan okumamalı');
    for (const p of [gAlways, gGlob, gAgents, gARule, gOverride, gCRule, gAgSkill, gPluginSkill, gCdxSkill]) {
      assert.equal(cl[p], undefined, `claude başka motorun global dosyasını görmemeli: ${p}`);
    }
  } finally {
    fs.rmSync(projeKok, { recursive: true, force: true });
    for (const dir of ['gemini', 'agents', 'codex']) fs.rmSync(path.join(T, dir), { recursive: true, force: true });
    await new Promise((ok) => setTimeout(ok, 350));
  }
});

test('çok motorlu skill ve MCP keşfi: tekrarlar birleşir, gizli değer sızmaz ve kuruluYerler Claude ile sınırlı kalır', async () => {
  const ad = 'CokMotorArac';
  const projeKok = path.join(T, 'kok', ad);
  const SECRET = 'GIZLI-MCP-TOKEN';
  try {
    y(`kok/${ad}/AGENTS.md`, '# Araçlar\n');
    y(`kok/${ad}/.agents/skills/ag-skill/SKILL.md`, '# AG Skill\n');
    y(`kok/${ad}/.agent/skills/ag-skill/SKILL.md`, '# Dup AG Skill\n');
    y(`kok/${ad}/.gemini/skills/gem-skill/SKILL.md`, '# Gem Skill\n');
    y(`kok/${ad}/.codex/skills/cdx-skill/SKILL.md`, '# Cdx Skill\n');
    y('agents/skills/global-ag/SKILL.md', '# Global AG\n');
    y('codex/skills/global-cdx/SKILL.md', '# Global Cdx\n');
    y('gemini/config/skills/global-gem/SKILL.md', '# Global Gem\n');
    y('gemini/config/skills/global-ag/SKILL.md', '# Dup Global AG\n');
    y('gemini/config/plugins/notion/skills/notion-demo/SKILL.md', '# Notion Demo\n');
    y('codex/hooks.json', JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: SECRET }] }] } }));
    y('codex/config.toml', `[mcp_servers.pixellab]\ncommand = "node"\n[mcp_servers.pixellab.env]\nAPI_KEY = "${SECRET}"\n`);
    y('gemini/config/mcp_config.json', JSON.stringify({
      mcpServers: {
        bulut: { serverUrl: `https://example.test/mcp?token=${SECRET}`, headers: { Authorization: SECRET } },
        yerelStd: { command: 'node', args: [SECRET], env: { KEY: SECRET } },
      },
    }));
    y(`kok/${ad}/.agents/mcp_config.json`, JSON.stringify({
      mcpServers: {
        projeMcp: { serverUrl: `https://proje.test/mcp?k=${SECRET}` },
      },
    }));
    y(`kok/${ad}/.gemini/mcp_config.json`, JSON.stringify({
      mcpServers: {
        projeMcp: { serverUrl: `https://dup.test/mcp?k=${SECRET}` },
      },
    }));

    let r;
    for (let i = 0; i < 60; i++) {
      r = await api('araclar?a=' + encodeURIComponent(ad));
      if (r.kod === 200) break;
      await new Promise((ok) => setTimeout(ok, 100));
    }
    assert.equal(r.kod, 200, JSON.stringify(r.j));
    assert.ok(!JSON.stringify(r.j).includes(SECRET), 'gizli token yanıta sızmamalı');

    const skillKey = (s) => `${s.ad}:${s.yer}`;
    const sk = r.j.skill.map(skillKey);
    assert.equal(new Set(sk).size, sk.length, 'skill listesinde tekrar olmamalı');
    for (const beklenen of ['ag-skill:proje', 'gem-skill:proje', 'cdx-skill:proje', 'global-ag:genel', 'global-cdx:genel', 'global-gem:genel', 'notion-demo:genel']) {
      assert.ok(sk.includes(beklenen), `eksik skill: ${beklenen}`);
    }

    const hk = r.j.hook.map((h) => `${h.ad}:${h.yer}`);
    assert.ok(hk.includes('SessionStart:genel'), 'codex SessionStart hook listelenmeli');

    const mcpKey = (m) => `${m.ad}:${m.ek}:${m.yer}`;
    const mk = r.j.mcp.map(mcpKey);
    assert.equal(new Set(r.j.mcp.map((m) => `${m.ad}:${m.yer}`)).size, mk.length, 'mcp listesinde tekrar olmamalı');
    for (const beklenen of ['bulut:http:genel', 'yerelStd:stdio:genel', 'projeMcp:http:proje', 'pixellab:stdio:genel']) {
      assert.ok(mk.includes(beklenen), `eksik mcp: ${beklenen}`);
    }

    const yerler = kuruluYerler({ koklar: [projeKok], claude: path.join(T, 'claude'), claudeJson: path.join(T, 'claude/.claude.json'), tur: 'skill', ad: 'ag-skill' });
    assert.deepEqual(yerler, [], 'kuruluYerler Claude dışındaki skillleri hedeflememeli');
  } finally {
    fs.rmSync(projeKok, { recursive: true, force: true });
    for (const dir of ['gemini', 'agents', 'codex']) fs.rmSync(path.join(T, dir), { recursive: true, force: true });
    await new Promise((ok) => setTimeout(ok, 350));
  }
});

test('skill silme: eklenti skilli korunur, bağımsız skill klasörü bütünüyle çöpe taşınır ve arayüz bağlıdır', async () => {
  const canli = fs.readFileSync(path.join(import.meta.dirname, 'public/canli.js'), 'utf8');
  const app = fs.readFileSync(path.join(import.meta.dirname, 'public/app.js'), 'utf8');
  assert.ok(canli.includes("ctx.sil(p, { kal: true, sonra: () => kartKapat() })") && canli.includes("ikon('cop')"), 'canli.js silme düğmesini içermeli');
  assert.ok(app.includes('sil: (p, secenek) => sil(p,'), 'app.js ctx.sil sağlamalı');

  const pluginSkill = y('gemini/config/plugins/notion/skills/n-skill/SKILL.md', '# Protected\n');
  const skillAd = `clue-skill-cop-${process.pid}`;
  const standaloneSkill = y(`agents/skills/${skillAd}/SKILL.md`, '# Disposable\n');
  const siblingFile = y(`agents/skills/${skillAd}/extra.txt`, 'extra');
  const skillDir = path.dirname(standaloneSkill);
  const tetik = y(`kok/SkillSilTetik/AGENTS.md`, '# Tetik\n');
  const copYolu = path.join(os.homedir(), '.Trash', skillAd);

  try {
    const bekle = async () => {
      for (let i = 0; i < 60; i++) {
        const d = (await api('durum')).j;
        const yollar = new Set(d.dosyalar.map((x) => x.yol));
        if (yollar.has(pluginSkill) && yollar.has(standaloneSkill)) return;
        await new Promise((ok) => setTimeout(ok, 100));
      }
      assert.fail('skill dosyaları taranmadı');
    };
    await bekle();

    const engelli = await api('cop', { p: pluginSkill });
    assert.equal(engelli.kod, 400, JSON.stringify(engelli.j));
    assert.ok(fs.existsSync(pluginSkill), 'eklenti skilli diskte kalmalı');

    if (MAC) {
      const silSonuc = await api('cop', { p: standaloneSkill });
      assert.equal(silSonuc.kod, 200, JSON.stringify(silSonuc.j));
      assert.ok(!fs.existsSync(skillDir) && !fs.existsSync(siblingFile), 'tüm skill klasörü taşınmalı');
      const durumSonra = (await api('durum')).j;
      assert.ok(!durumSonra.dosyalar.some((x) => x.yol === standaloneSkill), 'silinen skill durumdan kalkmalı');
    }
  } finally {
    if (MAC && fs.existsSync(copYolu)) {
      spawnSync('/usr/bin/osascript', ['-l', 'JavaScript', '-e', 'ObjC.import("Foundation"); $.NSFileManager.defaultManager.removeItemAtPathError($.NSProcessInfo.processInfo.environment.objectForKey("CLUE_COP").js, null)'], { env: { ...process.env, CLUE_COP: copYolu } });
    }
    fs.rmSync(path.dirname(tetik), { recursive: true, force: true });
    for (const dir of ['gemini', 'agents']) fs.rmSync(path.join(T, dir), { recursive: true, force: true });
    await new Promise((ok) => setTimeout(ok, 350));
  }
});

test('taranmayan nokta ve derleme klasörlerindeki var olan bağlantılar kırık sayılmaz', async () => {
  const ad = 'TaranmayanBag';
  const projeKok = path.join(T, 'kok', ad);
  try {
    const skill = y(`kok/${ad}/.agents/skills/review/SKILL.md`, '# Review\n');
    y(`kok/${ad}/.github/CONTRIBUTING.md`, '# Contributing\n');
    y(`kok/${ad}/dist/notes.md`, '# Notes\n');
    const docs = y(`kok/${ad}/docs/review.md`, '# Review\n\nÜstten: `.github/CONTRIBUTING.md`\n');
    const agents = y(
      `kok/${ad}/AGENTS.md`,
      [
        '# Rules',
        '',
        '- Review: `.agents/skills/review/SKILL.md`',
        '- [Contributing](.github/CONTRIBUTING.md)',
        '- Import: @.github/CONTRIBUTING.md',
        '- Build: `dist/notes.md`',
        '- Docs: `docs/review.md`',
        '- Missing: `docs/missing.md`',
        '- Missing dot: `.github/missing.md`',
        '- Missing import: @.github/missing-import.md',
      ].join('\n') + '\n',
    );

    let d;
    for (let i = 0; i < 60; i++) {
      d = (await api('durum')).j;
      if (d.dosyalar.some((x) => x.yol === agents) && d.dosyalar.some((x) => x.yol === docs) && d.dosyalar.some((x) => x.yol === skill)) break;
      await new Promise((ok) => setTimeout(ok, 100));
    }
    const ag = d.dosyalar.find((x) => x.yol === agents);
    const dc = d.dosyalar.find((x) => x.yol === docs);
    assert.ok(ag && dc);
    assert.ok(!d.dosyalar.some((x) => x.alan === ad && (x.rel.startsWith('.github/') || x.rel.startsWith('dist/'))), 'taranmayan dosyalar haritaya girmemeli');
    assert.deepEqual(ag.baglar.filter((l) => l.hedef).map((l) => l.hedef).sort(), [docs, skill].sort());
    assert.deepEqual(ag.baglar.filter((l) => l.kirik).map((l) => l.ref).sort(), ['.github/missing-import.md', '.github/missing.md', 'docs/missing.md']);
    assert.deepEqual(dc.baglar.filter((l) => l.kirik), []);
  } finally {
    fs.rmSync(projeKok, { recursive: true, force: true });
    await new Promise((ok) => setTimeout(ok, 350));
  }
});

test('dar pencere: kenar çubuğu çekmece olur, sayfa bütün genişliği alır; 0 değeri yazılır', async () => {
  const oku = (ad) => fs.readFileSync(new URL(`./public/${ad}`, import.meta.url), 'utf8');
  const css = oku('stil.css'), app = oku('app.js');
  assert.match(css, /@media \(max-width:720px\)\{\s*body,body\.yansiz\{grid-template-columns:0 minmax\(0,1fr\) 0\}/);
  assert.ok(css.includes('body.yanac #yan{visibility:visible'), 'açık çekmece görünür');
  assert.ok(app.includes("matchMedia('(max-width:720px)')"), 'kod ve CSS aynı genişliği kullanır');
  assert.ok(app.includes("classList.contains('yanac') && !modalAcik()"), 'Escape çekmeceyi kapatır');
  assert.ok(oku('ortak.js').includes('if (oz != null &&'), 'h() ikinci argüman olarak 0 alınca yazar');
});
