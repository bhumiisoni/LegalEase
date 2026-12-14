import React, { useState } from 'react';
import { CheckCircle2, LogIn, LogOut, ShieldCheck, User } from 'lucide-react';
import type { LanguageCode, UserPreferences } from '../types/legal';

interface SettingsViewProps {
  isSignedIn: boolean;
  preferences: UserPreferences;
  onSavePreferences: (updates: {
    preferredLanguage: LanguageCode;
    indianContextDefault: boolean;
    ocrAutoFallback: boolean;
  }) => Promise<void>;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  isSignedIn,
  preferences,
  onSavePreferences,
  onSignIn,
  onSignOut,
}) => {
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    preferences.preferredLanguage,
  );
  const [indianContextDefault, setIndianContextDefault] = useState(
    preferences.indianContextDefault,
  );
  const [ocrAutoFallback, setOcrAutoFallback] = useState(preferences.ocrAutoFallback);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      await onSavePreferences({
        preferredLanguage,
        indianContextDefault,
        ocrAutoFallback,
      });
      setSavedMsg('Preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1E3D]">Settings</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage your account, default AI language, document OCR behavior, and privacy preferences.
        </p>
      </div>

      {/* Account Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F1E3D]">Account &amp; Private Storage</h2>
        {isSignedIn ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0F1E3D] text-white flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0F1E3D]">{preferences.displayName}</p>
                <p className="text-xs text-slate-500">{preferences.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-800">Not signed in</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Sign in with Google to save analyzed documents and conversations securely in your
                private Firestore vault.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap self-start"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in with Google
            </button>
          </div>
        )}
      </section>

      {/* AI & Processing Preferences */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0F1E3D]">Assistant &amp; Document Defaults</h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Default Output Language
          </label>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <button
              type="button"
              onClick={() => setPreferredLanguage('en')}
              className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                preferredLanguage === 'en'
                  ? 'bg-[#0F1E3D] text-white border-[#0F1E3D]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setPreferredLanguage('hi')}
              className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                preferredLanguage === 'hi'
                  ? 'bg-[#0F1E3D] text-white border-[#0F1E3D]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              हिन्दी (Hindi)
            </button>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={indianContextDefault}
              onChange={(e) => setIndianContextDefault(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-[#0F1E3D]"
            />
            <div>
              <span className="block text-sm font-medium text-[#0F1E3D]">
                Enable Indian legal context by default
              </span>
              <span className="block text-xs text-slate-500">
                Includes educational explanations referencing common Indian legal terminology and
                statute frameworks where applicable.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={ocrAutoFallback}
              onChange={(e) => setOcrAutoFallback(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-[#0F1E3D]"
            />
            <div>
              <span className="block text-sm font-medium text-[#0F1E3D]">
                Automatic OCR for scanned PDFs
              </span>
              <span className="block text-xs text-slate-500">
                When a PDF contains little or no selectable text, automatically transcribe pages
                using multimodal OCR.
              </span>
            </div>
          </label>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              {savedMsg}
            </span>
          )}
        </div>
      </section>

      {/* Privacy & Legal Notice */}
      <section className="bg-slate-100 border border-slate-200 rounded-xl p-6 flex items-start gap-3.5">
        <ShieldCheck className="w-5 h-5 text-[#0F1E3D] shrink-0 mt-0.5" />
        <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
          <p className="font-semibold text-[#0F1E3D]">Privacy &amp; Educational Scope</p>
          <p>
            Your saved legal documents and conversations are strictly scoped to your authenticated
            account and protected by Firestore owner-only security rules. They are never shared
            publicly.
          </p>
          <p>
            LegalEase AI provides educational and informational summaries only. It is not a
            replacement for a qualified lawyer or advocate.
          </p>
        </div>
      </section>
    </div>
  );
};
