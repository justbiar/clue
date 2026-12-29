// Askeri: piksel çizim. Kurye askerler, kamp ateşinde karavana kazanı, çadır, kum torbası.
import { piksel, kutular, pikselSvg } from './piksel.js';
const R = { k: '#22281a', l: '#b3be82', h: '#8b9a59', H: '#66743d', s: '#edbb91', S: '#c98f68', u: '#7c8a4e', U: '#5b6838', m: 'var(--sivi)', b: '#4a3323', p: '#a87f4d', P: '#7d5c36', w: '#fbf7e6', g: '#b9b49b', y: '#f2c84b', r: '#d9573b', d: '#6e7366', a: '#4f7a45', A: '#386035', c: '#c9b98a', C: '#a3936a', t: '#7b5a3a' };

const BAS = [
  '.....kkkkkk......', '....kllhhhhk.....', '...klhhhhhhhk....', '...khhhhhyhhk....', '..kHHHHHHHHHHkk..',
  '...kSsssssssk....', '...kSsskssksk....', '...kSsssssssk....',
  '..kkkmmmmmmmk....', '.kppkuummuuukk...', 'kpPpkuUuuuuUsk...', 'kpPpkuUuuuuUsk...', 'kpPpkuUuuuuUk....', '.kkkkbbbyybbk....', '....kUUUUUUUk....'];
const ASKER = pikselSvg(17, 20,
  `<g class="ust">${piksel(BAS, R, 0, 1)}<g class="kagit">${piksel(['kkkkkk', 'kwwwwk', 'kwggwk', 'kwwrwk', 'kwggwk', 'kkkkkk'], R, 11, 9)}</g></g>`,
  `<g class="kare k1">${piksel(['....kuuk.kuuk....', '...kuuk...kuuk...', '...kbbk...kbbbk..', '...kkkk...kkkkk..'], R, 0, 16)}</g>`,
  `<g class="kare k2">${piksel(['....kuuk.kuuk....', '....kbbk.kuuk....', '....kkkk.kbbbk...', '.........kkkkk...'], R, 0, 16)}</g>`,
  `<g class="uyku">${piksel(['www', '..w', '.w.', 'www'], R, 13, 0)}</g>`);

const KAZAN = `<svg viewBox="-50 -50 100 100" shape-rendering="crispEdges" aria-hidden="true">
  <clipPath id="{id}"><rect x="-22.500" y="-13.500" width="45" height="33"/></clipPath>
  <g transform="translate(-49.500 -49.500) scale(3)">${kutular([
    [27, 1, 1, 7, R.k],
    [14, 5, 5, 1, R.k], [15, 6, 3, 1, R.l],
    [2, 29, 29, 3, R.k], [3, 29, 4, 2, R.d], [4, 29, 2, 1, R.g], [26, 29, 4, 2, R.d], [27, 29, 2, 1, R.g],
    [7, 29, 19, 2, R.t], [9, 30, 15, 1, R.b], [7, 30, 2, 1, R.p], [24, 30, 2, 1, R.p], [12, 28, 9, 1, R.k],
    [1, 12, 3, 7, R.k], [2, 14, 1, 3, '#e9e3c4'], [29, 12, 3, 7, R.k], [30, 14, 1, 3, '#e9e3c4'],
    [4, 9, 25, 15, R.k], [5, 24, 23, 2, R.k], [7, 26, 19, 1, R.k], [9, 27, 15, 1, R.k],
    [5, 10, 23, 14, R.u], [6, 24, 21, 1, R.U], [8, 25, 17, 1, R.U], [10, 26, 13, 1, R.U],
    [5, 10, 2, 13, R.h], [5, 11, 1, 4, R.l], [26, 10, 2, 13, R.U],
    [3, 7, 27, 3, R.k], [4, 8, 25, 1, R.l], [6, 8, 1, 1, R.U], [16, 8, 1, 1, R.U], [26, 8, 1, 1, R.U],
    [8, 11, 17, 13, R.k], [9, 12, 15, 11, '#e9e3c4'], [10, 13, 1, 3, R.w], [23, 14, 1, 1, R.C], [23, 17, 1, 1, R.C], [23, 20, 1, 1, R.C]])}
    <g class="ates"><g class="kare k1">${kutular([[8, 27, 4, 2, '#e05520'], [9, 26, 2, 2, '#f5862a'], [10, 25, 1, 2, '#ffd84d'], [14, 27, 5, 2, '#e05520'], [15, 25, 3, 3, '#f5862a'], [16, 24, 1, 3, '#ffd84d'], [21, 27, 4, 2, '#e05520'], [22, 26, 2, 2, '#f5862a'], [23, 25, 1, 2, '#ffd84d']])}</g><g class="kare k2">${kutular([[7, 28, 4, 1, '#e05520'], [8, 26, 3, 2, '#f5862a'], [9, 25, 1, 2, '#ffd84d'], [13, 27, 6, 2, '#e05520'], [14, 26, 4, 2, '#f5862a'], [15, 25, 2, 2, '#ffd84d'], [21, 27, 5, 2, '#e05520'], [22, 25, 3, 3, '#f5862a'], [23, 24, 1, 3, '#ffd84d']])}</g></g></g>
  <g clip-path="url(#{id})"><g class="sivi"><path d="M-110 0h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v-3h13v3h12v80h-200z"/></g>
    <g class="kabar"><rect x="-15" y="12" width="3" height="3"/><rect x="0" y="12" width="3" height="3" style="animation-delay:.7s"/><rect x="12" y="12" width="3" height="3" style="animation-delay:1.300s"/></g></g>
  <text class="yuzde" y="8" text-anchor="middle"></text></svg>`;

