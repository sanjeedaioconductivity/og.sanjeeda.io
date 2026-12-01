import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { jsPDF } from 'jspdf';
import { describe, expect, it } from 'vitest';
import { CvExtractionSchema } from './extractionSchema';
import { checkQuote } from './mapExtraction';
import { textOf } from './readCv';

function pdfWith(lines: string[]): Buffer {
  const doc = new jsPDF();
  lines.forEach((line, i) => doc.text(line, 10, 20 + i * 10));
  return Buffer.from(doc.output('arraybuffer'));
}

describe('textOf', () => {
  it('reads a real PDF, and its text passes the quote check', async () => {
    const bytes = pdfWith(['Tarb Mohsin', 'Software Engineer, Acme Ltd, 2022 - 2024', 'BS Computer Science, University of Karachi']);
    const text = await textOf({ kind: 'pdf', bytes });
    expect(text).toContain('Acme Ltd');
    expect(checkQuote('Software Engineer, Acme Ltd, 2022 - 2024', [text])).toBe('verified');
    expect(checkQuote('Chief Executive, Globex', [text])).toBe('rejected');
  });

  it('treats a PDF with almost no text as a scan', async () => {
    expect(await textOf({ kind: 'pdf', bytes: pdfWith(['CV']) })).toBeNull();
  });

  it('treats a damaged PDF as having no text instead of failing', async () => {
    expect(await textOf({ kind: 'pdf', bytes: Buffer.from('%PDF-1.7 not really a pdf') })).toBeNull();
  });

  it('has no text for an image', async () => {
    expect(await textOf({ kind: 'png', bytes: Buffer.from([0x89, 0x50]) })).toBeNull();
  });

  it('fails on a zip that is not a Word file, so the route can report it', async () => {
    await expect(textOf({ kind: 'docx', bytes: Buffer.from([0x50, 0x4b, 0x03, 0x04]) })).rejects.toThrow();
  });
});

describe('CvExtractionSchema', () => {
  const format = betaZodOutputFormat(CvExtractionSchema);
  const json = JSON.stringify(format.schema);

  it('converts to a schema the API accepts, with no union types', () => {
    expect(format.type).toBe('json_schema');
    expect(json).not.toContain('anyOf');
    expect(json).not.toContain('"null"');
  });

  it('never asks Claude for attribute ratings', () => {
    expect(json).not.toContain('Reliability');
    expect(Object.keys(CvExtractionSchema.shape)).not.toContain('attributes');
  });

  it('accepts "not stated" for a level, but not a made-up level', () => {
    const base = { name: 'SQL', category: '', source: '', lastUsed: '', related: '', quote: 'SQL' };
    const skills = CvExtractionSchema.shape.skills.element;
    expect(skills.safeParse({ ...base, level: '' }).success).toBe(true);
    expect(skills.safeParse({ ...base, level: 'Wizard' }).success).toBe(false);
  });
});
