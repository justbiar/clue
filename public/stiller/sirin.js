// Şirin: yumuşak çizgili küçük botlar, yüzü olan kazanlar, çayır.
const K = '#4b3a57';                       // çizgi rengi
const svg = (kutu, ic) => `<svg viewBox="${kutu}" aria-hidden="true">${ic}</svg>`;

const BOT = svg('0 -9 60 79', `
  <g class="bacak sol"><rect x="19" y="54" width="10" height="14" rx="5" fill="${K}"/></g>
  <g class="bacak sag"><rect x="31" y="54" width="10" height="14" rx="5" fill="${K}"/></g>
  <g class="ust">
    <g class="kol sol"><rect x="8" y="42" width="9" height="16" rx="4.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/></g>
    <rect x="15" y="36" width="30" height="24" rx="11" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/>
    <ellipse cx="30" cy="51" rx="8" ry="6" fill="#fff" opacity=".45"/>
    <g class="anten"><path d="M30 8V-1" stroke="${K}" stroke-width="2.500"/><circle cx="30" cy="-3" r="4.200" fill="#ffd45e" stroke="${K}" stroke-width="2.200"/></g>
    <circle cx="5" cy="25" r="4.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/><circle cx="55" cy="25" r="4.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/>
    <rect x="5" y="7" width="50" height="35" rx="16" fill="#fffaf2" stroke="${K}" stroke-width="2.500"/>
    <path d="M14 14Q18 10.500 24 10.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <rect x="11" y="14" width="38" height="22" rx="10.500" fill="#55436a"/>
    <g class="gozler" fill="#b8f5ff"><ellipse cx="22" cy="23.500" rx="3.400" ry="4.600"/><ellipse cx="38" cy="23.500" rx="3.400" ry="4.600"/></g>
    <path d="M27 29Q30 32 33 29" fill="none" stroke="#b8f5ff" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="15.500" cy="30" rx="2.600" ry="1.700" fill="#ff9fb8"/><ellipse cx="44.500" cy="30" rx="2.600" ry="1.700" fill="#ff9fb8"/>
    <g class="kagit"><rect x="30" y="40" width="19" height="22" rx="3" fill="#fff" stroke="${K}" stroke-width="2.200" transform="rotate(7 39 51)"/><path d="M35 47l9 1M34.500 51.500l9 1M34 56l6 .7" stroke="#f0a35c" stroke-width="2.200" stroke-linecap="round"/></g>
    <g class="kol sag"><rect x="43" y="42" width="9" height="16" rx="4.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/></g>
  </g>
  <text class="uyku" x="50" y="4" font-size="13" font-weight="800" fill="#8d7bb5">z</text>`);

const GOVDE = 'M-32 -23C-55 2 -41 41 0 41C41 41 55 2 32 -23Z';
const KAZAN = svg('-50 -50 100 100', `
  <clipPath id="{id}"><path d="${GOVDE}"/></clipPath>
  <ellipse cx="-19" cy="42" rx="9" ry="6" fill="${K}"/><ellipse cx="19" cy="42" rx="9" ry="6" fill="${K}"/>
  <circle cx="-43" cy="0" r="6" fill="none" stroke="${K}" stroke-width="4"/><circle cx="43" cy="0" r="6" fill="none" stroke="${K}" stroke-width="4"/>
  <path d="${GOVDE}" fill="#fff8ea"/>
  <g clip-path="url(#{id})"><g class="sivi"><path d="M-110 0Q-97.500 -5 -85 0T-60 0T-35 0T-10 0T15 0T40 0T65 0T90 0V90H-110Z"/></g>
    <g class="kabar"><circle cx="-24" cy="34" r="4"/><circle cx="5" cy="34" r="3" style="animation-delay:.7s"/><circle cx="24" cy="34" r="4.500" style="animation-delay:1.300s"/></g></g>
  <path d="M-34 -6C-37 6 -34 18 -28 25" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  <path d="${GOVDE}" fill="none" stroke="${K}" stroke-width="3.500"/>
  <rect x="-39" y="-32" width="78" height="13" rx="6.500" fill="#ffd9e4" stroke="${K}" stroke-width="3.500"/>
  <g class="gozler" fill="${K}"><ellipse cx="-15" cy="1" rx="4.200" ry="5.600"/><ellipse cx="15" cy="1" rx="4.200" ry="5.600"/><circle cx="-13.500" cy="-1.200" r="1.600" fill="#fff"/><circle cx="16.500" cy="-1.200" r="1.600" fill="#fff"/></g>
  <path d="M-5 7Q0 12 5 7" fill="none" stroke="${K}" stroke-width="2.600" stroke-linecap="round"/>
  <ellipse cx="-24" cy="9" rx="4.500" ry="2.800" fill="#ff9fb8"/><ellipse cx="24" cy="9" rx="4.500" ry="2.800" fill="#ff9fb8"/>
  <text class="yuzde" y="30" text-anchor="middle"></text>`);

