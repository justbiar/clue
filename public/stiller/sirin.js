// Şirin: yumuşak çizgili küçük botlar, yüzü olan kazanlar, çayır.
const K = '#4b3a57';                       // çizgi rengi
const svg = (kutu, ic) => `<svg viewBox="${kutu}" aria-hidden="true">${ic}</svg>`;

const BOT = svg('0 -10 64 80', `
  <g class="bacak sol"><path d="M16 55h10v10c0 2.8 2.2 5 5 5H18.5c-1.6 0-2.5-1.2-2.5-3z" fill="${K}"/></g>
  <g class="bacak sag"><path d="M30 55h10v10c0 2.8 2.2 5 5 5H32.5c-1.6 0-2.5-1.2-2.5-3z" fill="${K}"/></g>
  <g class="ust">
    <rect x="6" y="38" width="11" height="17" rx="5" fill="#f7d27a" stroke="${K}" stroke-width="2.500"/>
    <path d="M9 44h5" stroke="${K}" stroke-width="2" stroke-linecap="round"/>
    <g class="kol sol"><rect x="11" y="42" width="9" height="14" rx="4.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/></g>
    <rect x="14" y="36" width="30" height="23" rx="11.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/>
    <ellipse cx="32" cy="49" rx="7.500" ry="5.500" fill="#fff" opacity=".42"/>
    <path d="M19 38.5h20" stroke="#ffd9e4" stroke-width="3.200" stroke-linecap="round"/>
    <g class="anten"><path d="M29 7C26 0 21 -3 17 -3.500" fill="none" stroke="${K}" stroke-width="2.600" stroke-linecap="round"/><circle cx="16" cy="-3.500" r="4.500" fill="#ffd45e" stroke="${K}" stroke-width="2.300"/><circle cx="14.700" cy="-4.800" r="1.400" fill="#fff"/></g>
    <circle cx="52.500" cy="23.500" r="3.800" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.400"/>
    <rect x="10" y="6" width="44" height="33" rx="16" fill="#fffaf2" stroke="${K}" stroke-width="2.600"/>
    <circle cx="10.500" cy="23.500" r="5" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/>
    <circle cx="10.500" cy="23.500" r="1.800" fill="#fff" opacity=".65"/>
    <path d="M18 11.500Q24 8.500 32 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <rect x="18" y="13" width="33" height="21" rx="10" fill="#503e66"/>
    <g class="gozler" fill="#b8f5ff"><ellipse cx="28" cy="22.500" rx="3.300" ry="4.500"/><ellipse cx="42" cy="22.500" rx="3" ry="4.400"/><circle cx="29.100" cy="20.800" r="1.200" fill="#fff"/><circle cx="43" cy="20.800" r="1.100" fill="#fff"/></g>
    <path d="M32.500 28Q35.500 31 38.500 28" fill="none" stroke="#b8f5ff" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="22.500" cy="28.500" rx="2.600" ry="1.600" fill="#ff9fb8"/><ellipse cx="46.500" cy="28.500" rx="2.300" ry="1.500" fill="#ff9fb8"/>
    <g class="kagit"><g transform="rotate(9 49 46)"><path d="M40 35h13l5 5v17a2.5 2.5 0 0 1-2.5 2.5h-15.5a2.5 2.5 0 0 1-2.5-2.5V37.5A2.5 2.5 0 0 1 40 35Z" fill="#fffdf8" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M53 35v5h5" fill="#f2e6d5" stroke="${K}" stroke-width="1.800" stroke-linejoin="round"/><path d="M42 44h11M42 48.500h11M42 53h7" stroke="#f0a35c" stroke-width="2.100" stroke-linecap="round"/></g></g>
    <g class="kol sag"><rect x="36" y="42" width="13" height="9" rx="4.500" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/></g>
  </g>
  <text class="uyku" x="50" y="3" font-size="13" font-weight="800" fill="#8d7bb5">z</text>`);

