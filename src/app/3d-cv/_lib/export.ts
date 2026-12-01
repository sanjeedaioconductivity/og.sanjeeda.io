import { contactLines, type CvDocument } from './cv';

/**
 * PDF and Word downloads, generated in the browser.
 *
 * Both are deliberately plain: single column, real text (never an image of the
 * page), standard section headings, no tables or text boxes. That is what ATS
 * parsers read reliably.
 *
 * Word: an HTML document saved as .doc, which Word opens and edits natively.
 * A true .docx needs a library (e.g. `docx`); swap it in here when the backend
 * lands, nothing else depends on the format.
 */

export function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ---------------------------------------------------------------------------
   PDF
   --------------------------------------------------------------------------- */

type JsPdf = InstanceType<(typeof import('jspdf'))['jsPDF']>;

class PdfWriter {
  private y: number;
  constructor(
    private pdf: JsPdf,
    private margin = 18,
  ) {
    this.y = margin;
  }
  private get width() {
    return this.pdf.internal.pageSize.getWidth() - this.margin * 2;
  }
  private ensure(h: number) {
    if (this.y + h > this.pdf.internal.pageSize.getHeight() - this.margin) {
      this.pdf.addPage();
      this.y = this.margin;
    }
  }
  text(s: string, opts: { size?: number; bold?: boolean; gray?: boolean; indent?: number; gap?: number } = {}) {
    const { size = 10, bold = false, gray = false, indent = 0, gap = 1.5 } = opts;
    this.pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    this.pdf.setFontSize(size);
    this.pdf.setTextColor(gray ? 90 : 20);
    const lines = this.pdf.splitTextToSize(s, this.width - indent) as string[];
    const lh = size * 0.42;
    for (const line of lines) {
      this.ensure(lh);
      this.pdf.text(line, this.margin + indent, this.y + lh * 0.8);
      this.y += lh;
    }
    this.y += gap;
  }
  /** Text centred across the page (the CV header). */
  centered(s: string, opts: { size?: number; bold?: boolean; gray?: boolean; gap?: number } = {}) {
    const { size = 10, bold = false, gray = false, gap = 1.5 } = opts;
    this.pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    this.pdf.setFontSize(size);
    this.pdf.setTextColor(gray ? 90 : 20);
    const lh = size * 0.42;
    for (const line of this.pdf.splitTextToSize(s, this.width) as string[]) {
      this.ensure(lh);
      this.pdf.text(line, this.margin + this.width / 2, this.y + lh * 0.8, { align: 'center' });
      this.y += lh;
    }
    this.y += gap;
  }
  /** Names with rating dots, three to a row (attributes). */
  dotGrid(items: { name: string; dots: number }[], cols = 3) {
    const colW = this.width / cols;
    const lh = 5;
    this.pdf.setFont('helvetica', 'normal');
    this.pdf.setFontSize(9);
    for (let i = 0; i < items.length; i += cols) {
      this.ensure(lh);
      items.slice(i, i + cols).forEach(({ name, dots }, c) => {
        const x = this.margin + c * colW;
        this.pdf.setTextColor(20);
        this.pdf.text(name, x, this.y + lh * 0.7);
        for (let d = 0; d < 5; d += 1) {
          const shade = d < dots ? 40 : 200;
          this.pdf.setFillColor(shade, shade, shade);
          this.pdf.circle(x + colW - 14 + d * 2.4, this.y + lh * 0.55, 0.75, 'F');
        }
      });
      this.y += lh;
    }
    this.y += 1.5;
  }
  bullet(s: string) {
    this.pdf.setFont('helvetica', 'normal');
    this.pdf.setFontSize(9);
    const lines = this.pdf.splitTextToSize(s, this.width - 5) as string[];
    const lh = 3.8;
    lines.forEach((line, i) => {
      this.ensure(lh);
      if (i === 0) this.pdf.text('•', this.margin + 1, this.y + lh * 0.8);
      this.pdf.text(line, this.margin + 5, this.y + lh * 0.8);
      this.y += lh;
    });
    this.y += 0.8;
  }
  heading(s: string) {
    this.y += 2;
    this.ensure(10);
    this.text(s.toUpperCase(), { size: 11, bold: true, gap: 0.5 });
    this.pdf.setDrawColor(180);
    this.pdf.line(this.margin, this.y, this.margin + this.width, this.y);
    this.y += 3;
  }
  /** A bold heading with a small link (or plain text, e.g. years) on the right of the same line. */
  row(left: string, right: string, isLink = true) {
    const lh = 10.5 * 0.42;
    this.ensure(lh);
    this.pdf.setFont('helvetica', 'bold');
    this.pdf.setFontSize(10.5);
    this.pdf.setTextColor(20);
    this.pdf.text(left, this.margin, this.y + lh * 0.8);
    this.pdf.setFont('helvetica', 'normal');
    this.pdf.setFontSize(8.5);
    if (isLink) {
      this.pdf.setTextColor(30, 64, 175);
      this.pdf.textWithLink(right, this.margin + this.width, this.y + lh * 0.8, { url: /^https?:/i.test(right) ? right : `https://${right}`, align: 'right' });
    } else {
      this.pdf.setFontSize(9.5);
      this.pdf.setTextColor(90);
      this.pdf.text(right, this.margin + this.width, this.y + lh * 0.8, { align: 'right' });
    }
    this.y += lh + 0.3;
  }
  /** A small grey line with text at both ends (issuer on the left, dates on the right). */
  split(left: string, right: string) {
    const lh = 9 * 0.42;
    this.ensure(lh);
    this.pdf.setFont('helvetica', 'normal');
    this.pdf.setFontSize(8.5);
    this.pdf.setTextColor(90);
    this.pdf.text(left, this.margin, this.y + lh * 0.8);
    this.pdf.text(right, this.margin + this.width, this.y + lh * 0.8, { align: 'right' });
    this.y += lh + 0.8;
  }
  space(h: number) {
    this.y += h;
  }
}

