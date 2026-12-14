import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Eye,
  FileText,
  Info,
  Languages,
  Loader2,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type {
  ConcernLevel,
  DocumentAnalysisResult,
  ExtractedDocumentResult,
  LanguageCode,
  LegalDocument,
  SimplificationResult,
} from '../types/legal';

interface DocumentAnalyzerViewProps {
  activeTab: 'upload' | 'results' | 'simplifier';
  onTabChange: (tab: 'upload' | 'results' | 'simplifier') => void;
  activeDocument: LegalDocument | null;
  defaultLanguage: LanguageCode;
  defaultIndianContext: boolean;
  defaultOcrAutoFallback: boolean;
  onDocumentAnalyzed: (
    extracted: ExtractedDocumentResult,
    analysis: DocumentAnalysisResult,
    language: LanguageCode,
    localPreviewUrl?: string,
  ) => Promise<LegalDocument>;
  onRenameDocument: (docId: string, newTitle: string) => Promise<void>;
  onAskDocument: (doc: LegalDocument) => void;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const SAMPLE_CLAUSE =
  'Notwithstanding anything contained herein, the Licensee shall indemnify, defend, and hold harmless the Licensor from and against any and all claims, damages, liabilities, costs, and expenses (including reasonable attorneys’ fees) arising out of or resulting from the Licensee’s breach of any covenant herein, and the Licensor reserves the right to terminate this Agreement forthwith without prior notice upon the occurrence of any perceived default.';

function concernStyles(level: ConcernLevel): {
  bg: string;
  text: string;
  border: string;
  icon: React.ReactNode;
} {
  if (level === 'High') {
    return {
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      icon: <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" />,
    };
  }
  if (level === 'Medium') {
    return {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      icon: <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />,
    };
  }
  return {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: <Info className="w-4 h-4 text-emerald-700 shrink-0" />,
  };
}

export const DocumentAnalyzerView: React.FC<DocumentAnalyzerViewProps> = ({
  activeTab,
  onTabChange,
  activeDocument,
  defaultLanguage,
  defaultIndianContext,
  defaultOcrAutoFallback,
  onDocumentAnalyzed,
  onRenameDocument,
  onAskDocument,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Upload & Analysis State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [indianContext, setIndianContext] = useState(defaultIndianContext);
  const [forceOcr, setForceOcr] = useState(false);
  const [processingStage, setProcessingStage] = useState<
    'idle' | 'extracting' | 'analyzing' | 'saving'
  >('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Results State
  const [resultSection, setResultSection] = useState<
    'overview' | 'summary' | 'clauses' | 'risks' | 'preview'
  >('overview');
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);

  // Simplifier State
  const [simplifyInput, setSimplifyInput] = useState('');
  const [simplifyLang, setSimplifyLang] = useState<LanguageCode>(defaultLanguage);
  const [simplifyIndianContext, setSimplifyIndianContext] = useState(defaultIndianContext);
  const [simplifying, setSimplifying] = useState(false);
  const [simplifyError, setSimplifyError] = useState<string | null>(null);
  const [simplifyResult, setSimplifyResult] = useState<SimplificationResult | null>(null);

  const validateAndSelectFile = (file: File | null) => {
    setUploadError(null);
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
    const isDocx =
      lowerName.endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isPdf && !isDocx) {
      setUploadError('Unsupported file format. Please choose a PDF (.pdf) or Word (.docx) file.');
      return;
    }

    if (file.size === 0) {
      setUploadError('The selected file is empty.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setUploadError('File size exceeds the 20 MB limit. Please upload a smaller document.');
      return;
    }

    setSelectedFile(file);
  };

  const handleAnalyzeFile = async () => {
    if (!selectedFile) {
      setUploadError('Please select or drop a PDF or DOCX document first.');
      return;
    }

    setUploadError(null);
    setProcessingStage('extracting');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('forceOcr', String(forceOcr));
      formData.append('allowOcrFallback', String(defaultOcrAutoFallback));

      const extractRes = await fetch('/api/documents/extract', {
        method: 'POST',
        body: formData,
      });

      const extractJson = await extractRes.json();
      if (!extractRes.ok) {
        throw new Error(extractJson.error || 'Failed to extract readable text from document.');
      }

      const extracted = extractJson as ExtractedDocumentResult;
      setProcessingStage('analyzing');

      const analyzeRes = await fetch('/api/documents/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extractedText: extracted.extractedText,
          fileName: extracted.fileName,
          language,
          indianContext,
        }),
      });

