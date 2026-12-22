import { ZCurrentPasswordSchema, ZPasswordSchema } from '@documenso/trpc/server/auth-router/schema';
import { describe, expect, it } from 'vitest';

import { ZNameSchema } from '../types/name';
import { zEmail } from '../utils/zod';
import { getValidationMessage } from './validation-messages';

const getMessages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

// The schemas are parsed for real, so rewording a message without its translation fails here.
describe('getValidationMessage', () => {
  it.each([
    ['email', zEmail().safeParse('nope')],
    ['current password', ZCurrentPasswordSchema.safeParse('')],
    ['new password, empty', ZPasswordSchema.safeParse('')],
    ['new password, too long', ZPasswordSchema.safeParse('a'.repeat(73))],
    ['name, too short', ZNameSchema.safeParse('a')],
    ['name, too long', ZNameSchema.safeParse('a'.repeat(101))],
    ['name, URL', ZNameSchema.safeParse('see https://example.com')],
  ])('knows every message of the schema: %s', (_name, result) => {
    const messages = getMessages(result);

    expect(messages.length).toBeGreaterThan(0);

    for (const message of messages) {
      expect(getValidationMessage(message), message).toBeDefined();
    }
  });
});