const mantar = (r) => svg('0 0 40 40', `<path d="M14 22h12l2 14q-8 4 -16 0z" fill="#fff4e2" stroke="${K}" stroke-width="2.400"/><path d="M3 23C3 9 11 3 20 3s17 6 17 20q-17 6 -34 0z" fill="${r}" stroke="${K}" stroke-width="2.400"/><circle cx="13" cy="13" r="3.200" fill="#fff"/><circle cx="25" cy="10" r="2.400" fill="#fff"/><circle cx="28" cy="18" r="2.800" fill="#fff"/><circle cx="17.500" cy="28.500" r="1.200" fill="${K}"/><circle cx="22.500" cy="28.500" r="1.200" fill="${K}"/>`);
const cicek = (r) => svg('0 0 26 40', `<path d="M13 16V39M13 31q-8 0 -9 -7q8 0 9 7M13 34q7 0 8 -6q-7 0 -8 6" fill="#7cc48a" stroke="#4f9b66" stroke-width="2" stroke-linejoin="round"/><g fill="${r}" stroke="${K}" stroke-width="1.600"><circle cx="13" cy="5" r="4.300"/><circle cx="20" cy="10" r="4.300"/><circle cx="17.500" cy="18" r="4.300"/><circle cx="8.500" cy="18" r="4.300"/><circle cx="6" cy="10" r="4.300"/></g><circle cx="13" cy="12" r="4.300" fill="#ffd45e" stroke="${K}" stroke-width="1.600"/>`);
const AGAC = svg('0 0 70 84', `<path d="M30 54h11l3 27H27z" fill="#b98763" stroke="${K}" stroke-width="2.600"/><path d="M35 4c13 0 19 8 18 16c10 2 13 11 12 18c-1 14 -16 20 -30 20S5 52 5 38c0 -8 4 -15 12 -17C16 12 22 4 35 4z" fill="#94d6a0" stroke="${K}" stroke-width="2.600"/><path d="M22 18q4 -8 12 -7" fill="none" stroke="#d3f2d6" stroke-width="4" stroke-linecap="round"/><circle cx="27" cy="35" r="2.400" fill="${K}"/><circle cx="43" cy="35" r="2.400" fill="${K}"/><path d="M32 40q3 3 6 0" fill="none" stroke="${K}" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="21" cy="40" rx="3.500" ry="2.200" fill="#ff9fb8"/><ellipse cx="49" cy="40" rx="3.500" ry="2.200" fill="#ff9fb8"/>`);
const CIM = svg('0 0 34 18', '<path d="M4 17Q4 8 1 5Q8 8 9 17M12 17Q12 6 16 1Q18 8 17 17M22 17Q23 9 31 5Q28 10 28 17" fill="#8fd09b" stroke="#5fae76" stroke-width="1.800" stroke-linejoin="round"/>');

export default {
  id: 'sirin', ad: 'mapStyleCute',
  gezgin: BOT, kazan: KAZAN, dolum: [40, -20],
  susler: [
    { ciz: AGAC, en: 70, pay: 2 }, { ciz: mantar('#ff8f9f'), en: 38, pay: 2 }, { ciz: mantar('#b79bf0'), en: 28, pay: 2 }, { ciz: cicek('#ffb3c9'), en: 22, pay: 3 }, { ciz: cicek('#a9c8ff'), en: 19, pay: 3 },
    { ciz: CIM, en: 32, pay: 5 }, { gezgin: 'uyuyor', en: 40, pay: 1 }, { gezgin: 'bekliyor', en: 40, pay: 1 },
  ],
};
