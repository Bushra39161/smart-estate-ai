import React, { useEffect, useRef, useState } from 'react';
import { Bot, X, Send, Maximize2, RotateCcw, Languages } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPrice } from '../data/mockData';
import { Property } from '../types';
import { SafeImage } from './SafeImage';
import { useLanguage } from '../context/LanguageContext';

type Lang = 'en' | 'ur';

interface MiniMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  lang: Lang;
  suggestions?: Property[];
}

const QUICK_PROMPTS: Record<Lang, string[]> = {
  en: [
    'Mohalla Qazian Wala houses',
    'Homes in Mohalla Jurwal',
    'Rentals in Mohalla Sadal',
    'Book a visit',
    'Contact emails',
  ],
  ur: [
    'محلہ قاضیاں والا میں گھر',
    'محلہ جروال کے مکانات',
    'محلہ سڈل میں کرایہ',
    'وزٹ بک کریں',
    'رابطہ ای میلز',
  ],
};

function makeGreeting(lang: Lang): MiniMessage {
  return {
    id: `greet-${lang}-${Date.now()}`,
    sender: 'assistant',
    lang,
    text:
      lang === 'ur'
        ? 'السلام علیکم! نوشہرہ وادی سون کے گھروں، قیمتوں، رینٹ یا وزٹ بکنگ کے بارے میں پوچھیں۔'
        : 'Assalam-o-Alaikum! Ask me about Soon Valley Naushera homes, PKR prices, rentals, renovation, or visits.',
  };
}

