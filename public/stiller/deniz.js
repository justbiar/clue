// Deniz altı: dosyaya yüzen küçük dalgıç, pirinç ağızlı cam fanus, mercanlar. Açık temada sığ lagün, koyu temada derin deniz.
const K = '#17404d';                       // çizgi rengi
const PIRINC = '#f0b53f', PIRINC2 = '#c98a22';
const svg = (kutu, ic) => `<svg viewBox="${kutu}" aria-hidden="true">${ic}</svg>`;

const palet = (x) => `<path d="M${x} 53h8v6l6 9q.8 2.600 -2 3q-7 1 -14 -1.500q-2.400 -1 -1.200 -3.200L${x} 60z" fill="#ffcf4a" stroke="${K}" stroke-width="2.300" stroke-linejoin="round"/><path d="M${x + 3} 63l1 5M${x + 6.5} 62.500l3 5" stroke="${PIRINC2}" stroke-width="1.500" stroke-linecap="round"/><path d="M${x} 50h8v7h-8z" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.300"/>`;
const DALGIC = svg('0 -10 64 80', `
  <g class="bacak sol">${palet(18)}</g>
  <g class="bacak sag">${palet(31)}</g>
  <g class="ust">
    <rect x="4" y="29" width="12" height="25" rx="6" fill="#dff0f1" stroke="${K}" stroke-width="2.400"/><path d="M4.500 38h11M4.500 45h11" stroke="${K}" stroke-width="1.800"/><path d="M7.500 29v-3.500h5V29" fill="${PIRINC}" stroke="${K}" stroke-width="2"/>
    <path d="M10 25Q9 17 16 17" fill="none" stroke="${K}" stroke-width="5.200" stroke-linecap="round"/><path d="M10 25Q9 17 16 17" fill="none" stroke="#ff8a78" stroke-width="2.200" stroke-linecap="round"/>
    <rect x="13" y="32" width="29" height="24" rx="11" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.500"/>
    <path d="M14 48.500h27" stroke="${K}" stroke-width="5"/><rect x="25" y="45" width="8" height="7" rx="1.800" fill="${PIRINC}" stroke="${K}" stroke-width="1.800"/>
    <circle cx="32" cy="15" r="21" fill="${PIRINC}" stroke="${K}" stroke-width="2.600"/>
    <path d="M17 6Q21 -2 29 -3" fill="none" stroke="#fff3c9" stroke-width="3" stroke-linecap="round"/>
    <circle cx="37" cy="16" r="14.500" fill="#c5eef2" stroke="${K}" stroke-width="2.400"/>
    <circle cx="37" cy="19.200" r="10.600" fill="#d99a6c"/><path d="M26.200 15Q26 5 37 5.500Q48 5 47.800 15Q43 13.500 40 9.500Q35 14.500 26.200 15Z" fill="#5a3a2c"/>
    <g class="gozler" fill="${K}"><ellipse cx="34" cy="18.500" rx="2" ry="2.900"/><ellipse cx="43" cy="18.500" rx="2" ry="2.900"/><circle cx="34.700" cy="17.300" r=".800" fill="#fff"/><circle cx="43.700" cy="17.300" r=".800" fill="#fff"/></g>
    <path d="M36.500 24Q38.800 26.300 41 24" fill="none" stroke="${K}" stroke-width="1.700" stroke-linecap="round"/><circle cx="30.500" cy="23" r="1.900" fill="#f47f6b" opacity=".6"/><circle cx="46" cy="23" r="1.900" fill="#f47f6b" opacity=".6"/>
    <path d="M27.500 11Q29.500 7 33.500 5.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".9"/>
    <rect x="18" y="32.500" width="27" height="6.500" rx="3.200" fill="${PIRINC}" stroke="${K}" stroke-width="2.300"/><g fill="${PIRINC2}"><circle cx="24" cy="35.800" r="1.200"/><circle cx="31.500" cy="35.800" r="1.200"/><circle cx="39" cy="35.800" r="1.200"/></g>
    <g class="kagit"><g transform="rotate(7 53 50)"><path d="M44 38h17v23H44z" fill="#fffdf6" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M47.500 44.500h10M47.500 49.500h10M47.500 54.500h6" stroke="#3aa6b0" stroke-width="2" stroke-linecap="round"/></g></g>
    <g class="kol sag"><rect x="33" y="41" width="13" height="8.500" rx="4.200" style="fill:var(--sivi)" stroke="${K}" stroke-width="2.400"/><circle cx="46" cy="45.200" r="4" fill="#ffcf4a" stroke="${K}" stroke-width="2.200"/></g>
  </g>
  <g class="hava" fill="#eafcff" stroke="${K}" stroke-width="1.300"><circle cx="13" cy="7" r="3"/><circle cx="8" cy="0" r="2.100"/><circle cx="12" cy="-6" r="1.500"/></g>
  <text class="uyku" x="52" y="0" font-size="13" font-weight="800" fill="#5b8d9b">z</text>`);

