import React, { useMemo, useState } from 'react';
import { BookOpen, Loader2, Search, Sparkles } from 'lucide-react';
import { CURATED_LEGAL_DICTIONARY } from '../data/legalDictionary';
import type { DictionaryEntry, LanguageCode } from '../types/legal';

interface DictionaryViewProps {
  defaultLanguage: LanguageCode;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({ defaultLanguage }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiEntry, setAiEntry] = useState<DictionaryEntry | null>(null);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(CURATED_LEGAL_DICTIONARY.map((item) => item.category)));
    return ['All', ...cats];
  }, []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURATED_LEGAL_DICTIONARY.filter((entry) => {
      const catMatch = selectedCategory === 'All' || entry.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.explanation.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const handleLookupWithAi = async (termToExplain?: string) => {
    const term = (termToExplain ?? searchQuery).trim();
    if (term.length < 2) {
      setAiError('Enter at least 2 characters to look up a term with AI.');
      return;
    }
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await fetch('/api/dictionary/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ term, language }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to look up term.');
      }
      setAiEntry({
        id: `ai_${Date.now()}`,
        term: String(json.term || term),
        category: String(json.category || 'AI Explanation'),
        definition: String(json.definition || ''),
        explanation: String(json.explanation || ''),
        practicalExample: String(json.practicalExample || ''),
        indianContextNote: String(json.indianContextNote || ''),
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch AI dictionary entry.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F1E3D]">Legal Dictionary</h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Search essential contract and courtroom terms with plain-language explanations,
              practical examples, and Indian legal context—or look up any custom term using Gemini.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search terms (e.g. Indemnity, Arbitration, Force Majeure, Stamp Duty)..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D]"
              />
            </div>

            <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                  language === 'hi' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <button
              type="button"
              disabled={aiLoading || searchQuery.trim().length < 2}
              onClick={() => handleLookupWithAi()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Explain via AI
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 h-44 lg:h-auto bg-slate-100">
          <img
            src="/src/assets/images/legal_library_scales_1797233521650.jpg"
            alt="Minimalist balance scale of justice"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {aiError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
          {aiError}
        </div>
      )}

      {/* AI Lookup Result */}
      {aiEntry && (
        <div className="bg-white border border-blue-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#1E3A8A]">
                AI Dictionary Lookup · {aiEntry.category} · {language === 'hi' ? 'Hindi' : 'English'}
              </p>
              <h2 className="text-lg font-bold text-[#0F1E3D] mt-0.5">{aiEntry.term}</h2>
            </div>
            <button
              type="button"
              onClick={() => setAiEntry(null)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p className="text-sm font-medium text-slate-900">{aiEntry.definition}</p>
          <p className="text-sm text-slate-700 leading-relaxed">{aiEntry.explanation}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <p className="text-xs font-semibold text-[#0F1E3D] mb-1">Practical Example</p>
              <p className="text-xs text-slate-700 leading-relaxed">{aiEntry.practicalExample}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <p className="text-xs font-semibold text-[#0F1E3D] mb-1">Indian Context Note</p>
              <p className="text-xs text-slate-700 leading-relaxed">{aiEntry.indianContextNote}</p>
            </div>
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#0F1E3D] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Dictionary Entries Grid */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#0F1E3D]">
            No built-in entry matches “{searchQuery}”
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Use the AI lookup button to generate an educational definition and example for any legal
            term.
          </p>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => handleLookupWithAi(searchQuery)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Look Up “{searchQuery}” with Gemini
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#0F1E3D]">{entry.term}</h2>
                  <span className="text-xs text-slate-500">{entry.category}</span>
                </div>
                <p className="text-sm font-medium text-slate-800">{entry.definition}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{entry.explanation}</p>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong className="font-semibold text-[#0F1E3D]">Example:</strong>{' '}
                  {entry.practicalExample}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">{entry.indianContextNote}</p>
                  {language === 'hi' && (
                    <button
                      type="button"
                      onClick={() => handleLookupWithAi(entry.term)}
                      className="text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      हिन्दी में देखें
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
