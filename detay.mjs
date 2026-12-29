// Ajan detay haritası: bir araç çağrısının hangi kutulara düştüğünü bulur. Komutun kendisi değil, yalnız programın adı çıkar.
import path from './yol.mjs';
import { program, neYapti } from './hareket.mjs';

const KOD = /\.(m?[jt]sx?|c[jt]s|vue|svelte|astro|css|s[ac]ss|less|html?|py|ipynb|rb|php|go|rs|java|kts?|swift|m|mm|c|cc|cpp|cxx|h|hpp|cs|fs|scala|clj|exs?|erl|hs|lua|r|jl|dart|zig|nim|sol|move|sql|graphql|proto|sh|bash|zsh|fish|ps1|bat|json[c5]?|ya?ml|toml|xml|gradle|tf|vert|frag|glsl)$/i;
const KODAD = /^(Dockerfile|Makefile|Gemfile|Rakefile|Podfile|Brewfile|Procfile|\.[\w-]+(rc|ignore|config)|\.editorconfig)$/;
export const dosyaGrubu = (yol) => (/\.(md|mdx|markdown)$/i.test(yol) ? 'md' : KOD.test(yol) || KODAD.test(path.basename(yol)) ? 'kod' : 'diger');
const KABUK = new Set(['for', 'if', 'while', 'until', 'case', 'do', 'then', 'set', 'export', 'source', '.', 'cd']);   // komut değil, kabuğun kendi sözleri
const GRUP = { site: 'site', arama: 'site', yerel: 'site', tarayici: 'site', uygulama: 'uygulama', baglanti: 'uygulama', yardimci: 'uygulama', dosyaara: 'terminal' };

// Kutular: [{ g: md | kod | diger | terminal | site | uygulama, tur, ad, yol? }]. goreli(yol): ekranda görünecek yazım.
export function kutular(ad, g, { yerler, yollar, goreli }) {
  const dosya = (yol) => { const k = dosyaGrubu(yol); return { g: k, tur: 'dosya', ad: goreli(yol), ...(k === 'md' && { yol }) }; };
  const l = yollar.map(dosya);
  for (const y of yerler) {
    if (y.tur === 'dosya') continue;
    if (y.tur === 'terminal') { const p = program(String(g?.command || '')); l.push({ g: 'terminal', tur: 'terminal', ad: KABUK.has(p) || !/^[a-z][\w.+-]*$/i.test(p) || (p.includes('.') && !/\.(sh|py|m?js|ts|rb|exe)$/i.test(p)) ? '' : p.slice(0, 40) }); } else if (GRUP[y.tur]) l.push({ g: GRUP[y.tur], tur: y.tur, ad: y.ad || '' });
  }
  return [...new Map(l.map((x) => [`${x.g}:${x.tur}:${x.ad}`, x])).values()];
}
// Claude'un yazdığı açıklama. Komutta yoksa boş döner: programın adı zaten kutunun başlığıdır.
export const aciklama = (ad, g) => (ad === 'Bash' && !g?.description ? '' : neYapti(ad, g));
