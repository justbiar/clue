// node:path'in, bütün sistemlerde / kullanan hâli. Windows'ta Node da Claude Code da C:/klasor/dosya yazımını kabul eder.
// Uygulamanın kalanı yolları hep / ile karşılaştırır, bu yüzden node:path yerine burası içe aktarılır.
import path from 'node:path';

export const WINDOWS = process.platform === 'win32';
export const egik = (s) => (typeof s === 'string' ? s.replace(/\\/g, '/') : s);
export const yolYap = (p) => ({ ...p, sep: '/', ...Object.fromEntries(['join', 'resolve', 'relative', 'dirname', 'normalize'].map((ad) => [ad, (...a) => egik(p[ad](...a))])) });
export const duz = WINDOWS ? egik : (s) => s;       // dışarıdan gelen yol: ev klasörü, realpath, Claude'un kayıtları
export default WINDOWS ? yolYap(path) : path;