const CAM = pikselSvg(17, 22, piksel(['........k........', '.......kak.......', '......kaaAk......', '.....kaaaAAk.....', '......kaaAk......', '.....kaaaAAk.....', '....kaaaaAAAk....', '...kaaaaaAAAAk...', '.....kaaaAAk.....', '....kaaaaAAAk....', '...kaaaaaAAAAk...', '..kaaaaaaAAAAAk..', '....kaaaaAAAk....', '...kaaaaaAAAAk...', '..kaaaaaaAAAAAk..', '.kaaaaaaaAAAAAAk.', 'kaaaaaaaaAAAAAAAk', '.kkkkkkkkkkkkkkk.', '.......ktbk......', '.......ktbk......', '.......ktbk......', '.......kkkk......'], R));
const CADIR = pikselSvg(28, 15, piksel(['.............kk.............', '............khUk............', '...........khhUUk...........', '..........khhhUUUk..........', '.........khhhhUUUUk.........', '........khhhhkkUUUUk........', '.......khhhhkbbkUUUUk.......', '......khhhhkbbbbkUUUUk......', '.....khhhhkbbbbbbkUUUUk.....', '....khhhhhkbbbbbbkUUUUUk....', '...khhhhhkbbbbbbbbkUUUUUk...', '..khhhhhhkbbbbbbbbkUUUUUUk..', '.khhhhhhkbbbbbbbbbbkUUUUUUk.', 'khhhhhhhkbbbbbbbbbbkUUUUUUUk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkk'], R));
const TORBA = pikselSvg(26, 9, piksel(['.......kkkkkkkkkkkk.......', '......kcccccCkcccccCk.....', '......kcccccCkcccccCk.....', '......kCCCCCCkCCCCCCk.....', '.kkkkkkkkkkkkkkkkkkkkkkkk.', 'kcccccCkcccccCkcccccCkccCk', 'kcccccCkcccccCkcccccCkccCk', 'kCCCCCCkCCCCCCkCCCCCCkCCCk', '.kkkkkk.kkkkkk.kkkkkk.kkk.'], R));
const SANDIK = pikselSvg(15, 10, piksel(['kkkkkkkkkkkkkkk', 'kpppppppppppppk', 'kPPPPPPPPPPPPPk', 'kppkpppppppkppk', 'kppkppwwwppkppk', 'kppkppwwwppkppk', 'kppkpppppppkppk', 'kPPPPPPPPPPPPPk', 'kpppppppppppppk', 'kkkkkkkkkkkkkkk'], R));
const BAYRAK = pikselSvg(14, 24, piksel(['.kk...........', '.kkkkkkkkkkkk.', '.kkmmmmmmmmmmk', '.kkwwwwwwwwwk.', '.kkwwwwwwwwk..', '.kkwwwwwwwwwk.', '.kkmmmmmmmmmmk', '.kkkkkkkkkkkk.', ...Array(13).fill('.kk...........'), 'kkkk..........', 'kttk..........'], R));
const OT = pikselSvg(9, 4, piksel(['..a...a..', 'a.a.a.a..', '.aaAa.aA.', '..aAaAA..'], R));
const TABELA = pikselSvg(16, 19, piksel(['......kkkk......', '......kppk......', '..kkkkkkkkkkk...', '..kppppppppppk..', '..kppggggpppppk.', '..kPPPPPPPPPPk..', '..kkkkkkkkkkk...', '......kppk......', '...kkkkkkkkkkk..', '..kppppppppppk..', '.kpppppggggppk..', '..kPPPPPPPPPPk..', '...kkkkkkkkkkk..', '......kppk......', '......kpPk......', '......kpPk......', '.....kkpPkk.....', '....kddppddk....', '....kkkkkkkk....'], R));
const VARIL = pikselSvg(13, 15, piksel(['..kkkkkkkkk..', '.kppppppPppk.', '.kPPPPPPPPPk.', 'kkkkkkkkkkkkk', 'kddggggdddgdk', 'kppPppPppPPpk', 'kppPppPppPPpk', 'kppPppPppPPpk', 'kppPppPppPPpk', 'kppPppPppPPpk', 'kddggggdddgdk', 'kkkkkkkkkkkkk', '.kppPppPppPk.', '.kPPPPPPPPPk.', '..kkkkkkkkk..'], R));
const ODUN = pikselSvg(16, 12, piksel(['......kkkk......', '.....kddddk.....', '.....kdyydk.....', '.....kdywdk.....', '.....kddddk.....', '...kkkkkkkkkk...', '..ktttkppktttk..', '..kbbbkPPkbbbk..', '.kkkkkkkkkkkkkk.', '.kppktttkppkttk.', '.kPPkbbbkPPkbbk.', '.kkkkkkkkkkkkkk.'], R));

export default {
  id: 'askeri', ad: 'mapStyleMilitary',
  gezgin: ASKER, kazan: KAZAN, dolum: [20, -11],
  susler: [
    { ciz: CAM, en: 51, pay: 4 }, { ciz: CADIR, en: 98, pay: 1 }, { ciz: TORBA, en: 78, pay: 2 }, { ciz: SANDIK, en: 45, pay: 2 },
    { ciz: TABELA, en: 48, pay: 2 }, { ciz: VARIL, en: 39, pay: 2 }, { ciz: ODUN, en: 48, pay: 2 }, { ciz: BAYRAK, en: 42, pay: 1 },
    { ciz: OT, en: 27, pay: 5 }, { gezgin: 'uyuyor', en: 44, pay: 1 }, { gezgin: 'bekliyor', en: 44, pay: 1 },
  ],
};