const GOVDE = 'M-33 -22C-53 2 -40 41 0 41C40 41 53 2 33 -22Z';
const KAZAN = svg('-50 -50 100 100', `
  <clipPath id="{id}"><path d="${GOVDE}"/></clipPath>
  <ellipse cx="0" cy="44.500" rx="34" ry="5" fill="${K}" opacity=".14"/>
  <ellipse cx="-19" cy="41.500" rx="9" ry="5.500" fill="${K}"/><ellipse cx="19" cy="41.500" rx="9" ry="5.500" fill="${K}"/>
  <path d="M-36 -9c-12 0-12 18 0 18" fill="#ffd9e4" stroke="${K}" stroke-width="3.500" stroke-linecap="round"/><path d="M36 -9c12 0 12 18 0 18" fill="#ffd9e4" stroke="${K}" stroke-width="3.500" stroke-linecap="round"/>
  <path d="${GOVDE}" fill="#fff9ee"/>
  <g clip-path="url(#{id})"><g class="sivi"><path d="M-110 0Q-97.500 -5 -85 0T-60 0T-35 0T-10 0T15 0T40 0T65 0T90 0V90H-110Z"/><path d="M-110 0Q-97.500 -5 -85 0T-60 0T-35 0T-10 0T15 0T40 0T65 0T90 0v5.500Q77.500 1 65 5.500T40 5.500T15 5.500T-10 5.500T-35 5.500T-60 5.500T-85 5.500T-110 5.500Z" style="fill:#fff" opacity=".34"/></g>
    <g class="kabar"><circle cx="-24" cy="34" r="4"/><circle cx="5" cy="34" r="3" style="animation-delay:.7s"/><circle cx="24" cy="34" r="4.500" style="animation-delay:1.300s"/><circle cx="-8" cy="35" r="2.400" style="animation-delay:.35s"/></g></g>
  <path d="M-33 -5C-36 7 -33 19 -26 26" fill="none" stroke="#fff" stroke-width="4.200" stroke-linecap="round" opacity=".78"/>
  <circle cx="-31" cy="-12.500" r="2.100" fill="#fff" opacity=".82"/>
  <path d="${GOVDE}" fill="none" stroke="${K}" stroke-width="3.500"/>
  <rect x="-39" y="-33" width="78" height="14" rx="7" fill="#ffd9e4" stroke="${K}" stroke-width="3.500"/>
  <path d="M-29 -29h26" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".72"/>
  <path d="M-30 -20.500h60" stroke="#e9a9bf" stroke-width="2" stroke-linecap="round"/>
  <g class="gozler" fill="${K}"><ellipse cx="-15" cy="1" rx="4.200" ry="5.600"/><ellipse cx="15" cy="1" rx="4.200" ry="5.600"/><circle cx="-13.400" cy="-1.200" r="1.700" fill="#fff"/><circle cx="16.600" cy="-1.200" r="1.700" fill="#fff"/><circle cx="-16.500" cy="3" r=".900" fill="#fff" opacity=".7"/><circle cx="13.500" cy="3" r=".900" fill="#fff" opacity=".7"/></g>
  <path d="M-5.500 7Q0 12.500 5.500 7" fill="none" stroke="${K}" stroke-width="2.600" stroke-linecap="round"/>
  <ellipse cx="-24.500" cy="9" rx="4.600" ry="2.800" fill="#ff9fb8"/><ellipse cx="24.500" cy="9" rx="4.600" ry="2.800" fill="#ff9fb8"/>
  <text class="yuzde" y="31" text-anchor="middle"></text>`);

