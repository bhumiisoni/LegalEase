import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquareText,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { ChatMessage, Conversation, LanguageCode } from '../types/legal';

interface LegalChatbotViewProps {
  activeConversation: Conversation | null;
  messages: ChatMessage[];
  defaultLanguage: LanguageCode;
  defaultIndianContext: boolean;
  onStartNewConversation: (language: LanguageCode) => Promise<Conversation>;
  onSendMessagePersisted: (
    conversation: Conversation,
    userText: string,
    assistantText: string,
    language: LanguageCode,
  ) => Promise<void>;
}

const STARTER_PROMPTS: Array<{ lang: LanguageCode; label: string }> = [
  {
    lang: 'en',
    label: 'What is the difference between an 11-month rent agreement and a registered lease in India?',
  },
  {
    lang: 'en',
    label: 'What does an indemnity clause mean for a freelancer or employee?',
  },
  {
    lang: 'hi',
    label: 'किराया समझौते (Rent Agreement) पर हस्ताक्षर करने से पहले किन मुख्य बातों की जांच करनी चाहिए?',
  },
  {
    lang: 'hi',
    label: 'कॉन्ट्रैक्ट में Arbitration (मध्यस्थता) और Court Litigation में क्या अंतर है?',
  },
];

export const LegalChatbotView: React.FC<LegalChatbotViewProps> = ({
  activeConversation,
  messages,
  defaultLanguage,
  defaultIndianContext,
  onStartNewConversation,
  onSendMessagePersisted,
}) => {
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [indianContext, setIndianContext] = useState(defaultIndianContext);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (overrideText?: string, overrideLang?: LanguageCode) => {
    const text = (overrideText ?? input).trim();
    const activeLang = overrideLang ?? language;
    if (!text || sending) return;

    if (overrideLang) setLanguage(overrideLang);
    if (!overrideText) setInput('');
    setError(null);
    setSending(true);

    try {
      let conv = activeConversation;
      if (!conv || conv.mode !== 'general') {
        conv = await onStartNewConversation(activeLang);
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          language: activeLang,
          indianContext,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to get response from Legal AI Assistant.');
      }

      await onSendMessagePersisted(conv, text, String(json.reply || ''), activeLang);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F1E3D]">Legal AI Chatbot</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            General legal concepts and terminology explained in English or Hindi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                language === 'en' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                language === 'hi' ? 'bg-white text-[#0F1E3D] shadow-sm' : 'text-slate-600'
              }`}
            >
              हिन्दी (Hindi)
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={indianContext}
              onChange={(e) => setIndianContext(e.target.checked)}
              className="rounded border-slate-300 text-[#0F1E3D]"
            />
            <span>Indian Legal Context</span>
          </label>

          <button
            type="button"
            onClick={() => onStartNewConversation(language)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F1E3D] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>
      </div>

      {/* Educational Distinction Notice */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
        <ShieldCheck className="w-4 h-4 text-[#0F1E3D] shrink-0 mt-0.5" />
        <span>
          This assistant provides <strong>general legal information</strong> for educational clarity—not
          personalized legal advice. If your question lacks specific context, it may ask clarifying
          questions first.
        </span>
      </div>

      {/* Chat Viewport */}
      <div className="bg-white border border-slate-200 rounded-xl flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="py-8 max-w-2xl mx-auto space-y-6 text-center">
              <MessageSquareText className="w-10 h-10 text-slate-300 mx-auto" />
              <div>
                <h2 className="text-base font-semibold text-[#0F1E3D]">
                  Ask any general legal question
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Try asking about contracts, tenant rights, notice periods, consumer protection, or
                  legal definitions in English or Hindi.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTER_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(item.label, item.lang)}
                    className="p-3.5 text-xs font-medium text-[#0F1E3D] bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0F1E3D] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#1E3A8A]" />
              <span>Preparing explanation...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-5 mb-2 flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 border-t border-slate-200 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'hi'
                ? 'कोई भी कानूनी अवधारणा या शर्त हिंदी या अंग्रेजी में पूछें...'
                : 'Ask about a legal concept, contract term, or Indian legal procedure...'
            }
            className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E3D]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
