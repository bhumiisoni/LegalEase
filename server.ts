import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import { processUploadedDocument } from './server/documentProcessor.ts';
import {
  analyzeLegalDocument,
  answerDocumentQuestion,
  explainLegalTerm,
  runGeneralLegalChat,
  simplifyLegalPassage,
} from './server/geminiService.ts';
import type { LanguageCode } from './src/types/legal.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

function parseLanguage(val: unknown): LanguageCode {
  return val === 'hi' ? 'hi' : 'en';
}

function formatApiError(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('not configured')) {
    return {
      status: 500,
      message: 'Gemini API key issue detected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      message: 'AI service rate limit reached. Please wait a moment and try again.',
    };
  }
  const explicitStatus = (err as { statusCode?: number })?.statusCode;
  return {
    status: explicitStatus && explicitStatus >= 400 && explicitStatus < 600 ? explicitStatus : 400,
    message,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'LegalEase AI API' });
  });

  // Document text extraction (+ optional Gemini OCR for scanned PDFs)
  app.post('/api/documents/extract', upload.single('file'), async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select a PDF or DOCX file to upload.' });
        return;
      }

      const forceOcr = req.body?.forceOcr === 'true' || req.body?.forceOcr === true;
      const allowOcrFallback = req.body?.allowOcrFallback !== 'false' && req.body?.allowOcrFallback !== false;

      const result = await processUploadedDocument({
        buffer: file.buffer,
        fileName: file.originalname,
        mimeType: file.mimetype,
        forceOcr,
        allowOcrFallback,
      });

      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Full structured document analysis via Gemini
  app.post('/api/documents/analyze', async (req: Request, res: Response) => {
    try {
      const { extractedText, fileName, language, indianContext } = req.body || {};
      if (typeof extractedText !== 'string' || extractedText.trim().length < 20) {
        res.status(400).json({ error: 'Document text is too short or missing for analysis.' });
        return;
      }

      const analysis = await analyzeLegalDocument({
        extractedText,
        fileName: typeof fileName === 'string' && fileName.trim() ? fileName.trim() : 'document',
        language: parseLanguage(language),
        indianContext: indianContext !== false,
      });

      res.json(analysis);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // RAG Q&A grounded in document chunks
  app.post('/api/documents/ask', async (req: Request, res: Response) => {
    try {
      const { question, documentTitle, chunks, history, language } = req.body || {};
      if (typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Please enter a question about your document.' });
        return;
      }
      if (!Array.isArray(chunks) || chunks.length === 0) {
        res.status(400).json({ error: 'No document chunks available to search.' });
        return;
      }

      const safeChunks = chunks
        .slice(0, 450)
        .filter((c) => c && typeof c.content === 'string')
        .map((c, idx) => ({
          chunkIndex: typeof c.chunkIndex === 'number' ? c.chunkIndex : idx,
          pageNumber: typeof c.pageNumber === 'number' ? c.pageNumber : 1,
          sectionTitle: typeof c.sectionTitle === 'string' ? c.sectionTitle : `Page ${c.pageNumber || 1}`,
          content: String(c.content).slice(0, 12000),
        }));

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .filter((m) => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'))
            .map((m) => ({ role: m.role as 'user' | 'assistant', content: String(m.content).slice(0, 6000) }))
        : [];

      const answer = await answerDocumentQuestion({
        question: question.trim().slice(0, 2000),
        documentTitle: typeof documentTitle === 'string' ? documentTitle.slice(0, 200) : 'Uploaded Document',
        chunks: safeChunks,
        history: safeHistory,
        language: parseLanguage(language),
      });

      res.json(answer);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // General Legal AI Chatbot (English & Hindi + Indian legal context)
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, language, indianContext } = req.body || {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a legal question to send.' });
        return;
      }

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-12)
            .filter((m) => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'))
            .map((m) => ({ role: m.role as 'user' | 'assistant', content: String(m.content).slice(0, 8000) }))
        : [];

      const reply = await runGeneralLegalChat({
        message: message.trim().slice(0, 4000),
        history: safeHistory,
        language: parseLanguage(language),
        indianContext: indianContext !== false,
      });

      res.json({ reply });
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Legal Language Simplifier
  app.post('/api/simplify', async (req: Request, res: Response) => {
    try {
      const { text, language, indianContext } = req.body || {};
      if (typeof text !== 'string' || text.trim().length < 10) {
        res.status(400).json({ error: 'Please paste at least 10 characters of legal text to simplify.' });
        return;
      }

      const result = await simplifyLegalPassage({
        text: text.trim().slice(0, 12000),
        language: parseLanguage(language),
        indianContext: indianContext !== false,
      });

      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Legal Dictionary AI term lookup / translation
  app.post('/api/dictionary/explain', async (req: Request, res: Response) => {
    try {
      const { term, language } = req.body || {};
      if (typeof term !== 'string' || term.trim().length < 2) {
        res.status(400).json({ error: 'Please enter a valid legal term to look up.' });
        return;
      }

      const entry = await explainLegalTerm({
        term: term.trim().slice(0, 120),
        language: parseLanguage(language),
      });

      res.json(entry);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Multer & Express error middleware
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File exceeds the 20 MB maximum size limit.' });
      return;
    }
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LegalEase AI server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
