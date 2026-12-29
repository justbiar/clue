// Piksel çizim: her harf bir piksel, nokta boşluk. Yan yana aynı renkler tek kutu olur.
export const kutular = (l) => l.map(([x, y, g, b, renk]) => `<rect x="${x}" y="${y}" width="${g}" height="${b}" style="fill:${renk}"/>`).join('');
export function piksel(satirlar, renkler, sol = 0, ust = 0) {
  const l = [];
  satirlar.forEach((s, y) => { for (const m of s.matchAll(/([^.\s])\1*/g)) l.push([sol + m.index, ust + y, m[0].length, 1, renkler[m[1]]]); });
  return kutular(l);
}
export const pikselSvg = (g, b, ...ic) => `<svg viewBox="0 0 ${g} ${b}" shape-rendering="crispEdges" aria-hidden="true">${ic.join('')}</svg>`;
