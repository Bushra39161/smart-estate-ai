import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, RotateCcw, ArrowRight, User, Languages } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPrice } from '../data/mockData';
import { Property } from '../types';
import { SafeImage } from '../components/SafeImage';
import { useLanguage } from '../context/LanguageContext';

type Lang = 'en' | 'ur';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  lang: Lang;
  time: string;
  suggestions?: Property[];
}

const QUICK_PROMPTS: Record<Lang, string[]> = {
  en: [
    'Houses in Mohalla Qazian Wala under Rs. 2.5 Crore',
    'Show me homes in Mohalla Jurwal',
    'Rentals available in Mohalla Sadal',
    'Properties in Mohalla Radnal',
    'Homes with solar panels in Naushera',
    'How do I book a property visit?',
  ],
  ur: [
    'محلہ قاضیاں والا میں گھر دکھائیں',
    'محلہ جروال کے مکانات دکھائیں',
    'محلہ سڈل میں کرائے کا گھر',
    'محلہ رڈنال کی پراپرٹیز دکھائیں',
    'نوشہرہ میں سولر پینل والے گھر',
    'پراپرٹی وزٹ کیسے بک کریں؟',
  ],
};

function makeWelcome(lang: Lang, featured: Property[]): ChatMessage {
  return {
    id: `welcome-${lang}-${Date.now()}`,
    sender: 'assistant',
    lang,
    text:
      lang === 'ur'
        ? 'السلام علیکم! میں سمارٹ اسٹیٹ اے آئی اسسٹنٹ ہوں۔ آپ مجھ سے وادی سون نوشہرہ (محلہ قاضیاں والا، محلہ جروال، محلہ سڈل، محلہ رڈنال) میں خریداری یا کرائے کے گھروں، قیمتوں (روپے میں) اور وزٹ بکنگ کے بارے میں اردو یا انگلش میں پوچھ سکتے ہیں۔'
        : 'Assalam-o-Alaikum! I am the Smart Estate AI Assistant. Ask me in English or Urdu about homes for sale or rent across Soon Valley Naushera (Mohalla Qazian Wala, Mohalla Jurwal, Mohalla Sadal, Mohalla Radnal), prices in PKR, or booking a visit.',
    time: lang === 'ur' ? 'ابھی' : 'Now',
    suggestions: featured.slice(0, 2),
  };
}

