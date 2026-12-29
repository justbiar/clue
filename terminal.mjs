// Terminal: Clue içinde gerçek bir kabuk. npm bağımlılığı olmadan sözde terminal (pty) için sistemin `script` komutu kullanılır.
// Kabuk açılınca önce kendi tty adını yazar. Pencere boyu o tty'ye `stty` ile verilir, kabuktaki program SIGWINCH alır.
import fs from 'node:fs';
import { execFile, spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';
import path, { WINDOWS } from './yol.mjs';
import { MAC, EV, altOrtam } from './sistem.mjs';

export const TERMINAL_VAR = !WINDOWS;
const IZ = /\x1b\]7777;([^\x07]*)\x07/;   // kabuğun yazdığı tty adı, ekrana çıkmaz
const GECMIS = 256e3;                     // sayfa yenilenince yeniden gösterilen son çıktı
const BASLA = 'stty cols "$CLUE_SUTUN" rows "$CLUE_SATIR" 2>/dev/null; printf \'\\033]7777;%s\\007\' "$(tty)"; unset CLUE_SUTUN CLUE_SATIR CLUE_BASLA; exec "${SHELL:-/bin/sh}" -l';
// Mac'teki `script` girdisi soket olunca açılmaz, Node'un boruları ise sokettir. Girdi kabuğun kendi borusundan geçirilir.
// Kabuk kapanınca `cat` girdi beklemeye devam eder, o yüzden süreç grubuna (yalnız bu terminal) TERM gönderilir.
const MAC_AC = 'trap : TERM; cat | { trap : TERM; /usr/bin/script -q /dev/null /bin/sh -c "$CLUE_BASLA"; c=$?; kill -TERM 0; exit $c; }; exit $?';
// Komutu (sh) yeni bir sözde terminalde çalıştırır. Komut CLUE_BASLA içindedir.
export function ptyAc(basla, { kok, env }) {
  const [bin, arg] = MAC ? ['/bin/sh', ['-c', MAC_AC]] : ['script', ['-qfec', '/bin/sh -c "$CLUE_BASLA"', '/dev/null']];
  return spawn(bin, arg, { cwd: kok && fs.existsSync(kok) ? kok : EV, env: { ...env, CLUE_BASLA: basla }, stdio: ['pipe', 'pipe', 'pipe'], detached: true });   // kendi süreç grubu: kapanınca hepsi birlikte kapanır
}
export const ptyKapat = (p) => { try { process.kill(-p.pid, 'SIGHUP'); } catch { p.kill('SIGHUP'); } };
// Terminal çıktısından renk ve imleç kodlarını atar
export const duzYazi = (s) => s.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/\x1b\[\d*C/g, ' ').replace(/\x1b\[[0-9;?<>=]*[ -/]*[@-~]/g, '').replace(/\x1b[@-_]?/g, '').replace(/\r+\n?/g, '\n');
const kabuk = () => (process.env.SHELL && fs.existsSync(process.env.SHELL) ? process.env.SHELL : fs.existsSync('/bin/zsh') ? '/bin/zsh' : '/bin/sh');
const olcu = (n, en, ust) => Math.min(ust, Math.max(en, Math.round(Number(n)) || en));

// yolla(id, { s }) çıktıyı, yolla(id, { son: kod }) kapanışı bildirir
export function terminaller(yolla) {
  const acik = new Map();
  const boyVer = (t) => { if (t.tty && /^\/dev\/[\w/.-]+$/.test(t.tty)) execFile('stty', [MAC ? '-f' : '-F', t.tty, 'cols', String(t.sutun), 'rows', String(t.satir)], () => {}); };
  const oldur = (t) => ptyKapat(t.p);
  function ac({ kok, sutun, satir }) {
    const sh = kabuk(), c = olcu(sutun, 20, 500), r = olcu(satir, 4, 300);
    const env = { ...altOrtam(sh), SHELL: sh, TERM: 'xterm-256color', COLORTERM: 'truecolor', TERM_PROGRAM: 'Clue', LANG: process.env.LANG || 'en_US.UTF-8', CLUE_SUTUN: String(c), CLUE_SATIR: String(r) };
    const p = ptyAc(BASLA, { kok, env });
    const id = Math.random().toString(36).slice(2, 10), cozucu = new StringDecoder('utf8');
    // n: gönderilen parça sayısı. Yeniden bağlanan sayfa, geçmişte zaten olan parçaları atlar.
    const t = { id, p, tty: null, gecmis: '', bekleyen: '', zaman: null, n: 0, sutun: c, satir: r, kok: path.basename(kok || EV) };
    const bosalt = t.bosalt = () => { clearTimeout(t.zaman); t.zaman = null; if (t.bekleyen) { yolla(id, { s: t.bekleyen, n: ++t.n }); t.bekleyen = ''; } };
    const gel = (d) => {
      let s = cozucu.write(d);
      if (!t.tty) { const m = IZ.exec(s); if (m) { t.tty = m[1].trim(); s = s.replace(IZ, ''); if (t.sutun !== c || t.satir !== r) boyVer(t); } }
      if (!s) return;
      t.gecmis = (t.gecmis + s).slice(-GECMIS); t.bekleyen += s;
      t.zaman ??= setTimeout(bosalt, 12);
    };
    p.stdout.on('data', gel); p.stderr.on('data', gel);
    p.stdin.on('error', () => {});
    p.on('error', (e) => gel(Buffer.from(`\r\n${e.message}\r\n`)));
    p.on('close', (kod) => { bosalt(); acik.delete(id); yolla(id, { son: kod ?? 0 }); });
    acik.set(id, t);
    return t;
  }
  const bul = (id) => acik.get(id) || null;
  return {
    ac, bul,
    bilgi: (t) => { t.bosalt(); return { id: t.id, gecmis: t.gecmis, n: t.n, sutun: t.sutun, satir: t.satir, kok: t.kok }; },
    yaz(id, s) { const t = bul(id); if (t && typeof s === 'string' && s.length <= 65536) t.p.stdin.write(s); return !!t; },
    boyut(id, sutun, satir) {
      const t = bul(id); if (!t) return false;
      t.sutun = olcu(sutun, 20, 500); t.satir = olcu(satir, 4, 300);
      boyVer(t);
      return true;
    },
    kapat(id) { const t = bul(id); if (t) oldur(t); return !!t; },
    hepsiniKapat() { for (const t of acik.values()) oldur(t); },
  };
}
