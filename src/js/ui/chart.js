// Gráfico de barras SVG accesible con tabla de datos alternativa (Req 10, 11.2).
import { html, raw } from './dom.js';
import { formatCents } from '../domain/money.js';

export function barChart({ title, labels, values, id }) {
  const max = Math.max(...values, 1);
  const W = 600, H = 240, P = 28, bw = (W - P * 2) / values.length;
  const bars = values.map((v, i) => {
    const h = Math.round((v / max) * (H - P * 2));
    const x = P + i * bw + bw * 0.15, y = H - P - h;
    return `<rect x="${x.toFixed(1)}" y="${y}" width="${(bw * 0.7).toFixed(1)}" height="${h}" rx="3" class="bar"></rect>
      <text x="${(x + bw * 0.35).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="axis">${labels[i].slice(0, 3)}</text>`;
  }).join('');
  return html`<figure class="chart" aria-labelledby="${id}-cap">
    <figcaption id="${id}-cap">${title}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-cap" focusable="false" preserveAspectRatio="xMidYMid meet">
      <line x1="${P}" y1="${H - P}" x2="${W - P}" y2="${H - P}" class="axis-line"></line>${raw(bars)}
    </svg>
    <details class="chart-data"><summary>Ver los datos del gráfico en una tabla</summary>
      <table><caption class="visually-hidden">${title}</caption><thead><tr><th scope="col">Periodo</th><th scope="col" class="num">Importe</th></tr></thead>
      <tbody>${labels.map((l, i) => html`<tr><th scope="row">${l}</th><td class="num">${formatCents(values[i])}</td></tr>`)}</tbody></table>
    </details>
  </figure>`;
}
