// Askeri: piksel çizim. Kurye askerler, kamp ateşinde karavana kazanı, çadır, kum torbası.
import { piksel, kutular, pikselSvg } from './piksel.js';
const R = { k: '#22281a', h: '#8b9a59', H: '#66743d', s: '#edbb91', S: '#c98f68', u: '#7c8a4e', U: '#5b6838', m: 'var(--sivi)', b: '#4a3323', p: '#a87f4d', P: '#7d5c36', w: '#fbf7e6', g: '#b9b49b', y: '#f2c84b', a: '#4f7a45', A: '#386035', c: '#c9b98a', C: '#a3936a', t: '#7b5a3a' };

const BAS = [
  '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhyhhhk...', '..kHHHHHHHHHHk..', '...kSsssssssk...', '...kSssksskskk..', '...kSsssssssk...', '....kSssssSk....',
  '..kkkmmmmmmk....', '.kppkuummuuuk...', 'kpPpkuUuuuuUk...', 'kpPpkuUuuuuUk...', 'kpPpksUuuuusk...', '.kkkkkkyykkkk...'];
const ASKER = pikselSvg(16, 20,
  `<g class="ust">${piksel(BAS, R, 0, 1)}<g class="kagit">${piksel(['kkkkkk', 'kwwwwk', 'kwggwk', 'kwwwwk', 'kwggwk', 'kkkkkk'], R, 10, 9)}</g></g>`,
  `<g class="kare k1">${piksel(['....kuuk.kuuk...', '...kuuk...kuuk..', '...kbbk...kbbbk.', '...kkkk...kkkkk.'], R, 0, 16)}</g>`,
  `<g class="kare k2">${piksel(['....kuuuuuUk....', '.....kuuuUk.....', '.....kbbbbk.....', '.....kkkkkkk....'], R, 0, 16)}</g>`,
  `<g class="uyku">${piksel(['www', '..w', '.w.', 'www'], R, 12, 0)}</g>`);

const KAZAN = `<svg viewBox="-50 -50 100 100" shape-rendering="crispEdges" aria-hidden="true">
  <clipPath id="{id}"><rect x="-22.500" y="-13.500" width="45" height="33"/></clipPath>
  <g transform="translate(-49.500 -49.500) scale(3)">${kutular([
    [27, 1, 1, 9, R.k],
    [4, 28, 25, 1, R.k], [3, 29, 27, 3, R.k], [4, 29, 25, 1, R.t], [4, 30, 25, 1, R.b], [9, 29, 2, 2, R.P], [20, 29, 2, 2, R.P],
    [2, 13, 3, 7, R.k], [28, 13, 3, 7, R.k],
    [4, 9, 25, 16, R.k], [5, 25, 23, 1, R.k], [6, 26, 21, 1, R.k], [8, 27, 17, 1, R.k],
    [5, 10, 23, 14, R.u], [6, 24, 21, 1, R.U], [7, 25, 19, 1, R.U], [9, 26, 15, 1, R.U], [5, 10, 2, 14, R.h], [26, 10, 2, 14, R.U],
    [2, 7, 29, 3, R.k], [3, 8, 27, 1, R.h], [8, 11, 17, 13, R.k], [9, 12, 15, 11, '#e9e3c4']])}
    <g class="ates"><g class="kare k1">${kutular([[9, 27, 3, 2, '#f0672a'], [10, 26, 1, 2, '#ffd24a'], [15, 27, 4, 2, '#f0672a'], [16, 25, 2, 3, '#ffd24a'], [22, 27, 3, 2, '#f0672a'], [23, 26, 1, 2, '#ffd24a']])}</g><g class="kare k2">${kutular([[8, 28, 4, 1, '#f0672a'], [9, 26, 2, 2, '#ffd24a'], [14, 27, 4, 2, '#f0672a'], [15, 26, 1, 2, '#ffd24a'], [21, 27, 4, 2, '#f0672a'], [22, 25, 1, 3, '#ffd24a']])}</g></g></g>
  <g clip-path="url(#{id})"><g class="sivi"><path d="M-110 0h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v80h-200z"/></g>
    <g class="kabar"><rect x="-15" y="12" width="3" height="3"/><rect x="0" y="12" width="3" height="3" style="animation-delay:.7s"/><rect x="12" y="12" width="3" height="3" style="animation-delay:1.300s"/></g></g>
  <text class="yuzde" y="8" text-anchor="middle"></text></svg>`;

