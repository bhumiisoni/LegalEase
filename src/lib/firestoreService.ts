import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ChatMessage,
  CitationRef,
  Conversation,
  DocumentChunk,
  LanguageCode,
  LegalDocument,
  UserPreferences,
} from '../types/legal';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const rand = Math.random().toString(36).slice(2, 10);
  const id = `${cleanPrefix}_${Date.now()}_${rand}`;
  return id.slice(0, 128);
}

function assertValidId(id: string, label: string): string {
  if (!id || id.length > 128 || !ID_PATTERN.test(id)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
  return id;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    const secs = Number((val as { seconds: unknown }).seconds);
    if (!Number.isNaN(secs)) return secs * 1000;
  }
  return Date.now();
}

function clampString(value: string, maxLen: number): string {
  const trimmed = (value || '').trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

export async function getOrCreateUserProfile(
  uid: string,
  displayName: string,
  email: string,
): Promise<UserPreferences> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || uid),
        displayName: String(data.displayName || displayName || 'LegalEase User'),
        email: String(data.email || email),
        preferredLanguage: data.preferredLanguage === 'hi' ? 'hi' : 'en',
        indianContextDefault: Boolean(data.indianContextDefault ?? true),
        ocrAutoFallback: Boolean(data.ocrAutoFallback ?? true),
      };
    }

    const initialProfile: UserPreferences = {
      uid,
      displayName: clampString(displayName || 'LegalEase User', 120),
      email: clampString(email, 254),
      preferredLanguage: 'en',
      indianContextDefault: true,
      ocrAutoFallback: true,
    };

    await setDoc(ref, {
      ...initialProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserPreferences, 'displayName' | 'preferredLanguage' | 'indianContextDefault' | 'ocrAutoFallback'>>,
): Promise<void> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.displayName !== undefined) {
      payload.displayName = clampString(updates.displayName || 'LegalEase User', 120);
    }
    if (updates.preferredLanguage !== undefined) {
      payload.preferredLanguage = updates.preferredLanguage === 'hi' ? 'hi' : 'en';
    }
    if (updates.indianContextDefault !== undefined) {
      payload.indianContextDefault = Boolean(updates.indianContextDefault);
    }
    if (updates.ocrAutoFallback !== undefined) {
      payload.ocrAutoFallback = Boolean(updates.ocrAutoFallback);
    }
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserDocuments(uid: string): Promise<LegalDocument[]> {
  assertValidId(uid, 'userId');
  const path = 'documents';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const docs: LegalDocument[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        title: String(data.title || data.fileName || 'Untitled Document'),
        fileName: String(data.fileName || 'document.pdf'),
        fileType: data.fileType === 'docx' ? 'docx' : 'pdf',
        fileSize: Number(data.fileSize || 0),
        pageCount: Number(data.pageCount || 1),
        usedOcr: Boolean(data.usedOcr),
        language: data.language === 'hi' ? 'hi' : 'en',
        extractedText: String(data.extractedText || ''),
        overview: data.overview || {
          documentType: 'Legal Document',
          mainPurpose: '',
          parties: [],
          importantDates: [],
          importantObligations: [],
        },
        simpleSummary: String(data.simpleSummary || ''),
        importantClauses: Array.isArray(data.importantClauses) ? data.importantClauses : [],
        riskAnalysis: Array.isArray(data.riskAnalysis) ? data.riskAnalysis : [],
        chunkCount: Number(data.chunkCount || 0),
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
    return docs.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnalyzedDocument(
  uid: string,
  docData: Omit<LegalDocument, 'id' | 'userId' | 'createdAtMs' | 'updatedAtMs' | 'chunkCount' | 'chunks'>,
  rawChunks: Array<{ chunkIndex: number; pageNumber: number; sectionTitle: string; content: string }>,
): Promise<LegalDocument> {
  assertValidId(uid, 'userId');
  const documentId = generateSafeId('doc');
  const docPath = `documents/${documentId}`;

  const safeChunks = rawChunks.slice(0, 500).map((c, idx) => ({
    id: generateSafeId(`chk${idx}`),
    documentId,
    userId: uid,
    chunkIndex: idx,
    pageNumber: Math.max(1, Math.min(500, Math.round(c.pageNumber || 1))),
    sectionTitle: clampString(c.sectionTitle || `Page ${c.pageNumber || 1}`, 200),
    content: clampString(c.content || ' ', 12000),
  }));

  const safeDocument: Omit<LegalDocument, 'createdAtMs' | 'updatedAtMs' | 'chunks'> = {
    id: documentId,
    userId: uid,
    title: clampString(docData.title || docData.fileName || 'Legal Document', 200),
    fileName: clampString(docData.fileName || 'document.pdf', 255),
    fileType: docData.fileType === 'docx' ? 'docx' : 'pdf',
    fileSize: Math.max(1, Math.min(20971520, Math.round(docData.fileSize || 1))),
    pageCount: Math.max(1, Math.min(500, Math.round(docData.pageCount || 1))),
    usedOcr: Boolean(docData.usedOcr),
    language: docData.language === 'hi' ? 'hi' : 'en',
    extractedText: clampString(docData.extractedText || 'No readable text.', 180000),
    overview: docData.overview,
    simpleSummary: clampString(docData.simpleSummary || '', 30000),
    importantClauses: (docData.importantClauses || []).slice(0, 30),
    riskAnalysis: (docData.riskAnalysis || []).slice(0, 30),
    chunkCount: safeChunks.length,
  };

  try {
    // Write parent document first so Master Gate get() succeeds for chunk writes
    await setDoc(doc(db, 'documents', documentId), {
      ...safeDocument,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Write chunks in batches of up to 400
    for (let i = 0; i < safeChunks.length; i += 400) {
      const batch = writeBatch(db);
      const slice = safeChunks.slice(i, i + 400);
      for (const chunk of slice) {
        const chunkRef = doc(db, 'documents', documentId, 'chunks', chunk.id);
        batch.set(chunkRef, {
          ...chunk,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return {
      ...safeDocument,
      chunks: safeChunks,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function getDocumentChunks(uid: string, documentId: string): Promise<DocumentChunk[]> {
  assertValidId(uid, 'userId');
  assertValidId(documentId, 'documentId');
  const path = `documents/${documentId}/chunks`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(500));
    const snap = await getDocs(q);
    const chunks: DocumentChunk[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        documentId: String(data.documentId),
        userId: String(data.userId),
        chunkIndex: Number(data.chunkIndex || 0),
        pageNumber: Number(data.pageNumber || 1),
        sectionTitle: String(data.sectionTitle || ''),
        content: String(data.content || ''),
      };
    });
    return chunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function renameDocument(documentId: string, newTitle: string): Promise<void> {
  assertValidId(documentId, 'documentId');
  const safeTitle = clampString(newTitle, 200);
  if (!safeTitle) {
    throw new Error('Document title cannot be empty.');
  }
  const path = `documents/${documentId}`;
  try {
    await updateDoc(doc(db, 'documents', documentId), {
      title: safeTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDocumentCascade(uid: string, documentId: string): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(documentId, 'documentId');
  const docPath = `documents/${documentId}`;
  try {
    // Delete chunks first while parent document still exists for Master Gate rule
    const chunksQuery = query(
      collection(db, `documents/${documentId}/chunks`),
      where('userId', '==', uid),
      limit(500),
    );
    const chunkSnap = await getDocs(chunksQuery);
    for (let i = 0; i < chunkSnap.docs.length; i += 400) {
      const batch = writeBatch(db);
      for (const cDoc of chunkSnap.docs.slice(i, i + 400)) {
        batch.delete(cDoc.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'documents', documentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function listUserConversations(uid: string): Promise<Conversation[]> {
  assertValidId(uid, 'userId');
  const path = 'conversations';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const conversations: Conversation[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        title: String(data.title || 'Legal Conversation'),
        mode: data.mode === 'document' ? 'document' : 'general',
        documentId: String(data.documentId || ''),
        documentTitle: String(data.documentTitle || ''),
        language: data.language === 'hi' ? 'hi' : 'en',
        messageCount: Number(data.messageCount || 0),
        lastMessagePreview: String(data.lastMessagePreview || ''),
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
    return conversations.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createConversation(
  uid: string,
  params: {
    title: string;
    mode: 'document' | 'general';
    documentId?: string;
    documentTitle?: string;
    language: LanguageCode;
  },
): Promise<Conversation> {
  assertValidId(uid, 'userId');
  const conversationId = generateSafeId('conv');
  const path = `conversations/${conversationId}`;
  const payload = {
    id: conversationId,
    userId: uid,
    title: clampString(params.title || 'New Conversation', 200),
    mode: params.mode,
    documentId: clampString(params.documentId || '', 128),
    documentTitle: clampString(params.documentTitle || '', 200),
    language: params.language === 'hi' ? ('hi' as const) : ('en' as const),
    messageCount: 0,
    lastMessagePreview: '',
  };

  try {
    await setDoc(doc(db, 'conversations', conversationId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...payload,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getConversationMessages(
  uid: string,
  conversationId: string,
): Promise<ChatMessage[]> {
  assertValidId(uid, 'userId');
  assertValidId(conversationId, 'conversationId');
  const path = `conversations/${conversationId}/messages`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(200));
    const snap = await getDocs(q);
    const messages: ChatMessage[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        conversationId: String(data.conversationId),
        userId: String(data.userId),
        role: data.role === 'assistant' ? 'assistant' : 'user',
        content: String(data.content || ''),
        citations: Array.isArray(data.citations) ? data.citations : [],
        createdAtMs: timestampToMs(data.createdAt),
      };
    });
    return messages.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function appendChatMessage(
  uid: string,
  conversationId: string,
  message: {
    role: 'user' | 'assistant';
    content: string;
    citations?: CitationRef[];
  },
  nextMessageCount: number,
  nextTitle?: string,
  language?: LanguageCode,
): Promise<ChatMessage> {
  assertValidId(uid, 'userId');
  assertValidId(conversationId, 'conversationId');
  const messageId = generateSafeId('msg');
  const path = `conversations/${conversationId}/messages/${messageId}`;
  const safeContent = clampString(message.content || ' ', 30000);
  const safeCitations = (message.citations || []).slice(0, 10).map((c) => ({
    pageNumber: Number(c.pageNumber || 1),
    sectionTitle: clampString(c.sectionTitle || '', 160),
    snippet: clampString(c.snippet || '', 260),
  }));

  try {
    await setDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
      id: messageId,
      conversationId,
      userId: uid,
      role: message.role,
      content: safeContent,
      citations: safeCitations,
      createdAt: serverTimestamp(),
    });

    const convUpdate: Record<string, unknown> = {
      messageCount: Math.min(1000, Math.max(1, nextMessageCount)),
      lastMessagePreview: clampString(safeContent.replace(/\s+/g, ' '), 300),
      updatedAt: serverTimestamp(),
    };
    if (nextTitle) {
      convUpdate.title = clampString(nextTitle, 200);
    }
    if (language) {
      convUpdate.language = language === 'hi' ? 'hi' : 'en';
    }
    await updateDoc(doc(db, 'conversations', conversationId), convUpdate);

    return {
      id: messageId,
      conversationId,
      userId: uid,
      role: message.role,
      content: safeContent,
      citations: safeCitations,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteConversationCascade(
  uid: string,
  conversationId: string,
): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(conversationId, 'conversationId');
  const path = `conversations/${conversationId}`;
  try {
    const msgsQuery = query(
      collection(db, `conversations/${conversationId}/messages`),
      where('userId', '==', uid),
      limit(500),
    );
    const msgSnap = await getDocs(msgsQuery);
    for (let i = 0; i < msgSnap.docs.length; i += 400) {
      const batch = writeBatch(db);
      for (const mDoc of msgSnap.docs.slice(i, i + 400)) {
        batch.delete(mDoc.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'conversations', conversationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
