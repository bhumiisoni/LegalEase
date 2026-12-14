import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation, LegalDocument } from '../types/legal';

interface HistoryViewProps {
  documents: LegalDocument[];
  conversations: Conversation[];
  isSignedIn: boolean;
  onOpenDocument: (doc: LegalDocument) => void;
  onAskDocument: (doc: LegalDocument) => void;
  onRenameDocument: (docId: string, newTitle: string) => Promise<void>;
  onDeleteDocument: (doc: LegalDocument) => Promise<void>;
  onOpenConversation: (conv: Conversation) => void;
  onDeleteConversation: (conv: Conversation) => Promise<void>;
  onNewGeneralChat: () => void;
  onSignIn: () => void;
}

function formatTimestamp(ms?: number): string {
  if (!ms) return 'Recent';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  documents,
  conversations,
  isSignedIn,
  onOpenDocument,
  onAskDocument,
  onRenameDocument,
  onDeleteDocument,
  onOpenConversation,
  onDeleteConversation,
  onNewGeneralChat,
  onSignIn,
}) => {
  const [tab, setTab] = useState<'documents' | 'conversations'>('documents');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.overview.documentType.toLowerCase().includes(q),
    );
  }, [documents, search]);

  const filteredConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.documentTitle.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q),
    );
  }, [conversations, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1E3D]">
            Chat History &amp; Document Vault
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage your analyzed documents and reopen previous Q&amp;A or chatbot conversations.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewGeneralChat}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors self-start cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          New Conversation
        </button>
      </div>

      {!isSignedIn && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Sign in with Google to persist your private documents and conversations permanently in
            Firestore across devices.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap self-start"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/75 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('documents')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
              tab === 'documents'
                ? 'bg-white text-[#0F1E3D] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Documents ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('conversations')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
              tab === 'conversations'
                ? 'bg-white text-[#0F1E3D] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Conversations ({conversations.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by title or keyword..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D]"
          />
        </div>
      </div>

      {/* Documents List */}
      {tab === 'documents' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filteredDocs.length === 0 ? (
            <div className="p-10 text-center">
              <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">No documents found</p>
              <p className="text-xs text-slate-500 mt-1">
                Uploaded PDF and DOCX documents will appear here.
              </p>
            </div>
          ) : (
            filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  {editingId === doc.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        maxLength={200}
                        className="px-2.5 py-1 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F1E3D] w-full max-w-sm"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (editingTitle.trim()) {
                            await onRenameDocument(doc.id, editingTitle.trim());
                          }
                          setEditingId(null);
                        }}
                        aria-label="Save name"
                        className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel rename"
                        className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc)}
                        className="text-sm font-semibold text-[#0F1E3D] hover:underline truncate text-left cursor-pointer"
                      >
                        {doc.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(doc.id);
                          setEditingTitle(doc.title);
                        }}
                        aria-label={`Rename ${doc.title}`}
                        className="p-1 text-slate-400 hover:text-[#0F1E3D] cursor-pointer shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {doc.overview.documentType} · {doc.fileType.toUpperCase()} · {doc.pageCount}p ·{' '}
                    {doc.riskAnalysis.length} flags · {formatTimestamp(doc.updatedAtMs)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Open Analysis
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskDocument(doc)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Ask Q&amp;A
                  </button>

                  {confirmDeleteId === doc.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteDocument(doc);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(doc.id)}
                      aria-label={`Delete ${doc.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Conversations List */}
      {tab === 'conversations' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filteredConvs.length === 0 ? (
            <div className="p-10 text-center">
              <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">No conversations found</p>
              <p className="text-xs text-slate-500 mt-1">
                Start a conversation in Legal AI Chatbot or Ask Your Document.
              </p>
            </div>
          ) : (
            filteredConvs.map((conv) => (
              <div
                key={conv.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onOpenConversation(conv)}
                    className="text-sm font-semibold text-[#0F1E3D] hover:underline truncate block text-left max-w-full cursor-pointer"
                  >
                    {conv.title}
                  </button>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {conv.mode === 'document'
                      ? `Document Q&A (${conv.documentTitle || 'Document'})`
                      : 'Legal AI Chatbot'}{' '}
                    · <span className="tabular-nums">{conv.messageCount} messages</span> ·{' '}
                    {formatTimestamp(conv.updatedAtMs)}
                  </p>
                  {conv.lastMessagePreview && (
                    <p className="text-xs text-slate-600 mt-1.5 truncate">
                      {conv.lastMessagePreview}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenConversation(conv)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Resume Chat
                  </button>

                  {confirmDeleteId === conv.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteConversation(conv);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(conv.id)}
                      aria-label={`Delete ${conv.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
