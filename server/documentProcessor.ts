import path from 'path';
import { pathToFileURL } from 'url';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extractPdfWithGeminiOcr } from './geminiService.ts';
import type { ExtractedDocumentResult } from '../src/types/legal.ts';

const workerPath = path.resolve(process.cwd(), 'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs');
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;

interface PageText {
  pageNumber: number;
  text: string;
}

function detectSectionTitle(text: string, fallbackPage: number): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines.slice(0, 6)) {
    if (
      line.length >= 4 &&
      line.length <= 120 &&
      /^(?:clause|section|article|schedule|annexure|part|chapter|\d+\.(?:\d+\.)?|[IVXLCDM]+\.)/i.test(
        line,
      )
    ) {
      return line;
    }
    if (line.length >= 4 && line.length <= 80 && line === line.toUpperCase() && /[A-Z]/.test(line)) {
      return line;
    }
  }
  return `Page ${fallbackPage}`;
}

export function buildDocumentChunks(
  pages: PageText[],
  maxChunkChars = 1600,
  overlapChars = 160,
): Array<{ chunkIndex: number; pageNumber: number; sectionTitle: string; content: string }> {
  const chunks: Array<{
    chunkIndex: number;
    pageNumber: number;
    sectionTitle: string;
    content: string;
  }> = [];

  for (const page of pages) {
    const cleaned = page.text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
    if (!cleaned) continue;

    if (cleaned.length <= maxChunkChars) {
      chunks.push({
        chunkIndex: chunks.length,
        pageNumber: page.pageNumber,
        sectionTitle: detectSectionTitle(cleaned, page.pageNumber),
        content: cleaned,
      });
      continue;
    }

    let start = 0;
    while (start < cleaned.length && chunks.length < 450) {
      let end = Math.min(cleaned.length, start + maxChunkChars);
      if (end < cleaned.length) {
        const breakPos = cleaned.lastIndexOf('\n', end);
        const spacePos = cleaned.lastIndexOf(' ', end);
        if (breakPos > start + maxChunkChars * 0.6) {
          end = breakPos;
        } else if (spacePos > start + maxChunkChars * 0.6) {
          end = spacePos;
        }
      }
      const slice = cleaned.slice(start, end).trim();
      if (slice) {
        chunks.push({
          chunkIndex: chunks.length,
          pageNumber: page.pageNumber,
          sectionTitle: detectSectionTitle(slice, page.pageNumber),
          content: slice,
        });
      }
      if (end >= cleaned.length) break;
      start = Math.max(end - overlapChars, start + 200);
    }
  }

  return chunks;
}

function sanitizeDocxHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

async function extractTextFromPdf(buffer: Buffer): Promise<{ pages: PageText[]; pageCount: number }> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const pages: PageText[] = [];

  try {
    for (let i = 1; i <= numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const textContent = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && item.str && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
        }
        if (y !== null) lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());

      pages.push({
        pageNumber: i,
        text: lines.join('\n').trim(),
      });
    }
  } finally {
    await loadingTask.destroy();
  }

  return { pages, pageCount: Math.max(1, numPages) };
}

export async function processUploadedDocument(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  forceOcr: boolean;
  allowOcrFallback: boolean;
}): Promise<ExtractedDocumentResult> {
  const ext = path.extname(params.fileName).toLowerCase();
  const isPdf = ext === '.pdf' || params.mimeType === 'application/pdf';
  const isDocx =
    ext === '.docx' ||
    params.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (!isPdf && !isDocx) {
    throw new Error('Unsupported file format. Only PDF (.pdf) and Word (.docx) documents are accepted.');
  }

  // Validate magic bytes so disguised binaries are rejected
  if (isPdf) {
    const header = params.buffer.subarray(0, 5).toString('ascii');
    if (!header.startsWith('%PDF-')) {
      throw new Error('Invalid PDF file signature. Please upload a valid PDF document.');
    }

    const { pages, pageCount } = await extractTextFromPdf(params.buffer);
    const totalChars = pages.reduce((acc, p) => acc + p.text.replace(/\s+/g, '').length, 0);
    const avgCharsPerPage = totalChars / Math.max(1, pageCount);
    const looksScanned = avgCharsPerPage < 40;

    if ((looksScanned && params.allowOcrFallback) || params.forceOcr) {
      if (params.buffer.length > 15 * 1024 * 1024) {
        throw new Error(
          'Scanned PDF OCR supports files up to 15 MB. Please compress or split the scanned PDF.',
        );
      }
      const ocrResult = await extractPdfWithGeminiOcr(params.buffer, params.fileName);
      const ocrPages = ocrResult.pages.length > 0 ? ocrResult.pages : [{ pageNumber: 1, text: ocrResult.text }];
      const chunks = buildDocumentChunks(ocrPages);
      return {
        fileName: params.fileName,
        fileType: 'pdf',
        fileSize: params.buffer.length,
        pageCount: Math.max(pageCount, ocrPages.length),
        usedOcr: true,
        extractedText: ocrResult.text.slice(0, 175000),
        chunks,
      };
    }

    const nonEmptyPages = pages.filter((p) => p.text.trim().length > 0);
    if (nonEmptyPages.length === 0) {
      throw new Error(
        'No selectable text found in this PDF (it appears to be a scanned image PDF). Enable OCR fallback to extract text.',
      );
    }

    const extractedText = nonEmptyPages
      .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
      .join('\n\n')
      .slice(0, 175000);
    const chunks = buildDocumentChunks(nonEmptyPages);

    return {
      fileName: params.fileName,
      fileType: 'pdf',
      fileSize: params.buffer.length,
      pageCount,
      usedOcr: false,
      extractedText,
      chunks,
    };
  }

  // DOCX processing
  const zipHeader = params.buffer.subarray(0, 2).toString('ascii');
  if (zipHeader !== 'PK') {
    throw new Error('Invalid DOCX file signature. Please upload a valid .docx Word document.');
  }

  const [rawResult, htmlResult] = await Promise.all([
    mammoth.extractRawText({ buffer: params.buffer }),
    mammoth.convertToHtml({ buffer: params.buffer }),
  ]);

  const rawText = (rawResult.value || '').replace(/\r\n/g, '\n').trim();
  if (!rawText) {
    throw new Error('The uploaded DOCX document contains no readable text.');
  }

  // Approximate logical pages (~2400 characters per page) for consistent page citation UX
  const charsPerPage = 2400;
  const pages: PageText[] = [];
  let cursor = 0;
  let pageNum = 1;
  while (cursor < rawText.length && pageNum <= 400) {
    let end = Math.min(rawText.length, cursor + charsPerPage);
    if (end < rawText.length) {
      const nl = rawText.lastIndexOf('\n', end);
      if (nl > cursor + charsPerPage * 0.6) end = nl;
    }
    const slice = rawText.slice(cursor, end).trim();
    if (slice) {
      pages.push({ pageNumber: pageNum, text: slice });
      pageNum++;
    }
    if (end >= rawText.length) break;
    cursor = end;
  }

  const chunks = buildDocumentChunks(pages);
  const extractedText = pages
    .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
    .join('\n\n')
    .slice(0, 175000);

  return {
    fileName: params.fileName,
    fileType: 'docx',
    fileSize: params.buffer.length,
    pageCount: Math.max(1, pages.length),
    usedOcr: false,
    extractedText,
    htmlPreview: sanitizeDocxHtml(htmlResult.value || ''),
    chunks,
  };
}
