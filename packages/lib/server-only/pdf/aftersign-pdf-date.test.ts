import { Settings } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { formatPdfDateTime, formatPdfDateTimeShort } from './aftersign-pdf-date';

describe('formatPdfDateTime', () => {
  const date = new Date('2026-12-10T19:39:51Z');
  let previousZone: typeof Settings.defaultZone;

  beforeAll(() => {
    previousZone = Settings.defaultZone;
    Settings.defaultZone = 'Europe/Sofia';
  });

  afterAll(() => {
    Settings.defaultZone = previousZone;
  });

  it('uses the Bulgarian date order and a 24-hour clock for bg', () => {
    expect(formatPdfDateTime(date, 'bg')).toBe('10.12.2026 21:39:51 (UTC+02:00)');
    expect(formatPdfDateTimeShort(date, 'bg')).toBe('10.12.2026 21:39');
  });

  it('uses the local date order with Latin digits for the other fully translated languages', () => {
    expect(formatPdfDateTime(date, 'sr-Latn')).toBe('10.12.2026 21:39:51 (UTC+02:00)');
    expect(formatPdfDateTimeShort(date, 'el')).toBe('10/12/2026 21:39');
    expect(formatPdfDateTimeShort(date, 'ar')).toBe('10/12/2026 21:39');
    expect(formatPdfDateTimeShort(date, 'zh')).toBe('2026-12-10 21:39');
  });

  it('keeps the upstream format for other languages', () => {
    expect(formatPdfDateTime(date, 'en')).toBe('2026-12-10 09:39:51 PM (GMT+2)');
  });
});
