import { describe, expect, it } from 'vitest';

import { isValidEik, normalizeEik } from './aftersign-eik';

describe('normalizeEik', () => {
  it('strips spaces, dots, dashes and a leading BG', () => {
    expect(normalizeEik(' BG 831 902-088 ')).toBe('831902088');
    expect(normalizeEik('bg831.902.088')).toBe('831902088');
  });

  it('rejects anything that is not 9 or 13 digits', () => {
    expect(normalizeEik('')).toBeNull();
    expect(normalizeEik('12345678')).toBeNull();
    expect(normalizeEik('1234567890')).toBeNull();
    expect(normalizeEik('83190208A')).toBeNull();
  });
});

describe('isValidEik', () => {
  it('accepts real 9-digit numbers', () => {
    expect(isValidEik('831902088')).toBe(true);
    expect(isValidEik('121265177')).toBe(true);
    expect(isValidEik('BG175325806')).toBe(true);
  });

  it('rejects a single mistyped digit', () => {
    expect(isValidEik('831902089')).toBe(false);
    expect(isValidEik('831902098')).toBe(false);
  });

  it('checks the second check digit of a 13-digit branch number', () => {
    expect(isValidEik('0006950890011')).toBe(true);
    expect(isValidEik('0006950890012')).toBe(false);
  });
});
