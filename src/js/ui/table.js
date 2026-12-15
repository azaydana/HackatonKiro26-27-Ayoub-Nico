// Tabla accesible que se convierte en tarjetas en móvil (Req 11.2).
import { html } from './dom.js';

/** columns: [{ key, label, render?(row), align? }] */
export function table({ caption, columns, rows, empty = 'No hay datos.', captionHidden = false }) {
  if (!rows.length) return html`<p class="empty">${empty}</p>`;
  return html`<div class="table-wrap"><table class="rtable" role="table">
    <caption class="${captionHidden ? 'visually-hidden' : ''}">${caption}</caption>
    <thead role="rowgroup"><tr role="row">${columns.map((c) => html`<th scope="col" role="columnheader" class="${c.align === 'right' ? 'num' : ''}">${c.label}</th>`)}</tr></thead>
    <tbody role="rowgroup">${rows.map((r) => html`<tr role="row">${columns.map((c, i) => html`${i === 0 ? html`<th scope="row" role="rowheader" data-label="${c.label}">${c.render ? c.render(r) : r[c.key]}</th>` : html`<td role="cell" data-label="${c.label}" class="${c.align === 'right' ? 'num' : ''}">${c.render ? c.render(r) : r[c.key]}</td>`}`)}</tr>`)}</tbody>
  </table></div>`;
}
