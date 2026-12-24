import { z } from 'zod';

export const SUPPORTED_LANGUAGE_CODES = [
  'bg',
  'de',
  'en',
  'fr',
  'es',
  'it',
  'nl',
  'pl',
  'pt-BR',
  'ja',
  'ko',
  'zh',
  'el',
  'ro',
  // The script is explicit because Intl formats plain `sr` dates in Cyrillic.
  'sr-Latn',
  'ar',
] as const;

export type SupportedLanguageCodes = (typeof SUPPORTED_LANGUAGE_CODES)[number];

const RTL_LANGUAGE_CODES: readonly string[] = ['ar'] satisfies SupportedLanguageCodes[];

export const getLanguageDirection = (language: string): 'ltr' | 'rtl' =>
  RTL_LANGUAGE_CODES.includes(language) ? 'rtl' : 'ltr';

export const APP_I18N_OPTIONS = {
  supportedLangs: SUPPORTED_LANGUAGE_CODES,
  sourceLang: 'en',
  defaultLocale: 'en-US',
} as const;

export const ZSupportedLanguageCodeSchema = z.enum(SUPPORTED_LANGUAGE_CODES).catch('en');
