import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

export type MarketingLang = 'en' | 'hi';

interface LanguageContextValue {
  lang: MarketingLang;
  setLang: (next: MarketingLang) => void;
  toggleLang: () => void;
  t: (en: string, hi: string) => string;
}

const STORAGE_KEY = 'ss_marketing_lang';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (en) => en,
});

export function MarketingLanguageProvider({
  children,
  initialLang,
}: {
  children: ReactNode;
  initialLang?: MarketingLang;
}) {
  const [lang, setLangState] = useState<MarketingLang>(() => {
    if (initialLang) return initialLang;
    if (typeof window === 'undefined') return 'en';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    if (initialLang) {
      setLangState(initialLang);
    }
  }, [initialLang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures in restricted browsers
    }
  }, [lang]);

  function setLang(next: MarketingLang) {
    if (next === lang) return;
    setLangState(next);
    trackMarketingEvent('language_change', { language: next });
  }

  function toggleLang() {
    setLang(lang === 'en' ? 'hi' : 'en');
  }

  function t(en: string, hi: string) {
    return lang === 'hi' ? hi : en;
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useMarketingLang() {
  return useContext(LanguageContext);
}

