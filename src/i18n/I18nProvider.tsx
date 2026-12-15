import type { ReactNode } from 'react';
import type { Language } from '../types/game';
import { translate, type TranslationKey } from './translations';
import { I18nContext } from './useI18n';

interface I18nProviderProps {
  lang: Language;
  setLang: (lang: Language) => void;
  children: ReactNode;
}

export function I18nProvider({ lang, setLang, children }: I18nProviderProps) {
  const t = (key: TranslationKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}