const FANUS = 'M-22 -28C-56 -13 -46 42 0 42C46 42 56 -13 22 -28Z';
const DALGA = 'M-110 0Q-97.500 -5 -85 0T-60 0T-35 0T-10 0T15 0T40 0T65 0T90 0V90H-110Z';
const BALIK = `<g class="balik" stroke="${K}" stroke-width="1.700" stroke-linejoin="round"><polygon points="-27,14 -34.500,8.500 -32.500,14 -34.500,19.500" fill="#ffb03a"/><ellipse cx="-22" cy="14" rx="7.500" ry="5.200" fill="#ffd65c"/><circle cx="-18.500" cy="12.600" r="1.100" fill="${K}" stroke="none"/></g>`;
const KAZAN = svg('-50 -50 100 100', `
  <clipPath id="{id}"><path d="${FANUS}"/></clipPath>
  <ellipse cx="0" cy="46.500" rx="31" ry="3.600" fill="${K}" opacity=".16"/>
  <path d="M-19 37H19L25 46.500H-25Z" fill="${PIRINC}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="${FANUS}" fill="#f1fcfd"/>
  <g clip-path="url(#{id})"><g class="sivi"><path d="${DALGA}"/><path d="M-110 0Q-97.500 -5 -85 0T-60 0T-35 0T-10 0T15 0T40 0T65 0T90 0v5Q77.500 0 65 5T40 5T15 5T-10 5T-35 5T-60 5T-85 5T-110 5Z" style="fill:#fff" opacity=".38"/>${BALIK}</g>
    <g class="kabar"><circle cx="-25" cy="34" r="3.600"/><circle cx="-14" cy="36" r="2.400" style="animation-delay:.5s"/><circle cx="9" cy="35" r="3" style="animation-delay:1.100s"/><circle cx="27" cy="33" r="4" style="animation-delay:1.500s"/></g></g>
  <path d="M-33.500 -11C-39 2 -37 17 -28 26" fill="none" stroke="#fff" stroke-width="4.600" stroke-linecap="round" opacity=".85"/><circle cx="-23" cy="31.500" r="2.300" fill="#fff" opacity=".85"/>
  <path d="${FANUS}" fill="none" stroke="${K}" stroke-width="3.400"/>
  <rect x="-29" y="-36" width="58" height="10.500" rx="5.200" fill="${PIRINC}" stroke="${K}" stroke-width="3.200"/><path d="M-22 -32.500H4" stroke="#fff3c9" stroke-width="2.600" stroke-linecap="round"/><g fill="${PIRINC2}"><circle cx="13" cy="-30.800" r="1.600"/><circle cx="20.500" cy="-30.800" r="1.600"/></g>
  <text class="yuzde" y="11" text-anchor="middle"></text>`);

