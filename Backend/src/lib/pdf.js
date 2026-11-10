'use strict';
/** Pembuat PDF minimal (teks + garis, font Helvetica) tanpa dependensi. */

const W = { ' ': 0.278, '.': 0.278, ',': 0.278, '%': 0.889, '-': 0.333, '+': 0.584, R: 0.722, p: 0.556, ':': 0.278, '/': 0.278 };
const textWidth = (s, size) => {
  let w = 0;
  for (const ch of String(s)) w += /\d/.test(ch) ? 0.556 : (W[ch] ?? 0.55);
  return w * size;
};

const clean = (s) => String(s ?? '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
const esc = (s) => clean(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

class PdfDoc {
  constructor() {
    this.pages = [];
    this.PAGE_W = 595;
    this.PAGE_H = 842;
    this.MARGIN = 45;
    this.newPage();
  }
  newPage() {
    this.ops = [];
    this.pages.push(this.ops);
    this.y = this.PAGE_H - 50;
  }
  ensure(space) {
    if (this.y - space < 60) this.newPage();
  }
  color(r, g, b) { this.ops.push(`${r} ${g} ${b} rg`); }
  text(x, str, { size = 10, bold = false, align = 'left', color = [0.17, 0.17, 0.17] } = {}) {
    let px = x;
    if (align === 'right') px = x - textWidth(clean(str), size);
    this.ops.push(`${color.join(' ')} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${px.toFixed(2)} ${this.y.toFixed(2)} Td (${esc(str)}) Tj ET`);
  }
  rule(color = [0.9, 0.85, 0.8]) {
    this.ops.push(`${color.join(' ')} RG 0.6 w ${this.MARGIN} ${(this.y - 4).toFixed(2)} m ${this.PAGE_W - this.MARGIN} ${(this.y - 4).toFixed(2)} l S`);
  }
  gap(n) { this.y -= n; }

  build() {
    const objs = [];
    const kids = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    this.pages.forEach((ops, i) => {
      const pageNo = 5 + i * 2;
      const stream = ops.join('\n');
      kids.push(`${pageNo} 0 R`);
      objs[pageNo] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.PAGE_W} ${this.PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageNo + 1} 0 R >>`;
      objs[pageNo + 1] = `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`;
    });
    objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;

    const parts = [Buffer.from('%PDF-1.4\n', 'latin1')];
    const offsets = [];
    let pos = parts[0].length;
    for (let n = 1; n < objs.length; n++) {
      const buf = Buffer.from(`${n} 0 obj\n${objs[n]}\nendobj\n`, 'latin1');
      offsets[n] = pos;
      pos += buf.length;
      parts.push(buf);
    }
    const count = objs.length;
    let xref = `xref\n0 ${count}\n0000000000 65535 f \n`;
    for (let n = 1; n < count; n++) xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
    xref += `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
    parts.push(Buffer.from(xref, 'latin1'));
    return Buffer.concat(parts);
  }
}

module.exports = { PdfDoc };