export const FloatingChatbot: React.FC = () => {
  const { page, properties, navigate } = useApp();
  const { language: appLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>(appLanguage);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<MiniMessage[]>(() => [makeGreeting(appLanguage)]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLang(appLanguage);
    setMessages((prev) =>
      prev.length <= 1 ? [makeGreeting(appLanguage)] : prev
    );
  }, [appLanguage]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, typing, open]);

  // Hide the floating widget on the dedicated full-page AI Assistant screen
  if (page === 'ai-assistant') return null;

  const switchLang = (next: Lang) => {
    setLang(next);
    setMessages((prev) => [
      ...prev,
      {
        id: `lang-${Date.now()}`,
        sender: 'assistant',
        lang: next,
        text:
          next === 'ur'
            ? 'زبان اردو کر دی گئی ہے۔ اپنا سوال لکھیں۔'
            : 'Language switched to English. How can I help you?',
      },
    ]);
  };

  const replyFor = (raw: string): MiniMessage => {
    const q = raw.toLowerCase();
    const isUr = lang === 'ur' || /[\u0600-\u06FF]/.test(raw);
    let suggestions: Property[] = [];
    let text = '';

    if (q.includes('qazian') || q.includes('قاضیاں')) {
      suggestions = properties.filter((p) => p.location.toLowerCase().includes('qazian')).slice(0, 2);
      text = isUr
        ? `محلہ قاضیاں والا میں ${suggestions.length} نمایاں پراپرٹیز دستیاب ہیں:`
        : `Found ${suggestions.length} listings in Mohalla Qazian Wala, Naushera:`;
    } else if (q.includes('jurwal') || q.includes('جروال')) {
      suggestions = properties.filter((p) => p.location.toLowerCase().includes('jurwal')).slice(0, 2);
      text = isUr
        ? 'محلہ جروال، نوشہرہ میں دستیاب گھر:'
        : 'Here are available listings in Mohalla Jurwal, Naushera:';
    } else if (q.includes('sadal') || q.includes('سڈل')) {
      suggestions = properties.filter((p) => p.location.toLowerCase().includes('sadal')).slice(0, 2);
      text = isUr
        ? 'محلہ سڈل میں دستیاب پراپرٹیز:'
        : 'Here are properties currently available in Mohalla Sadal:';
    } else if (q.includes('radnal') || q.includes('رڈنال')) {
      suggestions = properties.filter((p) => p.location.toLowerCase().includes('radnal')).slice(0, 2);
      text = isUr
        ? 'محلہ رڈنال میں دستیاب مکانات:'
        : 'Here are listings in Mohalla Radnal, Naushera:';
    } else if (q.includes('rent') || q.includes('kiraya') || q.includes('کرایہ') || q.includes('کرائے')) {
      suggestions = properties.filter((p) => p.purpose === 'rent').slice(0, 2);
      text = isUr
        ? 'وادی سون نوشہرہ میں کرائے کے دستیاب گھر:'
        : 'Available rental homes across Soon Valley Naushera:';
    } else if (q.includes('solar') || q.includes('سولر')) {
      suggestions = properties.filter((p) => p.facilities.includes('Solar Panels')).slice(0, 2);
      text = isUr
        ? 'سولر پینل سہولت والے نمایاں گھر:'
        : 'Homes equipped with solar panels in Soon Valley:';
    } else if (q.includes('book') || q.includes('visit') || q.includes('وزٹ') || q.includes('بک')) {
      text = isUr
        ? 'وزٹ بک کرنے کے لیے مینو سے "Book a Visit" کھولیں، گھر، تاریخ اور وقت منتخب کریں۔'
        : 'Open Book a Visit from the menu to pick a property, choose In-Person or Video Tour, and select a time slot.';
    } else if (q.includes('renovat') || q.includes('design') || q.includes('color') || q.includes('ڈیزائن')) {
      text = isUr
        ? 'آپ "AI Renovation Studio" میں اپنی اوریجنل اور مطلوبہ ڈیزائن تصویر اپ لوڈ کرکے موازنہ کر سکتے ہیں۔'
        : 'Open AI Renovation Studio to explore per-house colors & designs or upload your own Original + Desired Change photos.';
    } else if (q.includes('contact') || q.includes('email') || q.includes('رابطہ') || q.includes('ای میل')) {
      text = isUr
        ? 'ہم سے ای میل پر رابطہ کریں: bushraiqbal18112006@gmail.com، hinanaseer1215@gmail.com، یا afzalammara120@gmail.com'
        : 'Email our team directly: bushraiqbal18112006@gmail.com, hinanaseer1215@gmail.com, or afzalammara120@gmail.com.';
    } else {
      suggestions = properties.filter((p) => p.featured).slice(0, 2);
      text = isUr
        ? 'وادی سون نوشہرہ کے نمایاں گھر نیچے دیکھیں۔ آپ محلہ قاضیاں والا، جروال، سڈل، رڈنال، وزٹ یا رابطہ ای میل کے بارے میں پوچھ سکتے ہیں۔'
        : 'Here are featured homes in Soon Valley Naushera. Ask about any Mohalla, rentals, solar homes, renovation, visits, or contact emails.';
    }

    return {
      id: `bot-${Date.now()}`,
      sender: 'assistant',
      lang: isUr ? 'ur' : 'en',
      text,
      suggestions: suggestions.length ? suggestions : undefined,
    };
  };

  const sendMessage = (value: string) => {
    const clean = value.trim();
    if (!clean || typing) return;
    const isUr = lang === 'ur' || /[\u0600-\u06FF]/.test(clean);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', lang: isUr ? 'ur' : 'en', text: clean },
    ]);
    setInput('');
    setTyping(true);
    window.setTimeout(() => {
      setMessages((prev) => [...prev, replyFor(clean)]);
      setTyping(false);
    }, 320);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-[360px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[calc(100vh-7rem)] bg-[#FEFCF8] rounded-2xl border border-[#C89B3C]/60 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#0E2B20] text-[#FBF8F1] px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#DFB75B] text-[#0E2B20] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight truncate">Smart Estate AI</div>
                <div className="text-[11px] text-[#EDD089]">
                  {lang === 'ur' ? 'اردو / انگلش اسسٹنٹ' : 'Property Assistant'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => switchLang(lang === 'en' ? 'ur' : 'en')}
                title="Switch English / Urdu"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#143A2C] text-[11px] font-semibold text-[#DFB75B] hover:bg-[#1B4A38]"
              >
                <Languages className="w-3 h-3" />
                {lang === 'en' ? 'اردو' : 'EN'}
              </button>
              <button
                type="button"
                onClick={() => setMessages([makeGreeting(lang)])}
                title="Clear chat"
                className="p-1.5 rounded-lg text-[#FBF8F1]/80 hover:text-[#DFB75B] hover:bg-[#143A2C]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('ai-assistant');
                }}
                title="Open full chatbot page"
                className="p-1.5 rounded-lg text-[#FBF8F1]/80 hover:text-[#DFB75B] hover:bg-[#143A2C]"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chatbot"
                className="p-1.5 rounded-lg text-[#FBF8F1]/80 hover:text-[#DFB75B] hover:bg-[#143A2C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FBF8F1]">
            {messages.map((m) => {
              const isUr = m.lang === 'ur';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} gap-2`}
                >
                  <div
                    dir={isUr ? 'rtl' : 'ltr'}
                    className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed break-words ${
                      isUr ? 'font-urdu text-right text-[13px]' : ''
                    } ${
                      m.sender === 'user'
                        ? 'bg-[#0E2B20] text-[#FBF8F1] rounded-tr-sm'
                        : 'bg-[#FEFCF8] border border-[#E6DEC9] text-[#1C1F1D] rounded-tl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="w-[88%] space-y-1.5">
                      {m.suggestions.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            navigate('property-details', { propertyId: p.id });
                          }}
                          className="w-full flex items-center gap-2.5 p-2 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] hover:border-[#C89B3C] text-left transition-colors"
                        >
                          <div className="w-12 h-10 rounded-lg overflow-hidden shrink-0 bg-[#111413]">
                            <SafeImage
                              src={p.images[0]}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#1C1F1D] truncate">
                              {p.title}
                            </div>
                            <div className="text-[11px] font-semibold text-[#936E1E] tabular-nums">
                              {formatPrice(p.price, p.purpose)}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {typing && (
              <div className={`text-xs text-[#525954] px-2 ${lang === 'ur' ? 'font-urdu text-right' : ''}`}>
                {lang === 'ur' ? 'جواب تیار کیا جا رہا ہے...' : 'Typing...'}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="px-3 py-2 border-t border-[#E6DEC9] bg-[#FEFCF8] flex gap-1.5 overflow-x-auto"
          >
            {QUICK_PROMPTS[lang].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className={`px-2.5 py-1 rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] text-[11px] font-medium text-[#2B302D] hover:border-[#C89B3C] whitespace-nowrap shrink-0 ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 border-t border-[#E6DEC9] bg-[#FEFCF8] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'ur' ? 'سوال لکھیں...' : 'Ask about Soon Valley homes...'
              }
              className={`flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-xs focus:border-[#C89B3C] focus:outline-none ${
                lang === 'ur' ? 'font-urdu text-right' : ''
              }`}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="p-2 rounded-xl bg-[#0E2B20] text-[#DFB75B] hover:bg-[#143A2C] disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close AI Chatbot' : 'Open AI Chatbot'}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#0E2B20] text-[#FBF8F1] border border-[#DFB75B]/70 shadow-xl hover:bg-[#143A2C] transition-transform hover:scale-[1.03]"
      >
        {open ? (
          <X className="w-5 h-5 text-[#DFB75B]" />
        ) : (
          <Bot className="w-5 h-5 text-[#DFB75B]" />
        )}
        <span className="text-sm font-bold">{open ? 'Close' : 'AI Chat'}</span>
      </button>
    </div>
  );
};
