import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  FileSearch,
  FileText,
  History,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquareText,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { AskDocumentView } from './components/AskDocumentView';
import { DashboardView } from './components/DashboardView';
import { DictionaryView } from './components/DictionaryView';
import { DocumentAnalyzerView } from './components/DocumentAnalyzerView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView } from './components/HistoryView';
import { LandingPage } from './components/LandingPage';
import { LegalChatbotView } from './components/LegalChatbotView';
import { LegalEaseLogo } from './components/LegalEaseLogo';
import { SettingsView } from './components/SettingsView';
import { auth, googleProvider } from './lib/firebase';
import {
  appendChatMessage,
  createConversation,
  deleteConversationCascade,
  deleteDocumentCascade,
  generateSafeId,
  getConversationMessages,
  getDocumentChunks,
  getOrCreateUserProfile,
  listUserConversations,
  listUserDocuments,
  renameDocument,
  saveAnalyzedDocument,
  updateUserPreferences,
} from './lib/firestoreService';
import type {
  AppView,
  ChatMessage,
  CitationRef,
  Conversation,
  DocumentAnalysisResult,
  DocumentChunk,
  ExtractedDocumentResult,
  LanguageCode,
  LegalDocument,
  UserPreferences,
} from './types/legal';

const DEFAULT_PREFERENCES: UserPreferences = {
  uid: '',
  displayName: 'Guest User',
  email: '',
  preferredLanguage: 'en',
  indianContextDefault: true,
  ocrAutoFallback: true,
};