const mantar = (r) => svg('0 0 40 42', `<ellipse cx="20" cy="37.500" rx="13" ry="3.200" fill="${K}" opacity=".12"/><path d="M14 22h12l2 14q-8 4 -16 0z" fill="#fff4e2" stroke="${K}" stroke-width="2.400"/><path d="M3 23C3 9 11 3 20 3s17 6 17 20q-17 6 -34 0z" fill="${r}" stroke="${K}" stroke-width="2.400"/><circle cx="13" cy="13" r="3.200" fill="#fff"/><circle cx="25" cy="10" r="2.400" fill="#fff"/><circle cx="28" cy="18" r="2.800" fill="#fff"/><circle cx="17.500" cy="28.500" r="1.200" fill="${K}"/><circle cx="22.500" cy="28.500" r="1.200" fill="${K}"/>`);
const cicek = (r) => svg('0 0 26 40', `<path d="M13 16V39M13 31q-8 0 -9 -7q8 0 9 7M13 34q7 0 8 -6q-7 0 -8 6" fill="#7cc48a" stroke="#4f9b66" stroke-width="2" stroke-linejoin="round"/><g fill="${r}" stroke="${K}" stroke-width="1.600"><circle cx="13" cy="5" r="4.300"/><circle cx="20" cy="10" r="4.300"/><circle cx="17.500" cy="18" r="4.300"/><circle cx="8.500" cy="18" r="4.300"/><circle cx="6" cy="10" r="4.300"/></g><circle cx="13" cy="12" r="4.300" fill="#ffd45e" stroke="${K}" stroke-width="1.600"/>`);
const AGAC = svg('0 0 70 88', `<ellipse cx="35" cy="82" rx="19" ry="4.500" fill="${K}" opacity=".13"/><path d="M30 54h11l3 27H27z" fill="#b98763" stroke="${K}" stroke-width="2.600"/><path d="M35 4c13 0 19 8 18 16c10 2 13 11 12 18c-1 14 -16 20 -30 20S5 52 5 38c0 -8 4 -15 12 -17C16 12 22 4 35 4z" fill="#94d6a0" stroke="${K}" stroke-width="2.600"/><path d="M22 18q4 -8 12 -7" fill="none" stroke="#d3f2d6" stroke-width="4" stroke-linecap="round"/><circle cx="27" cy="35" r="2.400" fill="${K}"/><circle cx="43" cy="35" r="2.400" fill="${K}"/><path d="M32 40q3 3 6 0" fill="none" stroke="${K}" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="21" cy="40" rx="3.500" ry="2.200" fill="#ff9fb8"/><ellipse cx="49" cy="40" rx="3.500" ry="2.200" fill="#ff9fb8"/>`);
const CIM = svg('0 0 34 18', '<path d="M4 17Q4 8 1 5Q8 8 9 17M12 17Q12 6 16 1Q18 8 17 17M22 17Q23 9 31 5Q28 10 28 17" fill="#8fd09b" stroke="#5fae76" stroke-width="1.800" stroke-linejoin="round"/>');
const CALI = svg('0 0 56 38', `<ellipse cx="28" cy="33.500" rx="23" ry="3.800" fill="${K}" opacity=".12"/><path d="M8 31C4 31 3 24 7 20C6 12 14 8 20 11C24 4 36 4 39 12C47 10 52 17 50 23C53 26 51 31 46 31Z" fill="#8ad199" stroke="${K}" stroke-width="2.400" stroke-linejoin="round"/><path d="M18 15q4-4 9-3" fill="none" stroke="#ccf0d1" stroke-width="3" stroke-linecap="round"/><circle cx="17" cy="23" r="3" fill="#ff8fa8" stroke="${K}" stroke-width="1.600"/><circle cx="29" cy="18" r="2.800" fill="#ffd45e" stroke="${K}" stroke-width="1.600"/><circle cx="39" cy="24" r="3" fill="#ff8fa8" stroke="${K}" stroke-width="1.600"/><circle cx="26" cy="26" r="2.400" fill="#b79bf0" stroke="${K}" stroke-width="1.500"/>`);
const KUTUK = svg('0 0 48 40', `<ellipse cx="24" cy="35.500" rx="19" ry="3.500" fill="${K}" opacity=".12"/><path d="M10 18h28l3 16c-9 3-25 3-34 0z" fill="#c2906c" stroke="${K}" stroke-width="2.400" stroke-linejoin="round"/><path d="M17 24v7M29 25v6" stroke="#9b6c4c" stroke-width="2" stroke-linecap="round"/><ellipse cx="24" cy="18" rx="14" ry="5.500" fill="#f3dfc2" stroke="${K}" stroke-width="2.400"/><ellipse cx="24" cy="18" rx="7.500" ry="2.600" fill="none" stroke="#c89f78" stroke-width="1.600"/><path d="M35 23q6-7 9-4q-3 7-9 4Z" fill="#8fd09b" stroke="${K}" stroke-width="1.800" stroke-linejoin="round"/>`);
const TAS = svg('0 0 44 26', `<ellipse cx="22" cy="22.500" rx="18" ry="2.800" fill="${K}" opacity=".11"/><ellipse cx="16" cy="16" rx="12" ry="7.500" fill="#d9d5e2" stroke="${K}" stroke-width="2.200"/><path d="M10 13q4-2.5 9-2" fill="none" stroke="#f5f3fa" stroke-width="2.400" stroke-linecap="round"/><ellipse cx="32" cy="18.500" rx="8" ry="5" fill="#e6e1ee" stroke="${K}" stroke-width="2.100"/><circle cx="29" cy="10" r="2.600" fill="#8fd09b" stroke="#4f9b66" stroke-width="1.300"/><circle cx="33.500" cy="10" r="2.600" fill="#8fd09b" stroke="#4f9b66" stroke-width="1.300"/><circle cx="31.200" cy="7" r="2.400" fill="#8fd09b" stroke="#4f9b66" stroke-width="1.300"/>`);

export default {
  id: 'sirin', ad: 'mapStyleCute',
  gezgin: BOT, kazan: KAZAN, dolum: [40, -20],
  susler: [
    { ciz: AGAC, en: 70, pay: 2 }, { ciz: CALI, en: 50, pay: 2 }, { ciz: KUTUK, en: 40, pay: 1 }, { ciz: TAS, en: 36, pay: 2 },
    { ciz: mantar('#ff8f9f'), en: 38, pay: 2 }, { ciz: mantar('#b79bf0'), en: 28, pay: 2 }, { ciz: cicek('#ffb3c9'), en: 22, pay: 3 }, { ciz: cicek('#a9c8ff'), en: 19, pay: 3 },
    { ciz: CIM, en: 32, pay: 4 }, { gezgin: 'uyuyor', en: 40, pay: 1 }, { gezgin: 'bekliyor', en: 40, pay: 1 },
  ],
};
