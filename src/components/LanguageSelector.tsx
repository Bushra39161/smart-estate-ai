import React, { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { AppLanguage, useLanguage } from '../context/LanguageContext';

interface LanguageSelectorProps {
  variant?: 'navbar' | 'drawer';
}

const OPTIONS: Array<{ code: AppLanguage; label: string; short: string; dir: 'ltr' | 'rtl' }> = [
  { code: 'en', label: 'English', short: 'EN', dir: 'ltr' },
  { code: 'ur', label: 'اردو', short: 'اردو', dir: 'rtl' },
];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ variant = 'navbar' }) => {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const choose = (code: AppLanguage) => {
    setLanguage(code);
    setOpen(false);
  };

  if (variant === 'drawer') {
    return (
      <div className="mb-4 pb-4 border-b border-[#C89B3C]/20" data-no-translate="true">
        <p className="text-xs font-semibold text-[#DFB75B] mb-2 inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          <span>{language === 'ur' ? 'زبان منتخب کریں' : 'Language'}</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          {OPTIONS.map((opt) => {
            const active = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => choose(opt.code)}
                dir={opt.dir}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-[#DFB75B] border-[#DFB75B] text-[#111413]'
                    : 'bg-[#143A2C]/60 border-[#C89B3C]/30 text-[#FBF8F1] hover:bg-[#143A2C]'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative" data-no-translate="true">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={language === 'ur' ? 'زبان منتخب کریں' : 'Select language'}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#C89B3C]/40 bg-[#143A2C]/60 text-[#FBF8F1] text-xs font-semibold hover:bg-[#143A2C] hover:border-[#DFB75B] transition-colors whitespace-nowrap shrink-0"
      >
        <Globe className="w-3.5 h-3.5 text-[#DFB75B] shrink-0" />
        <span className={language === 'ur' ? 'font-urdu text-[13px] leading-none' : ''}>
          {language === 'ur' ? 'اردو' : 'EN'}
        </span>
        <ChevronDown className={`w-3 h-3 text-[#DFB75B] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Language options"
          className={`absolute top-full mt-2 w-40 bg-[#FEFCF8] text-[#1C1F1D] rounded-xl border border-[#E6DEC9] shadow-xl p-1.5 z-50 ${
            language === 'ur' ? 'left-0' : 'right-0'
          }`}
        >
          {OPTIONS.map((opt) => {
            const active = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                dir={opt.dir}
                onClick={() => choose(opt.code)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#E5EFEA] text-[#0E2B20]'
                    : 'text-[#1C1F1D] hover:bg-[#F4EFE3]'
                }`}
              >
                <span className={opt.code === 'ur' ? 'font-urdu text-[15px] leading-none' : ''}>
                  {opt.label}
                </span>
                {active && <Check className="w-4 h-4 text-[#936E1E] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