export const AiAssistantPage: React.FC = () => {
  const { properties, navigate } = useApp();
  const { language: appLanguage } = useLanguage();
  const [lang, setLang] = useState<Lang>(appLanguage);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const featured = properties.filter((p) => p.featured);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [makeWelcome(appLanguage, featured)]);

  useEffect(() => {
    setLang(appLanguage);
    setMessages((prev) => (prev.length <= 1 ? [makeWelcome(appLanguage, featured)] : prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appLanguage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const switchLanguage = (next: Lang) => {
    setLang(next);
    setMessages((prev) => [
      ...prev,
      {
        id: `lang-${Date.now()}`,
        sender: 'assistant',
        lang: next,
        text:
          next === 'ur'
            ? 'زبان اردو میں تبدیل کر دی گئی ہے۔ اب آپ نوشہرہ، محلہ قاضیاں والا، جروال، سڈل یا رڈنال کے گھروں کے بارے میں پوچھ سکتے ہیں۔'
            : 'Language switched to English. Feel free to ask about properties in Naushera, Mohalla Qazian Wala, Jurwal, Sadal, or Radnal.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const buildReply = (question: string): ChatMessage => {
    const q = question.toLowerCase();
    const isUr = lang === 'ur' || /[\u0600-\u06FF]/.test(question);
    let matched: Property[] = [];
    let text = '';

    if (q.includes('qazian') || q.includes('قاضیاں')) {
      matched = properties.filter((p) => p.location.toLowerCase().includes('qazian')).slice(0, 3);
      text = isUr
        ? `محلہ قاضیاں والا، نوشہرہ میں ${matched.length} بہترین پراپرٹیز دستیاب ہیں۔ تمام قیمتیں پاکستانی روپے میں درج ہیں:`
        : `I found ${matched.length} listings in Mohalla Qazian Wala, Naushera (Soon Valley). All prices are listed in PKR:`;
    } else if (q.includes('jurwal') || q.includes('جروال')) {
      matched = properties.filter((p) => p.location.toLowerCase().includes('jurwal')).slice(0, 3);
      text = isUr
        ? `محلہ جروال، نوشہرہ میں دستیاب مکانات اور اپارٹمنٹس یہ ہیں:`
        : `Here are the available houses and apartments in Mohalla Jurwal, Naushera:`;
    } else if (q.includes('sadal') || q.includes('سڈل')) {
      matched = properties.filter((p) => p.location.toLowerCase().includes('sadal')).slice(0, 3);
      text = isUr
        ? `محلہ سڈل، وادی سون نوشہرہ میں دستیاب پراپرٹیز یہ ہیں:`
        : `Here are the listings currently available in Mohalla Sadal, Naushera:`;
    } else if (q.includes('radnal') || q.includes('رڈنال')) {
      matched = properties.filter((p) => p.location.toLowerCase().includes('radnal')).slice(0, 3);
      text = isUr
        ? `محلہ رڈنال، نوشہرہ میں دستیاب گھر اور ڈپلیکس یہ ہیں:`
        : `Here are the properties listed in Mohalla Radnal, Naushera:`;
    } else if (q.includes('rent') || q.includes('kiraya') || q.includes('کرایہ') || q.includes('کرائے')) {
      matched = properties.filter((p) => p.purpose === 'rent').slice(0, 3);
      text = isUr
        ? `اس وقت نوشہرہ، وادی سون میں کرائے کے ${properties.filter((p) => p.purpose === 'rent').length} مکانات دستیاب ہیں۔ چند نمایاں آپشنز:`
        : `There are currently ${properties.filter((p) => p.purpose === 'rent').length} rental homes available across Soon Valley Naushera:`;
    } else if (q.includes('solar') || q.includes('سولر')) {
      matched = properties.filter((p) => p.facilities.includes('Solar Panels')).slice(0, 3);
      text = isUr
        ? `یہ مکانات سولر پینل سسٹم کے ساتھ دستیاب ہیں:`
        : `Here are residences in Soon Valley equipped with installed Solar Panels:`;
    } else if (q.includes('compare') || q.includes('موازنہ')) {
      matched = properties.slice(0, 2);
      text = isUr
        ? 'آپ "Compare Properties" صفحہ کھول کر دو گھروں (Property A اور Property B) کا براہ راست آمنے سامنے موازنہ کر سکتے ہیں۔'
        : 'Open Compare Properties anytime to place Property A on the left and Property B on the right with aligned specifications and PKR price differences.';
    } else if (q.includes('book') || q.includes('visit') || q.includes('وزٹ') || q.includes('بک')) {
      text = isUr
        ? 'وزٹ بک کرنے کے لیے "Book a Visit" پر کلک کریں، گھر منتخب کریں، تاریخ اور وقت کا انتخاب کریں اور اپنی معلومات جمع کرائیں۔'
        : 'To schedule a tour, open Book a Visit, pick your preferred house in Soon Valley Naushera, choose In-Person or Video Tour, select a date & time slot, and confirm.';
    } else {
      matched = properties.filter((p) => p.featured).slice(0, 2);
      text = isUr
        ? 'وادی سون نوشہرہ کے نمایاں گھر نیچے دکھائے گئے ہیں۔ آپ محلہ قاضیاں والا، جروال، سڈل، رڈنال، کرائے یا سولر گھروں کے بارے میں پوچھ سکتے ہیں۔ لائیو اے آئی فیز 3 میں منسلک ہوگا۔'
        : 'Here are featured homes in Soon Valley Naushera. You can ask about Mohalla Qazian Wala, Jurwal, Sadal, Radnal, rentals, solar homes, or visits. Live AI connects in Phase 3.';
    }

    return {
      id: `bot-${Date.now()}`,
      sender: 'assistant',
      lang: isUr ? 'ur' : 'en',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestions: matched.length ? matched : undefined,
    };
  };

  const sendPrompt = (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    const msgIsUr = lang === 'ur' || /[\u0600-\u06FF]/.test(clean);
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      lang: msgIsUr ? 'ur' : 'en',
      text: clean,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    window.setTimeout(() => {
      setMessages((prev) => [...prev, buildReply(clean)]);
      setTyping(false);
    }, 420);
  };

  const resetChat = () => {
    setMessages([makeWelcome(lang, featured)]);
  };

  return (
    <div className="bg-[#FBF8F1] py-8 sm:py-10 min-h-[calc(100vh-4rem)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6DEC9]">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">
              {lang === 'ur'
                ? 'اے آئی فیچر 01 · انگلش اور اردو سپورٹ'
                : 'AI Feature 01 · English & Urdu Support'}
            </p>
            <h1 className={`text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1 ${lang === 'ur' ? 'font-urdu' : ''}`}>
              {lang === 'ur' ? 'اے آئی پراپرٹی اسسٹنٹ' : 'AI Assistant / Chatbot'}
            </h1>
            <p className={`text-sm text-[#525954] mt-1.5 ${lang === 'ur' ? 'font-urdu' : ''}`}>
              {lang === 'ur'
                ? 'وادی سون نوشہرہ کی پراپرٹیز کے بارے میں اردو یا انگلش میں سوال کریں۔'
                : 'Ask in English or Urdu about Soon Valley Naushera properties, PKR prices, rentals, or tours.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {/* Language Switcher: English / اردو */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4EFE3] border border-[#E6DEC9]">
              <Languages className="w-4 h-4 text-[#936E1E] mx-1.5" />
              <button
                type="button"
                onClick={() => switchLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  lang === 'en'
                    ? 'bg-[#0E2B20] text-[#FBF8F1]'
                    : 'text-[#2B302D] hover:text-[#0E2B20]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => switchLanguage('ur')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-urdu transition-colors ${
                  lang === 'ur'
                    ? 'bg-[#0E2B20] text-[#FBF8F1]'
                    : 'text-[#2B302D] hover:text-[#0E2B20]'
                }`}
              >
                اردو
              </button>
            </div>

            <button
              type="button"
              onClick={resetChat}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-xs font-semibold text-[#1C1F1D] hover:bg-[#F4EFE3]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'ur' ? 'نئی گفتگو' : 'Clear Chat'}
            </button>
          </div>
        </div>

        {/* Chat Container */}
        <div className="mt-6 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] shadow-sm flex flex-col h-[610px] overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.map((msg) => {
              const isUr = msg.lang === 'ur';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'assistant' && (
                    <div className="w-9 h-9 rounded-xl bg-[#0E2B20] text-[#DFB75B] flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5" />
                    </div>
                  )}

                  <div className="max-w-[85%] sm:max-w-[75%] space-y-3">
                    <div
                      dir={isUr ? 'rtl' : 'ltr'}
                      className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        isUr ? 'font-urdu text-right text-[15px]' : ''
                      } ${
                        msg.sender === 'user'
                          ? 'bg-[#0E2B20] text-[#FBF8F1] rounded-tr-sm'
                          : 'bg-[#F4EFE3] text-[#1C1F1D] rounded-tl-sm'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <span
                        className={`block text-[10px] mt-1.5 ${
                          msg.sender === 'user' ? 'text-[#FBF8F1]/60' : 'text-[#6B736D]'
                        }`}
                      >
                        {msg.time}
                      </span>
                    </div>

                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {msg.suggestions.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => navigate('property-details', { propertyId: p.id })}
                            className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] hover:border-[#C89B3C] text-left transition-colors"
                          >
                            <div className="w-16 h-14 rounded-lg overflow-hidden shrink-0 bg-[#111413]">
                              <SafeImage src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#1C1F1D] truncate">{p.title}</div>
                              <div className="text-xs text-[#936E1E] font-semibold tabular-nums">
                                {formatPrice(p.price, p.purpose)}
                              </div>
                              <div className="text-[11px] text-[#525954] truncate">{p.location}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-9 h-9 rounded-xl bg-[#DFB75B] text-[#111413] flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {typing && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#0E2B20] text-[#DFB75B] flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div className={`px-4 py-2.5 rounded-2xl bg-[#F4EFE3] text-xs text-[#525954] ${lang === 'ur' ? 'font-urdu' : ''}`}>
                  {lang === 'ur' ? 'پراپرٹیز تلاش کی جا رہی ہیں...' : 'Searching Soon Valley listings...'}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested Prompts */}
          <div
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="px-4 pt-3 pb-2 border-t border-[#E6DEC9] bg-[#FBF8F1] flex gap-2 overflow-x-auto"
          >
            {QUICK_PROMPTS[lang].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendPrompt(prompt)}
                className={`px-3 py-1.5 rounded-lg border border-[#E6DEC9] bg-[#FEFCF8] text-xs font-medium text-[#2B302D] hover:border-[#C89B3C] whitespace-nowrap shrink-0 ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 bg-[#FEFCF8] border-t border-[#E6DEC9] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'ur'
                  ? 'محلہ قاضیاں والا، جروال، سڈل، رڈنال یا قیمت کے بارے میں پوچھیں...'
                  : 'Ask about Mohalla Qazian Wala, Jurwal, Sadal, Radnal, or PKR prices...'
              }
              className={`flex-1 px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none ${
                lang === 'ur' ? 'font-urdu text-right' : ''
              }`}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C] disabled:opacity-40"
            >
              <Send className="w-4 h-4 text-[#DFB75B]" />
              <span className={lang === 'ur' ? 'font-urdu' : ''}>
                {lang === 'ur' ? 'بھیجیں' : 'Send'}
              </span>
            </button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#525954]">
          <span>
            {lang === 'ur'
              ? 'پراپرٹیز وادی سون نوشہرہ کے پاکستانی روپے کے ڈیٹا سے دکھائی جا رہی ہیں۔'
              : 'All properties shown in Pakistani Rupees (PKR) across Soon Valley Naushera.'}
          </span>
          <button
            type="button"
            onClick={() => navigate('compare')}
            className="inline-flex items-center gap-1 font-semibold text-[#0E2B20] hover:text-[#936E1E]"
          >
            {lang === 'ur' ? 'گھروں کا موازنہ کریں' : 'Open Side-by-Side Comparison'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
