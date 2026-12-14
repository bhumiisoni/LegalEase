import type { DictionaryEntry } from '../types/legal';

export const CURATED_LEGAL_DICTIONARY: DictionaryEntry[] = [
  {
    id: 'indemnity',
    term: 'Indemnity',
    category: 'Risk & Liability',
    definition: 'A contractual promise by one party to compensate the other for specific losses, damages, or legal claims.',
    explanation:
      'When you sign an indemnity clause, you agree to step in and cover financial losses or legal expenses if a specified problem occurs because of your actions or breach.',
    practicalExample:
      'A freelance designer promises to indemnify a client if the designer uses unlicensed stock photos and the client gets sued for copyright infringement.',
    indianContextNote:
      'Governed primarily by Sections 124 and 125 of the Indian Contract Act, 1872.',
  },
  {
    id: 'arbitration',
    term: 'Arbitration',
    category: 'Dispute Resolution',
    definition: 'A private method of resolving disputes outside regular courts where a neutral arbitrator makes a binding decision.',
    explanation:
      'Instead of filing a civil lawsuit in court, both parties agree in advance to present their dispute to one or more independent arbitrators whose award is generally final and enforceable.',
    practicalExample:
      'Two business partners have a payment disagreement under a supply contract; instead of going to a district court, they submit the matter to a sole arbitrator in Mumbai.',
    indianContextNote:
      'Regulated in India by the Arbitration and Conciliation Act, 1996.',
  },
  {
    id: 'jurisdiction',
    term: 'Jurisdiction',
    category: 'Dispute Resolution',
    definition: 'The official authority of a specific court or geographic region to hear and decide a legal dispute.',
    explanation:
      'Contracts often include a jurisdiction clause stating which city or state courts will handle disputes. This determines where a party must travel or hire counsel if litigation occurs.',
    practicalExample:
      'An employment contract signed by a remote worker in Pune states that only courts in Bengaluru have exclusive jurisdiction over disputes.',
    indianContextNote:
      'Under Indian civil procedure, parties may choose one of the courts that naturally has territorial jurisdiction over the contract.',
  },
  {
    id: 'liability',
    term: 'Liability',
    category: 'Risk & Liability',
    definition: 'Legal responsibility for one’s acts, omissions, debts, or failure to fulfill a contractual promise.',
    explanation:
      'Contracts often include "Limitation of Liability" clauses that cap the maximum money one party has to pay if something goes wrong, or "Unlimited Liability" where no cap applies.',
    practicalExample:
      'A software vendor caps its maximum liability at the fees paid by the customer during the previous 12 months.',
    indianContextNote:
      'Contractual liability in India flows from breach provisions under the Indian Contract Act, 1872, subject to public policy limits.',
  },
  {
    id: 'breach-of-contract',
    term: 'Breach of Contract',
    category: 'Contract Basics',
    definition: 'Failure by a party to fulfill any material promise, deadline, or obligation stated in an agreement without a lawful excuse.',
    explanation:
      'A breach can be minor (a slight delay) or material (failing to deliver the core service or failing to pay). Most agreements allow a "cure period" to fix a breach before termination.',
    practicalExample:
      'A contractor stops construction halfway through a house renovation despite receiving scheduled milestone payments.',
    indianContextNote:
      'Remedies such as compensation for loss or damage are covered under Sections 73–75 of the Indian Contract Act, 1872.',
  },
  {
    id: 'confidentiality',
    term: 'Confidentiality',
    category: 'Information & IP',
    definition: 'An obligation requiring parties to keep sensitive business, personal, or technical information private and not share it with outsiders.',
    explanation:
      'Confidentiality or Non-Disclosure clauses protect trade secrets, client lists, pricing, and personal records. They usually specify what counts as confidential and how long secrecy lasts.',
    practicalExample:
      'An employee agrees not to share internal product roadmaps or customer data with competitors during employment and for two years afterward.',
    indianContextNote:
      'Protected via contractual NDA terms and equitable duties of confidence; sensitive personal data also falls under Indian IT and data protection frameworks.',
  },
  {
    id: 'termination',
    term: 'Termination',
    category: 'Lifecycle & Exit',
    definition: 'The formal ending of a contract before its natural expiration date, either for cause (breach) or for convenience (with notice).',
    explanation:
      'Termination clauses explain how much advance notice must be given, whether any penalty or pro-rata refund applies, and which obligations (like confidentiality) survive after the contract ends.',
    practicalExample:
      'A tenant gives 30 days’ written notice to end a 11-month residential lease early, as permitted by the termination clause.',
    indianContextNote:
      'Clear notice periods and grounds for termination help avoid disputes under Indian contract and tenancy laws.',
  },
  {
    id: 'force-majeure',
    term: 'Force Majeure',
    category: 'Risk & Liability',
    definition: 'A clause excusing a party from performing contract duties when extraordinary events beyond their control make performance impossible.',
    explanation:
      'Covers events like natural disasters, wars, government lockdowns, or major power grid failures. Simply finding a contract more expensive is usually not enough to trigger force majeure.',
    practicalExample:
      'An outdoor concert organizer is excused from penalty fees when a severe cyclone forces local authorities to ban public gatherings.',
    indianContextNote:
      'Related to Section 32 (contingent contracts) and Section 56 (doctrine of frustration) of the Indian Contract Act, 1872.',
  },
  {
    id: 'consideration',
    term: 'Consideration',
    category: 'Contract Basics',
    definition: 'Something of value—such as money, goods, services, or a mutual promise—exchanged between parties to make a contract legally valid.',
    explanation:
      'A one-sided promise with nothing given in return is generally not an enforceable contract. Consideration does not have to be equal in market value, just real and lawful.',
    practicalExample:
      'In a car sale, the seller gives the car and the buyer pays INR 5,00,000; each side provides consideration.',
    indianContextNote:
      'Defined under Section 2(d) and Section 25 of the Indian Contract Act, 1872 (with narrow statutory exceptions like registered gifts out of natural love).',
  },
  {
    id: 'litigation',
    term: 'Litigation',
    category: 'Dispute Resolution',
    definition: 'The process of taking a legal dispute to a public court of law to obtain a judicial decision.',
    explanation:
      'Unlike private arbitration or mediation, litigation happens through formal court filings, hearings, evidence, and appeals, and court judgments are generally public record.',
    practicalExample:
      'A landlord files an eviction suit in a civil court after a commercial tenant refuses to vacate after lease expiry.',
    indianContextNote:
      'Civil litigation in India follows the Code of Civil Procedure, 1908 (CPC) and Commercial Courts Act where applicable.',
  },
  {
    id: 'liquidated-damages',
    term: 'Liquidated Damages',
    category: 'Risk & Liability',
    definition: 'A pre-agreed sum of money specified in a contract as compensation if a particular breach occurs.',
    explanation:
      'Instead of arguing later over the exact rupee amount of harm caused by a delay, parties agree upfront on a fixed daily or milestone amount.',
    practicalExample:
      'A software agency agrees to a 1% fee deduction per week of unexcused delay past the launch deadline, capped at 10%.',
    indianContextNote:
      'Under Section 74 of the Indian Contract Act, 1872, courts award reasonable compensation not exceeding the stipulated sum.',
  },
  {
    id: 'severability',
    term: 'Severability',
    category: 'Contract Basics',
    definition: 'A rule stating that if one clause in a contract is found invalid by a court, the rest of the contract remains valid and active.',
    explanation:
      'Without a severability clause, one unenforceable sentence could potentially jeopardize the entire agreement.',
    practicalExample:
      'Even if an overly broad post-employment restriction is struck down, salary, confidentiality, and IP ownership clauses continue to apply.',
    indianContextNote:
      'Commonly used alongside Section 27 restrictions (restraint of trade) in Indian commercial and employment contracts.',
  },
  {
    id: 'non-compete',
    term: 'Non-Compete Clause',
    category: 'Employment & Business',
    definition: 'A provision restricting one party from working for a competitor or starting a competing business for a set time or area.',
    explanation:
      'Employers often include non-compete clauses to protect client relationships, though courts examine their fairness and enforceability closely.',
    practicalExample:
      'A consultant agrees not to work directly for competing firms in the same sector during the active contract term.',
    indianContextNote:
      'Under Section 27 of the Indian Contract Act, 1872, post-termination non-compete restraints on employees are generally scrutinized strictly by Indian courts.',
  },
  {
    id: 'notice-period',
    term: 'Notice Period',
    category: 'Lifecycle & Exit',
    definition: 'The minimum advance written time a party must give before ending a contract, lease, or employment relationship.',
    explanation:
      'Gives both sides time to hand over responsibilities, find replacements, or settle final dues without sudden disruption.',
    practicalExample:
      'An employment offer letter requires 60 days’ notice or payment of basic salary in lieu of notice before resigning.',
    indianContextNote:
      'Standard practice in Indian employment, rental, and service agreements; check whether notice obligations apply equally to both sides.',
  },
];
