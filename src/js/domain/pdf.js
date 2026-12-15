// Generador PDF 1.4 mínimo y sin dependencias. Req 6.
// Fuentes estándar Helvetica/Helvetica-Bold con WinAnsiEncoding (admite á é í ó ú ñ ü € «»).

// Anchos AFM de Helvetica para los caracteres 32..126 (milésimas de em).
const HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const SPECIAL = { '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };

export const A4 = { w: 595.28, h: 841.89 };

function charWidth(ch, bold) {
  let code = ch.charCodeAt(0);
  if (code < 32 || code > 126) {
    const base = ch.normalize('NFD')[0];
    code = base.charCodeAt(0);
    if (code < 32 || code > 126) return bold ? 584 : 556;
  }
  const w = HELV[code - 32];
  return bold ? Math.round(w * 1.06) : w;
}

export function textWidth(str, size, bold = false) {
  let w = 0;
  for (const ch of String(str)) w += charWidth(ch, bold);
  return (w * size) / 1000;
}

/** Codifica a WinAnsi (1 byte por carácter) y escapa para cadenas literales PDF. */
export function encodeWinAnsi(str) {
  let out = '';
  for (const ch of String(str)) {
    const c = ch.charCodeAt(0);
    let b;
    if (SPECIAL[ch] !== undefined) b = SPECIAL[ch];
    else if (c >= 32 && c <= 126) b = c;
    else if (c >= 0xa0 && c <= 0xff) b = c;
    else b = 63; // '?'
    const s = String.fromCharCode(b);
    out += s === '(' || s === ')' || s === '\\' ? '\\' + s : s;
  }
  return out;
}

function utf16Hex(str) {
  let hex = 'FEFF';
  for (const ch of String(str)) {
    const c = ch.charCodeAt(0);
    hex += c.toString(16).padStart(4, '0').toUpperCase();
  }
  return `<${hex}>`;
}

export function wrapText(str, maxWidth, size, bold = false) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? line + ' ' + w : w;
    if (textWidth(candidate, size, bold) <= maxWidth || !line) line = candidate;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

const n = (x) => (Math.round(x * 100) / 100).toString();
const rgb = ([r, g, b]) => `${n(r / 255)} ${n(g / 255)} ${n(b / 255)}`;

export class PdfDocument {
  constructor({ title = 'Documento', author = '', lang = 'es-ES' } = {}) {
    this.meta = { title, author, lang };
    this.pages = [];
    this.addPage();
  }
  addPage() { this.page = []; this.pages.push(this.page); return this; }
  text(str, x, y, { size = 10, bold = false, color = [27, 31, 35], align = 'left' } = {}) {
    let tx = x;
    if (align === 'right') tx = x - textWidth(str, size, bold);
    if (align === 'center') tx = x - textWidth(str, size, bold) / 2;
    this.page.push(`BT /${bold ? 'F2' : 'F1'} ${n(size)} Tf ${rgb(color)} rg ${n(tx)} ${n(y)} Td (${encodeWinAnsi(str)}) Tj ET`);
    return this;
  }
  line(x1, y1, x2, y2, { width = 0.75, color = [120, 130, 140] } = {}) {
    this.page.push(`${n(width)} w ${rgb(color)} RG ${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`);
    return this;
  }
  rect(x, y, w, h, { fill = [244, 247, 246] } = {}) {
    this.page.push(`${rgb(fill)} rg ${n(x)} ${n(y)} ${n(w)} ${n(h)} re f`);
    return this;
  }
  /** Devuelve el PDF como Uint8Array. */
  toBytes() {
    const objects = [];
    const pageCount = this.pages.length;
    const firstPageObj = 6;
    const kids = this.pages.map((_, i) => `${firstPageObj + i * 2} 0 R`).join(' ');
    const now = new Date();
    const pad = (v) => String(v).padStart(2, '0');
    const date = `D:${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
    objects[1] = `<< /Type /Catalog /Pages 2 0 R /Lang (${this.meta.lang}) /ViewerPreferences << /DisplayDocTitle true >> >>`;
    objects[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`;
    objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    objects[5] = `<< /Title ${utf16Hex(this.meta.title)} /Author ${utf16Hex(this.meta.author)} /Producer (Nube Comun) /CreationDate (${date}) >>`;
    this.pages.forEach((ops, i) => {
      const pageObj = firstPageObj + i * 2;
      const stream = ops.join('\n');
      objects[pageObj] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageObj + 1} 0 R >>`;
      objects[pageObj + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    });
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offsets = [];
    for (let i = 1; i < objects.length; i++) {
      offsets[i] = out.length;
      out += `${i} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xref = out.length;
    out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
    for (let i = 1; i < objects.length; i++) out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    out += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
    return bytes;
  }
}

/** Maqueta un certificado (modelo de domain/certificate.js) en PDF A4. */
export function certificateToPdf(cert, { entityName = '' } = {}) {
  const doc = new PdfDocument({ title: `${cert.title} ${cert.number}`, author: entityName });
  const M = 56, W = A4.w - 2 * M, PRIMARY = [218, 41, 28], MUTED = [89, 89, 89];
  let y = A4.h - M;
  const ensure = (h) => { if (y - h < M + 30) { doc.addPage(); y = A4.h - M; } };
  const para = (txt, { size = 10, bold = false, color, gap = 4 } = {}) => {
    for (const l of wrapText(txt, W, size, bold)) { ensure(size + 4); doc.text(l, M, y, { size, bold, color }); y -= size * 1.4; }
    y -= gap;
  };
  // Cabecera
  doc.rect(0, A4.h - 8, A4.w, 8, { fill: PRIMARY });
  doc.text(entityName, M, y, { size: 13, bold: true, color: PRIMARY }); y -= 26;
  doc.text(cert.title, M, y, { size: 17, bold: true }); y -= 18;
  doc.text(`Nº de certificado: ${cert.number}`, M, y, { size: 10, color: MUTED }); y -= 22;
  const block = (heading, pairs) => {
    ensure(18 + pairs.length * 14);
    doc.text(heading.toUpperCase(), M, y, { size: 9, bold: true, color: PRIMARY }); y -= 14;
    for (const [k, v] of pairs) {
      doc.text(`${k}:`, M, y, { size: 10, bold: true });
      const lines = wrapText(v, W - 120, 10);
      lines.forEach((l, i) => doc.text(l, M + 120, y - i * 13, { size: 10 }));
      y -= 13 * lines.length + 2;
    }
    y -= 8;
  };
  block('Entidad donataria', cert.entity);
  block('Persona donante', cert.donor);
  para(cert.intro, { size: 10 });
  // Tabla
  ensure(40);
  const cols = [M, M + 150, M + 270];
  doc.rect(M, y - 5, W, 18);
  doc.text('Fecha', cols[0] + 4, y, { size: 9, bold: true });
  doc.text('Referencia', cols[1], y, { size: 9, bold: true });
  doc.text('Forma de pago', cols[2], y, { size: 9, bold: true });
  doc.text('Importe', M + W - 4, y, { size: 9, bold: true, align: 'right' });
  y -= 20;
  for (const r of cert.rows) {
    ensure(16);
    doc.text(r.dateText, cols[0] + 4, y, { size: 10 });
    doc.text(r.ref, cols[1], y, { size: 10 });
    doc.text(r.method || '', cols[2], y, { size: 10 });
    doc.text(r.amountText, M + W - 4, y, { size: 10, align: 'right' });
    y -= 6; doc.line(M, y, M + W, y, { width: 0.4, color: [200, 205, 210] }); y -= 12;
  }
  doc.text('Total donado', cols[0] + 4, y, { size: 11, bold: true });
  doc.text(cert.totalText, M + W - 4, y, { size: 11, bold: true, align: 'right' });
  y -= 26;
  for (const l of cert.legal) para(l, { size: 9, color: [40, 46, 52], gap: 6 });
  y -= 6;
  para(cert.issuedText, { size: 10 });
  ensure(60);
  y -= 30;
  doc.line(M, y, M + 200, y, { width: 0.75, color: [27, 31, 35] }); y -= 14;
  doc.text(cert.signer.name, M, y, { size: 10, bold: true }); y -= 13;
  doc.text(cert.signer.role, M, y, { size: 10, color: MUTED });
  // Pie en todas las páginas
  const total = doc.pages.length;
  doc.pages.forEach((ops, i) => {
    doc.page = ops;
    doc.text(`${entityName} · Página ${i + 1} de ${total}`, A4.w / 2, 30, { size: 8, color: MUTED, align: 'center' });
  });
  return doc.toBytes();
}
