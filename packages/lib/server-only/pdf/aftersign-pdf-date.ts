import type { DateTimeFormatOptions } from 'luxon';
import { DateTime } from 'luxon';

import { APP_I18N_OPTIONS } from '../../constants/i18n';

/**
 * Aftersign: timestamps on the signing certificate and audit log. Bulgarian documents get the
 * Bulgarian date order and a 24-hour clock with an explicit UTC offset (10.12.2026 21:39:51 (UTC+02:00));
 * every other language keeps the upstream format.
 */
export const formatPdfDateTime = (date: Date, locale: string) => {
  if (locale === 'bg') {
    return DateTime.fromJSDate(date).setLocale('bg').toFormat("dd.MM.yyyy HH:mm:ss ('UTC'ZZ)");
  }

  return DateTime.fromJSDate(date).setLocale(APP_I18N_OPTIONS.defaultLocale).toFormat('yyyy-MM-dd hh:mm:ss a (ZZZZ)');
};

const upstreamShortFormat: DateTimeFormatOptions = {
  ...DateTime.DATETIME_SHORT,
  hourCycle: 'h12',
};

/** Short timestamp for one audit log row. */
export const formatPdfDateTimeShort = (date: Date, locale: string) => {
  if (locale === 'bg') {
    return DateTime.fromJSDate(date).setLocale('bg').toFormat('dd.MM.yyyy HH:mm');
  }

  return DateTime.fromJSDate(date).setLocale(APP_I18N_OPTIONS.defaultLocale).toLocaleString(upstreamShortFormat);
};
