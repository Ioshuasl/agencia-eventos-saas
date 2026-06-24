import puppeteer from 'puppeteer';
import type { HtmlToPdfInput, HtmlToPdfResult } from './pdf_interface.js';

const DEFAULT_MARGIN = {
  top: '20mm',
  right: '15mm',
  bottom: '20mm',
  left: '15mm',
} as const;

export async function htmlToPdf(input: HtmlToPdfInput): Promise<HtmlToPdfResult> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(input.html, { waitUntil: 'load' });
    const pdfBytes = await page.pdf({
      format: input.format ?? 'A4',
      printBackground: true,
      margin: input.margin ?? DEFAULT_MARGIN,
    });

    return { buffer: Buffer.from(pdfBytes) };
  } finally {
    await browser.close();
  }
}
