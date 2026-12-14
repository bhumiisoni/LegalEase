# LegalEase AI — Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `LegalDocument`, `DocumentChunk`, `Conversation`, `ChatMessage`, and `UserProfile` belongs strictly to a single authenticated, email-verified user (`request.auth.uid`). No document or conversation is publicly readable or listable across users.
2. **PII Isolation**: `/users/{userId}` contains user email and preferences; `list` queries are disabled (`allow list: if false`) and `get` is restricted exclusively to `request.auth.uid == userId`.
3. **Master Gate Hierarchy**: `/documents/{documentId}/chunks/{chunkId}` and `/conversations/{conversationId}/messages/{messageId}` verify parent document ownership via `get()` on the parent resource.
4. **Immutable Identity & Timestamps**: `createdAt`, `userId`, and `id` cannot be reassigned on `update`. All `createdAt` and `updatedAt` timestamps must match `request.time`.
5. **Bounded Payloads**: Strings (`extractedText`, `simpleSummary`, `content`, `title`), arrays (`importantClauses`, `riskAnalysis`, `citations`), and path IDs (`isValidId`) enforce strict upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read on `/documents/{docId}` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) attempting `create` on `/documents/{docId}` -> `PERMISSION_DENIED`
3. Identity spoofing: setting `userId` to another user's UID on `create` -> `PERMISSION_DENIED`
4. Shadow field injection: adding `isAdmin: true` or `verified: true` on `/users/{uid}` `create` or `update` -> `PERMISSION_DENIED`
5. Blanket `list` scraping on `/documents` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`
6. Path ID poisoning: creating `/documents/invalid$id!@#` -> `PERMISSION_DENIED`
7. Oversized `title` (> 200 chars) or `extractedText` (> 180,000 chars) -> `PERMISSION_DENIED`
8. Timestamp forgery: setting `createdAt` to a client-chosen past timestamp instead of `request.time` -> `PERMISSION_DENIED`
9. Cross-tenant chunk injection: creating `/documents/{victimDocId}/chunks/{chunkId}` owned by victim -> `PERMISSION_DENIED`
10. Modifying immutable `extractedText` or `userId` during a document rename `update` -> `PERMISSION_DENIED`
11. Unbounded array injection: sending 31 items in `importantClauses` or 11 items in `citations` -> `PERMISSION_DENIED`
12. Enum tampering: setting `fileType: "exe"` or `language: "xx"` -> `PERMISSION_DENIED`