const GOLGE = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r / 6).toFixed(1)}" fill="${K}" opacity=".13"/>`;
const cizgili = (d, renk, en) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${K}" stroke-width="${en + 4.400}"/><path d="${d}" stroke="${renk}" stroke-width="${en}"/></g>`;
const mercan = (r, acik) => svg('0 0 60 66', `${GOLGE(30, 61, 18)}${cizgili('M30 59V32M30 47Q14 45 13 28M30 40Q46 39 48 22M30 33Q24 22 27 9M13 34Q6 31 6 23M47 30Q55 28 55 20M30 26Q37 20 36 13', r, 5.6)}<path d="M29 54V37M13.500 31Q12 28 12.500 26M27 18Q26 14 26.500 11M47.500 27Q47.500 25 47.500 24" fill="none" stroke="${acik}" stroke-width="1.900" stroke-linecap="round"/>`);
const YELPAZE = svg('0 0 64 60', `${GOLGE(32, 55.5, 13)}<path d="M29 55L28 44C8 45 2 30 7 18C10 9 20 11 22 6C27 0 38 0 42 6C46 11 56 9 58 19C62 32 54 45 36 44L35 55Z" fill="#b48be8" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="M32 44Q31 24 32 8M31 40Q18 32 14 20M33 40Q46 32 51 19M31 34Q24 24 23 13M33 34Q40 24 42 13" fill="none" stroke="#dcc6fa" stroke-width="2" stroke-linecap="round"/>`);
const YOSUN = svg('0 0 44 66', `${GOLGE(22, 62, 13)}<g class="ot">${[['M15 62C8 50 19 42 12 30C8 22 12 16 11 8C19 16 20 24 19 31C18 42 24 50 21 62Z', '#4fbf95'], ['M24 62C20 50 31 44 26 33C23 24 30 18 31 10C36 19 35 26 34 34C33 45 34 52 30 62Z', '#7bd6a6']].map(([d, r]) => `<path d="${d}" fill="${r}" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/>`).join('')}<path d="M17 56Q15 47 16 38M28 56Q28 47 30 38" fill="none" stroke="#d2f5dd" stroke-width="1.700" stroke-linecap="round" opacity=".8"/></g>`);
const OT = svg('0 0 36 24', `<path class="ot" d="M5 23Q6 12 2 6Q11 12 10 23M14 23Q13 10 18 2Q21 12 19 23M24 23Q25 13 33 8Q29 15 30 23" fill="#58c59b" stroke="#2f8f77" stroke-width="1.700" stroke-linejoin="round"/>`);
const tarak = (r, cizgi) => svg('0 0 36 32', `${GOLGE(18, 28.5, 12)}<path d="M13 23H23L25 28.500H11Z" fill="${r}" stroke="${K}" stroke-width="2.100" stroke-linejoin="round"/><path d="M18 25L4.500 17Q2 13 5 10Q7 5.500 11 6Q14 2 18 3Q22 2 25 6Q29 5.500 31 10Q34 13 31.500 17Z" fill="${r}" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M18 23V7M15.500 22L10 10M20.500 22L26 10" stroke="${cizgi}" stroke-width="1.900" stroke-linecap="round"/>`);
const SALYANGOZ = svg('0 0 42 32', `${GOLGE(21, 28.5, 15)}<path d="M4 18C6 6 18 2 27 7L40 3L36 14C38 23 28 29 18 28C9 28 3 25 4 18Z" fill="#ffe3bd" stroke="${K}" stroke-width="2.300" stroke-linejoin="round"/><path d="M9 18C10 11 20 10 21 17C21 22 14 22 14.500 18" fill="none" stroke="#e59a6b" stroke-width="2.300" stroke-linecap="round"/><path d="M27 12Q31 17 28 23M33 10.500Q34.500 13 33.500 16" fill="none" stroke="#e59a6b" stroke-width="2" stroke-linecap="round"/>`);
const YILDIZ = svg('0 -8 48 54', `${GOLGE(24, 42, 15)}<path d="M24 4Q28 4 29 14Q30 16 33 16Q44 15 44 19Q44 22 35 27Q33 29 34 32Q38 42 34 43Q30 44 25 36Q24 35 23 36Q18 44 14 43Q10 42 14 32Q15 29 13 27Q4 22 4 19Q4 15 15 16Q18 16 19 14Q20 4 24 4Z" fill="#ff9a76" stroke="${K}" stroke-width="2.400" stroke-linejoin="round"/><g fill="#ffd0b5"><circle cx="24" cy="10" r="1.500"/><circle cx="38" cy="19.500" r="1.500"/><circle cx="10" cy="19.500" r="1.500"/><circle cx="32" cy="38" r="1.500"/><circle cx="16" cy="38" r="1.500"/></g><path d="M17.500 23Q19.500 25 21.500 23M26.500 23Q28.500 25 30.500 23" fill="none" stroke="${K}" stroke-width="1.900" stroke-linecap="round"/><circle cx="24" cy="28.500" r="1.500" fill="${K}"/><circle cx="16.500" cy="27" r="1.900" fill="#f4695b" opacity=".6"/><circle cx="31.500" cy="27" r="1.900" fill="#f4695b" opacity=".6"/><text class="horul" x="36" y="6" font-size="11" font-weight="800" fill="#5b8d9b">z</text>`);
const KAYA = svg('0 0 60 38', `${GOLGE(30, 33.5, 25)}<path d="M5 32Q3 22 12 19Q14 8 25 9Q34 2 42 11Q54 13 54 25Q57 31 53 33Q30 36 5 32Z" fill="#a9c3cd" stroke="${K}" stroke-width="2.400" stroke-linejoin="round"/><path d="M15 21Q17 13 25 13M37 11Q41 12 42 15" fill="none" stroke="#e2eff3" stroke-width="2.600" stroke-linecap="round"/><path d="M43 33Q41 25 46 24Q48 19 52 23Q57 24 55 33Z" fill="#5cc49b" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="M22 28q5 2 9 -1" fill="none" stroke="#7f9fac" stroke-width="2" stroke-linecap="round"/>`);
const KABARCIK = svg('0 0 26 44', `<g class="cikan" fill="#fff" fill-opacity=".5" stroke="#3b8fa0" stroke-width="1.700"><circle cx="11" cy="35" r="6"/><circle cx="18" cy="21" r="4.300"/><circle cx="10" cy="10" r="3"/></g><path d="M8 32.500q1 -2 3 -2M16 19.500q.8 -1.500 2 -1.500" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>`);

export default {
  id: 'deniz', ad: 'mapStyleUnderwater',
  gezgin: DALGIC, kazan: KAZAN, dolum: [40, -20],
  susler: [
    { ciz: mercan('#ff7f8a', '#ffd0d2'), en: 56, pay: 2 }, { ciz: mercan('#ffa94d', '#ffe2b8'), en: 42, pay: 1 }, { ciz: YELPAZE, en: 54, pay: 2 }, { ciz: KAYA, en: 54, pay: 2 },
    { ciz: YOSUN, en: 40, pay: 3 }, { ciz: OT, en: 32, pay: 3 }, { ciz: tarak('#ffc2cf', '#ee8aa2'), en: 28, pay: 2 }, { ciz: tarak('#cfe3ff', '#86aee6'), en: 23, pay: 1 },
    { ciz: SALYANGOZ, en: 32, pay: 1 }, { ciz: YILDIZ, en: 38, pay: 2 }, { ciz: KABARCIK, en: 20, pay: 2 }, { gezgin: 'uyuyor', en: 40, pay: 1 }, { gezgin: 'bekliyor', en: 40, pay: 1 },
  ],
};
