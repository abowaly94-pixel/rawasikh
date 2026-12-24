import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import ar from './locales/ar.json';
import { siteContent } from './siteContent';
import { beforeAfterContent } from './beforeAfterContent';

// Arabic ships in the main bundle (it is the default and the fallback for every
// other language). English, French and Urdu dictionaries live in their own
// chunks and are only fetched when that language is actually selected, so the
// first paint no longer downloads every locale up front.
type ExtraLanguage = 'en' | 'fr' | 'ur';

const extraSiteContent: Record<ExtraLanguage, Record<string, unknown>> = {
  en: { ...siteContent.en, beforeAfter: beforeAfterContent.en.beforeAfter },
  fr: { ...siteContent.fr, beforeAfter: beforeAfterContent.fr.beforeAfter },
  ur: { ...siteContent.ur, beforeAfter: beforeAfterContent.ur.beforeAfter },
};

const localeLoaders: Record<ExtraLanguage, () => Promise<{ default: Record<string, unknown> }>> = {
  en: () => import('./locales/en.json'),
  fr: () => import('./locales/fr.json'),
  ur: () => import('./locales/ur.json'),
};

const loadedLanguages = new Set<string>(['ar']);

/**
 * Fetches and registers a non-default language bundle on first use.
 * Safe to call repeatedly; resolves immediately when the language is ready.
 */
export async function ensureLanguageLoaded(code: string) {
  const base = (code || 'ar').split('-')[0];
  if (base === 'ar' || loadedLanguages.has(base)) return;
  const loader = localeLoaders[base as ExtraLanguage];
  if (!loader) return;
  const mod = await loader();
  i18n.addResourceBundle(
    base,
    'translation',
    { ...mod.default, ...extraSiteContent[base as ExtraLanguage] },
    true,
    true,
  );
  loadedLanguages.add(base);
}

// Merge the 2026 marketing layer into the default bundle. Keeping it separate
// from the large product dictionaries makes copy changes easier to review.
const arabicTranslations = {
  ...ar,
  ...siteContent.ar,
  beforeAfter: beforeAfterContent.ar.beforeAfter,
};

export const languages = [
  { code: 'ar', name: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  { code: 'en', name: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'fr', name: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'ur', name: 'اردو', flag: '🇵🇰', dir: 'rtl' },
] as const;

export type LanguageCode = typeof languages[number]['code'];

// One-time reset to force Arabic as default after language preference fix
if (typeof window !== 'undefined') {
  const RESET_KEY = 'i18n_default_ar_reset_v2';
  if (!localStorage.getItem(RESET_KEY)) {
    localStorage.removeItem('i18nextLng');
    localStorage.setItem(RESET_KEY, '1');
  }
}

const supportedCodes = languages.map((language) => language.code) as string[];

// Resolve the visitor's saved language synchronously so the app can wait for
// just that one chunk before its first render (see main.tsx).
const savedLanguage =
  typeof window !== 'undefined' ? localStorage.getItem('i18nextLng') || 'ar' : 'ar';
const savedBase = savedLanguage.split('-')[0];
const initialLanguage: LanguageCode = supportedCodes.includes(savedBase)
  ? (savedBase as LanguageCode)
  : 'ar';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: arabicTranslations },
    },
    lng: 'ar',
    fallbackLng: 'ar',
    supportedLngs: supportedCodes,
    cleanCode: true,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
  });

/** Resolves once the saved language (if not Arabic) has been loaded. */
export const i18nReady: Promise<void> =
  initialLanguage === 'ar'
    ? Promise.resolve()
    : ensureLanguageLoaded(initialLanguage)
        .then(() => i18n.changeLanguage(initialLanguage))
        .then(() => undefined)
        .catch((error) => {
          console.error('Failed to load language bundle', error);
        });

// NOTE: dir/lang on <html>/<body> are intentionally NOT updated here via
// i18n.on('languageChanged', ...). That listener fires the instant i18next's
// internal state resolves, which is BEFORE react-i18next re-renders the actual
// translated text and before I18nAutoTranslator's DOM pass runs — causing a
// visible flash where the layout direction flips while the text is still in
// the old language. Instead, the dir/lang update is done inside
// I18nAutoTranslator's useLayoutEffect, in the same synchronous pass as the
// text translation, so both change together with zero perceptible delay.

// Set initial direction
const initialLang = languages.find((l) => l.code === i18n.language);
if (initialLang) {
  document.documentElement.lang = i18n.language;
  document.documentElement.dir = initialLang.dir;
  document.body.dir = initialLang.dir;
}

export default i18n;
