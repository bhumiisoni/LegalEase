import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  FileText,
  Loader2,
  Plus,
  Send,
  Upload,
} from 'lucide-react';
import type {
  AppView,
  ChatMessage,
  CitationRef,
  Conversation,
  DocumentChunk,
  LanguageCode,
  LegalDocument,
} from '../types/legal';

interface AskDocumentViewProps {
  documents: LegalDocument[];
  activeDocument: LegalDocument | null;
  activeConversation: Conversation | null;
  messages: ChatMessage[];
  defaultLanguage: LanguageCode;
  onSelectDocument: (doc: LegalDocument) => void;
  onLoadDocumentChunks: (docId: string) => Promise<DocumentChunk[]>;
  onStartNewConversation: (doc: LegalDocument, language: LanguageCode) => Promise<Conversation>;
  onSendMessagePersisted: (
    conversation: Conversation,
    userText: string,
    assistantText: string,
    citations: CitationRef[],
    language: LanguageCode,
  ) => Promise<void>;
  onNavigate: (view: AppView, analyzerTab?: 'upload' | 'results' | 'simplifier') => void;
}

const STARTER_QUESTIONS = [
  'What is the main purpose of this agreement?',
  'What are my responsibilities?',
  'Explain clause number 5.',
  'What happens if the agreement is terminated?',
  'Are there any penalties mentioned?',
  'What are the important dates?',
];

export const AskDocumentView: React.FC<AskDocumentViewProps> = ({
  documents,
  activeDocument,
  activeConversation,
  messages,
  defaultLanguage,
  onSelectDocument,
  onLoadDocumentChunks,
  onStartNewConversation,
  onSendMessagePersisted,
  onNavigate,
}) => {
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCitation, setSelectedCitation] = useState<CitationRef | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleAsk = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q || !activeDocument || sending) return;

    setError(null);
    setSending(true);
    if (!promptText) setQuestion('');

    try {
      let conv = activeConversation;
      if (!conv || conv.mode !== 'document' || conv.documentId !== activeDocument.id) {
        conv = await onStartNewConversation(activeDocument, language);
      }

      let chunks = activeDocument.chunks;
      if (!chunks || chunks.length === 0) {
        chunks = await onLoadDocumentChunks(activeDocument.id);
      }

      // Fallback chunking from extractedText if no separate chunks returned
      const payloadChunks =
        chunks && chunks.length > 0
          ? chunks
          : [
              {
                chunkIndex: 0,
                pageNumber: 1,
                sectionTitle: 'Full Document',
                content: activeDocument.extractedText.slice(0, 12000),
              },
            ];

      const res = await fetch('/api/documents/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          documentTitle: activeDocument.title,
          chunks: payloadChunks,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          language,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to answer document question.');
      }

      const citations = Array.isArray(json.citations) ? (json.citations as CitationRef[]) : [];
      await onSendMessagePersisted(conv, q, String(json.answer || ''), citations, language);
      if (citations.length > 0) {
        setSelectedCitation(citations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process your question.');
    } finally {
      setSending(false);
    }
  };

  if (documents.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-[#0F1E3D]">Ask Your Document</h1>
        <p className="text-sm text-slate-600 mt-1.5 mb-6 max-w-md mx-auto">
          Upload and analyze a PDF or DOCX legal document first so you can ask questions grounded
          in its pages and clauses.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('analyzer', 'upload')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload Document
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Workspace Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="doc-selector" className="block text-xs font-medium text-slate-500 mb-1">
              Active Document
            </label>
            <select
              id="doc-selector"
              value={activeDocument?.id || ''}
              onChange={(e) => {
                const found = documents.find((d) => d.id === e.target.value);
                if (found) onSelectDocument(found);
              }}
              className="px-3 py-2 text-sm font-medium text-[#0F1E3D] bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D] max-w-xs sm:max-w-md"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.pageCount}p)
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 mb-1">Answer Language</span>
            <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  language === 'hi' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeDocument && (
            <button
              type="button"
              onClick={() => onStartNewConversation(activeDocument, language)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Q&amp;A Thread
            </button>
          )}
        </div>
      </div>

      {/* Main Chat + Citations Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col h-[600px]">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.length === 0 ? (
              <div className="py-8 space-y-6">
                <div className="text-center max-w-md mx-auto">
                  <h2 className="text-base font-semibold text-[#0F1E3D]">
                    Ask questions about “{activeDocument?.title}”
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    LegalEase AI retrieves matching passages from your uploaded document and cites
                    the exact page and section. If something is missing, it will say so clearly.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleAsk(q)}
                      className="text-left p-3 text-xs font-medium text-[#0F1E3D] bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#0F1E3D] text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                  </div>

                  {msg.role === 'assistant' && msg.citations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[88%]">
                      {msg.citations.map((cit, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedCitation(cit)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-[#1E3A8A] bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <BookMarked className="w-3 h-3" />
                          Page {cit.pageNumber} · {cit.sectionTitle || 'Section'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#1E3A8A]" />
                <span>Searching document excerpts and generating grounded answer...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="mx-5 mb-2 flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk();
            }}
            className="p-4 border-t border-slate-200 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about clauses, penalties, termination, or dates..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D]"
            />
            <button
              type="submit"
              disabled={sending || !question.trim() || !activeDocument}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          </form>
        </div>

        {/* Right Citations & Reference Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F1E3D]">Source Citation Inspector</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any citation below an answer to inspect the quoted passage.
              </p>
            </div>

            {selectedCitation ? (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <p className="text-xs font-mono font-semibold text-[#1E3A8A]">
                  Page {selectedCitation.pageNumber} · {selectedCitation.sectionTitle}
                </p>
                <p className="text-xs text-slate-700 leading-relaxed font-mono">
                  “{selectedCitation.snippet}”
                </p>
              </div>
            ) : (
              <div className="border border-dashed border-slate-200 rounded-lg p-5 text-center text-xs text-slate-500">
                Citations from your document Q&amp;A responses will appear here for quick
                verification.
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            Grounded answers rely strictly on extracted document excerpts. For formal legal
            interpretation, consult a qualified advocate.
          </div>
        </div>
      </div>
    </div>
  );
};
