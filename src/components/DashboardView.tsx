import React from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  History,
  Languages,
  MessageSquare,
  MessageSquareText,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppView, Conversation, LegalDocument } from '../types/legal';

interface DashboardViewProps {
  userName: string | null;
  isSignedIn: boolean;
  documents: LegalDocument[];
  conversations: Conversation[];
  loadingData: boolean;
  onNavigate: (view: AppView, analyzerTab?: 'upload' | 'results' | 'simplifier') => void;
  onOpenDocument: (doc: LegalDocument) => void;
  onAskDocument: (doc: LegalDocument) => void;
  onDeleteDocument: (doc: LegalDocument) => void;
  onOpenConversation: (conv: Conversation) => void;
  onDeleteConversation: (conv: Conversation) => void;
  onSignIn: () => void;
}

function formatDate(ms?: number): string {
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userName,
  isSignedIn,
  documents,
  conversations,
  loadingData,
  onNavigate,
  onOpenDocument,
  onAskDocument,
  onDeleteDocument,
  onOpenConversation,
  onDeleteConversation,
  onSignIn,
}) => {
  const highRiskCount = documents.reduce(
    (sum, doc) => sum + doc.riskAnalysis.filter((r) => r.concernLevel === 'High').length,
    0,
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Workspace Overview · Educational Assistant
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1E3D] mt-1">
            {userName ? `Welcome back, ${userName.split(' ')[0]}` : 'Welcome to LegalEase AI'}
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Upload PDF or DOCX agreements to generate plain-language summaries, review clause risks,
            or ask questions grounded directly in your document text.
          </p>
          {!isSignedIn && (
            <p className="text-xs text-slate-500 mt-3">
              Working in temporary session mode.{' '}
              <button
                type="button"
                onClick={onSignIn}
                className="font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
              >
                Sign in with Google
              </button>{' '}
              to save documents and chat history privately across sessions.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('analyzer', 'upload')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Upload Document
          </button>
          <button
            type="button"
            onClick={() => onNavigate('chatbot')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F1E3D] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4" />
            Ask AI Assistant
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Documents Analyzed</p>
          <p className="text-3xl font-bold text-[#0F1E3D] mt-2 tabular-nums">
            {loadingData ? '—' : documents.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">PDF &amp; DOCX records in workspace</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Saved Conversations</p>
          <p className="text-3xl font-bold text-[#0F1E3D] mt-2 tabular-nums">
            {loadingData ? '—' : conversations.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Document Q&amp;A &amp; legal chat threads</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">High-Attention Clauses Flagged</p>
          <p className="text-3xl font-bold text-[#0F1E3D] mt-2 tabular-nums">
            {loadingData ? '—' : highRiskCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Preliminary items suggested for review</p>
        </div>
      </div>

      {/* Quick Access Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#0F1E3D]">Quick Access</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('analyzer', 'upload')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <FileText className="w-5 h-5 text-[#1E3A8A]" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F1E3D]">Document Analyzer</h3>
            <p className="text-xs text-slate-600 mt-1">
              Upload PDF or DOCX contracts for overview, summary, and risk review.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('ask-document')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <Search className="w-5 h-5 text-[#1E3A8A]" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F1E3D]">Ask Your Document</h3>
            <p className="text-xs text-slate-600 mt-1">
              Query clauses, penalties, dates, and obligations with page citations.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analyzer', 'simplifier')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <Languages className="w-5 h-5 text-[#1E3A8A]" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F1E3D]">Legal Language Simplifier</h3>
            <p className="text-xs text-slate-600 mt-1">
              Paste complicated clauses for English or Hindi plain-language breakdowns.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('chatbot')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <MessageSquareText className="w-5 h-5 text-[#1E3A8A]" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F1E3D]">Legal AI Chatbot</h3>
            <p className="text-xs text-slate-600 mt-1">
              Ask general legal questions with Indian legal context in English or Hindi.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dictionary')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <BookOpen className="w-5 h-5 text-[#1E3A8A]" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F1E3D]">Legal Dictionary</h3>
            <p className="text-xs text-slate-600 mt-1">
              Search definitions, plain explanations, and examples for key legal terms.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <History className="w-5 h-5 text-[#1E3A8A]" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F1E3D]">Chat History &amp; Vault</h3>
            <p className="text-xs text-slate-600 mt-1">
              Reopen, rename, or remove previously analyzed documents and chats.
            </p>
          </button>
        </div>
      </section>

      {/* Recent Documents & Recent Conversations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Documents */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0F1E3D]">Recent Documents</h2>
            <button
              type="button"
              onClick={() => onNavigate('analyzer', 'upload')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Upload
            </button>
          </div>

          {loadingData ? (
            <div className="space-y-3">
              <div className="h-14 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            </div>
          ) : documents.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg px-4">
              <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">No documents analyzed yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Upload a PDF or DOCX legal agreement to view its summary and risks.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('analyzer', 'upload')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Upload First Document
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {documents.slice(0, 4).map((doc) => (
                <div key={doc.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenDocument(doc)}
                      className="text-sm font-medium text-[#0F1E3D] hover:underline truncate block text-left max-w-full cursor-pointer"
                    >
                      {doc.title}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {doc.fileType.toUpperCase()} · {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {doc.riskAnalysis.length} flags · {formatDate(doc.updatedAtMs)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAskDocument(doc)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#1E3A8A] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Ask Q&amp;A
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc)}
                      aria-label={`Delete ${doc.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Conversations */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0F1E3D]">Recent Conversations</h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {loadingData ? (
            <div className="space-y-3">
              <div className="h-14 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg px-4">
              <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">No conversations yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Start a general legal chat or ask questions about an analyzed document.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('chatbot')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Start Conversation
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {conversations.slice(0, 4).map((conv) => (
                <div key={conv.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenConversation(conv)}
                      className="text-sm font-medium text-[#0F1E3D] hover:underline truncate block text-left max-w-full cursor-pointer"
                    >
                      {conv.title}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {conv.mode === 'document' ? `Document Q&A (${conv.documentTitle || 'File'})` : 'Legal Chatbot'} ·{' '}
                      <span className="tabular-nums">{conv.messageCount} msgs</span> · {formatDate(conv.updatedAtMs)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenConversation(conv)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#1E3A8A] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(conv)}
                      aria-label={`Delete ${conv.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