      const analyzeJson = await analyzeRes.json();
      if (!analyzeRes.ok) {
        throw new Error(analyzeJson.error || 'AI analysis failed for this document.');
      }

      const analysis = analyzeJson as DocumentAnalysisResult;
      setProcessingStage('saving');

      const previewUrl =
        extracted.fileType === 'pdf' ? URL.createObjectURL(selectedFile) : undefined;
      await onDocumentAnalyzed(extracted, analysis, language, previewUrl);
      setSelectedFile(null);
      setResultSection('overview');
      onTabChange('results');
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'An unexpected error occurred during processing.',
      );
    } finally {
      setProcessingStage('idle');
    }
  };

  const handleSaveRename = async () => {
    if (!activeDocument) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenameError('Title cannot be empty.');
      return;
    }
    setRenameError(null);
    try {
      await onRenameDocument(activeDocument.id, trimmed);
      setIsRenaming(false);
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : 'Failed to rename document.');
    }
  };

  const handleSimplify = async () => {
    if (simplifyInput.trim().length < 10) {
      setSimplifyError('Please paste at least 10 characters of legal text to simplify.');
      return;
    }
    setSimplifyError(null);
    setSimplifying(true);
    try {
      const res = await fetch('/api/simplify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: simplifyInput.trim(),
          language: simplifyLang,
          indianContext: simplifyIndianContext,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to simplify passage.');
      }
      setSimplifyResult(json as SimplificationResult);
    } catch (error) {
      setSimplifyError(
        error instanceof Error ? error.message : 'Network error while simplifying text.',
      );
    } finally {
      setSimplifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1E3D]">Document Analyzer</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Upload PDF/DOCX agreements, review structured clause insights, or simplify complex text.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg self-start">
          <button
            type="button"
            onClick={() => onTabChange('upload')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-white text-[#0F1E3D] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Upload Document
          </button>
          <button
            type="button"
            onClick={() => onTabChange('results')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'results'
                ? 'bg-white text-[#0F1E3D] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Analysis Results
          </button>
          <button
            type="button"
            onClick={() => onTabChange('simplifier')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'simplifier'
                ? 'bg-white text-[#0F1E3D] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Language Simplifier
          </button>
        </div>
      </div>

      {/* TAB 1: UPLOAD DOCUMENT */}
      {activeTab === 'upload' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0] || null;
                validateAndSelectFile(file);
              }}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                isDragging
                  ? 'border-[#1E3A8A] bg-blue-50/50'
                  : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
              }`}
            >
              <UploadCloud className="w-10 h-10 text-[#1E3A8A] mx-auto mb-3" />
              <p className="text-base font-semibold text-[#0F1E3D]">
                Drag and drop your legal document here
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Supports PDF (.pdf) and Word (.docx) files up to 20 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-sm font-medium text-[#0F1E3D] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Choose File from Device
              </button>
            </div>

            {/* Selected File Status */}
            {selectedFile && (
              <div className="flex items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F1E3D] truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready to extract and
                      analyze
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            )}

            {/* Analysis Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Explanation Language
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      language === 'en'
                        ? 'bg-[#0F1E3D] text-white border-[#0F1E3D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('hi')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      language === 'hi'
                        ? 'bg-[#0F1E3D] text-white border-[#0F1E3D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    हिन्दी (Hindi)
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 flex flex-col justify-end">
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={indianContext}
                    onChange={(e) => setIndianContext(e.target.checked)}
                    className="rounded border-slate-300 text-[#0F1E3D] focus:ring-[#0F1E3D]"
                  />
                  <span>Include Indian legal terminology context</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceOcr}
                    onChange={(e) => setForceOcr(e.target.checked)}
                    className="rounded border-slate-300 text-[#0F1E3D] focus:ring-[#0F1E3D]"
                  />
                  <span>Force AI OCR (recommended for scanned image PDFs)</span>
                </label>
              </div>
            </div>

            {uploadError && (
              <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Submit & Progress */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                Uploaded text is treated strictly as untrusted data and never executed.
              </p>
              <button
                type="button"
                disabled={!selectedFile || processingStage !== 'idle'}
                onClick={handleAnalyzeFile}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {processingStage !== 'idle' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {processingStage === 'extracting' && 'Extracting text...'}
                    {processingStage === 'analyzing' && 'Analyzing clauses...'}
                    {processingStage === 'saving' && 'Saving document...'}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyze Document
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Guidelines Panel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="h-36 bg-slate-100">
                <img
                  src="/src/assets/images/legal_document_review_1797233521465.jpg"
                  alt="Legal contract pages ready for analysis"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#0F1E3D]">What You Will Receive</h2>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Document overview with parties, dates, and duties</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Plain-language summary in English or Hindi</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Important clauses explained without jargon</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Preliminary risk flags with lawyer questions</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ANALYSIS RESULTS */}
      {activeTab === 'results' && (
        <>
          {!activeDocument ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-[#0F1E3D]">No Document Selected</h2>
              <p className="text-sm text-slate-600 mt-1 mb-5 max-w-md mx-auto">
                Upload a PDF or DOCX agreement, or open an analyzed document from your Dashboard or
                History to inspect its summary and risk observations.
              </p>
              <button
                type="button"
                onClick={() => onTabChange('upload')}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Upload a Document
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Document Header */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="min-w-0">
                  {isRenaming ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        maxLength={200}
                        className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveRename}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsRenaming(false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                      {renameError && <span className="text-xs text-red-600">{renameError}</span>}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-[#0F1E3D] truncate">
                        {activeDocument.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setRenameDraft(activeDocument.title);
                          setIsRenaming(true);
                        }}
                        aria-label="Rename document"
                        className="p-1 text-slate-400 hover:text-[#0F1E3D] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {activeDocument.fileName} · {activeDocument.fileType.toUpperCase()} ·{' '}
                    {activeDocument.pageCount} {activeDocument.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                    {activeDocument.language === 'hi' ? 'Hindi' : 'English'}
                    {activeDocument.usedOcr ? ' · Extracted via OCR' : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTabChange('upload')}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Upload Another
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskDocument(activeDocument)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Ask Questions About Document
                  </button>
                </div>
              </div>

              {/* Analysis Section Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                {[
                  { id: 'overview', label: 'A. Document Overview' },
                  { id: 'summary', label: 'B. Simple Summary' },
                  {
                    id: 'clauses',
                    label: `C. Important Clauses (${activeDocument.importantClauses.length})`,
                  },
                  {
                    id: 'risks',
                    label: `D. Risk Observations (${activeDocument.riskAnalysis.length})`,
                  },
                  { id: 'preview', label: 'E. Document Preview' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setResultSection(tab.id as typeof resultSection)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      resultSection === tab.id
                        ? 'bg-[#0F1E3D] text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* A. Overview */}
              {resultSection === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Document Type</p>
                      <p className="text-base font-semibold text-[#0F1E3D] mt-1">
                        {activeDocument.overview.documentType}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-500">Main Purpose</p>
                      <p className="text-sm text-slate-700 leading-relaxed mt-1">
                        {activeDocument.overview.mainPurpose}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-500 mb-2">Parties Involved</p>
                      {activeDocument.overview.parties.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          Not explicitly identified in the available text.
                        </p>
                      ) : (
                        <ul className="space-y-1.5 text-sm text-slate-700">
                          {activeDocument.overview.parties.map((p, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-2">Important Dates</p>
                      {activeDocument.overview.importantDates.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No specific dates detected in the document.
                        </p>
                      ) : (
                        <ul className="space-y-1.5 text-sm text-slate-700">
                          {activeDocument.overview.importantDates.map((d, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-500 mb-2">
                        Important Obligations
                      </p>
                      {activeDocument.overview.importantObligations.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No explicit obligations extracted.
                        </p>
                      ) : (
                        <ul className="space-y-2 text-sm text-slate-700">
                          {activeDocument.overview.importantObligations.map((ob, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                              <span>{ob}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* B. Simple Summary */}
              {resultSection === 'summary' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
                  <h3 className="text-base font-semibold text-[#0F1E3D] mb-4">
                    Plain-Language Document Summary
                  </h3>
                  <div className="prose prose-slate max-w-none text-sm text-slate-700 leading-7 whitespace-pre-line">
                    {activeDocument.simpleSummary}
                  </div>
                </div>
              )}

              {/* C. Important Clauses */}
              {resultSection === 'clauses' && (
                <div className="space-y-4">
                  {activeDocument.importantClauses.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
                      No distinct clauses were itemized for this document.
                    </div>
                  ) : (
                    activeDocument.importantClauses.map((clause, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-slate-200 rounded-xl p-6 space-y-2"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-base font-semibold text-[#0F1E3D]">
                            {clause.clauseTitle}
                          </h3>
                          <span className="text-xs font-mono text-slate-500">
                            {clause.sectionReference}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {clause.plainExplanation}
                        </p>
                        <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                          <strong className="font-semibold text-[#0F1E3D]">Key takeaway:</strong>{' '}
                          {clause.keyTakeaway}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* D. Risk Observations */}
              {resultSection === 'risks' && (
                <div className="space-y-4">
                  <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
                    <strong>Preliminary Review Notice:</strong> Flagged passages below are
                    educational observations highlighting terms that commonly merit closer review.
                    They do not assert that any clause is illegal or unenforceable. Consult a
                    qualified lawyer before making legal decisions.
                  </div>

                  {activeDocument.riskAnalysis.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
                      No specific high-attention clauses were flagged in this document.
                    </div>
                  ) : (
                    activeDocument.riskAnalysis.map((risk, idx) => {
                      const style = concernStyles(risk.concernLevel);
                      return (
                        <div
                          key={idx}
                          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-base font-semibold text-[#0F1E3D]">
                              {risk.clauseTitle}
                            </h3>
                            <div
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
                            >
                              {style.icon}
                              <span>Concern Level: {risk.concernLevel}</span>
                            </div>
                          </div>

                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                            <p className="text-xs font-medium text-slate-500 mb-1">
                              Quoted Passage
                            </p>
                            <p className="text-xs font-mono text-slate-800 leading-relaxed">
                              “{risk.quotedPassage}”
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-medium text-slate-500 mb-1">
                              Why It Deserves Attention
                            </p>
                            <p className="text-sm text-slate-700 leading-relaxed">
                              {risk.whyAttentionNeeded}
                            </p>
                          </div>

                          {risk.questionsForLawyer.length > 0 && (
                            <div className="pt-3 border-t border-slate-100">
                              <p className="text-xs font-semibold text-[#0F1E3D] mb-2">
                                Questions You May Ask a Qualified Lawyer
                              </p>
                              <ul className="space-y-1.5 text-xs text-slate-700">
                                {risk.questionsForLawyer.map((q, qIdx) => (
                                  <li key={qIdx} className="flex items-start gap-2">
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                    <span>{q}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* E. Document Preview */}
              {resultSection === 'preview' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-[#1E3A8A]" />
                      <h3 className="text-base font-semibold text-[#0F1E3D]">Document Preview</h3>
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {activeDocument.pageCount} {activeDocument.pageCount === 1 ? 'page' : 'pages'}
                    </span>
                  </div>

                  {activeDocument.localPreviewUrl && activeDocument.fileType === 'pdf' && (
                    <div className="border border-slate-200 rounded-lg overflow-hidden h-[520px] bg-slate-100">
                      <iframe
                        src={activeDocument.localPreviewUrl}
                        title={activeDocument.title}
                        className="w-full h-full"
                      />
                    </div>
                  )}

                  {activeDocument.localHtmlPreview && activeDocument.fileType === 'docx' ? (
                    <div
                      className="docx-preview border border-slate-200 rounded-lg p-6 max-h-[540px] overflow-y-auto bg-slate-50/50 text-sm"
                      dangerouslySetInnerHTML={{ __html: activeDocument.localHtmlPreview }}
                    />
                  ) : (
                    <div className="border border-slate-200 rounded-lg p-5 max-h-[540px] overflow-y-auto bg-slate-50/60">
                      <p className="text-xs font-medium text-slate-500 mb-3">
                        Extracted Text Reference
                      </p>
                      <pre className="whitespace-pre-wrap font-mono text-xs text-slate-700 leading-relaxed">
                        {activeDocument.extractedText}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* TAB 3: LEGAL LANGUAGE SIMPLIFIER */}
      {activeTab === 'simplifier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0F1E3D]">Paste Legal Text</h2>
              <button
                type="button"
                onClick={() => setSimplifyInput(SAMPLE_CLAUSE)}
                className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
              >
                Load Sample Clause
              </button>
            </div>

            <textarea
              rows={9}
              value={simplifyInput}
              onChange={(e) => setSimplifyInput(e.target.value)}
              placeholder="Paste a complicated indemnity, termination, arbitration, or rental clause here..."
              className="w-full p-3.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D] resize-y"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSimplifyLang('en')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  simplifyLang === 'en'
                    ? 'bg-[#0F1E3D] text-white border-[#0F1E3D]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Simple English
              </button>
              <button
                type="button"
                onClick={() => setSimplifyLang('hi')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  simplifyLang === 'hi'
                    ? 'bg-[#0F1E3D] text-white border-[#0F1E3D]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                सरल हिन्दी (Hindi)
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={simplifyIndianContext}
                onChange={(e) => setSimplifyIndianContext(e.target.checked)}
                className="rounded border-slate-300 text-[#0F1E3D]"
              />
              <span>Apply Indian legal terminology context</span>
            </label>

            {simplifyError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {simplifyError}
              </div>
            )}

            <button
              type="button"
              disabled={simplifying || simplifyInput.trim().length < 10}
              onClick={handleSimplify}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {simplifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Simplifying passage...
                </>
              ) : (
                <>
                  <Languages className="w-4 h-4" />
                  Simplify Legal Text
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            {!simplifyResult ? (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-6">
                <Languages className="w-10 h-10 text-slate-300 mb-3" />
                <h3 className="text-base font-semibold text-[#0F1E3D]">
                  Plain-Language Breakdown
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md">
                  Paste any dense paragraph on the left to inspect its simplified explanation, key
                  defined terms, practical meaning, and everyday example.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">Original Text</p>
                  <p className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5 leading-relaxed">
                    {simplifyResult.originalText}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Simplified Explanation
                  </p>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {simplifyResult.simplifiedExplanation}
                  </p>
                </div>

                {simplifyResult.importantTerms.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-medium text-slate-500 mb-2">Important Terms</p>
                    <dl className="space-y-2">
                      {simplifyResult.importantTerms.map((item, idx) => (
                        <div key={idx} className="text-sm">
                          <dt className="font-semibold text-[#0F1E3D] inline">{item.term}: </dt>
                          <dd className="text-slate-700 inline">{item.meaning}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <p className="text-xs font-semibold text-[#0F1E3D] mb-1">Practical Meaning</p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {simplifyResult.practicalMeaning}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <p className="text-xs font-semibold text-[#0F1E3D] mb-1">
                      Everyday Example
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {simplifyResult.example}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
