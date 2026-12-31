// Harita stilleri: haritanın ajanı, dosyası, yürüyeni ve zemini nasıl görünür.
// Yeni stil: bir .js ve bir .css dosyası, bir de aşağıdaki listeye bir satır. Anlatımı CONTRIBUTING.md içinde.
import sirin from './sirin.js';
import askeri from './askeri.js';
import deniz from './deniz.js';

export const STILLER = [{ id: '', ad: 'mapStyleClassic' }, sirin, askeri, deniz];

let secili = ''; try { secili = localStorage.getItem('defter.stil') || ''; } catch {}
export const stil = () => STILLER.find((s) => s.id === secili) || STILLER[0];
export function stilYukle(s) {
  if (!s.id || document.querySelector(`link[data-stil="${s.id}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `stiller/${s.id}.css`; l.dataset.stil = s.id; document.head.append(l);
}
export function stilSec(id) { secili = id; stilYukle(stil()); try { id ? localStorage.setItem('defter.stil', id) : localStorage.removeItem('defter.stil'); } catch {} }
if (typeof document !== 'undefined') stilYukle(stil());