const CAM = pikselSvg(17, 24, piksel(['........k........', '.......kak.......', '......kaaAk......', '.....kaaaAAk.....', '......kaaAk......', '.....kaaaAAk.....', '....kaaaaAAAk....', '...kaaaaaAAAAk...', '.....kaaaAAk.....', '....kaaaaAAAk....', '...kaaaaaAAAAk...', '..kaaaaaaAAAAAk..', '....kaaaaAAAk....', '...kaaaaaAAAAk...', '..kaaaaaaAAAAAk..', '.kaaaaaaaAAAAAAk.', 'kaaaaaaaaAAAAAAAk', '.kkkkkkkkkkkkkkk.', '.......ktbk......', '.......ktbk......', '.......ktbk......', '.......kkkk......'], R));
const CADIR = pikselSvg(28, 16, piksel(['.............kk.............', '............khUk............', '...........khhUUk...........', '..........khhhUUUk..........', '.........khhhhUUUUk.........', '........khhhhkkUUUUk........', '.......khhhhkbbkUUUUk.......', '......khhhhkbbbbkUUUUk......', '.....khhhhkbbbbbbkUUUUk.....', '....khhhhhkbbbbbbkUUUUUk....', '...khhhhhkbbbbbbbbkUUUUUk...', '..khhhhhhkbbbbbbbbkUUUUUUk..', '.khhhhhhkbbbbbbbbbbkUUUUUUk.', 'khhhhhhhkbbbbbbbbbbkUUUUUUUk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkk'], R));
const TORBA = pikselSvg(26, 12, piksel(['.......kkkkkkkkkkkk.......', '......kcccccCkcccccCk.....', '......kcccccCkcccccCk.....', '......kCCCCCCkCCCCCCk.....', '.kkkkkkkkkkkkkkkkkkkkkkkk.', 'kcccccCkcccccCkcccccCk....'.slice(0, 21) + 'kccCk', 'kcccccCkcccccCkcccccCkccCk', 'kCCCCCCkCCCCCCkCCCCCCkCCCk', '.kkkkkk.kkkkkk.kkkkkk.kkk.'], R));
const SANDIK = pikselSvg(15, 12, piksel(['kkkkkkkkkkkkkkk', 'kpppppppppppppk', 'kPPPPPPPPPPPPPk', 'kppkpppppppkppk', 'kppkppwwwppkppk', 'kppkppwwwppkppk', 'kppkpppppppkppk', 'kPPPPPPPPPPPPPk', 'kpppppppppppppk', 'kkkkkkkkkkkkkkk'], R));
const BAYRAK = pikselSvg(14, 24, piksel(['.kk...........', '.kkkkkkkkkkkk.', '.kkmmmmmmmmmmk', '.kkwwwwwwwwwk.', '.kkwwwwwwwwk..', '.kkwwwwwwwwwk.', '.kkmmmmmmmmmmk', '.kkkkkkkkkkkk.', ...Array(13).fill('.kk...........'), 'kkkk..........', 'kttk..........'], R));
const OT = pikselSvg(9, 5, piksel(['..a...a..', 'a.a.a.a..', '.aaAa.aA.', '..aAaAA..'], R));

export default {
  id: 'askeri', ad: 'mapStyleMilitary',
  gezgin: ASKER, kazan: KAZAN, dolum: [20, -11],
  susler: [
    { ciz: CAM, en: 51, pay: 4 }, { ciz: CADIR, en: 98, pay: 1 }, { ciz: TORBA, en: 78, pay: 2 }, { ciz: SANDIK, en: 45, pay: 2 }, { ciz: BAYRAK, en: 42, pay: 1 }, { ciz: OT, en: 27, pay: 6 },
    { gezgin: 'uyuyor', en: 44, pay: 1 }, { gezgin: 'bekliyor', en: 44, pay: 1 },
  ],
};