async function newPdf(): Promise<JsPdf> {
  const { jsPDF } = await import('jspdf');
  return new jsPDF({ unit: 'mm', format: 'a4' });
}

async function writeCvPdf(doc: CvDocument): Promise<JsPdf> {
  const pdf = await newPdf();
  const w = new PdfWriter(pdf);
  const contact = contactLines(doc.contact);
  w.centered(doc.name, { size: 18, bold: true, gap: 0.5 });
  if (contact.details) w.centered(contact.details, { size: 9, gray: true, gap: 0.5 });
  if (contact.links) w.centered(contact.links, { size: 9, gray: true, gap: 0.5 });
  w.space(1.5);
  w.heading('Professional Summary');
  w.text(doc.summary, { size: 9 });
  for (const section of doc.sections) {
    w.heading(section.heading);
    if (section.grid) {
      w.dotGrid(section.items.map((i) => ({ name: i.heading, dots: i.dots ?? 0 })));
      continue;
    }
    if (section.inline) {
      w.text(section.items.map((i) => i.heading).join('  |  '), { size: 9, gap: 2 });
      continue;
    }
    for (const item of section.items) {
      if (item.link) w.row(item.heading, item.link);
      else if (item.subRight) w.row(item.heading, item.subRight, false);
      else w.text(item.heading, { size: 10.5, bold: true, gap: 0.3 });
      if (item.sub && item.subEnd) w.split(item.sub, item.subEnd);
      else if (item.sub || item.subEnd) w.text(item.sub || item.subEnd || '', { size: 8.5, gray: true, gap: 0.8 });
      if (item.note) w.text(item.note, { size: 8, gray: true, gap: 0.8 });
      if (item.intro) w.text(item.intro, { size: 9, gap: 0.8 });
      item.bullets.forEach((b) => w.bullet(b));
      w.space(1.5);
    }
  }
  return pdf;
}

export async function downloadCvPdf(doc: CvDocument, fileName: string) {
  (await writeCvPdf(doc)).save(`${fileName}.pdf`);
}

/** The CV as a PDF file, for sharing. */
export async function cvPdfFile(doc: CvDocument, fileName: string): Promise<File> {
  const blob = (await writeCvPdf(doc)).output('blob');
  return new File([blob], `${fileName}.pdf`, { type: 'application/pdf' });
}

export async function downloadLetterPdf(letter: string, fileName: string) {
  const pdf = await newPdf();
  const w = new PdfWriter(pdf, 22);
  for (const para of letter.split('\n')) {
    if (para.trim()) w.text(para, { size: 11, gap: 0.5 });
    else w.space(4);
  }
  pdf.save(`${fileName}.pdf`);
}

/* ---------------------------------------------------------------------------
   Word
   --------------------------------------------------------------------------- */

