import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { translateToUrdu } from '../i18n/urDictionary';

export type AppLanguage = 'en' | 'ur';

const STORAGE_KEY = 'smart-estate-lang';

function readStoredLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ur' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors in restricted iframe contexts
  }
  return 'en';
}

interface LanguageContextValue {
  language: AppLanguage;
  isUrdu: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (englishText: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => readStoredLanguage());

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'ur' : 'en');
  }, [language, setLanguage]);

  // Synchronize <html lang="..." dir="..."> before paint so RTL applies cleanly on reload & switch
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = language === 'ur' ? 'ur' : 'en';
    root.dir = language === 'ur' ? 'rtl' : 'ltr';
    root.classList.toggle('lang-ur', language === 'ur');
  }, [language]);

  const t = useCallback(
    (englishText: string) => {
      if (language !== 'ur') return englishText;
      return translateToUrdu(englishText) ?? englishText;
    },
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isUrdu: language === 'ur',
      setLanguage,
      toggleLanguage,
      t,
    }),
    [language, setLanguage, toggleLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
