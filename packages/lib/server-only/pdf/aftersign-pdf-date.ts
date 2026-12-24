import type { DateTimeFormatOptions } from 'luxon';
import { DateTime } from 'luxon';

import { APP_I18N_OPTIONS } from '../../constants/i18n';

const LOCAL_DATE_FORMATS: Record<string, string> = {
  bg: 'dd.MM.yyyy',
  ro: 'dd.MM.yyyy',
  'sr-Latn': 'dd.MM.yyyy',
  el: 'dd/MM/yyyy',
  es: 'dd/MM/yyyy',
  ar: 'dd/MM/yyyy',
  zh: 'yyyy-MM-dd',
};

/**
 * Aftersign: timestamps on the signing certificate and audit log. The fully translated languages get
 * their local date order and a 24-hour clock with an explicit UTC offset
 * (10.12.2026 21:39:51 (UTC+02:00)); every other language keeps the upstream format.
 */
export const formatPdfDateTime = (date: Date, locale: string) => {
  const dateTime = DateTime.fromJSDate(date).setLocale(APP_I18N_OPTIONS.defaultLocale);
  const localDateFormat = LOCAL_DATE_FORMATS[locale];

  if (localDateFormat) {
    return dateTime.toFormat(`${localDateFormat} HH:mm:ss ('UTC'ZZ)`);
  }

  return dateTime.toFormat('yyyy-MM-dd hh:mm:ss a (ZZZZ)');
};

const upstreamShortFormat: DateTimeFormatOptions = {
  ...DateTime.DATETIME_SHORT,
  hourCycle: 'h12',
};

/** Short timestamp for one audit log row. */
export const formatPdfDateTimeShort = (date: Date, locale: string) => {
  const dateTime = DateTime.fromJSDate(date).setLocale(APP_I18N_OPTIONS.defaultLocale);
  const localDateFormat = LOCAL_DATE_FORMATS[locale];

  if (localDateFormat) {
    return dateTime.toFormat(`${localDateFormat} HH:mm`);
  }

  return dateTime.toLocaleString(upstreamShortFormat);
};
