// node:path'in, bütün sistemlerde / kullanan hâli. Windows'ta Node da Claude Code da C:/klasor/dosya yazımını kabul eder.
// Uygulamanın kalanı yolları hep / ile karşılaştırır, bu yüzden node:path yerine burası içe aktarılır.
import path from 'node:path';

export const WINDOWS = process.platform === 'win32';
export const egik = (s) => (typeof s === 'string' ? s.replace(/\\/g, '/') : s);
export const yolYap = (p) => ({ ...p, sep: '/', ...Object.fromEntries(['join', 'resolve', 'relative', 'dirname', 'normalize'].map((ad) => [ad, (...a) => egik(p[ad](...a))])) });
export const duz = WINDOWS ? egik : (s) => s;       // dışarıdan gelen yol: ev klasörü, realpath, Claude'un kayıtları
const p = WINDOWS ? yolYap(path) : path;
export default p;

// yol'un kok içinde (veya kok'a eşit) olup olmadığını kontrol eder; Windows'ta büyük/küçük harf duyarsızdır.
export function yolIci(yol, kok) {
  if (typeof yol !== 'string' || typeof kok !== 'string' || !yol || !kok) return false;
  let a = p.normalize(duz(yol));
  let b = p.normalize(duz(kok));
  if (WINDOWS) {
    a = a.toLowerCase();
    b = b.toLowerCase();
  }
  if (b.length > 1 && b.endsWith('/') && !/^[a-z]:\/$/i.test(b)) b = b.slice(0, -1);
  if (a.length > 1 && a.endsWith('/') && !/^[a-z]:\/$/i.test(a)) a = a.slice(0, -1);
  return a === b || a.startsWith(b.endsWith('/') ? b : b + '/');
}
