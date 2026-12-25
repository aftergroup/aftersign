import { describe, expect, it } from 'vitest';

import { zEmail } from './zod';

const getPattern = () => {
  const [check] = zEmail()._def.checks;

  if (check?.kind !== 'regex') {
    throw new Error('zEmail no longer checks with a pattern');
  }

  return check.regex.source;
};

describe('zEmail', () => {
  it('accepts international addresses and refuses broken ones', () => {
    for (const email of ['jane@example.com', 'Søren@gmail.com', 'user@dömain.com', 'иван@пример.бг']) {
      expect(zEmail().safeParse(email).success, email).toBe(true);
    }

    for (const email of ['jane', 'jane@', '@example.com', 'a b@example.com', 'jane@-example.com']) {
      expect(zEmail().safeParse(email).success, email).toBe(false);
    }
  });

  it('has a pattern that API tools can read without the u flag', () => {
    const pattern = new RegExp(getPattern());

    expect(pattern.test('Søren@gmail.com')).toBe(true);
    expect(pattern.test('a b@example.com')).toBe(false);
  });
});