function wordShell(title: string, body: string): string {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #141414; }
  h1 { font-size: 20pt; margin: 0; }
  h2 { font-size: 11.5pt; text-transform: uppercase; border-bottom: 1px solid #999; margin: 14pt 0 6pt; padding-bottom: 2pt; }
  h3 { font-size: 11pt; margin: 8pt 0 0; }
  p { margin: 0 0 6pt; }
  .muted { color: #555; font-size: 10pt; }
  ul { margin: 2pt 0 6pt 16pt; padding: 0; font-size: 9.5pt; }
</style></head><body>${body}</body></html>`;
}

/** Attributes for Word: a three-column table of "Name ●●●●●". */
function dotTable(items: { heading: string; dots?: number }[]): string {
  const cell = (i: { heading: string; dots?: number }) =>
    `<td style="padding:1pt 12pt 1pt 0;font-size:9.5pt">${esc(i.heading)} &nbsp;<span style="letter-spacing:1pt">${'●'.repeat(i.dots ?? 0)}<span style="color:#bbb">${'●'.repeat(5 - (i.dots ?? 0))}</span></span></td>`;
  const rows: string[] = [];
  for (let i = 0; i < items.length; i += 3) rows.push(`<tr>${items.slice(i, i + 3).map(cell).join('')}</tr>`);
  return `<table style="border-collapse:collapse">${rows.join('')}</table>`;
}

function cvWordHtml(doc: CvDocument): string {
  const contact = contactLines(doc.contact);
  const body = [
    `<h1 style="text-align:center">${esc(doc.name)}</h1>`,
    contact.details ? `<p class="muted" style="text-align:center;margin:0">${esc(contact.details)}</p>` : '',
    contact.links ? `<p class="muted" style="text-align:center">${esc(contact.links)}</p>` : '',
    `<h2>Professional Summary</h2><p style="font-size:9.5pt">${esc(doc.summary)}</p>`,
    ...doc.sections.map(
      (s) =>
        `<h2>${esc(s.heading)}</h2>` +
        (s.inline ? `<p style="font-size:9.5pt">${s.items.map((i) => esc(i.heading)).join(' &nbsp;|&nbsp; ')}</p>` : '') +
        (s.grid ? dotTable(s.items) : '') +
        (s.inline || s.grid ? [] : s.items)
          .map(
            (i) =>
              `<h3>${esc(i.heading)}${i.link ? ` &nbsp;<a href="${esc(/^https?:/i.test(i.link) ? i.link : `https://${i.link}`)}" style="font-weight:normal;font-size:9pt">${esc(i.link)}</a>` : ''}${i.subRight ? ` <span style="font-weight:normal;font-size:9.5pt;color:#555">&nbsp;&nbsp;${esc(i.subRight)}</span>` : ''}</h3>` +
              (i.sub || i.subEnd
                ? `<p class="muted" style="font-size:9pt">${esc(i.sub)}${i.subEnd ? `${i.sub ? ' &nbsp;&nbsp;' : ''}${esc(i.subEnd)}` : ''}</p>`
                : '') +
              (i.note ? `<p class="muted" style="font-size:8.5pt">${esc(i.note)}</p>` : '') +
              (i.intro ? `<p style="font-size:9.5pt">${esc(i.intro)}</p>` : '') +
              (i.bullets.length ? `<ul>${i.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''),
          )
          .join(''),
    ),
  ].join('\n');
  return wordShell(doc.name, body);
}

/** A byte-order mark first, so Word reads the file as UTF-8. */
const BOM = '﻿';

export function downloadCvWord(doc: CvDocument, fileName: string) {
  download(new Blob([BOM, cvWordHtml(doc)], { type: 'application/msword' }), `${fileName}.doc`);
}

/** The CV as a Word file, for sharing. */
export function cvWordFile(doc: CvDocument, fileName: string): File {
  return new File([BOM, cvWordHtml(doc)], `${fileName}.doc`, { type: 'application/msword' });
}

/**
 * Opens the device's share sheet with the file (WhatsApp, email, Drive …) where the
 * browser can share files; otherwise downloads it.
 */
export async function shareOrDownload(file: File, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  download(file, file.name);
  return 'downloaded';
}

export function downloadLetterWord(letter: string, fileName: string) {
  const body = letter
    .split('\n')
    .map((p) => (p.trim() ? `<p>${esc(p)}</p>` : '<p>&nbsp;</p>'))
    .join('\n');
  download(new Blob(['﻿', wordShell('Cover Letter', body)], { type: 'application/msword' }), `${fileName}.doc`);
}
