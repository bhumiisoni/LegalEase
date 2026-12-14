import React from 'react';
import {
  ArrowRight,
  BookOpen,
  FileSearch,
  Languages,
  MessageSquareText,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { LegalEaseLogo } from './LegalEaseLogo';
import type { AppView } from '../types/legal';

interface LandingPageProps {
  onNavigate: (view: AppView, analyzerTab?: 'upload' | 'results' | 'simplifier') => void;
  onSignIn: () => void;
  userEmail: string | null;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onSignIn,
  userEmail,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0F1E3D] whitespace-nowrap shrink-0"
          >
            <LegalEaseLogo size={28} />
            <span>LegalEase AI</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-[#0F1E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-[#0F1E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={() => onNavigate('dictionary')}
              className="hover:text-[#0F1E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dictionary
            </button>
            <a
              href="#disclaimer"
              className="hover:text-[#0F1E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Disclaimer
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {userEmail ? 'Open Dashboard' : 'Open Workspace'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-slate-500 mb-3">
                Educational Legal Document Assistant · English &amp; हिन्दी
              </p>
              <h1
                className="font-bold tracking-tight text-[#0F1E3D] text-balance mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.1 }}
              >
                Understand complex legal documents in plain language.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                Upload rental agreements, employment offers, NDAs, or service contracts in PDF or
                DOCX format. Review clear summaries, clause-by-clause explanations, preliminary risk
                observations, and ask grounded questions with page citations.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('analyzer', 'upload')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Upload &amp; Analyze Document
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('chatbot')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F1E3D] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ask Legal AI Assistant
                </button>
              </div>
              {!userEmail && (
                <p className="mt-4 text-xs text-slate-500">
                  Want to save documents and conversations privately?{' '}
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                <img
                  src="/src/assets/images/hero_legal_desk_1797233521634.jpg"
                  alt="Modern legal workspace with contract documents and laptop"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="text-xs font-mono text-slate-200">
                    PDF &amp; DOCX · Scanned OCR · Grounded Q&amp;A
                  </p>
                  <p className="text-sm font-medium text-white mt-1">
                    Structured contract review with verifiable page references.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Specification Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-5">
              <p className="text-xs text-slate-500">Supported Formats</p>
              <p className="text-lg font-semibold text-[#0F1E3D] mt-1 tabular-nums">PDF &amp; DOCX</p>
              <p className="text-xs text-slate-600 mt-1">Up to 20 MB per document</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Scanned Document OCR</p>
              <p className="text-lg font-semibold text-[#0F1E3D] mt-1">Automatic</p>
              <p className="text-xs text-slate-600 mt-1">Transcribes image-only PDFs</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Bilingual Support</p>
              <p className="text-lg font-semibold text-[#0F1E3D] mt-1">English &amp; हिन्दी</p>
              <p className="text-xs text-slate-600 mt-1">Indian legal context aware</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Document Q&amp;A</p>
              <p className="text-lg font-semibold text-[#0F1E3D] mt-1">Page-Cited RAG</p>
              <p className="text-xs text-slate-600 mt-1">Grounded in uploaded text</p>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="capabilities" className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1E3D] text-balance">
              Built for clarity before you sign or commit.
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Every module translates dense legal phrasing into plain, neutral explanations while
              separating document facts from general educational notes.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Marquee Card */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col md:flex-row">
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">
                    01. Document Analyzer
                  </p>
                  <h3 className="text-xl font-semibold text-[#0F1E3D] mb-3">
                    Overview, Plain Summary &amp; Preliminary Risk Flags
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    Extracts document type, parties, important dates, and obligations. Flags clauses
                    that deserve extra scrutiny with exact quoted passages, concern levels, and
                    questions to ask a qualified lawyer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analyzer', 'upload')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline self-start cursor-pointer"
                >
                  Analyze a document
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="md:w-64 lg:w-72 h-52 md:h-auto bg-slate-100 shrink-0">
                <img
                  src="/src/assets/images/legal_document_review_1797233521465.jpg"
                  alt="Reviewed legal contract pages with fountain pen"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Secondary Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0F1E3D] flex items-center justify-center mb-4">
                  <FileSearch className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-slate-500 mb-1">02. Ask Your Document</p>
                <h3 className="text-lg font-semibold text-[#0F1E3D] mb-2">
                  Citation-Backed Document Q&amp;A
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Ask about penalties, termination notice, or Clause 5. Answers retrieve matching
                  sections and cite page numbers directly—or state clearly when a detail is absent.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ask-document')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline self-start cursor-pointer"
              >
                Open Q&amp;A workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Card 3 */}
            <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0F1E3D] flex items-center justify-center mb-4">
                  <MessageSquareText className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-slate-500 mb-1">03. Legal AI Chatbot</p>
                <h3 className="text-lg font-semibold text-[#0F1E3D] mb-2">
                  Bilingual Assistant (English &amp; Hindi)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Understand everyday legal concepts and Indian contract or tenancy norms in English
                  or Hindi, with clear distinction between general information and legal advice.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('chatbot')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline self-start cursor-pointer"
              >
                Start a conversation
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Card 4 */}
            <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0F1E3D] flex items-center justify-center mb-4">
                  <Languages className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-slate-500 mb-1">04. Language Simplifier</p>
                <h3 className="text-lg font-semibold text-[#0F1E3D] mb-2">
                  Clause Translator &amp; Practical Examples
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Paste any dense paragraph to see a plain rewrite, key legal terms defined,
                  practical meaning, and a relatable real-life scenario.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analyzer', 'simplifier')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline self-start cursor-pointer"
              >
                Simplify legal text
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Card 5 */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="h-36 bg-slate-100">
                <img
                  src="/src/assets/images/legal_library_scales_1797233521650.jpg"
                  alt="Modern steel and navy legal scale of justice"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>05. Legal Dictionary</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#0F1E3D] mb-2">
                    Searchable Terms &amp; Indian Context
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('dictionary')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline self-start mt-2 cursor-pointer"
                >
                  Browse dictionary
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight text-[#0F1E3D]">
                How LegalEase AI processes your file
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Designed to keep your documents private while grounding every explanation directly in
                your uploaded pages.
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-slate-500 mb-2">Step 01</p>
                <h3 className="text-base font-semibold text-[#0F1E3D] mb-2">Secure Extraction</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  PDF.js and Mammoth extract page-level text cleanly on our server, with automatic
                  Gemini OCR if a PDF is scanned.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-slate-500 mb-2">Step 02</p>
                <h3 className="text-base font-semibold text-[#0F1E3D] mb-2">Clause Breakdown</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Gemini structures key dates, obligations, plain-language summaries, and preliminary
                  attention flags.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-slate-500 mb-2">Step 03</p>
                <h3 className="text-base font-semibold text-[#0F1E3D] mb-2">Grounded Q&amp;A</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Document chunks are retrieved per question so answers stay anchored to real page
                  and clause references.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Educational Disclaimer */}
        <section id="disclaimer" className="max-w-7xl mx-auto px-6 pb-16">
          <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col sm:flex-row gap-5 items-start">
            <div className="w-10 h-10 rounded-lg bg-[#0F1E3D] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#0F1E3D]">
                Educational &amp; Informational Notice
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mt-1.5">
                LegalEase AI helps ordinary readers understand legal terminology and contract
                structure in simpler English or Hindi. It is not a law firm and does not provide
                legal advice, legal representation, or definitive enforceability rulings. Always
                consult a qualified advocate or lawyer before signing high-stakes agreements or making
                legal decisions.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-[#0F1E3D] font-medium">
            <Scale className="w-4 h-4" />
            <span>LegalEase AI — Intelligent Legal Document Assistant</span>
          </div>
          <p>For educational and informational use only · Not a substitute for legal counsel</p>
        </div>
      </footer>
    </div>
  );
};
