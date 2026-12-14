export type LanguageCode = 'en' | 'hi';

export type ConcernLevel = 'Low' | 'Medium' | 'High';

export interface DocumentOverview {
  documentType: string;
  mainPurpose: string;
  parties: string[];
  importantDates: string[];
  importantObligations: string[];
}

export interface ImportantClause {
  clauseTitle: string;
  sectionReference: string;
  plainExplanation: string;
  keyTakeaway: string;
}

export interface RiskObservation {
  clauseTitle: string;
  quotedPassage: string;
  whyAttentionNeeded: string;
  concernLevel: ConcernLevel;
  questionsForLawyer: string[];
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  userId: string;
  chunkIndex: number;
  pageNumber: number;
  sectionTitle: string;
  content: string;
  createdAt?: unknown;
}

export interface ExtractedDocumentResult {
  fileName: string;
  fileType: 'pdf' | 'docx';
  fileSize: number;
  pageCount: number;
  usedOcr: boolean;
  extractedText: string;
  htmlPreview?: string;
  chunks: Array<{
    chunkIndex: number;
    pageNumber: number;
    sectionTitle: string;
    content: string;
  }>;
}

export interface DocumentAnalysisResult {
  overview: DocumentOverview;
  simpleSummary: string;
  importantClauses: ImportantClause[];
  riskAnalysis: RiskObservation[];
}

export interface LegalDocument {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  fileSize: number;
  pageCount: number;
  usedOcr: boolean;
  language: LanguageCode;
  extractedText: string;
  overview: DocumentOverview;
  simpleSummary: string;
  importantClauses: ImportantClause[];
  riskAnalysis: RiskObservation[];
  chunkCount: number;
  chunks?: DocumentChunk[];
  localPreviewUrl?: string;
  localHtmlPreview?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface CitationRef {
  pageNumber: number;
  sectionTitle: string;
  snippet: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  citations: CitationRef[];
  createdAtMs?: number;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  mode: 'document' | 'general';
  documentId: string;
  documentTitle: string;
  language: LanguageCode;
  messageCount: number;
  lastMessagePreview: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface UserPreferences {
  uid: string;
  displayName: string;
  email: string;
  preferredLanguage: LanguageCode;
  indianContextDefault: boolean;
  ocrAutoFallback: boolean;
}

export interface SimplificationResult {
  originalText: string;
  simplifiedExplanation: string;
  importantTerms: Array<{ term: string; meaning: string }>;
  practicalMeaning: string;
  example: string;
}

export interface DictionaryEntry {
  id: string;
  term: string;
  category: string;
  definition: string;
  explanation: string;
  practicalExample: string;
  indianContextNote: string;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'analyzer'
  | 'ask-document'
  | 'chatbot'
  | 'dictionary'
  | 'history'
  | 'settings';