const SIDEBAR_ITEMS: Array<{
  id: Exclude<AppView, 'landing'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Document Analyzer', icon: FileText },
  { id: 'ask-document', label: 'Ask Your Document', icon: FileSearch },
  { id: 'chatbot', label: 'Legal AI Chatbot', icon: MessageSquareText },
  { id: 'dictionary', label: 'Legal Dictionary', icon: BookOpen },
  { id: 'history', label: 'Chat History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const VIEW_TITLES: Record<Exclude<AppView, 'landing'>, string> = {
  dashboard: 'Dashboard',
  analyzer: 'Document Analyzer',
  'ask-document': 'Ask Your Document',
  chatbot: 'Legal AI Chatbot',
  dictionary: 'Legal Dictionary',
  history: 'Chat History',
  settings: 'Settings',
};

function LegalEaseWorkspace() {
  const [view, setView] = useState<AppView>('landing');
  const [analyzerTab, setAnalyzerTab] = useState<'upload' | 'results' | 'simplifier'>('upload');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messagesByConvId, setMessagesByConvId] = useState<Record<string, ChatMessage[]>>({});

  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const activeDocument = documents.find((d) => d.id === activeDocumentId) || documents[0] || null;
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || null;
  const activeMessages = activeConversation
    ? messagesByConvId[activeConversation.id] || []
    : [];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setAuthError(null);

      if (!firebaseUser) {
        setPreferences(DEFAULT_PREFERENCES);
        return;
      }

      setLoadingData(true);
      try {
        const [profile, docs, convs] = await Promise.all([
          getOrCreateUserProfile(
            firebaseUser.uid,
            firebaseUser.displayName || 'LegalEase User',
            firebaseUser.email || '',
          ),
          listUserDocuments(firebaseUser.uid),
          listUserConversations(firebaseUser.uid),
        ]);
        setPreferences(profile);
        setDocuments(docs);
        setConversations(convs);
        if (docs.length > 0) {
          setActiveDocumentId((prev) => prev || docs[0].id);
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to sync your saved workspace data.',
        );
      } finally {
        setLoadingData(false);
      }
    });

    return unsubscribe;
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setDocuments([]);
    setConversations([]);
    setMessagesByConvId({});
    setActiveDocumentId(null);
    setActiveConversationId(null);
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const handleNavigate = useCallback(
    (nextView: AppView, nextAnalyzerTab?: 'upload' | 'results' | 'simplifier') => {
      setView(nextView);
      if (nextAnalyzerTab) {
        setAnalyzerTab(nextAnalyzerTab);
      }
      setMobileMenuOpen(false);
    },
    [],
  );

  const handleDocumentAnalyzed = useCallback(
    async (
      extracted: ExtractedDocumentResult,
      analysis: DocumentAnalysisResult,
      language: LanguageCode,
      localPreviewUrl?: string,
    ): Promise<LegalDocument> => {
      const baseTitle = extracted.fileName.replace(/\.(pdf|docx)$/i, '') || 'Analyzed Document';

      if (user) {
        const saved = await saveAnalyzedDocument(
          user.uid,
          {
            title: baseTitle,
            fileName: extracted.fileName,
            fileType: extracted.fileType,
            fileSize: extracted.fileSize,
            pageCount: extracted.pageCount,
            usedOcr: extracted.usedOcr,
            language,
            extractedText: extracted.extractedText,
            overview: analysis.overview,
            simpleSummary: analysis.simpleSummary,
            importantClauses: analysis.importantClauses,
            riskAnalysis: analysis.riskAnalysis,
          },
          extracted.chunks,
        );
        const enriched: LegalDocument = {
          ...saved,
          localPreviewUrl,
          localHtmlPreview: extracted.htmlPreview,
        };
        setDocuments((prev) => [enriched, ...prev]);
        setActiveDocumentId(enriched.id);
        return enriched;
      }

      // Guest session fallback
      const docId = generateSafeId('doc');
      const guestChunks: DocumentChunk[] = extracted.chunks.map((c, idx) => ({
        id: generateSafeId(`chk${idx}`),
        documentId: docId,
        userId: 'guest',
        chunkIndex: c.chunkIndex,
        pageNumber: c.pageNumber,
        sectionTitle: c.sectionTitle,
        content: c.content,
      }));
      const guestDoc: LegalDocument = {
        id: docId,
        userId: 'guest',
        title: baseTitle,
        fileName: extracted.fileName,
        fileType: extracted.fileType,
        fileSize: extracted.fileSize,
        pageCount: extracted.pageCount,
        usedOcr: extracted.usedOcr,
        language,
        extractedText: extracted.extractedText,
        overview: analysis.overview,
        simpleSummary: analysis.simpleSummary,
        importantClauses: analysis.importantClauses,
        riskAnalysis: analysis.riskAnalysis,
        chunkCount: guestChunks.length,
        chunks: guestChunks,
        localPreviewUrl,
        localHtmlPreview: extracted.htmlPreview,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setDocuments((prev) => [guestDoc, ...prev]);
      setActiveDocumentId(guestDoc.id);
      return guestDoc;
    },
    [user],
  );

  const handleLoadDocumentChunks = useCallback(
    async (docId: string): Promise<DocumentChunk[]> => {
      const existing = documents.find((d) => d.id === docId);
      if (existing?.chunks && existing.chunks.length > 0) {
        return existing.chunks;
      }
      if (!user) return [];
      const loaded = await getDocumentChunks(user.uid, docId);
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, chunks: loaded } : d)),
      );
      return loaded;
    },
    [documents, user],
  );

  const handleRenameDocument = useCallback(
    async (docId: string, newTitle: string) => {
      if (user) {
        await renameDocument(docId, newTitle);
      }
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId ? { ...d, title: newTitle, updatedAtMs: Date.now() } : d,
        ),
      );
    },
    [user],
  );

  const handleDeleteDocument = useCallback(
    async (doc: LegalDocument) => {
      if (user) {
        await deleteDocumentCascade(user.uid, doc.id);
      }
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      if (activeDocumentId === doc.id) {
        setActiveDocumentId(null);
      }
    },
    [activeDocumentId, user],
  );

  const handleOpenDocument = useCallback((doc: LegalDocument) => {
    setActiveDocumentId(doc.id);
    setAnalyzerTab('results');
    setView('analyzer');
    setMobileMenuOpen(false);
  }, []);

  const handleAskDocument = useCallback(
    (doc: LegalDocument) => {
      setActiveDocumentId(doc.id);
      const existingConv = conversations.find(
        (c) => c.mode === 'document' && c.documentId === doc.id,
      );
      if (existingConv) {
        setActiveConversationId(existingConv.id);
        if (user && !messagesByConvId[existingConv.id]) {
          void getConversationMessages(user.uid, existingConv.id).then((msgs) => {
            setMessagesByConvId((prev) => ({ ...prev, [existingConv.id]: msgs }));
          });
        }
      } else {
        setActiveConversationId(null);
      }
      setView('ask-document');
      setMobileMenuOpen(false);
    },
    [conversations, messagesByConvId, user],
  );

  const handleStartNewDocConversation = useCallback(
    async (doc: LegalDocument, language: LanguageCode): Promise<Conversation> => {
      const title = `Q&A: ${doc.title}`.slice(0, 200);
      if (user) {
        const created = await createConversation(user.uid, {
          title,
          mode: 'document',
          documentId: doc.id,
          documentTitle: doc.title,
          language,
        });
        setConversations((prev) => [created, ...prev]);
        setMessagesByConvId((prev) => ({ ...prev, [created.id]: [] }));
        setActiveConversationId(created.id);
        return created;
      }

      const guestConv: Conversation = {
        id: generateSafeId('conv'),
        userId: 'guest',
        title,
        mode: 'document',
        documentId: doc.id,
        documentTitle: doc.title,
        language,
        messageCount: 0,
        lastMessagePreview: '',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setConversations((prev) => [guestConv, ...prev]);
      setMessagesByConvId((prev) => ({ ...prev, [guestConv.id]: [] }));
      setActiveConversationId(guestConv.id);
      return guestConv;
    },
    [user],
  );

  const handleStartNewGeneralConversation = useCallback(
    async (language: LanguageCode): Promise<Conversation> => {
      const title = 'Legal AI Conversation';
      if (user) {
        const created = await createConversation(user.uid, {
          title,
          mode: 'general',
          language,
        });
        setConversations((prev) => [created, ...prev]);
        setMessagesByConvId((prev) => ({ ...prev, [created.id]: [] }));
        setActiveConversationId(created.id);
        return created;
      }

      const guestConv: Conversation = {
        id: generateSafeId('conv'),
        userId: 'guest',
        title,
        mode: 'general',
        documentId: '',
        documentTitle: '',
        language,
        messageCount: 0,
        lastMessagePreview: '',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setConversations((prev) => [guestConv, ...prev]);
      setMessagesByConvId((prev) => ({ ...prev, [guestConv.id]: [] }));
      setActiveConversationId(guestConv.id);
      return guestConv;
    },
    [user],
  );

  const handleSendMessagePersisted = useCallback(
    async (
      conv: Conversation,
      userText: string,
      assistantText: string,
      citations: CitationRef[],
      language: LanguageCode,
    ) => {
      const currentMsgs = messagesByConvId[conv.id] || [];
      const firstQuestionTitle =
        currentMsgs.length === 0 && conv.mode === 'general'
          ? userText.slice(0, 72)
          : undefined;

      if (user) {
        const userMsg = await appendChatMessage(
          user.uid,
          conv.id,
          { role: 'user', content: userText, citations: [] },
          currentMsgs.length + 1,
          firstQuestionTitle,
          language,
        );
        const aiMsg = await appendChatMessage(
          user.uid,
          conv.id,
          { role: 'assistant', content: assistantText, citations },
          currentMsgs.length + 2,
          firstQuestionTitle,
          language,
        );
        setMessagesByConvId((prev) => ({
          ...prev,
          [conv.id]: [...(prev[conv.id] || []), userMsg, aiMsg],
        }));
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conv.id
              ? {
                  ...c,
                  title: firstQuestionTitle || c.title,
                  messageCount: currentMsgs.length + 2,
                  lastMessagePreview: assistantText.slice(0, 280),
                  updatedAtMs: Date.now(),
                }
              : c,
          ),
        );
        return;
      }

      const userMsg: ChatMessage = {
        id: generateSafeId('msg'),
        conversationId: conv.id,
        userId: 'guest',
        role: 'user',
        content: userText,
        citations: [],
        createdAtMs: Date.now(),
      };
      const aiMsg: ChatMessage = {
        id: generateSafeId('msg'),
        conversationId: conv.id,
        userId: 'guest',
        role: 'assistant',
        content: assistantText,
        citations,
        createdAtMs: Date.now() + 1,
      };
      setMessagesByConvId((prev) => ({
        ...prev,
        [conv.id]: [...(prev[conv.id] || []), userMsg, aiMsg],
      }));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conv.id
            ? {
                ...c,
                title: firstQuestionTitle || c.title,
                messageCount: currentMsgs.length + 2,
                lastMessagePreview: assistantText.slice(0, 280),
                updatedAtMs: Date.now(),
              }
            : c,
        ),
      );
    },
    [messagesByConvId, user],
  );

  const handleOpenConversation = useCallback(
    async (conv: Conversation) => {
      setActiveConversationId(conv.id);
      if (conv.mode === 'document' && conv.documentId) {
        setActiveDocumentId(conv.documentId);
      }
      if (user && !messagesByConvId[conv.id]) {
        const msgs = await getConversationMessages(user.uid, conv.id);
        setMessagesByConvId((prev) => ({ ...prev, [conv.id]: msgs }));
      }
      setView(conv.mode === 'document' ? 'ask-document' : 'chatbot');
      setMobileMenuOpen(false);
    },
    [messagesByConvId, user],
  );

  const handleDeleteConversation = useCallback(
    async (conv: Conversation) => {
      if (user) {
        await deleteConversationCascade(user.uid, conv.id);
      }
      setConversations((prev) => prev.filter((c) => c.id !== conv.id));
      if (activeConversationId === conv.id) {
        setActiveConversationId(null);
      }
    },
    [activeConversationId, user],
  );

  const handleSavePreferences = useCallback(
    async (updates: {
      preferredLanguage: LanguageCode;
      indianContextDefault: boolean;
      ocrAutoFallback: boolean;
    }) => {
      if (user) {
        await updateUserPreferences(user.uid, updates);
      }
      setPreferences((prev) => ({ ...prev, ...updates }));
    },
    [user],
  );

  if (view === 'landing') {
    return (
      <LandingPage
        onNavigate={handleNavigate}
        onSignIn={handleSignIn}
        userEmail={user?.email || null}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0F1E3D] text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('landing')}
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
          >
            <LegalEaseLogo size={26} />
            <span>LegalEase AI</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0F1E3D]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-slate-300 space-y-2">
          <p className="leading-relaxed text-slate-400">
            Educational legal information only. Not a substitute for a qualified lawyer.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Workspace Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 text-slate-600 hover:text-[#0F1E3D] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Workspace</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F1E3D] truncate">
                {VIEW_TITLES[view]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {authReady && !user && (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('analyzer', 'upload')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Document
            </button>
          </div>
        </header>

        {authError && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center justify-between gap-2">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="font-semibold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              userName={user?.displayName || null}
              isSignedIn={Boolean(user)}
              documents={documents}
              conversations={conversations}
              loadingData={loadingData}
              onNavigate={handleNavigate}
              onOpenDocument={handleOpenDocument}
              onAskDocument={handleAskDocument}
              onDeleteDocument={handleDeleteDocument}
              onOpenConversation={handleOpenConversation}
              onDeleteConversation={handleDeleteConversation}
              onSignIn={handleSignIn}
            />
          )}

          {view === 'analyzer' && (
            <DocumentAnalyzerView
              activeTab={analyzerTab}
              onTabChange={setAnalyzerTab}
              activeDocument={activeDocument}
              defaultLanguage={preferences.preferredLanguage}
              defaultIndianContext={preferences.indianContextDefault}
              defaultOcrAutoFallback={preferences.ocrAutoFallback}
              onDocumentAnalyzed={handleDocumentAnalyzed}
              onRenameDocument={handleRenameDocument}
              onAskDocument={handleAskDocument}
            />
          )}

          {view === 'ask-document' && (
            <AskDocumentView
              documents={documents}
              activeDocument={activeDocument}
              activeConversation={
                activeConversation?.mode === 'document' ? activeConversation : null
              }
              messages={activeConversation?.mode === 'document' ? activeMessages : []}
              defaultLanguage={preferences.preferredLanguage}
              onSelectDocument={(doc) => {
                setActiveDocumentId(doc.id);
                const conv = conversations.find(
                  (c) => c.mode === 'document' && c.documentId === doc.id,
                );
                setActiveConversationId(conv ? conv.id : null);
              }}
              onLoadDocumentChunks={handleLoadDocumentChunks}
              onStartNewConversation={handleStartNewDocConversation}
              onSendMessagePersisted={handleSendMessagePersisted}
              onNavigate={handleNavigate}
            />
          )}

          {view === 'chatbot' && (
            <LegalChatbotView
              activeConversation={
                activeConversation?.mode === 'general' ? activeConversation : null
              }
              messages={activeConversation?.mode === 'general' ? activeMessages : []}
              defaultLanguage={preferences.preferredLanguage}
              defaultIndianContext={preferences.indianContextDefault}
              onStartNewConversation={handleStartNewGeneralConversation}
              onSendMessagePersisted={(conv, uText, aText, lang) =>
                handleSendMessagePersisted(conv, uText, aText, [], lang)
              }
            />
          )}

          {view === 'dictionary' && (
            <DictionaryView defaultLanguage={preferences.preferredLanguage} />
          )}

          {view === 'history' && (
            <HistoryView
              documents={documents}
              conversations={conversations}
              isSignedIn={Boolean(user)}
              onOpenDocument={handleOpenDocument}
              onAskDocument={handleAskDocument}
              onRenameDocument={handleRenameDocument}
              onDeleteDocument={handleDeleteDocument}
              onOpenConversation={handleOpenConversation}
              onDeleteConversation={handleDeleteConversation}
              onNewGeneralChat={() => {
                setActiveConversationId(null);
                setView('chatbot');
              }}
              onSignIn={handleSignIn}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              isSignedIn={Boolean(user)}
              preferences={preferences}
              onSavePreferences={handleSavePreferences}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LegalEaseWorkspace />
    </ErrorBoundary>
  );
}
