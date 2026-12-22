'use strict';

// Lebar glyph resmi (AFM, per 1000 unit) Helvetica dan Helvetica-Bold untuk karakter 32-126,
// supaya teks rata kanan/tengah benar-benar lurus.
const HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const HELV_B = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const textWidth = (s, size, bold = false) => {
  const table = bold ? HELV_B : HELV;
  let w = 0;
  for (const ch of String(s)) {
    const code = ch.charCodeAt(0);
    w += code >= 32 && code <= 126 ? table[code - 32] : 556;
  }
  return (w / 1000) * size;
};

const clean = (s) => String(s ?? '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
const esc = (s) => clean(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

class PdfDoc {
  constructor({ landscape = false } = {}) {
    this.pages = [];
    this.PAGE_W = landscape ? 842 : 595;
    this.PAGE_H = landscape ? 595 : 842;
    this.MARGIN = landscape ? 40 : 45;
    this.onNewPage = null;
    this.newPage();
  }
  newPage() {
    this.ops = [];
    this.pages.push(this.ops);
    this.y = this.PAGE_H - 50;
    if (this.onNewPage) this.onNewPage(this);
  }
  ensure(space) {
    if (this.y - space < 60) this.newPage();
  }
  color(r, g, b) { this.ops.push(`${r} ${g} ${b} rg`); }
  text(x, str, { size = 10, bold = false, align = 'left', color = [0.17, 0.17, 0.17] } = {}) {
    let px = x;
    if (align === 'right') px = x - textWidth(clean(str), size, bold);
    if (align === 'center') px = x - textWidth(clean(str), size, bold) / 2;
    this.ops.push(`${color.join(' ')} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${px.toFixed(2)} ${this.y.toFixed(2)} Td (${esc(str)}) Tj ET`);
  }
  rule(color = [0.9, 0.85, 0.8]) {
    this.ops.push(`${color.join(' ')} RG 0.6 w ${this.MARGIN} ${(this.y - 4).toFixed(2)} m ${this.PAGE_W - this.MARGIN} ${(this.y - 4).toFixed(2)} l S`);
  }
  gap(n) { this.y -= n; }
  /** Kotak terisi; y = sisi atas kotak. */
  rect(x, yTop, w, h, fill, stroke) {
    if (fill) this.ops.push(`${fill.join(' ')} rg ${x.toFixed(2)} ${(yTop - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    if (stroke) this.ops.push(`${stroke.join(' ')} RG 0.6 w ${x.toFixed(2)} ${(yTop - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  }
  line(x1, y1, x2, y2, color = [0.88, 0.9, 0.92], width = 0.6) {
    this.ops.push(`${color.join(' ')} RG ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  }
  /** Potong teks agar muat di lebar tertentu. */
  fit(str, width, size, bold = false) {
    let s = clean(str);
    if (textWidth(s, size, bold) <= width) return s;
    while (s.length > 1 && textWidth(`${s}...`, size, bold) > width) s = s.slice(0, -1);
    return `${s.trimEnd()}...`;
  }

  build() {
    const objs = [];
    const kids = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    this.pages.forEach((ops, i) => {
      if (this.footer) {
        const t = this.footer(i + 1, this.pages.length);
        ops.push(`0.6 0.63 0.67 rg BT /F1 8 Tf ${this.MARGIN} 28 Td (${esc(t.left)}) Tj ET`);
        ops.push(`0.6 0.63 0.67 rg BT /F1 8 Tf ${(this.PAGE_W - this.MARGIN - textWidth(clean(t.right), 8)).toFixed(2)} 28 Td (${esc(t.right)}) Tj ET`);
      }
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
