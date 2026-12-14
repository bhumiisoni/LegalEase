// Verification harness specification for LegalEase AI Firestore Security Rules.
// Each test scenario corresponds to the "Dirty Dozen" adversarial payloads in security_spec.md.

export interface SecurityTestCase {
  id: string;
  description: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  { id: 'DD-01', description: 'Unauthenticated read on /documents/doc_1', collectionPath: 'documents/doc_1', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 'DD-02', description: 'Unverified email create on /documents/doc_1', collectionPath: 'documents/doc_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-03', description: 'Cross-user userId spoofing on /documents/doc_1', collectionPath: 'documents/doc_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-04', description: 'Shadow field isAdmin on /users/u1', collectionPath: 'users/u1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-05', description: 'Unscoped list query on /documents', collectionPath: 'documents', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 'DD-06', description: 'Invalid document ID characters', collectionPath: 'documents/bad$id!', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-07', description: 'Oversized document title (> 200 chars)', collectionPath: 'documents/doc_1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'DD-08', description: 'Forged client createdAt timestamp', collectionPath: 'conversations/conv_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-09', description: 'Cross-tenant chunk write under victim document', collectionPath: 'documents/victim_doc/chunks/c1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-10', description: 'Attempt to mutate immutable extractedText on update', collectionPath: 'documents/doc_1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 'DD-11', description: 'Array limit overflow (> 30 clauses)', collectionPath: 'documents/doc_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 'DD-12', description: 'Invalid fileType enum value', collectionPath: 'documents/doc_1', operation: 'create', expected: 'PERMISSION_DENIED' },
];
