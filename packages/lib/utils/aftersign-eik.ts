/**
 * Aftersign: Bulgarian ЕИК / BULSTAT numbers (9 digits, or 13 for a branch).
 * Same checksum as aftersign-bridge src/eik.mjs, so the form rejects a typo before the register is asked.
 */

const checkDigit = (digits: number[], weights: number[], fallbackWeights: number[]) => {
  const sum = (w: number[]) => digits.reduce((total, digit, index) => total + digit * w[index], 0) % 11;

  let remainder = sum(weights);

  if (remainder === 10) {
    remainder = sum(fallbackWeights);
  }

  return remainder === 10 ? 0 : remainder;
};

/** Strips spaces, dots, dashes and a leading "BG". Returns the digits, or null when the shape is wrong. */
export const normalizeEik = (input: string): string | null => {
  const value = input.replace(/[\s.-]/g, '').replace(/^BG/i, '');

  return /^(\d{9}|\d{13})$/.test(value) ? value : null;
};

export const isValidEik = (input: string): boolean => {
  const eik = normalizeEik(input);

  if (!eik) {
    return false;
  }

  const digits = [...eik].map(Number);

  if (checkDigit(digits.slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8], [3, 4, 5, 6, 7, 8, 9, 10]) !== digits[8]) {
    return false;
  }

  if (eik.length === 9) {
    return true;
  }

  return checkDigit(digits.slice(8, 12), [2, 7, 3, 5], [4, 9, 5, 7]) === digits[12];
};
