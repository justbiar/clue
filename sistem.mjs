// İşletim sistemine göre değişenler: klasör yerleri, çöp kutusu, bağlantı açma, komut çalıştırma.
import fs from 'node:fs';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import path, { WINDOWS, duz, egik } from './yol.mjs';

export const MAC = process.platform === 'darwin';
export const EV = duz(os.homedir());
const { APPDATA, XDG_DATA_HOME, XDG_CONFIG_HOME } = process.env;
const ayarKoku = MAC ? path.join(EV, 'Library/Application Support') : WINDOWS ? duz(APPDATA) || path.join(EV, 'AppData/Roaming') : XDG_CONFIG_HOME || path.join(EV, '.config');
export const VERI_YERI = MAC || WINDOWS ? path.join(ayarKoku, 'Clue') : path.join(XDG_DATA_HOME || path.join(EV, '.local/share'), 'clue');
export const CLAUDE_UYGULAMASI = path.join(ayarKoku, 'Claude');

const calistir = (bin, arg, ortam) => new Promise((ok, no) => execFile(bin, arg, { env: { ...process.env, ...ortam }, windowsHide: true }, (e) => (e ? no(e) : ok())));

// Hiçbir sistemde kalıcı silmez. Çöp kutusu yoksa hata verir, dosya yerinde kalır.
export async function copeAt(p, macTrash = '/usr/bin/trash') {
  if (MAC) return calistir(macTrash, [p]).catch((e) => {
    if (e.code !== 'ENOENT') throw e;
    // macOS 13 ve 14'te /usr/bin/trash yok; NSFileManager aynı çöp kutusuna taşır.
    return calistir('/usr/bin/osascript', ['-l', 'JavaScript', '-e', 'ObjC.import("Foundation"); const u = $.NSURL.fileURLWithPath($.NSProcessInfo.processInfo.environment.objectForKey("CLUE_COP").js); if (!$.NSFileManager.defaultManager.trashItemAtURLResultingItemURLError(u, null, null)) throw new Error("trash failed")'], { CLUE_COP: p });
  });
  // Yol komutun içine yazılmaz, ortam değişkeniyle gider: dosya adındaki işaretler komut sayılmaz
  if (WINDOWS) return calistir('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$ErrorActionPreference='Stop'; Add-Type -AssemblyName Microsoft.VisualBasic; $a = $env:CLUE_COP, 'OnlyErrorDialogs', 'SendToRecycleBin'; if (Test-Path -LiteralPath $a[0] -PathType Container) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($a[0], $a[1], $a[2]) } else { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($a[0], $a[1], $a[2]) }"], { CLUE_COP: p.replace(/\//g, '\\') });
  try { await calistir('gio', ['trash', '--', p]); } catch (e) { if (e.code !== 'ENOENT') throw e; await calistir('trash-put', ['--', p]); }
}
export const baglantiAc = (url) => (MAC ? calistir('/usr/bin/open', [url]) : WINDOWS ? calistir('rundll32.exe', ['url.dll,FileProtocolHandler', url]) : calistir('xdg-open', [url]));

// Windows'ta npm komutları .cmd dosyasıdır. Kabuk açmamak için içindeki asıl program bulunup doğrudan çalıştırılır.
export function komutCoz(bin, arg) {
  if (!/\.cmd$/i.test(bin)) return [bin, arg];
  const ic = [...fs.readFileSync(bin, 'utf8').matchAll(/"%(?:~dp0|dp0%)[\\/]*([^"%]+\.(?:[cm]?js|exe))"/gi)].map((m) => m[1]).find((x) => !/^node\.exe$/i.test(x));
  if (!ic) throw new Error(`cannot run ${path.basename(bin)}`);
  const asil = path.resolve(path.dirname(bin), egik(ic));
  return /\.exe$/i.test(asil) ? [asil, arg] : [process.execPath, [asil, ...arg]];
}
export function baslat(bin, arg, secenek) { const [b, a] = komutCoz(bin, arg); return spawn(b, a, { ...secenek, windowsHide: true }); }

const yolListesi = () => (process.env.PATH || process.env.Path || '').split(WINDOWS ? ';' : ':').filter(Boolean).map(duz);
// Komutu bilinen yerlerde, sonra PATH'te arar: Mac uygulaması kabuğun PATH'ini görmez
export function komutBul(tek) {
  const alt = (p) => { try { return fs.readdirSync(p); } catch { return []; } }, nvm = path.join(EV, '.nvm/versions/node');
  const yerler = tek ? [duz(tek)] : [path.join(EV, '.local/bin'), ...(WINDOWS ? [path.join(ayarKoku, 'npm')] : ['/opt/homebrew/bin', '/usr/local/bin']), path.join(EV, '.npm-global/bin'), path.join(EV, '.bun/bin'), ...alt(nvm).sort().reverse().map((v) => path.join(nvm, v, 'bin')), ...yolListesi().filter((x) => path.isAbsolute(x))];
  const uzanti = WINDOWS ? ['.exe', '.cmd'] : [''];
  return (ad) => yerler.flatMap((y) => uzanti.map((u) => path.join(y, ad + u))).find((p) => { try { fs.accessSync(p, fs.constants.X_OK); return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}
// Alt süreçlerin ortamı: Claude ve Clue değişkenleri geçmez, PATH'e komutun kendi klasörü ve Node eklenir
export function altOrtam(bin) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|DEFTER)|^path$/i.test(k)));
  env.PATH = [...new Set([path.dirname(bin), path.dirname(process.execPath), ...(WINDOWS ? [] : ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin']), ...yolListesi()])].join(WINDOWS ? ';' : ':');
  return env;
}
